# repositorio_tramites

**TramiVen — Gestor Digital de Trámites Públicos y Turnos (Fila Cero)**

> **Hackathon Venezuela Innova 2026** · Plataforma integral de atención ciudadana que unifica en un solo flujo funcional dos retos complementarios: **TramiVen** (fuente única de requisitos con motor condicional *"Mi Caso Exacto"*, interoperabilidad *Cero Duplicidad*, comprobante verificable QR/PDF y Backoffice institucional) + **Fila Cero** (gestión digital de turnos en tiempo real, alertas de proximidad, sala de espera pública y panel de operador de taquilla).

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**TramiVen** ataca el ciclo completo de la atención pública en Venezuela:

1. **Antes de ir a la oficina (Portal TramiVen):** elimina la información dispersa, la duplicidad documental entre organismos y los rechazos en taquilla mediante una experiencia guiada en **4 pasos** (`ProcedureWizard`), una **Carpeta Ciudadana Digital** con retrato tipo carnet e interoperabilidad en tiempo real, un **Verificador Oficial de Comprobantes QR** y un **Backoffice Institucional** autenticado con `JWT` y versionado inmutable.
2. **Durante la atención en oficina (Módulo Fila Cero):** elimina las colas físicas permitiendo solicitar turno remoto o presencial, seguir el avance en vivo (SSE), recibir notificaciones automáticas al acercarse el turno y gestionar el flujo desde taquilla.

### Fila Cero: gestión digital de turnos (módulo integrado)

