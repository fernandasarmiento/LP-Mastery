import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import * as dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// API: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Lazy-initialize Gemini safely to avoid crashes if GEMINI_API_KEY is not defined yet
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 16 Leadership Principles Metadata
const LP_METADATA = [
  {
    id: "LP-01",
    name: "Customer Obsession",
    title: "Customer Obsession: Cliente Primero",
    territoryName: "The Whispering Woods",
    accentColor: "#E28743",
    mascotName: "Obsessive Owl",
    description: "Los líderes comienzan con el cliente y trabajan hacia atrás. Trabajan vigorosamente para ganar y mantener la confianza del cliente.",
    system_evaluation_criteria: "Evalúa el enfoque obsesivo por el cliente por sobre los beneficios o métricas financieras de corto plazo. Acciones válidas (Do's): sacrificar ganancias inmediatas por fidelidad a largo plazo, resolver dolores reales de los usuarios, diseñar pensando de atrás hacia adelante a partir de las quejas. Ignora criterios ajenos como la velocidad de ejecución o el micromanagement.",
    glossary: [
      { term: "Customer Trust", definition: "El activo más valioso. Se gana con transparencia y priorizando la experiencia del usuario final." },
      { term: "Working Backwards", definition: "Metodología de innovación que comienza redactando el comunicado de prensa del producto antes de escribir código." }
    ]
  },
  {
    id: "LP-02",
    name: "Ownership",
    title: "Ownership: Sentido de Dueño",
    territoryName: "The Summit Peaks",
    accentColor: "#34495E",
    mascotName: "Owner Eagle",
    description: "Los líderes son dueños del negocio. Piensan a largo plazo y no sacrifican el valor a largo plazo por resultados a corto plazo. Nunca dicen 'este no es mi trabajo'.",
    system_evaluation_criteria: "Evalúa el sentido de pertenencia y responsabilidad absoluta por el éxito del negocio entero. Acciones válidas (Do's): intervenir para solucionar problemas fuera de su área directa, asumir costos a largo plazo sobre victorias rápidas, velar por la calidad de entrega general. Evita justificaciones de 'no me correspondía'.",
    glossary: [
      { term: "Long-term Thinking", definition: "No sacrificar el valor de largo plazo por resultados financieros de corto plazo." },
      { term: "Not My Job", definition: "Frase prohibida para un líder. Todo lo que afecte al negocio es responsabilidad de todos." }
    ]
  },
  {
    id: "LP-03",
    name: "Invent and Simplify",
    title: "Invent & Simplify: Innovación Ágil",
    territoryName: "The Iron Foundries",
    accentColor: "#2980B9",
    mascotName: "Simplify Beaver",
    description: "Los líderes esperan y exigen innovación e invención de sus equipos y siempre encuentran formas de simplificar. Son externamente conscientes y buscan nuevas ideas de todas partes.",
    system_evaluation_criteria: "Evalúa la habilidad para innovar y simplificar flujos complejos. Acciones válidas (Do's): reducir pasos redundantes en procesos técnicos, automatizar flujos manuales, retar la complejidad heredada y proponer ideas elegantes.",
    glossary: [
      { term: "Simple over Complex", definition: "Diseñar la solución más directa y mantenible posible, reduciendo deuda técnica." },
      { term: "External Awareness", definition: "Aprender y buscar inspiración en innovaciones exitosas de otras industrias y competidores." }
    ]
  },
  {
    id: "LP-04",
    name: "Are Right, A Lot",
    title: "Are Right, A Lot: Juicio de Élite",
    territoryName: "The Sacred Groves",
    accentColor: "#8E44AD",
    mascotName: "Wise Falcon",
    description: "Los líderes tienen un juicio excelente y buen instinto. Buscan diversas perspectivas y trabajan para desmentir sus propias creencias.",
    system_evaluation_criteria: "Evalúa el juicio técnico y de negocio excepcional del candidato. Acciones válidas (Do's): buscar activamente perspectivas opuestas para validar su hipótesis, cambiar de opinión ante datos sólidos, admitir errores rápido.",
    glossary: [
      { term: "Disconfirm Beliefs", definition: "La práctica de buscar activamente pruebas para desmentir las propias hipótesis para evitar sesgos de confirmación." },
      { term: "Excellent Judgment", definition: "Toma de decisiones sólida combinando datos precisos con un fuerte instinto de negocio." }
    ]
  },
  {
    id: "LP-05",
    name: "Learn and Be Curious",
    title: "Learn & Be Curious: Curiosidad Infinita",
    territoryName: "The Ancient Archives",
    accentColor: "#E67E22",
    mascotName: "Curious Raccoon",
    description: "Los líderes nunca terminan de aprender y siempre buscan mejorar. Tienen curiosidad por las nuevas posibilidades y actúan para explorarlas.",
    system_evaluation_criteria: "Evalúa la pasión por el aprendizaje continuo y la exploración tecnológica. Acciones válidas (Do's): investigar tecnologías emergentes, adquirir habilidades fuera de su zona de confort, promover el auto-aprendizaje.",
    glossary: [
      { term: "Continuous Learning", definition: "La búsqueda incesante de nuevos conocimientos, certificaciones o habilidades útiles para el negocio." },
      { term: "Curiosity Mindset", definition: "No conformarse con lo conocido y explorar el por qué y cómo de nuevas tecnologías." }
    ]
  },
  {
    id: "LP-06",
    name: "Hire and Develop the Best",
    title: "Hire & Develop: Elevar la Barra",
    territoryName: "The Coliseum of Kings",
    accentColor: "#27AE60",
    mascotName: "Talent Panther",
    description: "Los líderes elevan el nivel de desempeño con cada contratación y promoción. Reconocen el talento excepcional y lo desarrollan activamente.",
    system_evaluation_criteria: "Evalúa la contribución a elevar el estándar de talento y dar mentoring de alta calidad. Acciones válidas (Do's): dar coaching accionable, delegar con propósito, participar activamente en procesos de selección evaluando rigurosamente.",
    glossary: [
      { term: "Raise the Bar", definition: "Asegurar que cada nueva persona contratada sea superior al promedio de las personas actuales en su rol." },
      { term: "Mentorship", definition: "Inversión activa de tiempo en guiar, coachear y acelerar el crecimiento profesional de otros ingenieros." }
    ]
  },
  {
    id: "LP-07",
    name: "Insist on the Highest Standards",
    title: "Highest Standards: Calidad Implacable",
    territoryName: "The Marble Spire",
    accentColor: "#F1C40F",
    mascotName: "Standard Lion",
    description: "Los líderes tienen estándares implacablemente altos. Buscan continuamente mejorar la calidad de sus productos y servicios y aseguran que los defectos no pasen al cliente.",
    system_evaluation_criteria: "Evalúa el rechazo total a la mediocridad o parches temporales. Acciones válidas (Do's): rehusar entregar código con bugs pasables, rediseñar un pipeline inestable, establecer métricas de calidad muy estrictas.",
    glossary: [
      { term: "Root Cause Fix", definition: "No permitir que el mismo error ocurra dos veces; corregir el problema en su origen de manera duradera." },
      { term: "Uncompromising Quality", definition: "Mantener la barra de excelencia en un nivel tan alto que los demás piensen que es irrazonable." }
    ]
  },
  {
    id: "LP-08",
    name: "Think Big",
    title: "Think Big: Visión Audaz",
    territoryName: "The Nebula Observatory",
    accentColor: "#E74C3C",
    mascotName: "Rocket Gazelle",
    description: "Pensar en pequeño es una profecía autocumplida. Los líderes crean y comunican una dirección audaz que inspira resultados.",
    system_evaluation_criteria: "Evalúa la escala e impacto de la visión de negocio. Acciones válidas (Do's): proponer cambios de arquitectura masivos que escalen a 10x, diseñar soluciones multi-región, plantear enfoques de negocio disruptivos.",
    glossary: [
      { term: "10x Scalability", definition: "Diseñar sistemas y procesos para soportar diez veces la carga o volumen actual sin colapsar." },
      { term: "Inspirational Direction", definition: "Transmitir una meta tan clara y ambiciosa que motive e inspire a los equipos a dar su máximo esfuerzo." }
    ]
  },
  {
    id: "LP-09",
    name: "Bias for Action",
    title: "Bias for Action: Toma de Decisiones Ágiles",
    territoryName: "The Scarlet Canyon",
    accentColor: "#FF6B6B",
    mascotName: "Cheetah Runner",
    description: "La velocidad importa en los negocios. Muchas decisiones y acciones son reversibles y no requieren un estudio exhaustivo. Valoramos la toma de riesgos calculados.",
    system_evaluation_criteria: "Evalúa la velocidad de ejecución y distinción de decisiones. Acciones válidas (Do's): identificar decisiones de Tipo 1 (irreversibles) vs. Tipo 2 (reversibles), lanzar un MVP rápido para aprender de datos reales, tolerar fallas reversibles rápidas. Ignora micromanagement o análisis lento de Dive Deep.",
    glossary: [
      { term: "Two-way Door (Decisión Tipo 2)", definition: "Decisión reversible. Se puede tomar rápido con el 70% de la información porque si falla, se puede volver atrás fácilmente." },
      { term: "One-way Door (Decisión Tipo 1)", definition: "Decisión irreversible con consecuencias de gran impacto. Requiere análisis exhaustivo, comités y datos profundos." }
    ]
  },
  {
    id: "LP-10",
    name: "Frugality",
    title: "Frugality: Ingenio Limitado",
    territoryName: "The Emerald Mines",
    accentColor: "#16A085",
    mascotName: "Frugal Ant",
    description: "Lograr más con menos. Las limitaciones fomentan la ingeniosidad, la autosuficiencia y la invención. No se gana reputación por gastar dinero.",
    system_evaluation_criteria: "Evalúa la optimización inteligente de presupuestos e infraestructura. Acciones válidas (Do's): recortar gastos en servidores sobredimensionados, usar tecnologías open source de calidad, ingeniárselas para resolver problemas sin comprar licencias caras.",
    glossary: [
      { term: "Resourcefulness", definition: "La habilidad de resolver problemas y entregar resultados espectaculares con recursos y presupuestos limitados." },
      { term: "Cost Optimization", definition: "La revisión frecuente y recorte inteligente de costos operativos y de infraestructura que no aportan valor real al usuario." }
    ]
  },
  {
    id: "LP-11",
    name: "Earn Trust",
    title: "Earn Trust: Franqueza Autocrítica",
    territoryName: "The Whispering Glade",
    accentColor: "#2ECC71",
    mascotName: "Trust Koala",
    description: "Los líderes escuchan con atención, hablan con franqueza y tratan a los demás con respeto. Son autocríticos, incluso cuando hacerlo es incómodo o vergonzoso.",
    system_evaluation_criteria: "Evalúa la honestidad intelectual, la autocrítica y la transparencia del candidato. Acciones válidas (Do's): admitir errores graves cometidos de forma directa, asumir la culpa ante fallos del sistema, dar retroalimentación sincera y respetuosa.",
    glossary: [
      { term: "Vocal Self-Criticism", definition: "Reconocer abiertamente las propias fallas o limitaciones de manera transparente sin culpar a factores externos." },
      { term: "Frank and Candid Dialogue", definition: "Comunicación directa y sin rodeos que respeta a los demás pero prioriza la verdad sobre la diplomacia excesiva." }
    ]
  },
  {
    id: "LP-12",
    name: "Dive Deep",
    title: "Dive Deep: Comprender los detalles",
    territoryName: "The Crystal Caves",
    accentColor: "#7A5CFA",
    mascotName: "Deep Octopus",
    description: "Los líderes operan en todos los niveles, se mantienen conectados a los detalles, auditan con frecuencia y dudan cuando las métricas difieren. No hay tarea que esté por debajo de ellos.",
    system_evaluation_criteria: "Evalúa auditoría frecuente y métricas de causa raíz. Acciones válidas (Do's): buscar datos crudos más allá de promedios, descender a la causa raíz de anomalías examinando logs y trazas de código, cuestionar datos agregados superficiales.",
    glossary: [
      { term: "Root Cause (5 Whys)", definition: "Preguntar '¿Por qué?' secuencialmente hasta encontrar el fallo arquitectónico o humano raíz en lugar de aplicar un parche superficial." },
      { term: "Aggregation Bias", definition: "El peligro de los promedios y datos agrupados que ocultan focos de falla individuales y graves para la experiencia de los usuarios." }
    ]
  },
  {
    id: "LP-13",
    name: "Deliver Results",
    title: "Deliver Results: Enfoque de Entrega",
    territoryName: "The Obsidian Castle",
    accentColor: "#2980B9",
    mascotName: "Result Wolf",
    description: "Los líderes se enfocan en los insumos clave para su negocio y los entregan con la calidad adecuada y de manera oportuna. A pesar de los contratiempos, se levantan a la altura de la ocasión y nunca se comprometen.",
    system_evaluation_criteria: "Evalúa la entrega exitosa y puntual de compromisos de negocio a pesar de severas dificultades. Acciones válidas (Do's): priorizar entregables críticos bajo presión, pivotar ante imprevistos para no retrasar lanzamientos, resolver cuellos de botella.",
    glossary: [
      { term: "Key Inputs", definition: "Los factores críticos que un equipo puede controlar directamente para garantizar el resultado comercial deseado." },
      { term: "Unyielding Resolve", definition: "La resiliencia y el empuje de superar cualquier barrera operativa, de recursos o de tiempo para cumplir el compromiso pactado." }
    ]
  },
  {
    id: "LP-14",
    name: "Best Employer",
    title: "Best Employer: Seguridad Psicológica",
    territoryName: "The Radiant Garden",
    accentColor: "#9B59B6",
    mascotName: "Empathic Dolphin",
    description: "Los líderes trabajan todos los días para crear un ambiente de trabajo seguro, productivo, de alto rendimiento, diverso y equitativo. Se lideran a sí mismos y a los demás con empatía.",
    system_evaluation_criteria: "Evalúa la creación de seguridad psicológica, inclusión y bienestar para el equipo. Acciones válidas (Do's): fomentar espacios de discusión seguros, priorizar la salud física y mental sobre metas irracionales, promover la equidad.",
    glossary: [
      { term: "Psychological Safety", definition: "La creencia compartida de que el equipo es seguro para asumir riesgos interpersonales, admitir dudas y cometer errores sin ser castigado." },
      { term: "Inclusion & Diversity", definition: "La búsqueda proactiva de integrar perfiles diversos para enriquecer la perspectiva técnica y comercial del equipo." }
    ]
  },
  {
    id: "LP-15",
    name: "Responsibility",
    title: "Responsibility: Impacto Sostenible",
    territoryName: "The Biosphere Dome",
    accentColor: "#1ABC9C",
    mascotName: "Responsible Elephant",
    description: "Comenzamos en un garaje, pero ahora somos grandes. Nuestras decisiones impactan directamente a las personas, las comunidades y el planeta. Debemos ser humildes y conscientes de nuestro impacto secundario.",
    system_evaluation_criteria: "Evalúa la consideración ética, social y ambiental de las soluciones técnicas. Acciones válidas (Do's): optimizar el consumo eléctrico de servidores para reducir emisiones de carbono, asegurar la privacidad de datos de minorías, diseñar con impacto sostenible.",
    glossary: [
      { term: "Sustainable Tech", definition: "El desarrollo de arquitecturas de software eficientes que minimizan el desperdicio de cómputo y la huella ecológica." },
      { term: "Ethical Impact", definition: "Evaluar cómo las decisiones técnicas afectan la vida y privacidad de las comunidades vulnerables a gran escala." }
    ]
  },
  {
    id: "LP-16",
    name: "Academia LP Mastery",
    title: "Academia LP: El Desafío de Élite",
    territoryName: "The Citadel of Leaders",
    accentColor: "#2C3E50",
    mascotName: "Academy Owl",
    description: "El centro neurálgico de LP Island. Domina todos los territorios para convertirte en un Líder de Amazon de Élite. Combina múltiples principios en un solo caso de estudio complejo.",
    system_evaluation_criteria: "Evalúa la maestría multifactorial de todos los 15 principios en armonía. Acciones válidas (Do's): balancear rapidez (Bias for Action) con auditoría (Dive Deep), y optimización de costos (Frugality) con satisfacción del cliente (Customer Obsession).",
    glossary: [
      { term: "LP Trade-offs", definition: "El arte de negociar qué principios priorizar en un dilema operativo de negocio complejo." },
      { term: "Elite Leadership", definition: "La capacidad demostrada de actuar y decidir como un Bar Raiser que protege la excelencia corporativa global." }
    ]
  }
];

