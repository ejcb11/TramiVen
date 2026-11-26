# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** es una aplicación web diseñada como **fuente única y dinámica de requisitos para trámites públicos**. Centraliza fichas técnicas estandarizadas, evalúa cuestionarios condicionales (*"Mi Caso Exacto"*) para eliminar la ambigüedad en los recaudos solicitados, cruza datos entre organismos para evitar la duplicidad documental y genera comprobantes verificables con código QR y resumen PDF antes de acudir a taquilla.

### Avance Actual (Entrega 5 — Módulo IV: Checklist Interactivo, Pre-carga Validada, QR y PDF)

Se incorpora el flujo completo de pre-validación ciudadana y verificación oficial en taquilla:
- **Pre-carga de documentos con triple validación (`backend/app/services/upload_validator.py`):**
  - Verifica extensión admitida (`PDF`, `JPG`, `PNG`), límite estricto de tamaño (`5 MB`) y **firma binaria real (*magic bytes*: `%PDF-`, `FFD8FF`, `89504E47`)** para rechazar archivos renombrados o corruptos.
  - Almacena con identificador `UUID` y calcula huella **`SHA-256`**.
- **Comprobante oficial con QR y resumen PDF (`backend/app/services/receipt_generator.py`):**
  - Emite código único (`TRM-2026-XXXXXX`) respaldado con **firma criptográfica `HMAC-SHA256`**.
  - Genera código **QR con corrección de errores alta (`ERROR_CORRECT_H`)** y blasón tricolor institucional incrustado en el centro.
  - Construye dinámicamente el **PDF oficial descargable (`ReportLab`)** con cintillo tricolor, código QR, ruta de atención en taquilla y estatus de cada recaudo.
- **Checklist interactivo y Verificador Taquilla (`PrevalidationChecklist.jsx`, `ReceiptVerifierView.jsx`):**
  - Barra de progreso en tiempo real, marcado de recaudos listos, carga de archivos y pestaña **Verificar QR** para auditar comprobantes desde taquilla.
- **Calidad verificada:** 13 pruebas automatizadas pasando (`pytest`) y compilación de producción Vite sin errores.

## Alcance

| Módulo | Estado | Detalle |
|---|---|---|
| **Base de Datos y Seeds** | ✅ Integrado | 7 entidades relacionales versionadas y 5 trámites reales (4 entes). |
| **I. Buscador y Catálogo Unificado** | ✅ Integrado | Búsqueda multicriterio, ventanillas institucionales y ficha estandarizada. |
| **II. Motor Condicional ("Mi Caso Exacto")** | ✅ Integrado | Cuestionario dinámico con filtrado validado en servidor. |
| **III. Interoperabilidad y Cero Duplicidad** | ✅ Integrado | Microservicio REST, perfil ciudadano con foto carnet y exoneración automática de copias. |
| **IV. Checklist, Pre-carga, QR y PDF** | ✅ Integrado | Validación *magic bytes* + `SHA-256`, comprobante `HMAC`, verificador QR y PDF descargable. |
| **V. Backoffice Institucional** | ⏳ Próxima entrega | Panel autenticado JWT (`RBAC`) con versionado inmutable y rediseño final. |

## Requerimientos del sistema

- **Opción recomendada (Contenedores):** `Docker` >= 24.0 y `Docker Compose` v2.
- **Opción de desarrollo local directo:**
  - `Python` >= 3.12 (con `venv` y `pip`)
  - `Node.js` >= 20 y `npm` >= 9
  - `PostgreSQL` 16 *(o `SQLite` 3 en desarrollo local vía `DATABASE_URL`)*

## Paso a paso de instalación / despliegue

### 1. Despliegue con Docker Compose
```bash
cp .env.example .env
docker compose up --build
```

### 2. Ejecución local y pruebas

```bash
# 1. Servicio Mock de Interoperabilidad (:8001)
cd interop
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --reload --port 8001

# 2. Backend Principal (:8000)
cd ../backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# Ejecutar suite completa (13 tests)
.venv/bin/pytest -v

# 3. Frontend React + Vite (:5173)
cd ../frontend
npm install
npm run dev
```

### Endpoints principales incorporados
- `POST /api/v1/procedures/{slug}/requirements/{requirement_id}/upload` — Pre-carga validada de documentos.
- `POST /api/v1/procedures/{slug}/prevalidate` — Emisión de comprobante QR firmado (`HMAC-SHA256`).
- `GET /api/v1/receipts/{receipt_code}` — Verificación en taquilla del comprobante.
- `GET /api/v1/receipts/{receipt_code}/pdf` — Descarga del resumen oficial en PDF.