**Fila Cero** funciona como una **sección autónoma** con su propia entrada web ([`/fila-cero.html`](http://localhost:5173/fila-cero.html)), compartiendo backend FastAPI, base de datos PostgreSQL 16 y autenticación institucional `JWT` con el portal principal:

| Sección | URL local | Para quién |
|---|---|---|
| **Mi turno** | `http://localhost:5173/fila-cero.html#/` | Ciudadano: elige servicio, recibe código único (`B-014`), posición y tiempo estimado dinámico; seguimiento en vivo (SSE con respaldo *polling*), alertas y recuperación del turno por cédula. |
| **Sala de espera** | `http://localhost:5173/fila-cero.html#/pantalla` | Pantalla pública tipo TV: últimos turnos llamados, taquillas activas y personas en espera por servicio. |
| **Operador de taquilla** | `http://localhost:5173/fila-cero.html#/operador` | Funcionario (sesión única compartida con Backoffice): *Llamar siguiente*, *Re-llamar*, *Marcar atendido*, *Marcar ausente* y *Cancelar*. |

**Integración real de extremo a extremo:**
- Al generar el comprobante QR en el Paso 4 de TramiVen, el botón **"Pedir turno en taquilla (Fila Cero)"** abre Fila Cero vinculado automáticamente al código `TRM-2026-…` (sin volver a tipear los datos del ciudadano).
- En la taquilla, el operador ve el trámite y un enlace directo al **Verificador Oficial QR** del comprobante pre-validado del ciudadano que está atendiendo.
- Cumple todos los lineamientos del reto: 3 servicios y 4 taquillas preconfiguradas, bloqueo de turnos activos duplicados por cédula y servicio (`409`), estados *En espera / Próximo / En atención / Atendido / Ausente / Cancelado*, alertas automáticas a *N* turnos y en el turno exacto con número de taquilla (SSE + canales WhatsApp, SMS, Telegram y correo **simulados**) y reconexión resiliente por cédula.

### Demostración Visual (Videos y Capturas)

#### Recorrido en Escritorio (Portal TramiVen + Interoperabilidad + Fila Cero)

![Video Demo Escritorio — TramiVen + Fila Cero](docs/media/demo-escritorio.mp4)

| Portada TramiVen y Carpeta Ciudadana | Ventanilla Institucional (SAIME) |
|---|---|
| ![Portada TramiVen en escritorio](docs/media/escritorio-inicio.png) | ![Ventanilla institucional SAIME](docs/media/escritorio-ente-saime.png) |

| Cero Duplicidad (Registro Civil / SAIME) | Fila Cero vinculado a comprobante QR + selector `V`/`E` |
|---|---|
| ![Validación automática Cero Duplicidad](docs/media/escritorio-cero-duplicidad.png) | ![Fila Cero en escritorio vinculado a QR](docs/media/escritorio-fila-cero.png) |

#### Recorrido Móvil / App PWA (Dock Flotante estilo Android)

![Video Demo Móvil PWA — TramiVen + Fila Cero](docs/media/demo-movil.mp4)

| Entes 2×2 + Dock Android | Cero Duplicidad Móvil | Fila Cero + QR vinculado | Turno en vivo (SSE + Alertas) |
|---|---|---|---|
| ![Vista móvil organismos 2x2](docs/media/movil-organismos.png) | ![Cero duplicidad en móvil](docs/media/movil-cero-duplicidad.png) | ![Fila Cero móvil vinculado a QR](docs/media/movil-fila-cero-vinculado.png) | ![Turno en vivo y alertas móvil](docs/media/movil-turno-en-vivo.png) |

### Arquitectura y Modelo de Datos

Los diagramas vectoriales en alta definición se encuentran documentados en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) y disponibles en [`docs/diagrams/`](docs/diagrams/) (así como en enlaces directos desde el pie de página de la aplicación web):

- 📊 **[Diagrama Entidad-Relación (DER)](docs/diagrams/der-modelo-datos.svg):** Estructura relacional de entidades (Instituciones, Trámites, Versiones inmutables, Reglas condicionales, Recaudos, Comprobantes y Usuarios).
- 🔄 **[Flujo de Interoperabilidad y Cero Duplicidad](docs/diagrams/flujo-interoperabilidad.svg):** Secuencia entre Frontend, FastAPI Core, Microservicio Interop Mock y base de datos con exoneración automática de copias.
- 🎫 **[Máquina de Estados del Turno (Fila Cero)](docs/diagrams/fila-cero-estados-turno.svg):** Ciclo de vida del turno, alertas automáticas de proximidad/llamado y regla anti-duplicidad.

```text
repositorio_tramites/
├── backend/                     # API Principal (Python 3.12 + FastAPI + SQLAlchemy 2.x)
│   ├── app/
│   │   ├── config.py            # Configuración tipada (.env) vía Pydantic Settings
│   │   ├── database.py          # Conexión PostgreSQL 16 (pool_pre_ping) / SQLite local
│   │   ├── main.py              # Entrada FastAPI, CORS configurable e inicialización idempotente
│   │   ├── models/              # entities.py (7 tablas Trámites) + queue_entities.py (4 tablas Fila Cero)
│   │   ├── routes/              # procedures.py, prevalidation.py, backoffice.py, queue.py (Fila Cero)
│   │   ├── schemas/             # Validación estricta Pydantic v2 (incluye cédula V/E, nombre y teléfono)
│   │   └── services/            # rules_engine, interop_client, upload_validator,
│   │                            # receipt_generator, auth_service, queue_service, rate_limiter
│   ├── seeds/                   # seed_data.py (4 entes, 5 trámites, 3 cuentas) +
│   │                            # queue_seed.py (3 servicios, 4 taquillas, cola de demo)
│   ├── tests/                   # 30 pruebas automatizadas con pytest
│   ├── Dockerfile               # Imagen Python 3.12-slim + .dockerignore
├── interop/                     # Microservicio REST Mock de Interoperabilidad (:8001)
│   ├── app.py                   # Endpoints de consulta interinstitucional + /health
│   └── data.py                  # Expedientes ciudadanos simulados y fotos carnet
├── frontend/                    # Cliente Web Mobile-First (React 18 + Vite 6 + Tailwind v4)
│   ├── public/logos/            # Isotipo TramiVen (tramiven-mark.svg) + SAIME, SAREN, INTT, SENIAT
│   ├── public/citizens/         # Retratos tipo carnet asociados por número de cédula
│   ├── public/diagrams/         # Diagramas SVG accesibles con 1 clic en la demo
│   ├── index.html               # Entrada principal: Portal TramiVen
│   ├── fila-cero.html           # Entrada autónoma: Fila Cero (Turnos / Pantalla / Operador)
│   ├── Dockerfile               # Imagen node:22-slim + .dockerignore
│   └── src/                     # components/ (portal, Brand, CedulaInput V/E) y fila/ (Fila Cero)
├── docs/                        # ARCHITECTURE.md, diagrams/ (3 SVGs) y media/ (videos + capturas)
├── docker-compose.yml           # Orquestación PostgreSQL 16 + Interop + Backend + Frontend (healthchecks)
└── .env.example                 # Plantilla pública de variables de entorno
```

### Endpoints Principales de la API (`/docs` en Swagger)

| Módulo | Método y Ruta | Descripción |
|---|---|---|
| **Catálogo y Reglas** | `GET /api/v1/procedures` · `POST /api/v1/procedures/{slug}/evaluate` | Búsqueda unificada, motor *"Mi Caso Exacto"* y cruce *Cero Duplicidad* contra `:8001`. |
| **Pre-carga y QR/PDF** | `POST /api/v1/procedures/{slug}/requirements/{id}/upload` · `POST .../prevalidate` | Validación *magic bytes* + `SHA-256`, emisión de comprobante `HMAC-SHA256` y descarga PDF (`GET /api/v1/receipts/{code}/pdf`). |
| **Backoffice (JWT)** | `POST /api/v1/backoffice/login` · `POST /api/v1/backoffice/procedures` | Autenticación `JWT`, aislamiento `RBAC` por institución y versionado `v1 → v2`. |
| **Fila Cero (Público)** | `GET /api/v1/queue/services` · `POST /api/v1/queue/tickets` · `GET /api/v1/queue/tickets?cedula=` | Consulta de espera, emisión de turno (`409` si duplicado), recuperación por cédula y tablero público (`/board`). |
| **Fila Cero (Tiempo real)** | `GET /api/v1/queue/tickets/{code}/stream` · `POST /api/v1/queue/tickets/{code}/cancel` | Stream *Server-Sent Events* (SSE) de posición/alertas y cancelación por el ciudadano. |
| **Fila Cero (Operador JWT)** | `GET /api/v1/queue/desks` · `POST /api/v1/queue/desks/{id}/{call-next,recall,attend,absent}` | Gestión completa de taquilla con enlace directo al comprobante pre-validado. |

### Seguridad e Integridad de Datos

1. **Versionado Normativo Inmutable:** las preguntas y recaudos cuelgan de `ProcedureVersion` (`v1`, `v2`...). Cada actualización desde el Backoffice genera una nueva versión con nota de cambio, fecha y funcionario responsable, sin alterar comprobantes emitidos previamente.
2. **Validación Triple de Pre-carga:** verificación de extensión admitida (`PDF`, `JPG`, `PNG`), peso máximo (`5 MB`) y **firma binaria real (*magic bytes*: `%PDF-`, `FFD8FF`, `89504E47`)**, almacenamiento con `UUID` y huella criptográfica `SHA-256`.
3. **Autenticidad en Taquilla (`HMAC-SHA256`):** cada comprobante `TRM-2026-...` incorpora firma `HMAC-SHA256` y código QR con corrección de errores alta (`ERROR_CORRECT_H`) verificable en línea.
4. **Control de Acceso Institucional (`JWT` + `RBAC`):** contraseñas con `bcrypt` en tiempo constante, tokens `HS256` conformes a **RFC 7518 (≥ 32 bytes)** y aislamiento por organismo (`admin_saime` solo administra SAIME; `superadmin` administra todos los entes).
5. **Validación Estricta de Formularios (Frontend + Pydantic v2):** selector de documento **`V` / `E`** (*Venezolano / Extranjero*) con entrada estrictamente numérica (`5` a `9` dígitos), bloqueo de números en nombre completo, bloqueo de letras en teléfonos WhatsApp/SMS (`+58`) y bloqueo anti-duplicidad (`409`) de turnos activos.
6. **Privacidad, Cabeceras OWASP y Rate Limiting (`HTTP 429`):** enmascaramiento de cédula en comprobantes y pantallas públicas (`V-18***910`), cabeceras defensivas (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`), limitador de tasa por IP con `Retry-After` en login/turnos y sanitización contra *Path Traversal / SSRF*. Ver matriz completa y arquitectura de escalado ante 10.000 usuarios en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#4-seguridad-integridad-y-escalabilidad-escenario-10000-usuarios).

## Alcance

| Módulo Funcional | Estado | Implementación Destacada |
|---|---|---|
| **I. Buscador Inteligente y Catálogo Unificado** | ✅ Completado | Búsqueda por palabra clave, categoría o ventanilla institucional (**SAIME**, **SENIAT**, **SAREN**, **INTT**) y ficha técnica estandarizada. |
| **II. Motor de Reglas Condicionales ("Mi Caso Exacto")** | ✅ Completado | Cuestionario dinámico (2 a 4 preguntas) validado en servidor que elimina requisitos que no aplican al ciudadano. |
| **III. Interoperabilidad y Cero Duplicidad** | ✅ Completado | Microservicio REST simulado, Carpeta Ciudadana con foto carnet por cédula y exoneración automática de copias físicas. |
| **IV. Checklist, Pre-carga, QR y PDF** | ✅ Completado | Checklist interactivo, pre-carga con validación de *magic bytes* + `SHA-256`, verificador QR de taquilla y resumen PDF (`ReportLab`). |
| **V. Backoffice Institucional** | ✅ Completado | Interfaz autenticada `JWT` organizada en 3 pestañas con creación de trámites, edición de reglas y versionado histórico (`v1 → v2`). |
| **VI. Fila Cero · Gestión Digital de Turnos** | ✅ Completado | Entrada autónoma (`/fila-cero.html`), espera dinámica, seguimiento en vivo (SSE), sala de espera pública, panel de operador, alertas de proximidad y enlace directo desde el comprobante QR. |

### Datos de Prueba Incluidos (`Seeds`)

- **Fila Cero (se cargan automáticamente al iniciar el backend):**
  - **3 servicios:** `A` Información General · `B` Recepción de Documentos · `C` Entrega de Certificados.
  - **4 taquillas:** Taquilla 1 (A), Taquilla 2 y 3 (B), Taquilla 4 (C), con 8 turnos en espera y 2 ya atendidos para que la demo arranque con movimiento real.
  - **Operador de taquilla:** inicia sesión en `#/operador` con cualquier cuenta de funcionario (p. ej. `superadmin` / `admin2026`).
  - **Guion de demo sugerido (3–5 min):** (1) pre-validar un trámite en TramiVen y emitir el QR → (2) pulsar *"Pedir turno en taquilla (Fila Cero)"* en el servicio **B** → (3) abrir `#/pantalla` en otra pestaña → (4) llamar y atender turnos desde *Taquilla 2* en `#/operador` → (5) verificar la alerta automática de proximidad (a 3 turnos) y de turno exacto sin recargar, más el cierre como *Atendido*.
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
- **Credenciales de Funcionarios (Pestaña "Funcionarios" y "Fila Cero → Operador de taquilla"):**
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

Servicios disponibles tras iniciar (con `healthcheck` automático y volúmenes persistentes):
- **Portal TramiVen (Ciudadano y Backoffice):** `http://localhost:5173`
- **Fila Cero (Mi turno, Sala de espera y Operador):** `http://localhost:5173/fila-cero.html`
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

### Opción C: Prueba como App Móvil (PWA) en tu Celular

**TramiVen + Fila Cero** incluye manifiesto PWA (`manifest.webmanifest`), iconos PNG (`192×192`, `512×512`, *maskable* y `180×180`), *Service Worker* (`sw.js`) para resiliencia offline, navegación inferior flotante estilo app Android en móviles (`< 1024px`) y proxy `/api` integrado en Vite (todo entra por el puerto `5173`):

- **Por cable USB (instalación PWA real sin internet):** conecta tu Android con *Depuración USB*, abre `chrome://inspect/#devices` en Chrome del PC → **Port forwarding** `5173 → localhost:5173` y visita `http://localhost:5173` desde el celular.
- **Por Wi-Fi local (vista móvil sin cables):** inicia Vite con `npm run dev -- --host 0.0.0.0` y abre `http://<IP-de-tu-PC>:5173` desde el teléfono en la misma red.

### Ejecución de Pruebas Automatizadas y Verificación de Build

```bash
# Suite completa de 30 pruebas (modelos, catálogo, reglas, interoperabilidad, QR/PDF, backoffice JWT/RBAC, Fila Cero y seguridad OWASP/429)
cd backend && .venv/bin/pytest -v

# Compilación de producción de ambas entradas (index.html + fila-cero.html)
cd ../frontend && npm run build
```