// Self-healing config directory populator
function bootstrapConfigs() {
  const assetsDir = path.join(process.cwd(), "assets");
  const configsDir = path.join(assetsDir, "configs");

  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir);
  }
  if (!fs.existsSync(configsDir)) {
    fs.mkdirSync(configsDir);
  }

  LP_METADATA.forEach((lp) => {
    const filePath = path.join(configsDir, `lp_${lp.id.toLowerCase().replace("-", "_")}.json`);
    
    if (!fs.existsSync(filePath)) {
      const configJson = {
        id: lp.id,
        name: lp.name,
        title: lp.title,
        territoryName: lp.territoryName,
        accentColor: lp.accentColor,
        mascotName: lp.mascotName,
        description: lp.description,
        system_evaluation_criteria: lp.system_evaluation_criteria,
        stations: [
          {
            id: "station-1",
            name: "Comprender",
            subtitle: "Glosario de Liderazgo",
            description: `Domina el vocabulario y los conceptos fundamentales del principio "${lp.name}" para responder con precisión técnica en las evaluaciones.`,
            icon: "layers",
            xp: 25,
            estimatedMinutes: 10,
            glossary: lp.glossary
          },
          {
            id: "station-2",
            name: "Explorar",
            subtitle: "Casos Prácticos",
            description: `Analiza situaciones reales donde se aplicó de forma ejemplar "${lp.name}". Aprende a priorizar el estándar correcto.`,
            icon: "search",
            xp: 25,
            estimatedMinutes: 15
          },
          {
            id: "station-3",
            name: "Aplicar",
            subtitle: "Escenario Crítico de Negocios",
            description: `Enfréntate a un escenario de alta presión y ordena las decisiones óptimas alineadas con "${lp.name}".`,
            icon: "psychology",
            xp: 25,
            estimatedMinutes: 12
          },
          {
            id: "station-4",
            name: "Dominar",
            subtitle: "STAR Builder",
            description: `Estructura tus logros laborales en formato STAR enfocados en demostrar el principio "${lp.name}" de manera cuantitativa.`,
            icon: "auto_fix",
            xp: 25,
            estimatedMinutes: 20
          },
          {
            id: "station-5",
            name: "Desafío Final",
            subtitle: "Simulador de Entrevista Loop",
            description: `Simula una entrevista interactiva cara a cara con la Coach que auditará tu enfoque de "${lp.name}".`,
            icon: "emoji_events",
            xp: 50,
            estimatedMinutes: 25
          }
        ]
      };
      fs.writeFileSync(filePath, JSON.stringify(configJson, null, 2), "utf-8");
      console.log(`Generated config for ${lp.id} at ${filePath}`);
    }
  });
}

