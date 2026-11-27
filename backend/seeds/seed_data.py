import bcrypt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine
from seeds.queue_seed import seed_queue_data
from app.models import (
    ConditionalQuestion,
    Institution,
    OfficialUser,
    Procedure,
    ProcedureVersion,
    Requirement,
)


def hash_password(plain_password: str) -> str:
    """Genera un hash bcrypt seguro para contraseñas de funcionarios."""
    return bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


INSTITUTIONS_SEED = [
    {
        "code": "SAIME",
        "name": "Servicio Administrativo de Identificación, Migración y Extranjería",
        "logo_url": "/logos/saime.jpg",
        "website": "https://www.saime.gob.ve",
    },
    {
        "code": "SENIAT",
        "name": "Servicio Nacional Integrado de Administración Aduanera y Tributaria",
        "logo_url": "/logos/seniat.svg",
        "website": "https://declaraciones.seniat.gob.ve",
    },
    {
        "code": "SAREN",
        "name": "Servicio Autónomo de Registros y Notarías",
        "logo_url": "/logos/saren.jpg",
        "website": "https://www.saren.gob.ve",
    },
    {
        "code": "INTT",
        "name": "Instituto Nacional de Transporte Terrestre",
        "logo_url": "/logos/intt.png",
        "website": "https://www.intt.gob.ve",
    },
]


