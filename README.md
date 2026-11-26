# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

> **Hackathon Venezuela Innova 2026** · Fuente única y dinámica de requisitos para trámites públicos, motor condicional *"Mi Caso Exacto"*, carpeta ciudadana interoperable (*Cero Duplicidad*), comprobante verificable QR/PDF y Backoffice institucional versionado.

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** resuelve los tres factores críticos que provocan rechazos y traslados innecesarios en la gestión de trámites administrativos: la **información dispersa**, la **duplicidad documental** entre entes del mismo Estado y la **ausencia de una fuente única de verdad**.

La plataforma ofrece una experiencia ciudadana guiada en **4 pasos** (`ProcedureWizard`), una **Carpeta Ciudadana Digital** con retrato tipo carnet e interoperabilidad en tiempo real, un **Verificador Oficial de Comprobantes QR** para taquilla y un **Panel Administrativo Institucional (Backoffice)** autenticado con `JWT` y versionado inmutable.

### Arquitectura y Modelo de Datos

Los diagramas visuales en alta definición del **Modelo Entidad-Relación (DER)** y el **Flujo de la API de Interoperabilidad** se encuentran documentados en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (renderizados en gráficos vectoriales SVG en [`docs/diagrams/`](docs/diagrams/)):

- 📊 **[Diagrama Entidad-Relación (DER)](docs/diagrams/der-modelo-datos.svg):** Estructura relacional de 7 entidades (Instituciones, Trámites, Versiones inmutables, Reglas condicionales, Recaudos, Comprobantes y Usuarios).
- 🔄 **[Flujo de Interoperabilidad y Cero Duplicidad](docs/diagrams/flujo-interoperabilidad.svg):** Secuencia paso a paso entre el Frontend, FastAPI Core, Microservicio Interop Mock y base de datos con exoneración automática de recaudos.

```text
repositorio_tramites/
├── backend/                     # API Principal (Python + FastAPI + SQLAlchemy 2.x)
│   ├── app/
│   │   ├── config.py            # Configuración tipada (.env) vía Pydantic Settings
│   │   ├── database.py          # Conexión PostgreSQL 16 / SQLite local
│   │   ├── main.py              # Entrada FastAPI, CORS e inicialización idempotente
│   │   ├── models/entities.py   # 7 tablas ORM (Instituciones, Trámites, Versiones, Reglas...)
│   │   ├── routes/              # procedures.py, prevalidation.py, backoffice.py
│   │   ├── schemas/             # Validación estricta Pydantic v2
│   │   └── services/            # rules_engine, interop_client, upload_validator,
│   │                            # receipt_generator, auth_service
│   ├── seeds/seed_data.py       # Carga inicial (4 organismos, 5 trámites reales, 3 cuentas)
│   └── tests/                   # 16 pruebas automatizadas con pytest
├── interop/                     # Microservicio REST Mock de Interoperabilidad (:8001)
│   ├── app.py                   # Endpoints de consulta interinstitucional
│   └── data.py                  # Expedientes ciudadanos simulados y fotos carnet
├── frontend/                    # Cliente Web Mobile-First (React 18 + Vite 6 + Tailwind v4)
│   ├── public/logos/            # Logos oficiales (SAIME, SAREN, INTT, SENIAT, Escudo QR)
│   ├── public/citizens/         # Retratos tipo carnet asociados por número de cédula
│   └── src/components/          # layout, home, institutions, catalog, citizen,
│                                # procedure (Wizard 4 pasos), verifier, backoffice
├── docs/ARCHITECTURE.md         # DER y diagrama de secuencia de interoperabilidad
├── docker-compose.yml           # Orquestación PostgreSQL 16 + Interop + Backend + Frontend
└── .env.example                 # Plantilla pública de variables de entorno
```

### Seguridad e Integridad de Datos

1. **Versionado Normativo Inmutable:** las preguntas y recaudos cuelgan de `ProcedureVersion` (`v1`, `v2`...). Cada actualización desde el Backoffice genera una nueva versión con nota de cambio, fecha y funcionario responsable, sin alterar comprobantes emitidos previamente.
2. **Validación Triple de Pre-carga:** verificación de extensión admitida (`PDF`, `JPG`, `PNG`), peso máximo (`5 MB`) y **firma binaria real (*magic bytes*: `%PDF-`, `FFD8FF`, `89504E47`)**, almacenamiento con `UUID` y huella criptográfica `SHA-256`.
3. **Autenticidad en Taquilla (`HMAC-SHA256`):** cada comprobante `TRM-2026-...` incorpora firma `HMAC-SHA256` y código QR con corrección de errores alta (`ERROR_CORRECT_H`) verificable en línea.
4. **Control de Acceso Institucional (`JWT` + `RBAC`):** contraseñas con `bcrypt` en tiempo constante, tokens `HS256` conformes a **RFC 7518 (≥ 32 bytes)** y aislamiento por organismo (`admin_saime` solo administra SAIME; `superadmin` administra todos los entes).
5. **Privacidad y Prevención de Inyección:** enmascaramiento de cédula en comprobantes (`V-18***910`) y sanitización de rutas contra *Path Traversal / SSRF*.

