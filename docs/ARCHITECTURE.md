# Arquitectura del Sistema y Modelo de Datos

Este documento describe la arquitectura técnica, el diseño relacional y el flujo de integración de **TramiVen (Gestor Digital de Trámites Públicos)** para la interoperabilidad del Estado venezolano (*Hackathon Venezuela Innova 2026*).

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

---

## 3. Fila Cero: Gestión Digital de Turnos (módulo integrado)

**Fila Cero** completa el ciclo de atención ciudadana: **TramiVen** resuelve el *antes* (qué llevar, qué ya validó el Estado) y **Fila Cero** el *durante* (pedir turno remoto, seguirlo en tiempo real y pasar a taquilla sin hacer cola física). Comparte backend (FastAPI), base de datos y autenticación JWT, pero tiene su propia **entrada web autónoma** (`/fila-cero.html`) con tres secciones: *Mi turno* (ciudadano), *Sala de espera* (pantalla pública) y *Operador de taquilla*.

### 3.1 Máquina de estados del turno

![Máquina de estados del turno](diagrams/fila-cero-estados-turno.svg)

| Estado visible | Valor persistido | Cómo se alcanza |
|---|---|---|
| **En espera** | `waiting` | Al solicitar el turno. |
| **Próximo** | `waiting` (derivado) | Cuando faltan ≤ N turnos (`notify_threshold`, 3 por defecto): dispara la alerta de proximidad. |
| **En atención** | `in_service` | El operador pulsa *Llamar siguiente*: se asigna taquilla y se emite la alerta de turno. *Re-llamar* repite el aviso. |
| **Atendido** | `attended` | El operador marca la atención como finalizada. |
| **Ausente** | `absent` | El operador marca que el ciudadano no se presentó. |
| **Cancelado** | `cancelled` | Cancelación por el ciudadano (en espera) o por el operador. |

### 3.2 Entidades

| Tabla | Propósito |
|---|---|
| `queue_services` | Servicios de atención (serie A/B/C), tiempo promedio base y umbral de aviso `N`. |
| `queue_desks` | Taquillas, cada una asignada a un servicio. |
| `queue_tickets` | Turnos: código único (`B-014`), cédula, canal de contacto, estado y tiempos. Puede vincularse a un comprobante `TRM-2026-…` de TramiVen (`receipt_code`). |
| `queue_notifications` | Bitácora de alertas (proximidad, turno, re-llamado) por canal; los canales externos se **simulan**. |

### 3.3 Reglas de negocio clave

- **Sin duplicidad:** una cédula no puede tener dos turnos activos (`waiting`/`in_service`) en el mismo servicio (HTTP `409`).
- **Espera dinámica:** `personas delante × promedio ÷ taquillas activas` (+ medio turno si hay atención en curso). El promedio es el real de los últimos 10 turnos atendidos del servicio (o el valor base si hay menos de 3).
- **Tiempo real:** `GET /api/v1/queue/tickets/{code}/stream` (Server-Sent Events). Si se pierde la conexión, el navegador reintenta solo y la interfaz cae a *polling* cada 4 s; el ciudadano también puede **recuperar su turno con la cédula** (`GET /api/v1/queue/tickets?cedula=…`).
- **Privacidad:** pantallas públicas y búsquedas solo exponen la cédula enmascarada (`V-18***910`).
- **Integración con trámites:** el botón *Pedir turno en taquilla* del comprobante QR abre Fila Cero con el comprobante enlazado; el operador ve el trámite y el código `TRM-…` del ciudadano en turno.

### 3.4 Endpoints principales (`/docs` en Swagger para el detalle completo)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/queue/services` | Público | Servicios, personas en espera y espera estimada. |
| `POST` | `/api/v1/queue/tickets` | Público | Solicita un turno (`409` si ya hay uno activo). |
| `GET` | `/api/v1/queue/tickets?cedula=` | Público | Recupera turnos activos (reconexión). |
| `GET` | `/api/v1/queue/tickets/{code}` | Público | Estado, posición y alertas del turno. |
| `GET` | `/api/v1/queue/tickets/{code}/stream` | Público | Seguimiento en vivo (SSE). |
| `POST` | `/api/v1/queue/tickets/{code}/cancel` | Público | Cancela un turno en espera. |
| `GET` | `/api/v1/queue/board` | Público | Datos de la pantalla de sala de espera. |
| `GET` | `/api/v1/queue/desks` | JWT | Taquillas, turno actual y cola. |
| `POST` | `/api/v1/queue/desks/{id}/call-next` | JWT | Llamar siguiente. |
| `POST` | `/api/v1/queue/desks/{id}/recall` | JWT | Re-llamar turno. |
| `POST` | `/api/v1/queue/desks/{id}/attend` | JWT | Marcar atendido. |
| `POST` | `/api/v1/queue/desks/{id}/absent` | JWT | Marcar ausente (`{"cancel": true}` para cancelar). |