PROCEDURES_SEED = [
    {
        "institution_code": "SAIME",
        "slug": "saime-cedula-identidad",
        "title": "Cédula de Identidad (Primera vez o Renovación)",
        "category": "Identidad",
        "summary": "Emisión o renovación del documento nacional de identidad para ciudadanos venezolanos.",
        "estimated_time": "1 a 5 días hábiles tras la cita",
        "cost_text": "Gratuito (cédula ordinaria)",
        "validity_period": "10 años",
        "attention_channel": "Mixto (Cita en línea + Captura presencial)",
        "offices_info": "Oficinas regionales SAIME habilitadas por cita en portal oficial.",
        "questions": [
            {
                "question_key": "request_type",
                "prompt": "¿Cuál es el motivo de tu solicitud?",
                "options": [
                    {"value": "primera_vez", "label": "Primera vez"},
                    {"value": "renovacion", "label": "Renovación / Vencimiento / Extravío"},
                ],
            },
            {
                "question_key": "age_group",
                "prompt": "¿El solicitante es mayor o menor de 18 años?",
                "options": [
                    {"value": "mayor", "label": "Mayor de edad (18+ años)"},
                    {"value": "menor", "label": "Menor de edad (9 a 17 años)"},
                ],
            },
            {
                "question_key": "nationality_origin",
                "prompt": "¿Cuál es la condición de nacionalidad?",
                "options": [
                    {"value": "nacimiento", "label": "Venezolano por nacimiento"},
                    {"value": "naturalizado", "label": "Naturalizado / Gaceta Oficial"},
                ],
            },
        ],
        "requirements": [
            {
                "name": "Planilla de cita programada SAIME",
                "description": "Comprobante impreso o digital de la cita asignada en el portal.",
                "interop_doc_code": None,
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Partida de nacimiento certificada",
                "description": "Acta de nacimiento emitida por el Registro Civil.",
                "interop_doc_code": "REG_CIVIL_ACTA_NAC",
                "condition_key": "request_type",
                "condition_value": "primera_vez",
            },
            {
                "name": "Copia de cédula anterior o denuncia de extravío",
                "description": "Documento vencido, deteriorado o reporte de pérdida.",
                "interop_doc_code": "SAIME_CEDULA_PREVIA",
                "condition_key": "request_type",
                "condition_value": "renovacion",
            },
            {
                "name": "Presencia y autorización del representante legal",
                "description": "Padre, madre o tutor legal con cédula vigente acompañando al menor.",
                "interop_doc_code": None,
                "condition_key": "age_group",
                "condition_value": "menor",
            },
            {
                "name": "Gaceta Oficial o certificado de naturalización",
                "description": "Documento que acredita la nacionalidad venezolana por naturalización.",
                "interop_doc_code": "SAIME_GACETA_NAT",
                "condition_key": "nationality_origin",
                "condition_value": "naturalizado",
            },
        ],
    },
    {
        "institution_code": "SAIME",
        "slug": "saime-pasaporte-ordinario",
        "title": "Pasaporte Ordinario",
        "category": "Identidad",
        "summary": "Solicitud de libreta de pasaporte ordinario o prórroga para viajes internacionales.",
        "estimated_time": "15 a 30 días hábiles",
        "cost_text": "Arancel consular equivalente en bolívares (Tasa BCV)",
        "validity_period": "10 años (adultos) / 5 años (menores)",
        "attention_channel": "Mixto (Pago en línea + Captura biométrica presencial)",
        "offices_info": "Sedes SAIME con módulo de pasaportes y oficinas consulares.",
        "questions": [
            {
                "question_key": "passport_mode",
                "prompt": "¿Qué modalidad de pasaporte necesitas?",
                "options": [
                    {"value": "nuevo", "label": "Libreta nueva"},
                    {"value": "prorroga", "label": "Prórroga de libreta vigente"},
                ],
            },
            {
                "question_key": "age_group",
                "prompt": "¿Para quién es el pasaporte?",
                "options": [
                    {"value": "mayor", "label": "Adulto (18+ años)"},
                    {"value": "menor", "label": "Niño, niña o adolescente"},
                ],
            },
            {
                "question_key": "pickup_mode",
                "prompt": "¿Quién retirará el documento?",
                "options": [
                    {"value": "titular", "label": "El titular personalmente"},
                    {"value": "apoderado", "label": "Un tercero autorizado / apoderado"},
                ],
            },
        ],
        "requirements": [
            {
                "name": "Cédula de identidad laminada vigente",
                "description": "Identificación principal del ciudadano mayor de 9 años.",
                "interop_doc_code": "SAIME_CEDULA_VIGENTE",
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Comprobante de pago de arancel",
                "description": "Referencia bancaria aprobada en la pasarela del ente.",
                "interop_doc_code": None,
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Libreta de pasaporte anterior en buen estado",
                "description": "Requerida para estampar la prórroga o verificar vigencia previa.",
                "interop_doc_code": "SAIME_PASAPORTE_PREVIO",
                "condition_key": "passport_mode",
                "condition_value": "prorroga",
            },
            {
                "name": "Acta de nacimiento y autorización de ambos padres",
                "description": "Consentimiento notariado o presencia de ambos representantes.",
                "interop_doc_code": "REG_CIVIL_ACTA_NAC",
                "condition_key": "age_group",
                "condition_value": "menor",
            },
            {
                "name": "Poder notariado para retiro por tercero",
                "description": "Autorización formal autenticada ante notaría pública.",
                "interop_doc_code": None,
                "condition_key": "pickup_mode",
                "condition_value": "apoderado",
            },
        ],
    },
    {
        "institution_code": "SENIAT",
        "slug": "seniat-rif-persona-natural",
        "title": "Inscripción o Actualización de RIF (Persona Natural)",
        "category": "Tributario",
        "summary": "Obtención o renovación del Registro Único de Información Fiscal para personas naturales.",
        "estimated_time": "Inmediato en línea / 1 día hábil en taquilla",
        "cost_text": "Gratuito",
        "validity_period": "3 años",
        "attention_channel": "Mixto (Pre-inscripción en línea + Validación presencial)",
        "offices_info": "Gerencias Regionales de Tributos Internos y sectores SENIAT.",
        "questions": [
            {
                "question_key": "rif_action",
                "prompt": "¿Qué gestión deseas realizar con el RIF?",
                "options": [
                    {"value": "inscripcion", "label": "Inscripción por primera vez"},
                    {"value": "actualizacion", "label": "Actualización / Renovación"},
                ],
            },
            {
                "question_key": "activity_type",
                "prompt": "¿Cuál es tu situación económica principal?",
                "options": [
                    {"value": "dependiente", "label": "Empleado / Sin actividad mercantil"},
                    {"value": "independiente", "label": "Profesional independiente / Comerciante"},
                ],
            },
            {
                "question_key": "has_dependents",
                "prompt": "¿Declararás cargas familiares en el RIF?",
                "options": [
                    {"value": "no", "label": "No"},
                    {"value": "si", "label": "Sí (cónyuge, hijos o padres)"},
                ],
            },
        ],
        "requirements": [
            {
                "name": "Planilla de pre-inscripción / actualización SENIAT",
                "description": "Formulario emitido por el portal fiscal con código de solicitud.",
                "interop_doc_code": None,
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Cédula de identidad vigente",
                "description": "Documento de identidad del contribuyente.",
                "interop_doc_code": "SAIME_CEDULA_VIGENTE",
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Constancia de residencia o recibo de servicio",
                "description": "Documento que acredite el domicilio fiscal actual.",
                "interop_doc_code": None,
                "condition_key": "rif_action",
                "condition_value": "inscripcion",
            },
            {
                "name": "Registro de título profesional o firma personal",
                "description": "Soporte de actividad económica independiente o colegiación.",
                "interop_doc_code": "SAREN_TITULO_UNIV",
                "condition_key": "activity_type",
                "condition_value": "independiente",
            },
            {
                "name": "Actas civiles de cargas familiares",
                "description": "Partida de nacimiento de hijos o acta de matrimonio.",
                "interop_doc_code": "REG_CIVIL_ACTA_NAC",
                "condition_key": "has_dependents",
                "condition_value": "si",
            },
        ],
    },
    {
        "institution_code": "SAREN",
        "slug": "saren-registro-titulo-universitario",
        "title": "Protocolización de Título Universitario",
        "category": "Registros",
        "summary": "Registro público legal del título académico universitario para efectos civiles y laborales.",
        "estimated_time": "3 a 7 días hábiles",
        "cost_text": "Arancel registral según unidades tributarias vigentes",
        "validity_period": "Permanente",
        "attention_channel": "Mixto (Solicitud en línea + Otorgamiento en Registro Público)",
        "offices_info": "Oficinas de Registro Público de la jurisdicción de la universidad.",
        "questions": [
            {
                "question_key": "university_type",
                "prompt": "¿De qué tipo de universidad egresaste?",
                "options": [
                    {"value": "publica", "label": "Universidad pública nacional"},
                    {"value": "privada", "label": "Universidad privada"},
                ],
            },
            {
                "question_key": "presenter_type",
                "prompt": "¿Quién realiza la protocolización?",
                "options": [
                    {"value": "personal", "label": "El egresado personalmente"},
                    {"value": "apoderado", "label": "Apoderado legal"},
                ],
            },
            {
                "question_key": "degree_origin",
                "prompt": "¿El título fue emitido en Venezuela o revalidado?",
                "options": [
                    {"value": "nacional", "label": "Emitido en Venezuela"},
                    {"value": "revalidado", "label": "Título extranjero revalidado"},
                ],
            },
        ],
        "requirements": [
            {
                "name": "Título universitario original en pergamino",
                "description": "Documento original firmado por las autoridades rectorales.",
                "interop_doc_code": None,
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Cédula de identidad y RIF vigente",
                "description": "Identificación personal y registro fiscal del egresado.",
                "interop_doc_code": "SENIAT_RIF_VIGENTE",
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Certificación de firma de autoridades (MPPEU)",
                "description": "Validación ministerial previa requerida para egresados de entes privados.",
                "interop_doc_code": "MPPEU_CERT_TITULO",
                "condition_key": "university_type",
                "condition_value": "privada",
            },
            {
                "name": "Poder notariado especial para registro",
                "description": "Mandato expreso que faculta al apoderado a protocolizar el título.",
                "interop_doc_code": None,
                "condition_key": "presenter_type",
                "condition_value": "apoderado",
            },
            {
                "name": "Resolución de reválida o equivalencia",
                "description": "Gaceta o resolución emitida por la universidad nacional que revalida.",
                "interop_doc_code": None,
                "condition_key": "degree_origin",
                "condition_value": "revalidado",
            },
        ],
    },
    {
        "institution_code": "INTT",
        "slug": "intt-licencia-conducir",
        "title": "Licencia para Conducir (Emisión o Renovación)",
        "category": "Transporte",
        "summary": "Tramitación o renovación de licencia de conducir en sus distintos grados.",
        "estimated_time": "1 a 3 días hábiles (emisión digital)",
        "cost_text": "Arancel INTT en petros/bolívares según grado",
        "validity_period": "5 años (2 años para mayores de 60)",
        "attention_channel": "Mixto (En línea para renovación / Presencial para primera vez)",
        "offices_info": "Oficinas regionales INTT y operativos móviles autorizados.",
        "questions": [
            {
                "question_key": "license_action",
                "prompt": "¿Es primera vez o renovación?",
                "options": [
                    {"value": "primera_vez", "label": "Primera vez"},
                    {"value": "renovacion", "label": "Renovación"},
                ],
            },
            {
                "question_key": "license_grade",
                "prompt": "¿Qué grado de licencia solicitas?",
                "options": [
                    {"value": "particular", "label": "2° o 3° grado (Moto / Vehículo particular)"},
                    {"value": "profesional", "label": "4° o 5° grado (Transporte / Carga)"},
                ],
            },
            {
                "question_key": "senior_citizen",
                "prompt": "¿El solicitante tiene 60 años o más?",
                "options": [
                    {"value": "no", "label": "Menor de 60 años"},
                    {"value": "si", "label": "60 años o más"},
                ],
            },
        ],
        "requirements": [
            {
                "name": "Cédula de identidad laminada vigente",
                "description": "Documento de identidad del conductor.",
                "interop_doc_code": "SAIME_CEDULA_VIGENTE",
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Certificado médico vial vigente",
                "description": "Evaluación médica y oftalmológica registrada.",
                "interop_doc_code": "INTT_CERT_MEDICO_VIAL",
                "condition_key": None,
                "condition_value": None,
            },
            {
                "name": "Aprobación de examen teórico y práctico",
                "description": "Evaluación presencial en sede INTT.",
                "interop_doc_code": None,
                "condition_key": "license_action",
                "condition_value": "primera_vez",
            },
            {
                "name": "Licencia anterior digital o física",
                "description": "Referencia del grado previo emitido por el INTT.",
                "interop_doc_code": "INTT_LICENCIA_PREVIA",
                "condition_key": "license_action",
                "condition_value": "renovacion",
            },
            {
                "name": "Certificado psicosensométrico y antecedentes",
                "description": "Requisito adicional obligatorio para conductores profesionales 4°/5° grado.",
                "interop_doc_code": None,
                "condition_key": "license_grade",
                "condition_value": "profesional",
            },
            {
                "name": "Evaluación médica geriátrica especial",
                "description": "Aval específico para conductores de 60 años o más.",
                "interop_doc_code": None,
                "condition_key": "senior_citizen",
                "condition_value": "si",
            },
        ],
    },
]