## Alcance

| Módulo Funcional | Estado | Implementación Destacada |
|---|---|---|
| **I. Buscador Inteligente y Catálogo Unificado** | ✅ Completado | Búsqueda por palabra clave, categoría o ventanilla institucional (**SAIME**, **SENIAT**, **SAREN**, **INTT**) y ficha técnica estandarizada. |
| **II. Motor de Reglas Condicionales ("Mi Caso Exacto")** | ✅ Completado | Cuestionario dinámico (2 a 4 preguntas) validado en servidor que elimina requisitos que no aplican al ciudadano. |
| **III. Interoperabilidad y Cero Duplicidad** | ✅ Completado | Microservicio REST simulado, Carpeta Ciudadana con foto carnet por cédula y exoneración automática de copias físicas. |
| **IV. Checklist, Pre-carga, QR y PDF** | ✅ Completado | Checklist interactivo, pre-carga con validación de *magic bytes* + `SHA-256`, verificador QR de taquilla y resumen PDF (`ReportLab`). |
| **V. Backoffice Institucional** | ✅ Completado | Interfaz autenticada `JWT` organizada en 3 pestañas con creación de trámites, edición de reglas y versionado histórico (`v1 → v2`). |

### Datos de Prueba Incluidos (`Seeds`)

- **5 Trámites Reales (4 Instituciones):**
  1. `SAIME` — *Cédula de Identidad (Primera vez o Renovación)*
  2. `SAIME` — *Pasaporte Ordinario*
  3. `SENIAT` — *Inscripción o Actualización de RIF (Persona Natural)*
  4. `SAREN` — *Protocolización de Título Universitario*
  5. `INTT` — *Licencia para Conducir (Emisión o Renovación)*
- **Perfiles Ciudadanos para Interoperabilidad:**
  - `V-18452910` — *María Fernanda Rodríguez* (Cédula SAIME + RIF SENIAT + Acta Registro Civil)
  - `V-24891023` — *Carlos Eduardo Pérez* (Cédula SAIME + Certificado Médico Vial + Licencia previa)
  - `V-12304881` — *Ana Gabriela Gómez* (Cédula SAIME + RIF SENIAT + Título SAREN + Certificación MPPEU)
- **Credenciales de Funcionarios (Pestaña "Acceso Funcionario"):**
  - `superadmin` / `admin2026` *(Administrador General — todos los organismos)*
  - `admin_saime` / `saime2026` *(Coordinador SAIME)*
  - `admin_seniat` / `seniat2026` *(Coordinador SENIAT)*

## Requerimientos del sistema

- **Despliegue en contenedores (Recomendado):**
  - `Docker` >= 24.0 y `Docker Compose` v2.
- **Despliegue local directo (Desarrollo):**
  - `Python` >= 3.12 (`venv` + `pip`)
  - `Node.js` >= 20 y `npm` >= 9
  - `PostgreSQL` 16 *(o `SQLite` 3 en desarrollo local mediante `DATABASE_URL`)*

### Tecnologías y Librerías Principales
- **Backend:** `FastAPI`, `Uvicorn`, `SQLAlchemy 2.x`, `psycopg2-binary`, `Pydantic v2`, `pydantic-settings`, `bcrypt`, `PyJWT`, `httpx`, `qrcode[pil]`, `ReportLab`, `python-multipart`, `pytest`.
- **Frontend:** `React 18`, `Vite 6`, `Tailwind CSS v4`, `@fontsource-variable/inter` (tipografía local offline), `lucide-react`.

## Paso a paso de instalación / despliegue

### Opción A: Despliegue Contenedorizado con Docker Compose (Recomendado)

```bash
git clone https://gitlab.nube.gob.ve/desarrollo-de-productos-minimos-viables-de-software/canaima/31813307/repositorio_tramites.git
cd repositorio_tramites
cp .env.example .env
docker compose up --build
```

Servicios disponibles tras iniciar:
- **Aplicación Web Ciudadana y Backoffice:** `http://localhost:5173`
- **API Principal (Documentación Swagger):** `http://localhost:8000/docs`
- **API Mock de Interoperabilidad (Swagger):** `http://localhost:8001/docs`
- **PostgreSQL 16:** `localhost:5432`

### Opción B: Ejecución Directa en Entorno Local

```bash
# 1. Microservicio Mock de Interoperabilidad (:8001) — opcional (el backend incluye respaldo local automático)
cd interop
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --reload --port 8001

# 2. Backend Principal (:8000) — crea tablas y carga seeds automáticamente al iniciar
cd ../backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# 3. Frontend React + Vite (:5173)
cd ../frontend
npm install
npm run dev
```

### Ejecución de Pruebas Automatizadas y Verificación de Build

```bash
# Suite completa de 16 pruebas (modelos, catálogo, reglas, interoperabilidad, QR/PDF y backoffice JWT/RBAC)
cd backend && .venv/bin/pytest -v

# Compilación de producción del frontend
cd ../frontend && npm run build
```