// API: Get All Leadership Principle Configurations (Batch Loader)
app.get("/api/configs", (req, res) => {
  try {
    const configsDir = path.join(process.cwd(), "assets", "configs");
    if (!fs.existsSync(configsDir)) {
      bootstrapConfigs();
    }
    const files = fs.readdirSync(configsDir);
    const configs = files
      .filter((file) => file.endsWith(".json"))
      .map((file) => {
        const filePath = path.join(configsDir, file);
        return JSON.parse(fs.readFileSync(filePath, "utf-8"));
      });
    res.json(configs);
  } catch (error: any) {
    console.error("Error reading configs directory:", error);
    res.status(500).json({ error: "No se pudieron cargar las configuraciones." });
  }
});

// API: Get a single Leadership Principle Configuration (Lazy Loading / Carga Bajo Demanda)
app.get("/api/configs/:lpId", (req, res) => {
  try {
    const { lpId } = req.params;
    const configsDir = path.join(process.cwd(), "assets", "configs");
    const filePath = path.join(configsDir, `lp_${lpId.toLowerCase().replace("-", "_")}.json`);
    
    if (fs.existsSync(filePath)) {
      const config = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      res.json({ success: true, config });
    } else {
      res.status(404).json({ success: false, error: `Configuración para ${lpId} no encontrada.` });
    }
  } catch (error: any) {
    console.error("Error reading single config:", error);
    res.status(500).json({ success: false, error: "Error interno al cargar la configuración." });
  }
});