def seed_database(db: Session) -> dict[str, int]:
    """Puebla de manera idempotente instituciones, funcionarios y 5 trámites reales."""
    institution_map: dict[str, Institution] = {}
    created_institutions = 0
    for inst_data in INSTITUTIONS_SEED:
        existing = db.scalar(select(Institution).where(Institution.code == inst_data["code"]))
        if existing is None:
            existing = Institution(**inst_data)
            db.add(existing)
            db.flush()
            created_institutions += 1
        else:
            existing.logo_url = inst_data["logo_url"]
            existing.website = inst_data["website"]
        institution_map[inst_data["code"]] = existing

    default_users = [
        ("admin_saime", "Coordinador SAIME", "saime2026", "official", "SAIME"),
        ("admin_seniat", "Coordinador SENIAT", "seniat2026", "official", "SENIAT"),
        ("superadmin", "Administrador General", "admin2026", "admin", None),
    ]
    created_users = 0
    for username, full_name, raw_pwd, role, inst_code in default_users:
        if db.scalar(select(OfficialUser).where(OfficialUser.username == username)) is None:
            db.add(
                OfficialUser(
                    username=username,
                    full_name=full_name,
                    password_hash=hash_password(raw_pwd),
                    role=role,
                    institution_id=institution_map[inst_code].id if inst_code else None,
                )
            )
            created_users += 1
    db.flush()

    created_procedures = 0
    for proc_data in PROCEDURES_SEED:
        if db.scalar(select(Procedure).where(Procedure.slug == proc_data["slug"])) is not None:
            continue

        institution = institution_map[proc_data["institution_code"]]
        procedure = Procedure(
            institution_id=institution.id,
            slug=proc_data["slug"],
            title=proc_data["title"],
            category=proc_data["category"],
            summary=proc_data["summary"],
            estimated_time=proc_data["estimated_time"],
            cost_text=proc_data["cost_text"],
            validity_period=proc_data["validity_period"],
            attention_channel=proc_data["attention_channel"],
            offices_info=proc_data["offices_info"],
        )
        db.add(procedure)
        db.flush()

        version = ProcedureVersion(
            procedure_id=procedure.id,
            version_number=1,
            change_notes="Carga inicial oficial del catálogo unificado",
            is_current=True,
        )
        db.add(version)
        db.flush()

        for order, q in enumerate(proc_data["questions"], start=1):
            db.add(
                ConditionalQuestion(
                    version_id=version.id,
                    question_key=q["question_key"],
                    prompt=q["prompt"],
                    options_json=q["options"],
                    display_order=order,
                )
            )

        for order, req in enumerate(proc_data["requirements"], start=1):
            db.add(
                Requirement(
                    version_id=version.id,
                    name=req["name"],
                    description=req["description"],
                    interop_doc_code=req["interop_doc_code"],
                    condition_key=req["condition_key"],
                    condition_value=req["condition_value"],
                    display_order=order,
                )
            )
        created_procedures += 1

    db.commit()
    queue_stats = seed_queue_data(db)
    return {
        "institutions_created": created_institutions,
        "users_created": created_users,
        "procedures_created": created_procedures,
        **queue_stats,
    }


def main() -> None:
    """Crea tablas si no existen y ejecuta la carga inicial de datos."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        stats = seed_database(db)
    print(f"Seed completado: {stats}")


if __name__ == "__main__":
    main()
