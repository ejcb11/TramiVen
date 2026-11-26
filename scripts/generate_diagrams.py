#!/usr/bin/env python3
"""
Generador de diagramas vectoriales SVG de alta definición para la documentación oficial.
- DER (Diagrama Entidad-Relación) del modelo de datos.
- Diagrama de Flujo y Arquitectura de la API de Interoperabilidad (Cero Papel / Cero Duplicidad).
"""

import os

DOCS_DIR = "/home/participante/Documentos/gestor-tramites-publicos/docs/diagrams"
os.makedirs(DOCS_DIR, exist_ok=True)

# -------------------------------------------------------------
# 1. DIAGRAMA ENTIDAD-RELACIÓN (DER)
# -------------------------------------------------------------
def build_der_svg():
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 920" width="100%" height="100%" style="background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <defs>
    <linearGradient id="headerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1e3a8a" />
      <stop offset="50%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <linearGradient id="cardHeaderBlue" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#334155" />
    </linearGradient>
    <filter id="cardShadow" x="-5%" y="-5%" width="110%" height="115%" filterUnits="userSpaceOnUse">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#000000" flood-opacity="0.45" />
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
    </marker>
    <marker id="arrowGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
    </marker>
    <marker id="circleStart" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6">
      <circle cx="5" cy="5" r="3" fill="#94a3b8" />
    </marker>
  </defs>

  <!-- Banner Superior -->
  <rect x="30" y="25" width="1220" height="65" rx="8" fill="url(#headerGrad)" />
  <text x="55" y="65" font-size="22" font-weight="700" fill="#ffffff" letter-spacing="0.5">DIAGRAMA ENTIDAD - RELACIÓN (DER) | MODELO DE DATOS</text>
  <text x="890" y="65" font-size="14" font-weight="500" fill="#e0f2fe">Plataforma Nacional de Trámites Públicos</text>

  <!-- Leyenda de Convenciones -->
  <g transform="translate(40, 105)">
    <rect x="0" y="0" width="1200" height="35" rx="6" fill="#1e293b" stroke="#334155" stroke-width="1" />
    <text x="20" y="22" font-size="13" font-weight="600" fill="#94a3b8">CONVENCIONES:</text>
    
    <rect x="140" y="9" width="30" height="18" rx="4" fill="#dc2626" />
    <text x="147" y="22" font-size="11" font-weight="700" fill="#ffffff">PK</text>
    <text x="178" y="22" font-size="12" fill="#cbd5e1">Clave Primaria</text>

    <rect x="290" y="9" width="30" height="18" rx="4" fill="#2563eb" />
    <text x="297" y="22" font-size="11" font-weight="700" fill="#ffffff">FK</text>
    <text x="328" y="22" font-size="12" fill="#cbd5e1">Clave Foránea</text>

    <rect x="440" y="9" width="30" height="18" rx="4" fill="#059669" />
    <text x="447" y="22" font-size="11" font-weight="700" fill="#ffffff">UK</text>
    <text x="478" y="22" font-size="12" fill="#cbd5e1">Índice Único</text>

    <rect x="580" y="9" width="45" height="18" rx="4" fill="#7c3aed" />
    <text x="585" y="22" font-size="10" font-weight="700" fill="#ffffff">JSON</text>
    <text x="633" y="22" font-size="12" fill="#cbd5e1">Esquema Dinámico</text>

    <line x1="770" y1="18" x2="810" y2="18" stroke="#38bdf8" stroke-width="2" marker-end="url(#arrow)" />
    <text x="820" y="22" font-size="12" fill="#cbd5e1">Relación 1 a N / N a 1</text>
  </g>

  <!-- ================= TABLA: INSTITUTIONS ================= -->
  <g transform="translate(40, 160)" filter="url(#cardShadow)">
    <rect width="280" height="200" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />
    <rect width="280" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 280 38 L 280 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#38bdf8">INSTITUTIONS</text>
    <text x="180" y="25" font-size="11" fill="#94a3b8">(Entes Públicos)</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="190" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#059669" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">UK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">code</text>
      <text x="190" y="27" font-size="11" fill="#94a3b8">String(20)</text>

      <text x="35" y="53" font-size="12" fill="#f8fafc">name</text>
      <text x="190" y="53" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">logo_url</text>
      <text x="190" y="79" font-size="11" fill="#94a3b8">String(500)</text>

      <text x="35" y="105" font-size="12" fill="#f8fafc">website</text>
      <text x="190" y="105" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="131" font-size="12" fill="#f8fafc">created_at</text>
      <text x="190" y="131" font-size="11" fill="#94a3b8">DateTime</text>
    </g>
  </g>

  <!-- ================= TABLA: OFFICIAL_USERS ================= -->
  <g transform="translate(40, 400)" filter="url(#cardShadow)">
    <rect width="280" height="200" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="1.5" />
    <rect width="280" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 280 38 L 280 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#f1f5f9">OFFICIAL_USERS</text>
    <text x="195" y="25" font-size="11" fill="#94a3b8">(Backoffice)</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="190" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">institution_id</text>
      <text x="190" y="27" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="41" width="26" height="16" rx="3" fill="#059669" />
      <text x="5" y="53" font-size="10" font-weight="700" fill="#fff">UK</text>
      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">username</text>
      <text x="190" y="53" font-size="11" fill="#94a3b8">String(100)</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">password_hash</text>
      <text x="190" y="79" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="105" font-size="12" fill="#f8fafc">role</text>
      <text x="190" y="105" font-size="11" fill="#94a3b8">String(50)</text>

      <text x="35" y="131" font-size="12" fill="#f8fafc">is_active</text>
      <text x="190" y="131" font-size="11" fill="#94a3b8">Boolean</text>
    </g>
  </g>

  <!-- ================= TABLA: PREVALIDATION_RECEIPTS ================= -->
  <g transform="translate(40, 640)" filter="url(#cardShadow)">
    <rect width="280" height="230" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="1.5" />
    <rect width="280" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 280 38 L 280 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="13" font-weight="700" fill="#34d399">PREVALIDATION_RECEIPTS</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="190" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#059669" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">UK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">receipt_code</text>
      <text x="190" y="27" font-size="11" fill="#94a3b8">String(50)</text>

      <rect x="0" y="41" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="53" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">procedure_id</text>
      <text x="190" y="53" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="67" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="79" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="79" font-size="12" font-weight="600" fill="#f8fafc">version_id</text>
      <text x="190" y="79" font-size="11" fill="#94a3b8">Integer</text>

      <text x="35" y="105" font-size="12" fill="#f8fafc">citizen_doc_masked</text>
      <text x="190" y="105" font-size="11" fill="#94a3b8">String(30)</text>

      <rect x="0" y="119" width="30" height="16" rx="3" fill="#7c3aed" />
      <text x="4" y="131" font-size="9" font-weight="700" fill="#fff">JSON</text>
      <text x="35" y="131" font-size="12" fill="#f8fafc">summary_json</text>
      <text x="190" y="131" font-size="11" fill="#94a3b8">JSONB</text>

      <text x="35" y="157" font-size="12" fill="#f8fafc">created_at</text>
      <text x="190" y="157" font-size="11" fill="#94a3b8">DateTime</text>
    </g>
  </g>

  <!-- ================= TABLA: PROCEDURES ================= -->
  <g transform="translate(420, 160)" filter="url(#cardShadow)">
    <rect width="330" height="375" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />
    <rect width="330" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 330 38 L 330 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#38bdf8">PROCEDURES</text>
    <text x="190" y="25" font-size="11" fill="#94a3b8">(Catálogo Principal)</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="230" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">institution_id</text>
      <text x="230" y="27" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="41" width="26" height="16" rx="3" fill="#059669" />
      <text x="5" y="53" font-size="10" font-weight="700" fill="#fff">UK</text>
      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">slug</text>
      <text x="230" y="53" font-size="11" fill="#94a3b8">String(120)</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">title</text>
      <text x="230" y="79" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="105" font-size="12" fill="#f8fafc">category</text>
      <text x="230" y="105" font-size="11" fill="#94a3b8">String(100)</text>

      <text x="35" y="131" font-size="12" fill="#f8fafc">summary</text>
      <text x="230" y="131" font-size="11" fill="#94a3b8">Text</text>

      <text x="35" y="157" font-size="12" fill="#f8fafc">estimated_time</text>
      <text x="230" y="157" font-size="11" fill="#94a3b8">String(100)</text>

      <text x="35" y="183" font-size="12" fill="#f8fafc">cost_text</text>
      <text x="230" y="183" font-size="11" fill="#94a3b8">String(150)</text>

      <text x="35" y="209" font-size="12" fill="#f8fafc">validity_period</text>
      <text x="230" y="209" font-size="11" fill="#94a3b8">String(100)</text>

      <text x="35" y="235" font-size="12" fill="#f8fafc">attention_channel</text>
      <text x="230" y="235" font-size="11" fill="#94a3b8">String(100)</text>

      <text x="35" y="261" font-size="12" fill="#f8fafc">offices_info</text>
      <text x="230" y="261" font-size="11" fill="#94a3b8">Text</text>

      <text x="35" y="287" font-size="12" fill="#f8fafc">is_active</text>
      <text x="230" y="287" font-size="11" fill="#94a3b8">Boolean</text>

      <text x="35" y="313" font-size="12" fill="#f8fafc">created_at</text>
      <text x="230" y="313" font-size="11" fill="#94a3b8">DateTime</text>
    </g>
  </g>

  <!-- ================= TABLA: PROCEDURE_VERSIONS ================= -->
  <g transform="translate(420, 580)" filter="url(#cardShadow)">
    <rect width="330" height="250" rx="8" fill="#1e293b" stroke="#a855f7" stroke-width="2" />
    <rect width="330" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 330 38 L 330 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#c084fc">PROCEDURE_VERSIONS</text>
    <text x="230" y="25" font-size="11" fill="#94a3b8">(Versionado)</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="230" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">procedure_id</text>
      <text x="230" y="27" font-size="11" fill="#94a3b8">Integer</text>

      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">version_number</text>
      <text x="230" y="53" font-size="11" fill="#94a3b8">Integer (v1, v2...)</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">change_notes</text>
      <text x="230" y="79" font-size="11" fill="#94a3b8">Text</text>

      <rect x="0" y="93" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="105" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="105" font-size="12" font-weight="600" fill="#f8fafc">updated_by</text>
      <text x="230" y="105" font-size="11" fill="#94a3b8">Integer (User)</text>

      <text x="35" y="131" font-size="12" fill="#f8fafc">is_current</text>
      <text x="230" y="131" font-size="11" fill="#94a3b8">Boolean</text>

      <text x="35" y="157" font-size="12" fill="#f8fafc">effective_date</text>
      <text x="230" y="157" font-size="11" fill="#94a3b8">DateTime</text>

      <text x="35" y="183" font-size="12" fill="#f8fafc">created_at</text>
      <text x="230" y="183" font-size="11" fill="#94a3b8">DateTime</text>
    </g>
  </g>

  <!-- ================= TABLA: CONDITIONAL_QUESTIONS ================= -->
  <g transform="translate(850, 160)" filter="url(#cardShadow)">
    <rect width="390" height="270" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2" />
    <rect width="390" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 390 38 L 390 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#fbbf24">CONDITIONAL_QUESTIONS</text>
    <text x="250" y="25" font-size="11" fill="#94a3b8">(Reglas "Mi Caso Exacto")</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="270" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">version_id</text>
      <text x="270" y="27" font-size="11" fill="#94a3b8">Integer</text>

      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">question_key</text>
      <text x="270" y="53" font-size="11" fill="#94a3b8">String(50) [ej: 'es_menor']</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">prompt</text>
      <text x="270" y="79" font-size="11" fill="#94a3b8">Text (Pregunta)</text>

      <rect x="0" y="93" width="30" height="16" rx="3" fill="#7c3aed" />
      <text x="4" y="105" font-size="9" font-weight="700" fill="#fff">JSON</text>
      <text x="35" y="105" font-size="12" fill="#f8fafc">options_json</text>
      <text x="270" y="105" font-size="11" fill="#94a3b8">JSONB ([{val, label}])</text>

      <text x="35" y="131" font-size="12" fill="#f8fafc">help_text</text>
      <text x="270" y="131" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="157" font-size="12" fill="#f8fafc">display_order</text>
      <text x="270" y="157" font-size="11" fill="#94a3b8">Integer</text>

      <text x="35" y="183" font-size="12" fill="#f8fafc">is_required</text>
      <text x="270" y="183" font-size="11" fill="#94a3b8">Boolean</text>
    </g>
  </g>

  <!-- ================= TABLA: REQUIREMENTS ================= -->
  <g transform="translate(850, 480)" filter="url(#cardShadow)">
    <rect width="390" height="350" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="2" />
    <rect width="390" height="38" rx="8" fill="url(#cardHeaderBlue)" />
    <path d="M 0 30 L 0 38 L 390 38 L 390 30 Z" fill="#334155" />
    <text x="16" y="25" font-size="14" font-weight="700" fill="#34d399">REQUIREMENTS</text>
    <text x="240" y="25" font-size="11" fill="#94a3b8">(Recaudos y Condicionales)</text>

    <g transform="translate(16, 56)">
      <rect x="0" y="-11" width="26" height="16" rx="3" fill="#dc2626" />
      <text x="5" y="1" font-size="10" font-weight="700" fill="#fff">PK</text>
      <text x="35" y="1" font-size="12" font-weight="600" fill="#f8fafc">id</text>
      <text x="270" y="1" font-size="11" fill="#94a3b8">Integer</text>

      <rect x="0" y="15" width="26" height="16" rx="3" fill="#2563eb" />
      <text x="5" y="27" font-size="10" font-weight="700" fill="#fff">FK</text>
      <text x="35" y="27" font-size="12" font-weight="600" fill="#f8fafc">version_id</text>
      <text x="270" y="27" font-size="11" fill="#94a3b8">Integer</text>

      <text x="35" y="53" font-size="12" font-weight="600" fill="#f8fafc">name</text>
      <text x="270" y="53" font-size="11" fill="#94a3b8">String(255)</text>

      <text x="35" y="79" font-size="12" fill="#f8fafc">description</text>
      <text x="270" y="79" font-size="11" fill="#94a3b8">Text</text>

      <text x="35" y="105" font-size="12" font-weight="600" fill="#38bdf8">interop_doc_code</text>
      <text x="270" y="105" font-size="11" fill="#38bdf8">String(50) [Cero Papel]</text>

      <text x="35" y="131" font-size="12" font-weight="600" fill="#fbbf24">condition_key</text>
      <text x="270" y="131" font-size="11" fill="#fbbf24">String(50) [evalúa regla]</text>

      <text x="35" y="157" font-size="12" font-weight="600" fill="#fbbf24">condition_value</text>
      <text x="270" y="157" font-size="11" fill="#fbbf24">String(100) [ej: 'true']</text>

      <text x="35" y="183" font-size="12" fill="#f8fafc">is_mandatory</text>
      <text x="270" y="183" font-size="11" fill="#94a3b8">Boolean</text>

      <text x="35" y="209" font-size="12" fill="#f8fafc">allowed_formats</text>
      <text x="270" y="209" font-size="11" fill="#94a3b8">String(50) [pdf,png...]</text>

      <text x="35" y="235" font-size="12" fill="#f8fafc">max_size_mb</text>
      <text x="270" y="235" font-size="11" fill="#94a3b8">Integer (5MB)</text>

      <text x="35" y="261" font-size="12" fill="#f8fafc">display_order</text>
      <text x="270" y="261" font-size="11" fill="#94a3b8">Integer</text>
    </g>
  </g>

  <!-- ================= LÍNEAS DE RELACIÓN ================= -->
  <!-- INSTITUTIONS -> PROCEDURES -->
  <path d="M 320 220 L 420 220" fill="none" stroke="#38bdf8" stroke-width="2.5" marker-start="url(#circleStart)" marker-end="url(#arrow)" />
  <rect x="345" y="206" width="50" height="18" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="1" />
  <text x="352" y="219" font-size="11" font-weight="700" fill="#38bdf8">1 : N</text>

  <!-- INSTITUTIONS -> OFFICIAL_USERS -->
  <path d="M 180 360 L 180 400" fill="none" stroke="#94a3b8" stroke-width="2" marker-start="url(#circleStart)" marker-end="url(#arrow)" />
  <rect x="155" y="370" width="50" height="18" rx="4" fill="#0f172a" stroke="#94a3b8" stroke-width="1" />
  <text x="162" y="383" font-size="11" font-weight="700" fill="#94a3b8">1 : N</text>

  <!-- PROCEDURES -> PROCEDURE_VERSIONS -->
  <path d="M 585 535 L 585 580" fill="none" stroke="#a855f7" stroke-width="2.5" marker-start="url(#circleStart)" marker-end="url(#arrow)" />
  <rect x="560" y="546" width="50" height="18" rx="4" fill="#0f172a" stroke="#a855f7" stroke-width="1" />
  <text x="567" y="559" font-size="11" font-weight="700" fill="#c084fc">1 : N</text>

  <!-- PROCEDURES -> PREVALIDATION_RECEIPTS -->
  <path d="M 420 480 L 370 480 L 370 700 L 320 700" fill="none" stroke="#34d399" stroke-width="2" marker-start="url(#circleStart)" marker-end="url(#arrowGreen)" />
  <rect x="345" y="560" width="50" height="18" rx="4" fill="#0f172a" stroke="#34d399" stroke-width="1" />
  <text x="352" y="573" font-size="11" font-weight="700" fill="#34d399">1 : N</text>

  <!-- PROCEDURE_VERSIONS -> CONDITIONAL_QUESTIONS -->
  <path d="M 750 630 L 800 630 L 800 290 L 850 290" fill="none" stroke="#fbbf24" stroke-width="2.5" marker-start="url(#circleStart)" marker-end="url(#arrow)" />
  <rect x="775" y="390" width="50" height="18" rx="4" fill="#0f172a" stroke="#fbbf24" stroke-width="1" />
  <text x="782" y="403" font-size="11" font-weight="700" fill="#fbbf24">1 : N</text>

  <!-- PROCEDURE_VERSIONS -> REQUIREMENTS -->
  <path d="M 750 690 L 850 690" fill="none" stroke="#34d399" stroke-width="2.5" marker-start="url(#circleStart)" marker-end="url(#arrowGreen)" />
  <rect x="775" y="678" width="50" height="18" rx="4" fill="#0f172a" stroke="#34d399" stroke-width="1" />
  <text x="782" y="691" font-size="11" font-weight="700" fill="#34d399">1 : N</text>

  <!-- REQUIREMENTS -> CONDITIONAL_QUESTIONS (depende de regla) -->
  <path d="M 1045 480 L 1045 430" fill="none" stroke="#e2e8f0" stroke-width="1.8" stroke-dasharray="5,5" marker-end="url(#arrow)" />
  <rect x="990" y="445" width="110" height="18" rx="4" fill="#0f172a" stroke="#e2e8f0" stroke-width="1" />
  <text x="996" y="458" font-size="10" font-weight="600" fill="#e2e8f0">condition_key eval</text>
