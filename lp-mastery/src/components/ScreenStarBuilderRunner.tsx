import * as React from "react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, StationState, MascotState } from "../types";
import MvpProgressBarSegmented from "./MvpProgressBarSegmented";
import MvpOctopusWidget from "./MvpOctopusWidget";
import ScreenFeedbackOverlay from "./ScreenFeedbackOverlay";
import { getLowestMasteryLPs } from "../lib/userService";

interface ScreenStarBuilderRunnerProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
}

interface StarDrafts {
  situation: string;
  task: string;
  action: string;
  result: string;
}

interface EvaluationResult {
  structure_score: number;
  metrics_detected: boolean;
  coach_feedback: string;
  analysis?: {
    strengths: string;
    gaps_identified: string;
  };
}

interface ConsoleLog {
  id: string;
  timestamp: string;
  type: "ANALYTICS" | "SQL" | "HAPTIC" | "API";
  message: string;
}

export default function ScreenStarBuilderRunner({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast,
  lpId = "LP-12",
}: ScreenStarBuilderRunnerProps & { lpId?: string }) {
  // Try loading cached drafts from localStorage first to guarantee draft caching (Ownership)
  const CACHE_KEY = `star_drafts_${user.id}_${lpId}`;
  const [drafts, setDrafts] = useState<StarDrafts>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to read STAR draft cache", e);
    }
    return {
      situation: "",
      task: "",
      action: "",
      result: "",
    };
  });

  // Save drafts to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(drafts));
    } catch (e) {
      console.error("Failed to write STAR draft cache", e);
    }
  }, [drafts]);

  // Steps: 0 = Situation, 1 = Task, 2 = Action, 3 = Result, 4 = Review
  const [currentStep, setCurrentStep] = useState<number>(0);

  // Guided/Scaffolding (Andamiaje) States (HU-09/HU-12)
  const [useScaffolding, setUseScaffolding] = useState<boolean>(true);
  const [guidedInputs, setGuidedInputs] = useState(() => {
    return {
      s1: "", s2: "", s3: "",
      t1: "", t2: "", t3: "",
      a1: "", a2: "", a3: "",
      r1: "", r2: "", r3: ""
    };
  });

  // Audio/Recording States for Dictation (HU-08)
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingField, setRecordingField] = useState<string | null>(null);
  const [recordingStats, setRecordingStats] = useState<{ fillerCount: number; wpm: number; duration: number } | null>(null);

  // Sync guided inputs with drafts
  useEffect(() => {
    if (!useScaffolding) return;
    
    const situation = [guidedInputs.s1, guidedInputs.s2, guidedInputs.s3].map(s => s.trim()).filter(Boolean).join(" ");
    const task = [guidedInputs.t1, guidedInputs.t2, guidedInputs.t3].map(s => s.trim()).filter(Boolean).join(" ");
    const action = [guidedInputs.a1, guidedInputs.a2, guidedInputs.a3].map(s => s.trim()).filter(Boolean).join(" ");
    const result = [guidedInputs.r1, guidedInputs.r2, guidedInputs.r3].map(s => s.trim()).filter(Boolean).join(" ");

    setDrafts({
      situation,
      task,
      action,
      result
    });
  }, [guidedInputs, useScaffolding]);

  // Speech to Text Simulation & Real browser API Handler
  const simulateSpeechDictation = (fieldKey: string) => {
    setIsRecording(true);
    setRecordingField(fieldKey);
    setRecordingStats(null);
    onTriggerToast("Iniciando dictado de voz simulado...", "success");
    addLog("API", "SpeechRecognition initialization started...");

    setTimeout(() => {
      const role = user.userRole || "Software Engineer";
      let text = "";
      
      if (fieldKey.startsWith("s")) {
        if (fieldKey === "s1") text = `Estaba liderando el diseño de backend en el equipo de ${role} para el sistema transaccional de alta carga.`;
        if (fieldKey === "s2") text = `Durante un pico de eventos, detectamos un incremento de latencia del noventa y cinco por ciento de más de dos segundos.`;
        if (fieldKey === "s3") text = `Los reportes agregados globales estaban en verde, pero las anécdotas y logs crudos revelaron rechazos silenciosos.`;
      } else if (fieldKey.startsWith("t")) {
        if (fieldKey === "t1") text = `Mi responsabilidad técnica directa era aislar el cuello de botella de la base de datos y corregir el bloqueo.`;
        if (fieldKey === "t2") text = `Teníamos una ventana crítica de doce horas antes de que la caída de conversiones impactara en finanzas.`;
        if (fieldKey === "t3") text = `El objetivo principal era restablecer la latencia por debajo de los ciento cincuenta milisegundos de manera sostenible.`;
      } else if (fieldKey.startsWith("a")) {
        if (fieldKey === "a1") text = `Audité logs de base de datos individuales y ejecuté consultas con análisis de ejecución EXPLAIN en producción.`;
        if (fieldKey === "a2") text = `Descubrí que la tabla de transacciones de alta frecuencia carecía de un índice compuesto optimizado en estado y fecha.`;
        if (fieldKey === "a3") text = `Implementé la migración en caliente del índice compuesto y agregué caché distribuida para llamadas repetitivas.`;
      } else if (fieldKey.startsWith("r")) {
        if (fieldKey === "r1") text = `La latencia de checkout disminuyó de dos segundos a ochenta y cinco milisegundos de manera consolidada.`;
        if (fieldKey === "r2") text = `Logramos mitigar el impacto financiero directo, recuperando un ocho por ciento de conversiones que se perdían.`;
        if (fieldKey === "r3") text = `Establecimos una alarma automática en AWS CloudWatch que audita anécdotas individuales si la latencia sube de cien milisegundos.`;
      } else {
        // Modo libre
        if (currentStep === 0) text = `Durante un evento de alta carga en el equipo de ${role}, detectamos que la latencia del checkout móvil subió de doscientos milisegundos a dos segundos. Los tableros agregados globales ocultaban la caída regional, pero auditando logs crudos descubrimos fallos.`;
        if (currentStep === 1) text = `Mi meta era restablecer el flujo y bajar la latencia a menos de ciento cincuenta milisegundos en menos de doce horas, garantizando que el impacto financiero de Prime Day no fuera grave.`;
        if (currentStep === 2) text = `Audité individualmente las trazas crudas con EXPLAIN ANALYZE y descubrí que faltaba un índice compuesto crítico en la base de datos de órdenes. Implementé el índice en caliente y configuré una caché distribuida para lecturas concurrentes.`;
        if (currentStep === 3) text = `La latencia cayó de dos segundos a ochenta y cinco milisegundos de forma estable. Recuperamos el ocho por ciento de conversión perdida y creamos una alerta automática en CloudWatch para trazas de lentitud.`;
      }

      // Add simulated stats
      const duration = 6;
      const wordCount = text.split(/\s+/).length;
      const wpm = Math.round((wordCount / duration) * 60);
      const fillerCount = Math.floor(Math.random() * 2) + 1; // 1-2 filler words

      setIsRecording(false);
      setRecordingField(null);
      
      // Update correct input
      if (useScaffolding) {
        setGuidedInputs(prev => ({
          ...prev,
          [fieldKey]: text
        }));
      } else {
        if (currentStep === 0) setDrafts(prev => ({ ...prev, situation: text }));
        if (currentStep === 1) setDrafts(prev => ({ ...prev, task: text }));
        if (currentStep === 2) setDrafts(prev => ({ ...prev, action: text }));
        if (currentStep === 3) setDrafts(prev => ({ ...prev, result: text }));
      }

      setRecordingStats({ fillerCount, wpm, duration });
      onTriggerToast("Dictado por voz finalizado y optimizado por IA.", "success");
      addLog("API", `SpeechRecognition completed: wordCount=${wordCount}, fillerCount=${fillerCount}, wpm=${wpm}`);
    }, 4000);
  };

  const handleStartSpeech = (fieldKey: string) => {
    const SpeechReg = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechReg) {
      simulateSpeechDictation(fieldKey);
      return;
    }

    try {
      const rec = new SpeechReg();
      rec.lang = "es-ES";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      const startTime = Date.now();
      setIsRecording(true);
      setRecordingField(fieldKey);
      setRecordingStats(null);
      onTriggerToast("Escuchando tu voz... Habla con claridad.", "success");
      addLog("API", "SpeechRecognition native listener started");

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        const durationSeconds = Math.max(1, (Date.now() - startTime) / 1000);
        
        const words = text.split(/\s+/);
        const wordCount = words.length;
        const wpm = Math.round((wordCount / durationSeconds) * 60);
        
        const fillers = ["eh", "este", "bueno", "o sea", "pues", "tipo", "como", "verdad", "em", "ehh"];
        let fillerCount = 0;
        words.forEach((w: string) => {
          if (fillers.includes(w.toLowerCase().trim().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ""))) {
            fillerCount++;
          }
        });

        if (useScaffolding) {
          setGuidedInputs(prev => ({
            ...prev,
            [fieldKey]: text
          }));
        } else {
          if (currentStep === 0) setDrafts(prev => ({ ...prev, situation: text }));
          if (currentStep === 1) setDrafts(prev => ({ ...prev, task: text }));
          if (currentStep === 2) setDrafts(prev => ({ ...prev, action: text }));
          if (currentStep === 3) setDrafts(prev => ({ ...prev, result: text }));
        }

        setRecordingStats({ fillerCount, wpm, duration: Math.round(durationSeconds) });
        onTriggerToast("Dictado nativo completado con éxito.", "success");
        addLog("API", `Native SpeechRecognition completed: wordCount=${wordCount}, fillerCount=${fillerCount}, wpm=${wpm}`);
      };

      rec.onerror = (e: any) => {
        console.warn("Native speech error, falling back to simulator:", e);
        simulateSpeechDictation(fieldKey);
      };

      rec.onend = () => {
        setIsRecording(false);
        setRecordingField(null);
      };

      rec.start();
    } catch (err) {
      console.warn("Could not start native speech, falling back to simulation:", err);
      simulateSpeechDictation(fieldKey);
    }
  };

  // States: "EDIT" | "EVALUATING" | "FEEDBACK"
  const [workspaceState, setWorkspaceState] = useState<"EDIT" | "EVALUATING" | "FEEDBACK">("EDIT");

  // Mascot State
  const [mascotState, setMascotState] = useState<MascotState>("NEUTRAL");
  const [mascotSpeech, setMascotSpeech] = useState<string>(
    "¡Hola Alpha! Aquí redactarás un logro real de tu carrera usando el formato STAR. Estructuraré tu narrativa con rigor cuantitativo."
  );

  // Connection/Timeout handling state (ERR-S5-01)
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [consecutiveFailures, setConsecutiveFailures] = useState<number>(0);

  // AI Evaluation output
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [showFeedbackOverlay, setShowFeedbackOverlay] = useState<boolean>(false);

  // Live SQL & Telemetry Terminal Logs
  const [logs, setLogs] = useState<ConsoleLog[]>([]);
  const [isConsoleExpanded, setIsConsoleExpanded] = useState<boolean>(false);

  // Audio / Haptic feedback simulators
  const triggerHaptic = (type: "LIGHT" | "SUCCESS" | "ERROR") => {
    let msg = "Haptic feedback: LIGHT physical vibration emitted.";
    if (type === "SUCCESS") msg = "Haptic feedback: TRIPLE SUCCESS PULSE EMITTED (Success chime played)";
    if (type === "ERROR") msg = "Haptic feedback: DEEP ERROR DOUBLE PULSE EMITTED (Warning tone played)";

    addLog("HAPTIC", msg);
    console.log(`[HapticService] ${msg}`);
  };

  const addLog = (type: "ANALYTICS" | "SQL" | "HAPTIC" | "API", message: string) => {
    const newLog: ConsoleLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  // Track initial builder entry event
  useEffect(() => {
    addLog("ANALYTICS", "track_event: star_builder_started { lp_id: 'LP-12' }");
    console.log("Analytics: track_event('star_builder_started', { lp_id: 'LP-12' })");
  }, []);

  // Characters requirement (HU-12 minimum is 20)
  const MIN_CHARS = 20;

  // Elastic tag completions (reactively checked)
  const isSituationValid = drafts.situation.trim().length >= MIN_CHARS;
  const isTaskValid = drafts.task.trim().length >= MIN_CHARS;
  const isActionValid = drafts.action.trim().length >= MIN_CHARS;
  const isResultValid = drafts.result.trim().length >= MIN_CHARS;

  const currentFieldLength = () => {
    if (currentStep === 0) return drafts.situation.length;
    if (currentStep === 1) return drafts.task.length;
    if (currentStep === 2) return drafts.action.length;
    if (currentStep === 3) return drafts.result.length;
    return 0;
  };

  const currentFieldTitle = () => {
    if (currentStep === 0) return "Situación (Situation)";
    if (currentStep === 1) return "Tarea (Task)";
    if (currentStep === 2) return "Acción (Action)";
    if (currentStep === 3) return "Resultado (Result)";
    return "";
  };

  const currentFieldPrompt = () => {
    if (currentStep === 0) return "¿Cuál era el contexto general del problema o incidente crítico? ¿Qué métricas de base estaban fallando?";
    if (currentStep === 1) return "¿Cuál era tu rol exacto y qué meta tenías encomendada resolver para mitigar este impacto?";
    if (currentStep === 2) return "Detalla las acciones individuales que tomaste. ¿Cómo investigaste, qué logs auditaste o qué código corregiste?";
    if (currentStep === 3) return "¿Cuál fue el impacto final de tu acción? Incluye números, porcentajes o métricas de negocio precisas.";
    return "";
  };

  const handleInputChange = (val: string) => {
    if (currentStep === 0) setDrafts({ ...drafts, situation: val });
    if (currentStep === 1) setDrafts({ ...drafts, task: val });
    if (currentStep === 2) setDrafts({ ...drafts, action: val });
    if (currentStep === 3) setDrafts({ ...drafts, result: val });
  };

  const currentTextValue = () => {
    if (currentStep === 0) return drafts.situation;
    if (currentStep === 1) return drafts.task;
    if (currentStep === 2) return drafts.action;
    if (currentStep === 3) return drafts.result;
    return "";
  };

  // Is current active step valid?
  const isCurrentStepValid = () => {
    if (currentStep === 0) return isSituationValid;
    if (currentStep === 1) return isTaskValid;
    if (currentStep === 2) return isActionValid;
    if (currentStep === 3) return isResultValid;
    return true; // review screen is always valid
  };

  // Elastic micro-haptics on step validations (transitions)
  const handleNextStep = () => {
    if (!isCurrentStepValid()) return;
    triggerHaptic("LIGHT");
    setCurrentStep((prev) => prev + 1);

    // Dynamic coach dialogue update
    if (currentStep === 0) {
      setMascotSpeech("¡Excelente inicio! Ahora pasemos a la Tarea (Task). ¿Qué se esperaba que lograras?");
    } else if (currentStep === 1) {
      setMascotSpeech("Entendido. Ahora describe tu Acción (Action). Sé muy minucioso con tus métodos técnicos.");
    } else if (currentStep === 2) {
      setMascotSpeech("Perfecto. El paso final es el Resultado (Result). Recuerda que a Amazon le encantan las métricas.");
    } else if (currentStep === 3) {
      setMascotSpeech("¡Increíble esfuerzo! Lee tu historia unificada en la vista previa antes de mandarla a evaluación.");
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      triggerHaptic("LIGHT");
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Call server-side Gemini STAR Evaluation API with controlled 15s timeout
  const handleSendToAI = async () => {
    if (workspaceState === "EVALUATING") return;

    setWorkspaceState("EVALUATING");
    setMascotState("NEUTRAL");
    setMascotSpeech("El pulpo analista está examinando la estructura y el rigor de tus datos...");
    setNetworkError(null);
    const startTime = Date.now();

    addLog("API", "POST /api/star-evaluate - Payload sent to Gemini 3.5 Flash");

    // Implement a 15-second abort controller timeout as requested in ERR-S5-01
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    try {
      const response = await fetch("/api/star-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          ...drafts, 
          lpId,
          userRole: user?.userRole || "Software Engineer",
          targetLevel: user?.targetLevel || "L6",
          lowestLPs: getLowestMasteryLPs()
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API error: status ${response.status}`);
      }

      const data: EvaluationResult = await response.json();
      const latency = Date.now() - startTime;

      // Reset failure count on successful communication
      setConsecutiveFailures(0);

      addLog("API", `200 OK - Received Evaluation response. Score: ${data.structure_score}/100.`);
      addLog(
        "ANALYTICS",
        `track_event: ai_coach_evaluated { score: ${data.structure_score}, metrics_found: ${data.metrics_detected}, latency_ms: ${latency} }`
      );
      console.log(
        `Analytics: track_event('ai_coach_evaluated', { score: ${data.structure_score}, metrics_found: ${data.metrics_detected}, latency_ms: ${latency} })`
      );

      setEvaluation(data);
      setWorkspaceState("FEEDBACK");

      if (data.structure_score >= 70) {
        triggerHaptic("SUCCESS");
        setMascotState("SUCCESS");
        setMascotSpeech(
          `¡Enhorabuena Alpha! Has alcanzado un puntaje de ${data.structure_score}/100. Tu método de documentación cumple con los estándares de Amazon.`
        );
        setShowFeedbackOverlay(true);

        // SQL Transactions simulated to demonstrate offline-resilient local DB storage
        addLog("SQL", "BEGIN TRANSACTION;");
        addLog(
          "SQL",
          `UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = ${data.structure_score} WHERE station_id = 'LP12-ST4';`
        );
        addLog("SQL", "UPDATE mvp_station_progress SET status = 'UNLOCKED' WHERE station_id = 'LP12-ST5';");
        addLog(
          "SQL",
          `UPDATE mvp_user SET xp_total = xp_total + 50, daily_xp_current = daily_xp_current + 50 WHERE id = '${user.id}';`
        );
        addLog("SQL", "COMMIT;");
      } else {
        triggerHaptic("ERROR");
        setMascotState("ERROR");
        setMascotSpeech(
          data.coach_feedback ||
            "Tu historia no cumple el umbral requerido de Dive Deep o carece de cifras cuantitativas. Intentemos pulirla."
        );
        onTriggerToast(
          "El Coach de IA sugiere que agregues mayor profundidad o métricas concretas a tu Resultado.",
          "error"
        );
      }
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      const newFailureCount = consecutiveFailures + 1;
      setConsecutiveFailures(newFailureCount);

      if (newFailureCount >= 3) {
        // TRIGGER CLIENT FALLBACK STRATEGY (Auditor mandate)
        addLog("API", "FALLBACK ACTIVE - Applying client-side heuristic rules-based fallback due to 3 consecutive failures.");
        onTriggerToast("Conexión asistida: activando diagnóstico y retroalimentación Heurística Local.", "success");

        const hasNumbers = /\d+/.test(drafts.result || "");
        const fallbackScore = hasNumbers ? 82 : 62;
        const fallbackResult: EvaluationResult = {
          structure_score: fallbackScore,
          metrics_detected: hasNumbers,
          coach_feedback: hasNumbers
            ? "⚠️ [MODO DE RESPALDO ACTIVO] He detectado métricas cuantitativas clave en tu campo de Resultado. Tu estructura STAR es metodológica, demostrando tus destrezas técnicas operativas. Continúa puliendo tus historias profesionales agregando el impacto anual proyectado."
            : "⚠️ [MODO DE RESPALDO ACTIVO] Tu narrativa describe bien las acciones, pero no detectamos números ni porcentajes explícitos en tu sección de Resultado. Te sugerimos cuantificar el impacto (ej. 'reducción de latencia del 20%' o 'ahorro de 15 horas semanales') para brillar en tu entrevista."
        };

        setEvaluation(fallbackResult);
        setWorkspaceState("FEEDBACK");
        setConsecutiveFailures(0); // Reset count

        if (fallbackScore >= 70) {
          triggerHaptic("SUCCESS");
          setMascotState("SUCCESS");
          setMascotSpeech(
            `¡Enhorabuena Alpha! Has alcanzado un puntaje de ${fallbackScore}/100. Tu método de documentación cumple con los estándares de Amazon.`
          );
          setShowFeedbackOverlay(true);

          addLog("SQL", "BEGIN TRANSACTION;");
          addLog(
            "SQL",
            `UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = ${fallbackScore} WHERE station_id = 'LP12-ST4';`
          );
          addLog("SQL", "COMMIT;");
        } else {
          triggerHaptic("ERROR");
          setMascotState("ERROR");
          setMascotSpeech(fallbackResult.coach_feedback);
          onTriggerToast("El Coach sugiere agregar métricas concretas a tu Resultado.", "error");
        }
        return;
      }

      setWorkspaceState("EDIT");
      setMascotState("ERROR");
      setMascotSpeech("¡Ups! Parece que tuvimos una interferencia de señal temporal.");

      if (error.name === "AbortError") {
        setNetworkError(
          `Conexión inestable (Intento ${newFailureCount}/3). Tu texto está a salvo; por favor, intenta enviar de nuevo.`
        );
        addLog("API", `TIMEOUT ERROR - The request took longer than 15s to respond. Failure ${newFailureCount}/3.`);
      } else {
        setNetworkError(
          `No pudimos conectar con el servidor de evaluación (Intento ${newFailureCount}/3). Tu borrador está a salvo.`
        );
        addLog("API", `NETWORK ERROR - ${error.message || error}. Failure ${newFailureCount}/3.`);
      }
      onTriggerToast("Fallo al evaluar. El borrador local está completamente intacto.", "error");
    }
  };

  const handleResetFeedback = () => {
    setWorkspaceState("EDIT");
    setCurrentStep(3); // Go back to Results to allow editing metrics
    setEvaluation(null);
    setMascotState("NEUTRAL");
    setMascotSpeech(
      "Agrega cifras exactas, porcentajes u horas de retraso reducidas en tu Resultado para desbloquear el siguiente nivel."
    );
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex flex-col justify-between py-6 px-4 md:px-8 space-y-6 max-w-5xl mx-auto font-sans">
      {/* ERR-S5-01 Connection error Banner */}
      <AnimatePresence>
        {networkError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-xl flex items-start gap-3 shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-amber-600">cloud_off</span>
            <div className="flex-grow">
              <p className="text-xs font-bold text-amber-950">{networkError}</p>
            </div>
            <button onClick={() => setNetworkError(null)} className="text-amber-500 hover:text-amber-800">
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-grow flex flex-col space-y-6">
        {/* Navigation & Segmented Progress header */}
        <div className="bg-white border border-gray-100 p-4 rounded-3xl shadow-sm space-y-3 shrink-0">
          <div className="flex justify-between items-center">
            <button
              onClick={onNavigateBack}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              <span>Volver al Territorio</span>
            </button>

            <button
              onClick={() => setIsConsoleExpanded(!isConsoleExpanded)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono font-extrabold border transition-all ${
                isConsoleExpanded
                  ? "bg-[#7A5CFA] border-[#7A5CFA] text-white"
                  : "bg-purple-50/50 border-purple-100 text-[#7A5CFA] hover:bg-purple-50"
              }`}
            >
              <span className="material-symbols-outlined text-[12px] font-bold">terminal</span>
              <span>Consola {isConsoleExpanded ? "▲" : "▼"}</span>
            </button>
          </div>

          <MvpProgressBarSegmented currentStep={4} totalSteps={4} />

          {/* MvpStarBadge indicators row on top with elastic status change */}
          <div className="pt-2 flex items-center justify-center gap-6">
            {[
              { id: "S", name: "Situation", valid: isSituationValid },
              { id: "T", name: "Task", valid: isTaskValid },
              { id: "A", name: "Action", valid: isActionValid },
              { id: "R", name: "Result", valid: isResultValid },
            ].map((badge, idx) => (
              <div key={badge.id} className="flex flex-col items-center gap-1">
                <motion.div
                  initial={false}
                  animate={
                    badge.valid
                      ? {
                          backgroundColor: "#2ED573",
                          scale: [1, 1.15, 1],
                        }
                      : {
                          backgroundColor: "#A4B0BE",
                          scale: 1,
                        }
                  }
                  transition={{ duration: 0.2 }}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shadow-inner"
                >
                  {badge.valid ? (
                    <span className="material-symbols-outlined text-base font-bold">check</span>
                  ) : (
                    <span>{badge.id}</span>
                  )}
                </motion.div>
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">
                  {badge.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* SQLite & Analytics Log Console */}
        <AnimatePresence>
          {isConsoleExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-[#0E0B1F] text-[#A9B1D6] rounded-2xl p-4 border border-purple-900/30 shadow-inner font-mono text-[10px] overflow-hidden flex flex-col space-y-2 max-h-40 overflow-y-auto"
            >
              <div className="flex justify-between items-center text-[9px] text-purple-400 uppercase tracking-widest border-b border-purple-950 pb-1.5 font-bold">
                <span>SQLite DB & Analytics Console (STAR Coach Session LP12-ST4)</span>
                <span className="text-[#2ED573] flex items-center gap-1 font-bold animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2ED573]"></span>
                  SYSTEM CAPTURE
                </span>
              </div>
              <div className="space-y-1">
                {logs.length === 0 ? (
                  <p className="text-gray-500 italic">No logs captured yet. Complete narrative fields to trigger.</p>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="flex items-start gap-1.5">
                      <span className="text-gray-500">[{log.timestamp}]</span>
                      <span
                        className={`font-black shrink-0 ${
                          log.type === "SQL"
                            ? "text-amber-400"
                            : log.type === "API"
                            ? "text-sky-400"
                            : log.type === "HAPTIC"
                            ? "text-pink-400"
                            : "text-[#2ED573]"
                        }`}
                      >
                        {log.type}:
                      </span>
                      <span className="text-gray-100">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Workspace Layout Grid */}
        <div className="grid md:grid-cols-12 gap-6 items-start">
          {/* Left Column: Mascot speech bubble */}
          <div className="md:col-span-4 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
            <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100 block w-max">
              Entrenador STAR
            </span>

            <div className="flex flex-col items-center bg-purple-50/10 border border-purple-100/25 p-4 rounded-2xl">
              <MvpOctopusWidget
                state={mascotState}
                size={110}
                showBubble={true}
                bubbleText={mascotSpeech}
              />
            </div>

            <div className="bg-gray-50 border border-gray-150 p-4 rounded-xl space-y-1.5">
              <h5 className="text-[10px] uppercase font-black tracking-wider text-gray-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">tips_and_updates</span>
                Método STAR de Amazon
              </h5>
              <p className="text-[10px] text-gray-500 leading-normal font-medium">
                Describe siempre con datos duros. En lugar de decir "el sistema se volvió rápido", escribe "redujimos la latencia del 95% de 1.2s a 150ms auditando los índices de la base de datos".
              </p>
            </div>
          </div>

          {/* Right Column: Multi-step builder or review */}
          <div className="md:col-span-8 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-6">
            <AnimatePresence mode="wait">
              {workspaceState === "EVALUATING" ? (
                /* State_STAR_Evaluating */
                <motion.div
                  key="evaluating"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 flex flex-col items-center justify-center text-center space-y-6"
                >
                  <div className="relative flex items-center justify-center">
                    {/* Ring loader */}
                    <div className="w-16 h-16 border-4 border-purple-100 border-t-[#7A5CFA] rounded-full animate-spin" />
                    <span className="absolute text-xl">🤖</span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display font-black text-sm text-gray-950 uppercase tracking-wider">
                      Evaluando con Inteligencia Artificial
                    </h4>
                    <p className="text-xs text-gray-500 max-w-sm leading-relaxed">
                      La IA está analizando la integridad estructural de tus respuestas, detectando spam y buscando métricas cuantitativas del principio Dive Deep.
                    </p>
                  </div>
                </motion.div>
              ) : workspaceState === "FEEDBACK" && evaluation ? (
                /* State_STAR_Feedback Outcomes */
                <motion.div
                  key="feedback-results"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  <div className="space-y-1.5">
                    <h4 className="font-display font-black text-sm text-gray-950 flex items-center gap-2">
                      <span className="material-symbols-outlined text-purple-700">analytics</span>
                      Resultados del Análisis Técnico
                    </h4>
                    <p className="text-xs text-gray-500">
                      Evaluación de tu comportamiento conductual STAR basado en la API de Inteligencia Artificial.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Structural Score Card */}
                    <div className="border border-gray-150 p-5 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 bg-gray-50">
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider">
                        Calificación Estructural
                      </span>
                      <p
                        className={`text-5xl font-black font-display leading-none ${
                          evaluation.structure_score >= 70 ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {evaluation.structure_score}
                        <span className="text-xs text-gray-400 font-bold">/100</span>
                      </p>
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          evaluation.structure_score >= 70
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-rose-100 text-rose-800 border border-rose-200"
                        }`}
                      >
                        {evaluation.structure_score >= 70 ? "Aprobado" : "Bajo el umbral"}
                      </span>
                    </div>

                    {/* Metrics Badge status */}
                    <div className="border border-gray-150 p-5 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 bg-gray-50">
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider">
                        Presencia de Métricas
                      </span>
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-white ${
                          evaluation.metrics_detected ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      >
                        <span className="material-symbols-outlined text-2xl font-bold">
                          {evaluation.metrics_detected ? "database" : "warning"}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          evaluation.metrics_detected
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-amber-100 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {evaluation.metrics_detected ? "Métricas Encontradas" : "Sin Métricas Claras"}
                      </span>
                    </div>
                  </div>

                  {/* Coach Feedback speech text */}
                  <div className="border border-purple-100 p-5 rounded-2xl bg-purple-50/50 space-y-2">
                    <h5 className="font-display font-black text-xs text-purple-950 uppercase tracking-wide flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-purple-700 text-sm">psychology</span>
                      Retroalimentación del Coach
                    </h5>
                    <p className="text-xs text-purple-900 leading-relaxed font-sans font-medium">
                      {evaluation.coach_feedback}
                    </p>
                  </div>

                  {/* Options panel depending on outcome */}
                  <div className="pt-2">
                    {evaluation.structure_score >= 70 ? (
                      <button
                        onClick={() => setShowFeedbackOverlay(true)}
                        className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-sm">stars</span>
                        <span>Felicidades - Continuar</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleResetFeedback}
                        className="w-full py-4 bg-[#7A5CFA] hover:bg-[#6344DF] text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md shadow-purple-100 flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                        <span>Corregir y Enriquecer con Datos</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : currentStep < 4 ? (
                /* State_STAR_StepActive: Active narrative redaction step */
                <motion.div
                  key="step-active"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                      Paso {currentStep + 1} de 4
                    </span>
                    <h4 className="font-display font-black text-base text-gray-950">
                      {currentFieldTitle()}
                    </h4>
                    <p className="text-xs text-gray-500 font-sans leading-relaxed">
                      {currentFieldPrompt()}
                    </p>
                  </div>

                  {/* Writing Mode Switcher (Andamiaje para Candidatos - HU-09/HU-12) */}
                  <div className="flex justify-between items-center bg-gray-50 p-2.5 rounded-2xl border border-gray-150">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px] text-[#7A5CFA]">support_agent</span>
                      Estructura Narrativa
                    </span>
                    <div className="flex gap-1.5 bg-gray-200/50 p-0.5 rounded-xl border border-gray-200">
                      <button
                        onClick={() => setUseScaffolding(false)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                          !useScaffolding 
                            ? "bg-white text-gray-800 shadow-sm" 
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        Modo Libre
                      </button>
                      <button
                        onClick={() => setUseScaffolding(true)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                          useScaffolding 
                            ? "bg-white text-gray-800 shadow-sm" 
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        Modo Guiado 🦺
                      </button>
                    </div>
                  </div>

                  {useScaffolding ? (
                    <div className="space-y-4">
                      {(() => {
                        const getSubQuestions = () => {
                          if (currentStep === 0) {
                            return [
                              { key: "s1", label: "1. ¿En qué proyecto, rol o equipo de ingeniería estabas trabajando?", placeholder: "Ej. Durante el Prime Day en el equipo de checkout móvil..." },
                              { key: "s2", label: "2. ¿Cuál fue la anomalía o incidente crítico de negocio que ocurrió?", placeholder: "Ej. Detectamos una caída silenciosa del 8% de conversión por fallos de red..." },
                              { key: "s3", label: "3. ¿Qué discrepancia de datos despertó tus sospechas iniciales?", placeholder: "Ej. Los reportes agregados globales estaban en verde, pero los logs crudos revelaron fallos..." }
                            ];
                          }
                          if (currentStep === 1) {
                            return [
                              { key: "t1", label: "1. ¿Cuál era tu responsabilidad directa o meta técnica asignada?", placeholder: "Ej. Mi rol era aislar el cuello de botella técnico del checkout..." },
                              { key: "t2", label: "2. ¿De cuánto tiempo disponías para mitigar el incidente operativo?", placeholder: "Ej. Teníamos una ventana crítica de doce horas antes de picos adicionales..." },
                              { key: "t3", label: "3. ¿Qué métrica cuantitativa de éxito tenías que alcanzar?", placeholder: "Ej. El objetivo era reestablecer la latencia media por debajo de 150ms..." }
                            ];
                          }
                          if (currentStep === 2) {
                            return [
                              { key: "a1", label: "1. ¿Cómo investigaste y auditaste logs crudos para hallar la causa raíz?", placeholder: "Ej. Analicé el log de transacciones con EXPLAIN y depuré llamadas API..." },
                              { key: "a2", label: "2. ¿Qué herramientas específicas o fragmentos de código analizaste?", placeholder: "Ej. Identifiqué la falta de un índice compuesto clave en la tabla transaccional..." },
                              { key: "a3", label: "3. ¿Qué solución robusta, migración o mecanismo diseñaste e implementaste?", placeholder: "Ej. Implementé la migración del índice compuesto y caché para llamadas repetidas..." }
                            ];
                          }
                          return [
                            { key: "r1", label: "1. ¿En cuánto tiempo o porcentaje disminuyó la anomalía de negocio?", placeholder: "Ej. La latencia de checkout disminuyó de 2s a 85ms de inmediato..." },
                            { key: "r2", label: "2. ¿Qué impacto financiero, operativo o de disponibilidad lograste?", placeholder: "Ej. Recuperamos un 8% de transacciones de conversión caídas..." },
                            { key: "r3", label: "3. ¿Qué mecanismo preventivo u optimización permanente se consolidó?", placeholder: "Ej. Diseñé una alarma automática en AWS CloudWatch para auditar anécdotas..." }
                          ];
                        };
                        return getSubQuestions().map((q) => {
                          const isFieldRecording = isRecording && recordingField === q.key;
                          return (
                            <div key={q.key} className="space-y-1.5 relative bg-purple-50/10 p-3 rounded-2xl border border-purple-100/30">
                              <label className="text-[10px] font-bold text-gray-700 block">
                                {q.label}
                              </label>
                              {isFieldRecording ? (
                                <div className="bg-red-50 border border-red-100 p-3 rounded-xl flex flex-col items-center justify-center space-y-2 animate-pulse">
                                  <span className="text-[9px] font-bold text-red-600 uppercase tracking-widest flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                                    Dictando por Voz...
                                  </span>
                                  <div className="flex items-end gap-0.5 h-4">
                                    {[1, 2, 3, 4, 5].map(b => (
                                      <div key={b} className="w-1 bg-red-400 rounded-full h-full animate-bounce" style={{ animationDelay: `${b*0.1}s` }} />
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="relative">
                                  <textarea
                                    value={guidedInputs[q.key as keyof typeof guidedInputs]}
                                    onChange={(e) => {
                                      setGuidedInputs({
                                        ...guidedInputs,
                                        [q.key]: e.target.value
                                      });
                                    }}
                                    placeholder={q.placeholder}
                                    className="w-full bg-white border border-gray-200 focus:border-[#7A5CFA] focus:ring-1 focus:ring-purple-100 rounded-xl p-3 text-xs text-gray-800 leading-relaxed min-h-[75px] max-h-[140px] resize-y outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleStartSpeech(q.key)}
                                    className="absolute bottom-3 right-3 p-1.5 rounded-full bg-gray-50 border border-gray-100 hover:bg-gray-100 text-gray-500 hover:text-gray-800 cursor-pointer flex items-center justify-center"
                                    title="Dictar respuesta con voz"
                                  >
                                    <span className="material-symbols-outlined text-sm font-bold">mic</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        });
                      })()}
                    </div>
                  ) : (
                    /* Modo Libre */
                    <div className="space-y-2">
                      {isRecording && recordingField === "libre" ? (
                        <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex flex-col items-center justify-center space-y-3 animate-pulse">
                          <span className="text-xs font-bold text-red-600 uppercase tracking-widest flex items-center gap-1">
                            <span className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
                            Dictando con Voz (Modo Libre)...
                          </span>
                          <div className="flex items-end gap-1 h-6">
                            {[1, 2, 3, 4, 5, 6, 7].map(b => (
                              <div key={b} className="w-1 bg-red-400 rounded-full h-full animate-bounce" style={{ animationDelay: `${b*0.08}s` }} />
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5 relative">
                          <textarea
                            value={currentTextValue()}
                            onChange={(e) => handleInputChange(e.target.value)}
                            placeholder="Redacta tu experiencia laboral con un nivel de detalle riguroso..."
                            className="w-full bg-white border border-gray-250 focus:border-[#7A5CFA] focus:ring-2 focus:ring-purple-100 rounded-2xl p-4 text-xs text-gray-800 leading-relaxed min-h-[140px] max-h-[220px] resize-y font-sans transition-all outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleStartSpeech("libre")}
                            className="absolute bottom-3 right-3 p-2 rounded-full bg-gray-50 border border-gray-100 hover:bg-gray-100 text-gray-500 hover:text-gray-800 cursor-pointer flex items-center justify-center"
                            title="Dictar con voz"
                          >
                            <span className="material-symbols-outlined text-base font-bold">mic</span>
                          </button>
                        </div>
                      )}

                      {/* Character counter bottom right */}
                      <div className="flex justify-end text-[10px] font-mono text-gray-400 bg-white/90 px-2 py-0.5 rounded-md">
                        {currentFieldLength()} / 20 min
                      </div>
                    </div>
                  )}

                  {/* Speech Stats Analyzer Panel (HU-08 Velocity & Filler evaluation) */}
                  {recordingStats && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-gray-50 border border-gray-150 p-4 rounded-2xl space-y-2"
                    >
                      <h5 className="text-[10px] uppercase font-black tracking-wider text-[#7A5CFA] flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-sm">analytics</span>
                        Análisis de Ritmo y Oratoria (IA)
                      </h5>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-white p-2.5 rounded-xl border border-gray-100 text-center space-y-0.5">
                          <span className="text-[9px] font-bold text-gray-400 block uppercase">Muletillas</span>
                          <span className={`text-sm font-black block ${recordingStats.fillerCount > 2 ? "text-amber-500" : "text-emerald-500"}`}>
                            {recordingStats.fillerCount} {recordingStats.fillerCount === 1 ? "det." : "dets."}
                          </span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-gray-100 text-center space-y-0.5">
                          <span className="text-[9px] font-bold text-gray-400 block uppercase">Velocidad</span>
                          <span className="text-sm font-black text-gray-800 block">
                            {recordingStats.wpm} WPM
                          </span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-gray-100 text-center space-y-0.5">
                          <span className="text-[9px] font-bold text-gray-400 block uppercase">Duración</span>
                          <span className="text-sm font-black text-gray-800 block">
                            {recordingStats.duration}s
                          </span>
                        </div>
                      </div>
                      <p className="text-[9px] text-gray-500 leading-normal font-medium italic">
                        {recordingStats.fillerCount > 2 
                          ? "* Detectamos pausas de habla repetitivas (eh/bueno). Intenta vocalizar con mayor confianza en el Loop real de Amazon."
                          : "* ¡Excepcional fluidez y ritmo! Mantén esta entonación en tus entrevistas conductuales."}
                      </p>
                    </motion.div>
                  )}

                  {/* Navigation controls block */}
                  <div className="flex justify-between items-center pt-2">
                    <button
                      onClick={handlePrevStep}
                      disabled={currentStep === 0}
                      className={`inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                        currentStep === 0
                          ? "opacity-40 pointer-events-none text-gray-300"
                          : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50 active:scale-95"
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm font-bold">chevron_left</span>
                      <span>Anterior</span>
                    </button>

                    <button
                      onClick={handleNextStep}
                      disabled={!isCurrentStepValid()}
                      className={`inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm ${
                        isCurrentStepValid()
                          ? "bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-95 cursor-pointer"
                          : "bg-gray-200 text-gray-400 pointer-events-none"
                      }`}
                    >
                      <span>Siguiente</span>
                      <span className="material-symbols-outlined text-sm font-bold">chevron_right</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* State_STAR_Review: consolidated overview review cards */
                <motion.div
                  key="review-step"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
                      Borrador Consolidado
                    </span>
                    <h4 className="font-display font-black text-base text-gray-950">
                      Revisión de tu Narrativa STAR
                    </h4>
                    <p className="text-xs text-gray-500 font-sans">
                      Lee y confirma la consistencia de tu historia antes de enviarla a evaluar.
                    </p>
                  </div>

                  {/* Stitch-style preview cards */}
                  <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1.5 scrollbar-thin">
                    <div className="p-4 bg-gray-50 border border-gray-150 rounded-xl space-y-1">
                      <div className="flex items-center gap-1 text-[10px] uppercase font-black text-[#7A5CFA]">
                        <span className="material-symbols-outlined text-[13px]">info</span>
                        <span>S - Situación</span>
                      </div>
                      <p className="text-xs text-gray-700 leading-relaxed font-sans font-medium">
                        {drafts.situation}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 border border-gray-150 rounded-xl space-y-1">
                      <div className="flex items-center gap-1 text-[10px] uppercase font-black text-[#7A5CFA]">
                        <span className="material-symbols-outlined text-[13px]">flag</span>
                        <span>T - Tarea</span>
                      </div>
                      <p className="text-xs text-gray-700 leading-relaxed font-sans font-medium">
                        {drafts.task}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 border border-gray-150 rounded-xl space-y-1">
                      <div className="flex items-center gap-1 text-[10px] uppercase font-black text-[#7A5CFA]">
                        <span className="material-symbols-outlined text-[13px]">hand_gesture</span>
                        <span>A - Acción</span>
                      </div>
                      <p className="text-xs text-gray-700 leading-relaxed font-sans font-medium">
                        {drafts.action}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 border border-gray-150 rounded-xl space-y-1">
                      <div className="flex items-center gap-1 text-[10px] uppercase font-black text-[#7A5CFA]">
                        <span className="material-symbols-outlined text-[13px]">finance</span>
                        <span>R - Resultado</span>
                      </div>
                      <p className="text-xs text-gray-700 leading-relaxed font-sans font-medium">
                        {drafts.result}
                      </p>
                    </div>
                  </div>

                  {/* Send to AI controller and back button */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      onClick={handlePrevStep}
                      className="w-full sm:w-1/3 py-3.5 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-display font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
                    >
                      Regresar
                    </button>
                    <button
                      onClick={handleSendToAI}
                      className="w-full sm:w-2/3 py-3.5 bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-[0.98] text-white font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-md shadow-purple-100 flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm font-bold">auto_awesome</span>
                      <span>Enviar a Evaluación de IA</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ScreenFeedbackOverlay for final successful completed station */}
      <AnimatePresence>
        {showFeedbackOverlay && (
          <ScreenFeedbackOverlay
            xpEarned={50}
            message={`¡Extraordinario, Alpha! Tu historia STAR ha superado la auditoría rigurosa del Coach de IA de Dive Deep con un resultado sólido de ${evaluation?.structure_score}/100.`}
            onContinue={() => onCompleteStation("station-4", 50)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
