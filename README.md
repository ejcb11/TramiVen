# repositorio_tramites

**VEN·TRÁMITES — Gestor Digital de Trámites Públicos**

## Participantes

- Eduardo Contreras (`@ejcb2006`)

## Descripción del proyecto

**VEN·TRÁMITES** es una aplicación web diseñada como **fuente única y dinámica de requisitos para trámites públicos**. Centraliza fichas técnicas estandarizadas, evalúa cuestionarios condicionales (*"Mi Caso Exacto"*) para eliminar la ambigüedad en los recaudos solicitados e integra una arquitectura de **interoperabilidad estatal** para evitar la duplicidad documental antes de acudir a taquilla.

### Avance Actual (Entrega 2 — Modelo de Datos Relacional y Seeds)

Sobre la arquitectura base contenedorizada se integró la capa de persistencia en **SQLAlchemy 2.x** (compatible con **PostgreSQL 16** y **SQLite**):
- **7 entidades relacionales (`backend/app/models/entities.py`):** `Institution`, `OfficialUser` (con hash `bcrypt`), `Procedure`, `ProcedureVersion` (versionado histórico inmutable `v1`, `v2`...), `ConditionalQuestion`, `Requirement` (con soporte a condiciones y códigos de interoperabilidad) y `PrevalidationReceipt`.
- **Carga inicial idempotente (`backend/seeds/seed_data.py`):**
  - **4 organismos públicos:** `SAIME`, `SENIAT`, `SAREN` e `INTT`.
  - **5 trámites reales completos:** *Cédula de Identidad*, *Pasaporte Ordinario*, *Inscripción/Actualización de RIF*, *Protocolización de Título Universitario* y *Licencia para Conducir* (cada uno con 3 preguntas dinámicas y sus requisitos generales y condicionales).
  - **3 cuentas institucionales** para administración en Backoffice.
- **Pruebas automatizadas (`backend/tests/test_models_and_seeds.py`):** verificación de integridad e idempotencia con `pytest`.

## Alcance

El sistema abarca cinco módulos esenciales:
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
  - `PostgreSQL` 16 *(o `SQLite` 3 en desarrollo local vía `DATABASE_URL`)*

## Paso a paso de instalación / despliegue

### 1. Despliegue con Docker Compose
```bash
cp .env.example .env
docker compose up --build
```

### 2. Ejecución local y carga de datos (`Seeds`)

```bash
# Backend Principal y carga idempotente del catálogo (:8000)
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m seeds.seed_data
.venv/bin/uvicorn app.main:app --reload --port 8000

# Ejecución de pruebas automatizadas del modelo y seeds
.venv/bin/pytest -v

# Servicio Mock de Interoperabilidad (:8001)
cd ../interop
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --reload --port 8001

# Frontend React + Vite (:5173)
cd ../frontend
npm install
npm run dev
```
