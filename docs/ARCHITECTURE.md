# Arquitectura del Sistema y Modelo de Datos

Este documento describe la arquitectura técnica, el diseño relacional y el flujo de integración de **VEN·TRÁMITES (Gestor Digital de Trámites Públicos)** para la interoperabilidad del Estado venezolano (*Hackathon Venezuela Innova 2026*).

---

## 1. Diagrama Entidad-Relación (DER)

A continuación se muestra el modelo relacional de la base de datos PostgreSQL, diseñado para soportar múltiples instituciones, versionado inmutable de trámites, reglas condicionales dinámicas y comprobantes con trazabilidad criptográfica:

![Diagrama Entidad-Relación (DER)](diagrams/der-modelo-datos.svg)

### Descripción de Entidades Principales

| Entidad / Tabla | Propósito y Claves |
|---|---|
| **`INSTITUTIONS`** | Catálogo de organismos y entes públicos emisores (`SAIME`, `SENIAT`, `SAREN`, `INTT`). Almacena código único (`UK`), nombre oficial, logotipo y sitio web institucional. |
| **`PROCEDURES`** | Ficha principal de cada trámite. Identificado por un `slug` único amigable para URL (`UK`), categoría, tiempo estimado, costo oficial, canales de atención y estado activo. Vinculado a `INSTITUTIONS` (`FK`). |
| **`PROCEDURE_VERSIONS`** | Permite el **versionado normativo inmutable**. Cada modificación en requisitos o preguntas crea una nueva versión (`version_number: 1, 2...`) con fecha de vigencia, notas de cambio y usuario auditor (`updated_by FK`). El frontend siempre consume la versión con `is_current = true`, preservando intactos los requisitos históricos de trámites emitidos en el pasado. |
| **`CONDITIONAL_QUESTIONS`** | Cuestionario interactivo ("Mi Caso Exacto"). Cada pregunta (`question_key`) pertenece a una versión específica (`version_id FK`) y contiene opciones parametrizadas en formato `JSONB` (`[{value, label}]`). |
| **`REQUIREMENTS`** | Catálogo de recaudos exigidos. Incluye: <br>• `condition_key` y `condition_value`: Determinan si el recaudo aplica o se omite según las respuestas del ciudadano.<br>• `interop_doc_code`: Código del documento para interoperabilidad (`Cero Papel`). Si el ente emisor ya validó este documento, el requisito se marca automáticamente como **Exonerado / Validado por el Estado**. |
| **`OFFICIAL_USERS`** | Usuarios institucionales para el panel administrativo (Backoffice). Contraseñas hasheadas con `bcrypt`, control de acceso basado en roles (`RBAC: superadmin, admin_institucional`) y vinculación a un organismo específico. |
| **`PREVALIDATION_RECEIPTS`** | Registro histórico de comprobantes digitales emitidos (`receipt_code UK: TRM-2026-XXXX`). Contiene cédula enmascarada del ciudadano por privacidad, resumen en `JSONB` de recaudos validados vs. pendientes y firma `HMAC-SHA256` para validación en taquilla. |

<details>
<summary>📐 Ver especificación en código fuente Mermaid</summary>

```mermaid
erDiagram
    INSTITUTIONS ||--o{ PROCEDURES : "ofrece (1:N)"
    INSTITUTIONS ||--o{ OFFICIAL_USERS : "administra (1:N)"
    PROCEDURES ||--o{ PROCEDURE_VERSIONS : "versiona (1:N)"
    PROCEDURE_VERSIONS ||--o{ CONDITIONAL_QUESTIONS : "define (1:N)"
    PROCEDURE_VERSIONS ||--o{ REQUIREMENTS : "exige (1:N)"
    REQUIREMENTS }o--o| CONDITIONAL_QUESTIONS : "evalua_regla (N:1)"
    PROCEDURES ||--o{ PREVALIDATION_RECEIPTS : "genera (1:N)"

    INSTITUTIONS {
        int id PK
        string code UK
        string name
        string logo_url
        string website
        datetime created_at
    }

    PROCEDURES {
        int id PK
        int institution_id FK
        string slug UK
        string title
        string category
        string summary
        string estimated_time
        string cost_text
        string validity_period
        string attention_channel
        string offices_info
        boolean is_active
        datetime created_at
    }

    PROCEDURE_VERSIONS {
        int id PK
        int procedure_id FK
        int version_number
        string change_notes
        int updated_by FK
        boolean is_current
        datetime effective_date
        datetime created_at
    }

    CONDITIONAL_QUESTIONS {
        int id PK
        int version_id FK
        string question_key
        string prompt
        json options_json
        string help_text
        int display_order
        boolean is_required
    }

    REQUIREMENTS {
        int id PK
        int version_id FK
        string name
        string description
        string interop_doc_code
        string condition_key
        string condition_value
        boolean is_mandatory
        string allowed_formats
        int max_size_mb
        int display_order
    }

    OFFICIAL_USERS {
        int id PK
        int institution_id FK
        string username UK
        string password_hash
        string role
        boolean is_active
        datetime created_at
    }

    PREVALIDATION_RECEIPTS {
        int id PK
        string receipt_code UK
        int procedure_id FK
        int version_id FK
        string citizen_doc_masked
        json summary_json
        datetime created_at
    }
```