</svg>"""
    return svg


# -------------------------------------------------------------
# 2. DIAGRAMA DE FLUJO DE INTEROPERABILIDAD
# -------------------------------------------------------------
def build_flow_svg():
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 880" width="100%" height="100%" style="background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <defs>
    <linearGradient id="flowHeaderGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="50%" stop-color="#4f46e5" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <filter id="fShadow" x="-5%" y="-5%" width="110%" height="115%">
      <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000000" flood-opacity="0.4" />
    </filter>
    <marker id="fArrowBlue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
    </marker>
    <marker id="fArrowGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
    </marker>
    <marker id="fArrowPurple" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="#c084fc" />
    </marker>
  </defs>

  <!-- Banner Superior -->
  <rect x="30" y="25" width="1220" height="65" rx="8" fill="url(#flowHeaderGrad)" />
  <text x="55" y="65" font-size="22" font-weight="700" fill="#ffffff">FLUJO DE INTEROPERABILIDAD Y CERO DUPLICIDAD</text>
  <text x="910" y="65" font-size="14" font-weight="500" fill="#e0e7ff">Arquitectura de Integración Interinstitucional</text>

  <!-- CABECERAS DE CARRILES (SWIMLANES) -->
  <!-- 1. CIUDADANO / SPA -->
  <g transform="translate(60, 110)">
    <rect width="250" height="60" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />
    <circle cx="35" cy="30" r="18" fill="#0284c7" />
    <text x="27" y="36" font-size="18" fill="#fff">👤</text>
    <text x="65" y="28" font-size="14" font-weight="700" fill="#38bdf8">CIUDADANO</text>
    <text x="65" y="46" font-size="11" fill="#94a3b8">Frontend SPA (React/Vite)</text>
    <line x1="125" y1="60" x2="125" y2="730" stroke="#334155" stroke-width="2" stroke-dasharray="4,4" />
  </g>

  <!-- 2. FASTAPI BACKEND -->
  <g transform="translate(370, 110)">
    <rect width="250" height="60" rx="8" fill="#1e293b" stroke="#818cf8" stroke-width="2" />
    <circle cx="35" cy="30" r="18" fill="#4f46e5" />
    <text x="27" y="36" font-size="18" fill="#fff">⚡</text>
    <text x="65" y="28" font-size="14" font-weight="700" fill="#818cf8">GESTOR CORE API</text>
    <text x="65" y="46" font-size="11" fill="#94a3b8">FastAPI Backend (:8000)</text>
    <line x1="125" y1="60" x2="125" y2="730" stroke="#334155" stroke-width="2" stroke-dasharray="4,4" />
  </g>

  <!-- 3. BASE DE DATOS -->
  <g transform="translate(680, 110)">
    <rect width="250" height="60" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2" />
    <circle cx="35" cy="30" r="18" fill="#d97706" />
    <text x="27" y="36" font-size="18" fill="#fff">🗄️</text>
    <text x="65" y="28" font-size="14" font-weight="700" fill="#fbbf24">POSTGRESQL DB</text>
    <text x="65" y="46" font-size="11" fill="#94a3b8">Catálogo, Versiones y Reglas</text>
    <line x1="125" y1="60" x2="125" y2="730" stroke="#334155" stroke-width="2" stroke-dasharray="4,4" />
  </g>

  <!-- 4. MICROSERVICIO INTEROP -->
  <g transform="translate(980, 110)">
    <rect width="250" height="60" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="2" />
    <circle cx="35" cy="30" r="18" fill="#059669" />
    <text x="27" y="36" font-size="18" fill="#fff">🏛️</text>
    <text x="65" y="28" font-size="14" font-weight="700" fill="#34d399">INTEROP MOCK API</text>
    <text x="65" y="46" font-size="11" fill="#94a3b8">SAIME, SENIAT, INTT (:8001)</text>
    <line x1="125" y1="60" x2="125" y2="730" stroke="#334155" stroke-width="2" stroke-dasharray="4,4" />
  </g>

  <!-- ================= PASOS DEL FLUJO ================= -->

  <!-- PASO 1: Selección y cuestionario -->
  <g transform="translate(0, 200)">
    <line x1="185" y1="0" x2="495" y2="0" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#fArrowBlue)" />
    <rect x="200" y="-32" width="280" height="26" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
    <text x="210" y="-15" font-size="11" font-weight="600" fill="#f8fafc">1. POST /procedures/{slug}/evaluate (Cédula + Respuestas)</text>
  </g>

  <!-- PASO 2: Consulta DB Versión Activa -->
  <g transform="translate(0, 260)">
    <line x1="495" y1="0" x2="805" y2="0" stroke="#fbbf24" stroke-width="2.5" marker-end="url(#fArrowBlue)" />
    <rect x="520" y="-32" width="260" height="26" rx="5" fill="#1e293b" stroke="#fbbf24" stroke-width="1" />
    <text x="530" y="-15" font-size="11" font-weight="600" fill="#fbbf24">2. SQL: Versión activa + Preguntas + Recaudos</text>
  </g>

  <!-- PASO 3: Retorno DB -->
  <g transform="translate(0, 310)">
    <line x1="805" y1="0" x2="495" y2="0" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4,4" marker-end="url(#fArrowBlue)" />
    <rect x="540" y="-30" width="220" height="24" rx="5" fill="#1e293b" />
    <text x="550" y="-14" font-size="11" fill="#cbd5e1">3. Recordsets: Rules &amp; Requirements</text>
  </g>

  <!-- CAJA PROCESAMIENTO MOTOR DE REGLAS -->
  <g transform="translate(415, 345)" filter="url(#fShadow)">
    <rect width="160" height="52" rx="6" fill="#312e81" stroke="#818cf8" stroke-width="1.5" />
    <text x="14" y="22" font-size="11" font-weight="700" fill="#c7d2fe">⚙️ MOTOR DE REGLAS</text>
    <text x="14" y="38" font-size="10" fill="#a5b4fc">Evalúa condición exacta</text>
  </g>

  <!-- PASO 4: Consulta a API Interoperabilidad -->
  <g transform="translate(0, 435)">
    <line x1="495" y1="0" x2="1105" y2="0" stroke="#34d399" stroke-width="2.5" marker-end="url(#fArrowGreen)" />
    <rect x="620" y="-32" width="360" height="26" rx="5" fill="#1e293b" stroke="#34d399" stroke-width="1" />
    <text x="630" y="-15" font-size="11" font-weight="600" fill="#34d399">4. GET /citizens/{doc_id}/verified-documents</text>
  </g>

  <!-- PASO 5: Retorno Interoperabilidad -->
  <g transform="translate(0, 495)">
    <line x1="1105" y1="0" x2="495" y2="0" stroke="#34d399" stroke-width="2" stroke-dasharray="4,4" marker-end="url(#fArrowGreen)" />
    <rect x="620" y="-30" width="360" height="24" rx="5" fill="#1e293b" />
    <text x="630" y="-14" font-size="11" fill="#a7f3d0">5. JSON: [SAIME_CEDULA, SENIAT_RIF, INTT_LIC] (Tokens)</text>
  </g>

  <!-- CAJA PROCESAMIENTO CERO DUPLICIDAD -->
  <g transform="translate(385, 530)" filter="url(#fShadow)">
    <rect width="220" height="56" rx="6" fill="#064e3b" stroke="#34d399" stroke-width="1.5" />
    <text x="12" y="22" font-size="11" font-weight="700" fill="#6ee7b7">🛡️ CRUCE CERO DUPLICIDAD</text>
    <text x="12" y="38" font-size="10" fill="#a7f3d0">interop_doc_code match? -> Exonerado</text>
  </g>

  <!-- PASO 6: Retorno al Ciudadano de Lista Clasificada -->
  <g transform="translate(0, 625)">
    <line x1="495" y1="0" x2="185" y2="0" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#fArrowBlue)" />
    <rect x="210" y="-32" width="260" height="26" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
    <text x="218" y="-15" font-size="11" font-weight="600" fill="#38bdf8">6. JSON: Requisitos Exonerados vs Pendientes</text>
  </g>

  <!-- PASO 7: Emisión de Comprobante con QR -->
  <g transform="translate(0, 700)">
    <line x1="185" y1="0" x2="495" y2="0" stroke="#c084fc" stroke-width="2" marker-end="url(#fArrowPurple)" />
    <rect x="215" y="-32" width="250" height="26" rx="5" fill="#1e293b" stroke="#c084fc" stroke-width="1" />
    <text x="225" y="-15" font-size="11" font-weight="600" fill="#c084fc">7. Genera Recibo QR + PDF con Escudo Oficial</text>
  </g>

  <!-- PIE DE PAGINA INFORMATIVO -->
  <g transform="translate(60, 775)">
    <rect width="1170" height="70" rx="8" fill="#1e293b" stroke="#334155" stroke-width="1" />
    <text x="20" y="26" font-size="12" font-weight="700" fill="#38bdf8">BENEFICIOS CLAVE DE ESTA ARQUITECTURA:</text>
    <text x="20" y="48" font-size="11" fill="#cbd5e1">✓ Cero Fotocopias: Los recaudos ya en poder del Estado se validan electrónicamente sin solicitarlos al usuario.</text>
    <text x="640" y="48" font-size="11" fill="#cbd5e1">✓ Cero Ambigüedad: El motor condicional elimina recaudos innecesarios (ej. no pide partida si es mayor de edad).</text>
  </g>
</svg>"""
    return svg

def main():
    der_path = os.path.join(DOCS_DIR, "der-modelo-datos.svg")
    flow_path = os.path.join(DOCS_DIR, "flujo-interoperabilidad.svg")
    
    with open(der_path, "w", encoding="utf-8") as f:
        f.write(build_der_svg())
    print(f"Generado: {der_path}")
    
    with open(flow_path, "w", encoding="utf-8") as f:
        f.write(build_flow_svg())
    print(f"Generado: {flow_path}")

if __name__ == "__main__":
    main()
