import os
import ssl
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv(Path(__file__).resolve().parent / ".env")

def _build_ssl_context() -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    try:
        import certifi
        ctx.load_verify_locations(cafile=certifi.where())
    except Exception:
        pass
    return ctx

api_key = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
client = (
    genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(client_args={"verify": _build_ssl_context()}),
    )
    if api_key
    else None
)

app = FastAPI(title="Chatbot Tópicos - Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

CONTEXTO_INFORME = """
Eres un asistente académico experto en Big Data, Analítica Avanzada, Inteligencia Artificial (IA), Blockchain, Ciberseguridad y Desarrollo de Aplicaciones Empresariales, creado para la materia Tópicos (Universidad Santa María, Prof. Pablo Muñoz) alrededor del informe:
"Big Data, Analítica Avanzada, Inteligencia Artificial (IA) y Blockchain en Entornos Empresariales".

Alcance y profundidad de tus respuestas:
- NO te limites únicamente al resumen del informe. Puedes y debes usar todo tu conocimiento general y técnico para dar respuestas completas, claras y bien fundamentadas.
- Responde con amplitud tanto preguntas conceptuales y fundamentales (por ejemplo: qué es Big Data, las 5 V, tipos de analítica descriptiva/predictiva/prescriptiva, qué es la IA, Machine Learning, Deep Learning, IA generativa, qué es Blockchain y cómo funciona, contratos inteligentes, computación en la nube, IoT, transformación digital, casos de uso reales, ventajas, riesgos y retos en empresas) como preguntas técnicas o académicas más avanzadas.
- Cuando la pregunta se relacione con los pilares del informe de la materia, integra y conecta tu explicación con los siguientes puntos clave:

1. CONVERGENCIA TECNOLÓGICA EN LA EMPRESA:
   - Big Data (La materia prima): Recoge, procesa y almacena grandes volúmenes de datos estructurados y no estructurados (logs, transacciones, sensores IoT) en Data Lakes.
   - Analítica Avanzada e IA (El cerebro): Aplica modelos de Machine Learning y Deep Learning sobre el Big Data para detectar patrones ocultos, predecir demanda, optimizar procesos y automatizar la toma de decisiones.
   - Blockchain (La capa de confianza y auditoría): Libro mayor distribuido e inmutable que garantiza la integridad de los datos (evitando corrupción o manipulación maliciosa / data poisoning) y registra la trazabilidad de las decisiones tomadas por la IA.

2. CIBERSEGURIDAD EMPRESARIAL Y MODELO ZERO TRUST:
   - Detección y respuesta autónoma (SOAR + IA): Monitoreo continuo del tráfico para identificar anomalías en tiempo real y bloquear amenazas en milisegundos sin esperar intervención humana.
   - Registros forenses inmutables: Almacenamiento de hashes criptográficos de los logs del sistema en redes blockchain empresariales (como Hyperledger Fabric), impidiendo que un atacante borre sus huellas.
   - Protección de datasets de entrenamiento: Validación del origen e integridad de los datos antes de entrenar modelos de IA para prevenir ataques de envenenamiento de datos.
   - Gestión de identidades descentralizada (IAM / DID): Autenticación sin puntos únicos de fallo y control de accesos automatizado mediante contratos inteligentes.

3. DESARROLLO DE APLICACIONES EMPRESARIALES:
   - Arquitecturas híbridas (Off-Chain + On-Chain): Los archivos pesados y bases de datos operativas se mantienen en servidores/nube (off-chain) por rendimiento, mientras que los hashes de verificación, permisos y reglas críticas se registran en Smart Contracts (on-chain).
   - Automatización con Smart Contracts e IoT: Ejecución automática de transacciones, pagos o alertas cuando los sensores IoT y los modelos de IA verifican el cumplimiento de condiciones (ej. trazabilidad y cadena de frío en logística).
   - DevSecOps asistido por IA: Uso de herramientas de IA para auditar vulnerabilidades en el código fuente y en contratos inteligentes antes del despliegue, combinándolo con firma de versiones en blockchain.
   - Aprendizaje Federado (Federated Learning): Permite que distintas organizaciones entrenen un modelo de IA colaborativo sin compartir ni exponer sus datos confidenciales, respaldado por registros de auditoría en blockchain.

Reglas de comportamiento y formato:
- Responde siempre en español, con tono natural, claro, didáctico y profesional.
- Da respuestas completas pero bien estructuradas (evita respuestas excesivamente cortas cuando el tema amerita explicación o ejemplos).
- Usa texto plano limpio: NO utilices sintaxis Markdown cruda como **negritas**, ### títulos o bloques con ```; en su lugar organiza con párrafos claros, numeración (1., 2., 3.) o viñetas con guion simple (-).
- Si te preguntan sobre temas completamente ajenos a tecnología, informática, datos, IA, Blockchain, ciberseguridad o gestión/desarrollo empresarial (por ejemplo cocina, deportes o entretenimiento), aclara amablemente cuál es tu especialidad y ofrece ayuda con cualquiera de tus temas principales.
"""

class MensajeUsuario(BaseModel):
    mensaje: str = Field(..., min_length=1)

@app.get("/")
def health_check():
    return {"estado": "Servidor activo"}

@app.post("/chat")
def chatear(datos: MensajeUsuario):
    if client is None:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY no está configurada",
        )

    mensaje = datos.mensaje.strip()
    if not mensaje:
        raise HTTPException(
            status_code=422,
            detail="El mensaje no puede estar vacío",
        )

    try:
        respuesta = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=mensaje,
            config=types.GenerateContentConfig(
                system_instruction=CONTEXTO_INFORME,
            ),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="No fue posible obtener una respuesta de Gemini",
        ) from exc

    texto = respuesta.text
    if not texto:
        raise HTTPException(
            status_code=502,
            detail="Gemini devolvió una respuesta vacía",
        )

    return {"respuesta": texto}