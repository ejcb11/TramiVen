# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** es una aplicación web diseñada como **fuente única y dinámica de requisitos para trámites públicos**. Centraliza fichas técnicas estandarizadas, evalúa cuestionarios condicionales (*"Mi Caso Exacto"*) para eliminar la ambigüedad en los recaudos solicitados e integra una arquitectura de **interoperabilidad estatal** para evitar la duplicidad documental antes de acudir a taquilla.

### Avance Actual (Entrega 4 — Módulo III: Interoperabilidad, Cero Duplicidad y Perfil Ciudadano)

Se integra el bus simulado de interoperabilidad entre organismos del Estado con enfoque de privacidad y seguridad:
- **Microservicio REST de Interoperabilidad (`interop/app.py`, `interop/data.py`):**
  - Expone `GET /api/v1/citizens` y `GET /api/v1/citizens/{citizen_id}/verified-documents`.
  - Normaliza formatos de cédula (`V-18.452.910`, `18452910`, `V18452910`), **enmascara el documento (`V-18***910`)** y asocia **foto carnet digital por cédula** (`/citizens/*.svg`).
  - Simula recaudos ya validados en **SAIME**, **SENIAT**, **SAREN**, **INTT**, **MPPEU** y **Registro Civil**.
- **Cliente HTTP resiliente y prevención de inyección (`backend/app/services/interop_client.py`):**
  - Sanitización estricta y codificación de segmentos contra *Path Traversal / SSRF*.
  - Consulta al servicio `:8001` vía `httpx` con conmutación automática a respaldo local si no se ha levantado el microservicio separado.
- **Cruce automático en `POST /api/v1/procedures/{slug}/evaluate` y `GET /api/v1/interop/citizens/{citizen_id}`:**
  - Clasifica los recaudos aplicables en **Validados por el Estado (exonerados de copia física)** vs. **Por consignar**, reduciendo la carga ciudadana.
- **Calidad verificada:** 11 pruebas automatizadas pasando (`pytest`) y compilación de producción Vite sin errores.

## Alcance

| Módulo | Estado | Detalle |
|---|---|---|
| **Base de Datos y Seeds** | ✅ Integrado | 7 entidades relacionales versionadas y 5 trámites reales (4 entes). |
| **I. Buscador y Catálogo Unificado** | ✅ Integrado | Búsqueda multicriterio, ventanillas institucionales y ficha estandarizada. |
| **II. Motor Condicional ("Mi Caso Exacto")** | ✅ Integrado | Cuestionario dinámico con filtrado validado en servidor. |
| **III. Interoperabilidad y Cero Duplicidad** | ✅ Integrado | Microservicio REST, perfil ciudadano con foto carnet y exoneración automática de copias. |
| **IV. Checklist, Pre-carga, QR y PDF** | ⏳ Próxima entrega | Carga validada (*magic bytes* + `SHA-256`), comprobante QR y resumen PDF. |
| **V. Backoffice Institucional** | ⏳ Pendiente | Panel autenticado JWT con versionado de requisitos. |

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

# Ejecutar suite completa (11 tests)
.venv/bin/pytest -v

# 3. Frontend React + Vite (:5173)
cd ../frontend
npm install
npm run dev
```

### Cédulas simuladas de prueba
- `V-18452910` (María Rodríguez) · `V-24891023` (Carlos Pérez) · `V-12304881` (Ana Gómez) · `V-29550114` (Luis Rivas)
