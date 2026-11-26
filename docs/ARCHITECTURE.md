# Arquitectura y Modelo de Datos

## 1. Diagrama Entidad-Relación (DER)

```mermaid
erDiagram
    INSTITUTIONS ||--o{ PROCEDURES : "ofrece"
    INSTITUTIONS ||--o{ OFFICIAL_USERS : "tiene"
    PROCEDURES ||--o{ PROCEDURE_VERSIONS : "versiona"
    PROCEDURE_VERSIONS ||--o{ CONDITIONAL_QUESTIONS : "define"
    PROCEDURE_VERSIONS ||--o{ REQUIREMENTS : "exige"
    REQUIREMENTS }o--o| CONDITIONAL_QUESTIONS : "depende_de"
    PROCEDURES ||--o{ PREVALIDATION_RECEIPTS : "genera"

    INSTITUTIONS {
        int id PK
        string code UK
        string name
        string logo_url
        string website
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
    }

    PROCEDURE_VERSIONS {
        int id PK
        int procedure_id FK
        int version_number
        string change_notes
        int updated_by FK
        boolean is_current
        datetime created_at
    }

    CONDITIONAL_QUESTIONS {
        int id PK
        int version_id FK
        string question_key
        string prompt
        json options_json
        int display_order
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
    }

    OFFICIAL_USERS {
        int id PK
        int institution_id FK
        string username UK
        string password_hash
        string role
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

## 2. Flujo de API de Interoperabilidad (Cero Duplicidad)

```mermaid
sequenceDiagram
    actor C as Ciudadano (Frontend)
    participant B as Backend FastAPI
    participant I as API Mock Interop (:8001)
    participant DB as PostgreSQL

    C->>B: Envía trámite + respuestas condicionales + cédula
    B->>DB: Consulta versión vigente, reglas y recaudos del trámite
    DB-->>B: Lista base de recaudos filtrados por "Mi Caso Exacto"
    B->>I: GET /api/v1/citizens/{doc_id}/verified-documents
    I-->>B: Documentos validados en entes (ej. SAIME, SENIAT, Registro Civil)
    B->>B: Cruza recaudos requeridos vs. interop_doc_code validados
    B-->>C: Lista final clasificada: "Validado por el Estado" vs "Por aportar"
```
