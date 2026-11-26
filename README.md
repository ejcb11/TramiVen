# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** es una aplicación web diseñada como **fuente única y dinámica de requisitos para trámites públicos**. Centraliza fichas técnicas estandarizadas, evalúa cuestionarios condicionales (*"Mi Caso Exacto"*) para eliminar la ambigüedad en los recaudos solicitados e integra una arquitectura de **interoperabilidad estatal** para evitar la duplicidad documental antes de acudir a taquilla.

### Arquitectura Modular Inicial (Entrega 1)

El repositorio se estructura en servicios desacoplados y de jerarquía corta para facilitar el mantenimiento, las pruebas y el despliegue en contenedores:

- `backend/` — API REST principal en **Python + FastAPI + SQLAlchemy** (configuración centralizada por variables de entorno y soporte para **PostgreSQL 16**).
- `interop/` — Microservicio REST independiente que simula el bus de interoperabilidad entre organismos del Estado.
- `frontend/` — Cliente web *mobile-first* construido con **React 18 + Vite 6 + Tailwind CSS v4**.
- `docs/ARCHITECTURE.md` — Diagrama Entidad-Relación (DER) del modelo de datos versionado y diagrama de secuencia del flujo de interoperabilidad.

## Alcance

El prototipo contempla la integración progresiva de cinco módulos esenciales:
1. **Buscador Inteligente y Catálogo Unificado** con fichas técnicas estandarizadas por institución.
2. **Motor de Reglas Condicionales ("Mi Caso Exacto")** basado en 2 a 4 preguntas dinámicas por trámite.
3. **Módulo de Interoperabilidad y Cero Duplicidad** vía API REST simulada por identificador ciudadano.
4. **Checklist Interactivo y Comprobante de Pre-validación** con pre-carga validada de archivos, código QR y resumen descargable en PDF.
5. **Panel Básico de Administración Institucional (Backoffice)** autenticado con `JWT` y versionado auditable de requisitos.

## Requerimientos del sistema

- **Opción recomendada (Contenedores):** `Docker` >= 24.0 y `Docker Compose` v2.
- **Opción de desarrollo local directo:**
  - `Python` >= 3.12 (con `venv` y `pip`)
  - `Node.js` >= 20 y `npm` >= 9
  - `PostgreSQL` 16 *(o `SQLite` 3 para entorno rápido de desarrollo local mediante `DATABASE_URL`)*

## Paso a paso de instalación / despliegue

### 1. Despliegue con Docker Compose
```bash
cp .env.example .env
docker compose up --build
```

Servicios disponibles:
- **Portal Web (Frontend):** `http://localhost:5173`
- **API Principal (Swagger/OpenAPI):** `http://localhost:8000/docs`
- **API Mock de Interoperabilidad:** `http://localhost:8001/docs`
- **Base de Datos PostgreSQL:** `localhost:5432`

### 2. Ejecución en entorno local de desarrollo

```bash
# Servicio de Interoperabilidad (:8001)
cd interop
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --reload --port 8001

# Backend Principal (:8000)
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# Frontend React + Vite (:5173)
cd frontend
npm install
npm run dev
```
