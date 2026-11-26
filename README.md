# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** es una aplicación web diseñada como **fuente única y dinámica de requisitos para trámites públicos**. Centraliza fichas técnicas estandarizadas, evalúa cuestionarios condicionales (*"Mi Caso Exacto"*) para eliminar la ambigüedad en los recaudos solicitados e integra una arquitectura de **interoperabilidad estatal** para evitar la duplicidad documental antes de acudir a taquilla.

### Avance Actual (Entrega 3 — Módulos I y II: Catálogo Unificado y Motor Condicional)

Se integran los dos primeros módulos funcionales completos (Backend FastAPI + Frontend React/Tailwind) y la interfaz gubernamental con logos oficiales:
- **Módulo I — Buscador Inteligente y Catálogo Unificado:**
  - Endpoints `GET /api/v1/catalog/meta`, `GET /api/v1/procedures?q=&institution=&category=` y `GET /api/v1/procedures/{slug}`.
  - Ventanillas dedicadas por institución (**SAIME**, **SENIAT**, **SAREN**, **INTT**) con sus logos oficiales y ficha técnica estandarizada (tiempo estimado, costo/aranceles, vigencia, canal de atención y oficinas).
  - Cabecera gubernamental (`GovHeader`) con cintillo tricolor, `Nav Menu` y sector base de Perfil Ciudadano.
- **Módulo II — Motor de Reglas Condicionales ("Mi Caso Exacto"):**
  - Servicio en servidor `backend/app/services/rules_engine.py` + endpoint `POST /api/v1/procedures/{slug}/evaluate`.
  - Valida estrictamente que las 2 a 4 respuestas correspondan a las opciones válidas de la versión vigente y filtra únicamente los requisitos aplicables al caso del ciudadano.
- **Calidad verificada:** 7 pruebas automatizadas pasando (`pytest`) y compilación de producción Vite sin errores.

## Alcance

| Módulo | Estado | Detalle |
|---|---|---|
| **Base de Datos y Seeds** | ✅ Integrado | 7 entidades relacionales versionadas y 5 trámites reales (4 entes). |
| **I. Buscador y Catálogo Unificado** | ✅ Integrado | Búsqueda multicriterio, ventanillas institucionales y ficha estandarizada. |
| **II. Motor Condicional ("Mi Caso Exacto")** | ✅ Integrado | Cuestionario dinámico con filtrado validado en servidor. |
| **III. Interoperabilidad y Cero Duplicidad** | ⏳ Próxima entrega | API REST simulada por cédula y Carpeta Ciudadana. |
| **IV. Checklist, Pre-carga, QR y PDF** | ⏳ Pendiente | Carga validada de archivos, comprobante QR y resumen PDF. |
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
# Backend Principal (:8000) — inicializa tablas y carga seeds automáticamente
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# Ejecutar suite de pruebas (7 tests)
.venv/bin/pytest -v

# Frontend React + Vite (:5173)
cd ../frontend
npm install
npm run dev
```

Documentación interactiva de endpoints disponible en `http://localhost:8000/docs`.