</details>

---

## 2. Flujo de la API de Interoperabilidad (Cero Duplicidad)

El siguiente diagrama detalla cómo interactúan los componentes del sistema para lograr el principio de **Cero Papel** y **Cero Fotocopias** mediante interoperabilidad en tiempo real:

![Diagrama de Flujo de Interoperabilidad](diagrams/flujo-interoperabilidad.svg)

### Secuencia del Proceso

1. **Ingreso y Cuestionario Dinámico:** El ciudadano ingresa a la plataforma web SPA (`React/Vite`), selecciona un trámite del catálogo y suministra su número de cédula junto a las respuestas de las preguntas condicionales ("Mi Caso Exacto").
2. **Consulta de Versión y Reglas:** El backend (`FastAPI`) consulta en la base de datos PostgreSQL la versión vigente (`is_current = true`) con sus preguntas y recaudos parametrizados.
3. **Ejecución del Motor de Reglas:** El servidor evalúa en tiempo constante las condiciones lógicas (`condition_key == condition_value`) para descartar los recaudos no aplicables al caso particular.
4. **Consulta Interinstitucional:** FastAPI realiza una petición HTTP interna segura al microservicio REST de Interoperabilidad (`GET :8001/api/v1/citizens/{doc_id}/verified-documents`).
5. **Respuesta de Documentos Oficiales:** El servicio de interoperabilidad valida la identidad contra las bases de datos de entes como SAIME, SENIAT, INTT y Registro Civil, retornando la lista de credenciales oficiales verificadas (ej. `SAIME_CEDULA`, `SENIAT_RIF`, etc.).
6. **Cruce y Clasificación Cero Duplicidad:** El backend compara los recaudos requeridos con los documentos ya validados por el Estado:
   - Si `requirement.interop_doc_code` coincide con un documento oficial verificado, el recaudo se marca automáticamente como **`EXONERADO / VALIDADO POR EL ESTADO`**. El ciudadano no debe subir fotocopias ni llevarlas a la taquilla.
   - Los requisitos restantes se presentan al ciudadano en la lista de recaudos a consignar o precargar.
7. **Emisión de Comprobante Verificable con QR y PDF:** Una vez revisado el checklist, el ciudadano genera el comprobante digital con código QR de alta resolución (firmado con `HMAC-SHA256`) y descarga el resumen en formato PDF oficial con el Escudo de Venezuela, listo para ser presentado en la taquilla de atención.

<details>
<summary>📐 Ver especificación en código fuente Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor C as Ciudadano (Frontend SPA)
    participant B as Backend FastAPI (:8000)
    participant DB as PostgreSQL 16
    participant I as Microservicio Interop (:8001)

    C->>B: POST /api/v1/procedures/{slug}/evaluate (Cédula + Respuestas)
    B->>DB: Consulta versión vigente (is_current=True), preguntas y recaudos
    DB-->>B: Retorna catálogo base de reglas y recaudos
    Note over B: Motor de Reglas evalúa condiciones exactas del ciudadano
    B->>I: GET /api/v1/citizens/{doc_id}/verified-documents
    I-->>B: JSON con documentos oficiales validados en entes del Estado
    Note over B: Cruce Cero Duplicidad: Requisitos requeridos vs. Interop Doc Code
    B-->>C: JSON clasificado: Requisitos Exonerados (Estado) vs. Por Aportar
    C->>B: POST /api/v1/prevalidation/generate (Confirmación)
    B-->>C: Comprobante oficial con código QR firmado (HMAC-SHA256) + PDF
```

</details>