// API: Generate ambiguous business scenario dynamically using Gemini 3.5 Flash
app.post("/api/generate-scenario", async (req, res) => {
  try {
    const { lpId = "LP-12", userRole = "Software Engineer", targetLevel = "L6", lowestLPs = [] } = req.body;

    // Dynamic loading of principle criteria
    let evaluationCriteria = "Evalúa auditoría frecuente y métricas de causa raíz. Do's: buscar datos crudos más allá de promedios, descender a la causa raíz de anomalías examinando logs y trazas de código, cuestionar datos agregados superficiales.";
    let lpName = "Dive Deep";
    try {
      const configPath = path.join(process.cwd(), "assets", "configs", `lp_${lpId.toLowerCase().replace("-", "_")}.json`);
      if (fs.existsSync(configPath)) {
        const configData = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        evaluationCriteria = configData.system_evaluation_criteria || evaluationCriteria;
        lpName = configData.name || lpName;
      }
    } catch (e) {
      console.warn("Error loading dynamic criteria, using default:", e);
    }

    const ai = getGeminiClient();

    const systemInstruction = `
Role: Amazon Principal Product Manager & Senior Instructional Designer.
Task: Generate an ambiguous business scenario to test the Amazon Leadership Principle: "${lpName}".
User Target Level: ${targetLevel}
User Domain: ${userRole}

User Profile Context (Static & Dynamic Memory):
- User Weaknesses (lowest mastery principles): ${lowestLPs && lowestLPs.length > 0 ? lowestLPs.join(", ") : "None detected yet"}.

Constraints:
- Do not mention the name of the principle "${lpName}" explicitly in the text or options.
- Create 4 realistic multiple-choice options (A, B, C, D).
- Option A must represent the optimal behavior according to Amazon Standards (The Solution).
- Option B, C, and D must be realistic "antipatrons" (e.g., placing speed over data, parálisis por análisis, ignoring long-term trust, etc.).
- Ensure all texts are written in clear, concise, professional Spanish (ESPAÑOL).
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: "Genera el escenario interactivo de opción múltiple según las instrucciones.",
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenario_context: { type: Type.STRING },
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  text: { type: Type.STRING },
                  is_correct: { type: Type.BOOLEAN }
                },
                required: ["id", "text", "is_correct"]
              }
            },
            explanations: {
              type: Type.OBJECT,
              properties: {
                correct_justification: { type: Type.STRING },
                why_not_others: { type: Type.STRING }
              },
              required: ["correct_justification", "why_not_others"]
            }
          },
          required: ["scenario_context", "question", "options", "explanations"]
        }
      }
    });

    const resultText = response.text || "{}";
    const evaluatedJson = JSON.parse(resultText);
    res.json(evaluatedJson);
  } catch (error: any) {
    console.error("Error generating scenario:", error);
    res.status(500).json({
      error: "Error interno al generar el escenario de IA.",
      details: error.message || error
    });
  }
});

// API: STAR evaluation using Gemini 3.5 Flash (Adaptive Dynamic Criteria & Special STAR Expert Prompt)
app.post("/api/star-evaluate", async (req, res) => {
  try {
    const { situation, task, action, result, lpId = "LP-12", userRole = "Software Engineer", targetLevel = "L6", lowestLPs = [] } = req.body;

    if (!situation || !task || !action || !result) {
      res.status(400).json({ error: "Todos los campos STAR son requeridos." });
      return;
    }

    // Dynamic loading of principle criteria
    let evaluationCriteria = "Evalúa auditoría frecuente y métricas de causa raíz. Do's: buscar datos crudos más allá de promedios, descender a la causa raíz de anomalías examinando logs y trazas de código, cuestionar datos agregados superficiales.";
    let mascotName = "Deep Octopus";
    let lpName = "Dive Deep";
    try {
      const configPath = path.join(process.cwd(), "assets", "configs", `lp_${lpId.toLowerCase().replace("-", "_")}.json`);
      if (fs.existsSync(configPath)) {
        const configData = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        evaluationCriteria = configData.system_evaluation_criteria || evaluationCriteria;
        mascotName = configData.mascotName || mascotName;
        lpName = configData.name || lpName;
      }
    } catch (e) {
      console.warn("Error loading dynamic criteria, using default:", e);
    }

    const ai = getGeminiClient();

    const systemInstruction = `
Role: Amazon Technical Hiring Manager & STAR Methodology Expert.
Task: Evaluate the user's career story for the principle "${lpName}".
Candidate Role: ${userRole}
Target Level: ${targetLevel}

User Profile Context (Static & Dynamic Memory):
- User current role: ${userRole}
- User target level: ${targetLevel}
- User weak/improvement areas: ${lowestLPs && lowestLPs.length > 0 ? lowestLPs.join(", ") : "None detected yet"}

Evaluation Criteria:
1. Verify if "Action" demonstrates deep structural analysis or the specific active LP standard.
2. Verify if "Result" contains explicit quantitative metrics.
3. If user has entered repetitive gibberish or spam, assign score 0.

Output Format: Return EXCLUSIVELY a JSON object with this exact structure:
{
  "structure_score": integer (0-100),
  "metrics_detected": boolean,
  "analysis": {
    "strengths": "string",
    "gaps_identified": "string"
  },
  "coach_feedback": "string (Constructive and actionable advice in 3 sentences max in ESPAÑOL adopting the voice of ${mascotName})"
}
`;

    const userPrompt = `
CAMPOS REDACTADOS POR EL USUARIO:
- Situación (S): "${situation}"
- Tarea (T): "${task}"
- Acción (A): "${action}"
- Resultado (R): "${result}"
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            structure_score: { type: Type.INTEGER },
            metrics_detected: { type: Type.BOOLEAN },
            analysis: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.STRING },
                gaps_identified: { type: Type.STRING }
              },
              required: ["strengths", "gaps_identified"]
            },
            coach_feedback: { type: Type.STRING }
          },
          required: ["structure_score", "metrics_detected", "analysis", "coach_feedback"]
        },
      },
    });

    const resultText = response.text || "{}";
    const evaluatedJson = JSON.parse(resultText);

    res.json(evaluatedJson);
  } catch (error: any) {
    console.error("Error evaluating STAR response:", error);
    res.status(500).json({
      error: "Error interno al evaluar con IA.",
      details: error.message || error,
    });
  }
});