---

## 4. Seguridad, Integridad y Escalabilidad (Escenario 10.000 Usuarios)

### 4.1 Controles de Seguridad Implementados en el Prototipo

| Capa | Control implementado en código | Amenaza mitigada |
|---|---|---|
| **Cabeceras HTTP OWASP** | Middleware global en `backend/app/main.py` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`). | *Clickjacking*, *MIME sniffing* y fuga de metadatos. |
| **Rate Limiting (`HTTP 429`)** | Ventana deslizante por IP (`backend/app/services/rate_limiter.py`, respetando `X-Forwarded-For`) en `/api/v1/backoffice/login` y `/api/v1/queue/tickets` con cabecera `Retry-After`. | Fuerza bruta de credenciales y ráfagas de spam de turnos. |
| **Autenticación y RBAC** | `bcrypt` en tiempo constante + tokens `JWT (HS256)` conformes a **RFC 7518 (≥ 32 bytes)** + aislamiento institucional (`admin_saime` recibe `403` fuera de SAIME). | Escalada de privilegios y acceso cruzado entre entes. |
| **Integridad Documental** | Firma `HMAC-SHA256` en cada comprobante `TRM-2026-…`, versionado normativo inmutable (`ProcedureVersion`) y validación binaria *magic bytes* + `SHA-256` en pre-cargas (`≤ 5 MB`). | Falsificación de comprobantes QR/PDF y subida de ejecutables disfrazados. |
| **Prevención de Inyección y PII** | Consultas parametrizadas con SQLAlchemy 2.x ORM, sanitización estricta contra SSRF/Path Traversal en interoperabilidad, validación doble (UI + Pydantic v2), cédula enmascarada (`V-18***910`) y exclusión de rutas `JWT`/SSE en el *Service Worker* PWA. | *SQL Injection*, SSRF, fuga de PII y caché indebido de sesiones. |
| **Concurrencia en Turnos** | Bloqueo anti-duplicidad por cédula + servicio (`409`), `UniqueConstraint(service_id, sequence)` y manejo de `IntegrityError → 409`. | Acaparamiento de turnos y condiciones de carrera. |

### 4.2 Estrategia de Defensa y Escalado para 10.000 Usuarios Concurrentes

Para pasar del prototipo a operación nacional con picos de **10.000 ciudadanos simultáneos** (o intentos de registro masivo automatizado) sin reescribir el núcleo:

1. **Borde WAF + Rate Limiting distribuido en Redis:** migrar el contador deslizante a Redis compartido entre réplicas detrás de Nginx/Cloudflare, aplicando límites por IP y por cédula + verificación previa contra el bus SAIME/Interop y desafío anti-bot ante tráfico anómalo.
2. **Índice único parcial en PostgreSQL 16 (anti-*race condition* atómico):**
   ```sql
   CREATE UNIQUE INDEX uq_active_ticket_per_citizen_service
   ON queue_tickets (cedula, service_id)
   WHERE status IN ('waiting', 'in_service');
   ```
3. **Desacople de SSE con Redis Pub/Sub:** en lugar de consultar PostgreSQL desde cada stream conectado, el operador publica 1 evento por llamado (`PUBLISH queue:<service>`) y las réplicas *stateless* de FastAPI distribuyen el mensaje en memoria a los 10.000 clientes SSE con **0 consultas adicionales a BD**.
4. **Caché de Catálogo (Redis + PWA) y Pooling (PgBouncer):** el catálogo/reglas se cachean en Redis (invalidadas al publicar nueva `ProcedureVersion`) y en el *Service Worker* del dispositivo, absorbiendo ~85–90% de las lecturas; **PgBouncer** multiplexa miles de solicitudes sobre un pool estable en PostgreSQL 16 (`pool_pre_ping=True`).
5. **Object Storage (MinIO / S3):** desacoplar `uploads/` hacia almacenamiento de objetos con escaneo antivirus asíncrono.