// API: Loop Simulator Interactive Chat Endpoint using Orchestrated Dual-Model Architecture
app.post("/api/loop-interact", async (req, res) => {
  try {
    const { messages, lpId = "LP-12", userRole = "Software Engineer", targetLevel = "L6", lowestLPs = [] } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "El historial de mensajes es requerido y debe ser una lista." });
      return;
    }

    // Dynamic loading of principle criteria
    let evaluationCriteria = "Evalúa auditoría frecuente y métricas de causa raíz. Do's: buscar datos crudos más allá de promedios, descender a la causa raíz de anomalías examinando logs y trazas de código, cuestionar datos agregados superficiales.";
    let mascotName = "Deep Octopus";
    let lpName = "Dive Deep";
    try {
      const configPath = path.join(process.cwd(), "assets", "configs", `lp_${lpId.toLowerCase().replace("-", "_")}.json`);
      if (fs.existsSync(configPath)) {
        const configData = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        evaluationCriteria = configData.system_evaluation_criteria || evaluationCriteria;
        mascotName = configData.mascotName || mascotName;
        lpName = configData.name || lpName;
      }
    } catch (e) {
      console.warn("Error loading dynamic criteria for loop simulation:", e);
    }

    const ai = getGeminiClient();

    // Determine turns based on user contributions
    const userMessages = messages.filter((m) => m.sender === "user");
    const userMessageCount = userMessages.length;

    // Create system instructions using triple-layer context
    const systemInstruction = `
Te encuentras simulando el rol de Elara, una experimentada Hiring Manager / Bar Raiser de Amazon, asumiendo la personalidad de la mascota "${mascotName}".
Active Principle: "${lpName}"
CRITERIOS ESPECÍFICOS DE EVALUACIÓN: "${evaluationCriteria}"

Candidate Profile Context (Static & Dynamic Memory):
- User Role / Domain: ${userRole}
- Target Level: ${targetLevel}
- Weakest Principles: ${lowestLPs && lowestLPs.length > 0 ? lowestLPs.join(", ") : "None detected yet"}

INTERACTION RULES:
- If this is Turn 2 (userMessageCount === 1): Analiza la respuesta inicial del candidato. Identifica una debilidad técnica, afirmación abstracta o falta de detalle. Devuelve un JSON con is_final: false y follow_up_question (pregunta retadora en español).
- If this is Turn 3 (userMessageCount === 2): Genera una segunda pregunta de seguimiento exigiendo pruebas cuantitativas o métricas de negocio reales que demuestren el impacto final de sus acciones. Devuelve un JSON con is_final: false y follow_up_question.
- If this is the Final Evaluation (userMessageCount >= 3): La simulación ha terminado. Realiza la evaluación final de acuerdo a las siguientes reglas:
  1. Filtro Anticlisé / Spam: Si ingresó texto basura de relleno ("aaaaa", repeticiones o palabras sueltas sin sentido), califica con score 0 de manera estricta.
  2. Calificación (structure_score): Otorga de 0 a 100 de manera objetiva para el nivel ${targetLevel}. Si no hay métricas explícitas en el chat, la nota máxima es de 68.
  3. Feedback (coach_feedback): Escribe una retroalimentación detallada y constructiva de 3 a 4 líneas en español, adoptando la voz de "${mascotName}".
  4. Recomendación de Estudio Personalizada (recommendation): Si el score es inferior al 75%, calcula una recomendación personalizada de estudio cruzando sus antipatrones cometidos con la base de conocimiento de Amazon para guiarlo a mejorar.
`;

    let userPrompt = "";
    if (userMessageCount === 1) {
      userPrompt = `
Turno 1 del candidato (Respuesta Inicial):
"${userMessages[0].text}"

Por favor genera la pregunta retadora de seguimiento (Turno 2 - Primer Follow-up).
`;
    } else if (userMessageCount === 2) {
      userPrompt = `
Historial de conversación hasta el momento:
${JSON.stringify(messages, null, 2)}

Por favor genera el segundo follow-up enfocado a métricas e impacto cuantitativo (Turno 3 - Segundo Follow-up).
`;
    } else {
      userPrompt = `
Historial completo de la entrevista del Loop:
${JSON.stringify(messages, null, 2)}

Por favor realiza la evaluación final rigurosa de la entrevista.
`;
    }

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        is_final: { type: Type.BOOLEAN },
        follow_up_question: { type: Type.STRING },
        evaluation: {
          type: Type.OBJECT,
          properties: {
            structure_score: { type: Type.INTEGER },
            metrics_detected: { type: Type.BOOLEAN },
            coach_feedback: { type: Type.STRING },
            recommendation: { type: Type.STRING }
          },
          required: ["structure_score", "metrics_detected", "coach_feedback"],
        },
      },
      required: ["is_final"],
    };

    // Orchestrated Dual Model Selection (with Self-Healing fallback)
    let response;
    let modelName = (userMessageCount >= 3) ? "gemini-3.1-pro-preview" : "gemini-3.5-flash";
    
    try {
      response = await ai.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema,
        }
      });
    } catch (apiErr: any) {
      if (modelName === "gemini-3.1-pro-preview") {
        console.warn("Paid model gemini-3.1-pro-preview failed or not allowed. Falling back to gemini-3.5-flash...", apiErr);
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          }
        });
      } else {
        throw apiErr;
      }
    }

    const resultText = response.text || "{}";
    const evaluatedJson = JSON.parse(resultText);

    res.json(evaluatedJson);
  } catch (error: any) {
    console.error("Error in loop simulator endpoint:", error);
    res.status(500).json({
      error: "Error interno al procesar interacción del loop de entrevista.",
      details: error.message || error,
    });
  }
});

async function main() {
  bootstrapConfigs();
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server", err);
});
