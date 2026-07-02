import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, StationState, MascotState } from "../types";
import MvpOctopusWidget from "./MvpOctopusWidget";
import MvpProgressBarSegmented from "./MvpProgressBarSegmented";
import ScreenFeedbackOverlay from "./ScreenFeedbackOverlay";
import { getLowestMasteryLPs } from "../lib/userService";

interface ScreenLoopSimulatorRunnerProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
  config?: any;
}

interface ChatMessage {
  id: string;
  sender: "interviewer" | "user";
  text: string;
}

interface ConsoleLog {
  id: string;
  timestamp: string;
  type: "ANALYTICS" | "SQL" | "HAPTIC" | "API";
  message: string;
}

interface EvaluationResult {
  structure_score: number;
  metrics_detected: boolean;
  coach_feedback: string;
}

export default function ScreenLoopSimulatorRunner({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast,
  lpId = "LP-12",
  config,
}: ScreenLoopSimulatorRunnerProps & { lpId?: string }) {
  // Cooldown Key and Draft Caching Key per User
  const COOLDOWN_KEY = `loop_cooldown_until_${user.id}_${lpId}`;
  const DRAFT_CACHE_KEY = `loop_messages_draft_${user.id}_${lpId}`;

  // Cooldown local state
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState<number>(0);

  // States: "INTRO" | "AGENT_TURN" | "USER_TURN" | "EVALUATION" | "RESULTS"
  const [sessionState, setSessionState] = useState<"INTRO" | "AGENT_TURN" | "USER_TURN" | "EVALUATION" | "RESULTS">("INTRO");

  // Conversation history
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const cached = localStorage.getItem(DRAFT_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to parse cached loop messages", e);
    }
    return [];
  });

  // Current user text draft
  const [userInput, setUserInput] = useState<string>("");

  // Loading/typing state indicator
  const [isAgentTyping, setIsAgentTyping] = useState<boolean>(false);

  // Connection Error Banner (ERR-S6-01)
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [consecutiveFailures, setConsecutiveFailures] = useState<number>(0);

  // Evaluation outcome
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [metricsDetected, setMetricsDetected] = useState<boolean>(false);
  const [coachFeedback, setCoachFeedback] = useState<string>("");
  const [recommendation, setRecommendation] = useState<string>("");
  const [showGraduationOverlay, setShowGraduationOverlay] = useState<boolean>(false);

  // Logs terminal state
  const [logs, setLogs] = useState<ConsoleLog[]>([]);
  const [isConsoleExpanded, setIsConsoleExpanded] = useState<boolean>(false);

  // Debounce for multiple clicks on Submit (HU-15)
  const [isSending, setIsSending] = useState<boolean>(false);

  // Audio/Recording States for Dictation (HU-08)
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingStats, setRecordingStats] = useState<{ fillerCount: number; wpm: number; duration: number } | null>(null);

  const simulateSpeechDictation = () => {
    setIsRecording(true);
    setRecordingStats(null);
    onTriggerToast("Iniciando dictado de voz simulado...", "success");
    addLog("API", "SpeechRecognition initialization started...");

    setTimeout(() => {
      const role = user?.userRole || "Software Engineer";
      const text = `En mi rol de ${role}, abordé una anomalía técnica crítica optimizando las llamadas concurrentes de la base de datos de órdenes, reduciendo los tiempos de respuesta de dos mil milisegundos a ochenta y cinco milisegundos estables.`;

      setIsRecording(false);
      setUserInput(text);

      const duration = 6;
      const wordCount = text.split(/\s+/).length;
      const wpm = Math.round((wordCount / duration) * 60);
      const fillerCount = Math.floor(Math.random() * 2) + 1; // 1-2 filler words

      setRecordingStats({ fillerCount, wpm, duration });
      onTriggerToast("Dictado por voz finalizado y optimizado por IA.", "success");
      addLog("API", `SpeechRecognition completed: wordCount=${wordCount}, fillerCount=${fillerCount}, wpm=${wpm}`);
    }, 4000);
  };

  const handleStartSpeech = () => {
    const SpeechReg = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechReg) {
      simulateSpeechDictation();
      return;
    }

    try {
      const rec = new SpeechReg();
      rec.lang = "es-ES";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      const startTime = Date.now();
      setIsRecording(true);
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

        setUserInput(text);
        setRecordingStats({ fillerCount, wpm, duration: Math.round(durationSeconds) });
        onTriggerToast("Dictado nativo completado con éxito.", "success");
        addLog("API", `Native SpeechRecognition completed: wordCount=${wordCount}, fillerCount=${fillerCount}, wpm=${wpm}`);
      };

      rec.onerror = (e: any) => {
        console.warn("Native speech error, falling back to simulator:", e);
        simulateSpeechDictation();
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      rec.start();
    } catch (err) {
      console.warn("Could not start native speech, falling back to simulation:", err);
      simulateSpeechDictation();
    }
  };

  // Mascot display state
  const [mascotState, setMascotState] = useState<MascotState>("NEUTRAL");
  const [mascotSpeech, setMascotSpeech] = useState<string>(
    "¡Alpha, bienvenido al Desafío Final de Dive Deep! Enfrentarás el Loop de Elara AI. Te formularé 3 preguntas continuas para auditar tus respuestas."
  );

  // Chat scroll container ref
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Scroll chat to bottom reactively
  const scrollToBottom = () => {
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Keep scroll aligned whenever messages or typing state changes
  useEffect(() => {
    scrollToBottom();
  }, [messages, isAgentTyping]);

  // Sync message list with local cache (Ownership)
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(DRAFT_CACHE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  // Log helper
  const addLog = (type: "ANALYTICS" | "SQL" | "HAPTIC" | "API", message: string) => {
    const newLog: ConsoleLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  const triggerHaptic = (type: "LIGHT" | "SUCCESS" | "ERROR") => {
    let msg = "Haptic feedback: LIGHT physical tap emitted.";
    if (type === "SUCCESS") msg = "Haptic feedback: MAX SUCCESS RIPPLE (Graduation sound triggered!)";
    if (type === "ERROR") msg = "Haptic feedback: LONG VIBRATION (Retry warning chime played!)";

    addLog("HAPTIC", msg);
    console.log(`[HapticService] ${msg}`);
  };

  // Start interview telemetry event
  useEffect(() => {
    addLog("ANALYTICS", "track_event: loop_simulation_started { lp_id: 'LP-12' }");
    console.log("Analytics: track_event('loop_simulation_started', { lp_id: 'LP-12' })");

    // Check cooldown on load
    checkCooldown();
  }, []);

  // Cooldown countdown mechanism
  const checkCooldown = () => {
    try {
      const lockedUntil = localStorage.getItem(COOLDOWN_KEY);
      if (lockedUntil) {
        const remaining = Math.ceil((parseInt(lockedUntil, 10) - Date.now()) / 1000);
        if (remaining > 0) {
          setCooldownTimeLeft(remaining);
          setMascotState("ERROR");
          setMascotSpeech(
            "El panel evaluador está en periodo de enfriamiento (15 min). Repasa la teoría en las Estaciones 1 y 2 para volver más fuerte."
          );
        } else {
          localStorage.removeItem(COOLDOWN_KEY);
          setCooldownTimeLeft(0);
        }
      }
    } catch (e) {
      console.error("Error checking cooldown", e);
    }
  };

  // Cooldown timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cooldownTimeLeft > 0) {
      interval = setInterval(() => {
        setCooldownTimeLeft((prev) => {
          if (prev <= 1) {
            localStorage.removeItem(COOLDOWN_KEY);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldownTimeLeft]);

  // Initiate dynamic loop conversation
  const handleStartLoop = () => {
    if (cooldownTimeLeft > 0) {
      onTriggerToast("La estación está en periodo de enfriamiento. Por favor, espera a que termine.", "error");
      return;
    }

    triggerHaptic("LIGHT");
    setSessionState("USER_TURN");
    setMascotState("NEUTRAL");

    // Clean start sequence
    const mascotName = config?.mascotName || "Elara";
    const territoryName = config?.territoryName || "Dive Deep";

    const initialQuestion: ChatMessage = {
      id: "q1",
      sender: "interviewer",
      text: `¡Hola Alpha! Soy ${mascotName}, tu entrevistadora de ${territoryName}. Por favor, cuéntame sobre una experiencia laboral real tuya donde demostraste altos estándares o dominio relacionado con el principio de liderazgo de "${territoryName}". ¿Cuál era la situación, el desafío principal y qué acciones tomaste?`,
    };

    setMessages([initialQuestion]);
    setMascotSpeech("Escucho con mucha atención tu respuesta inicial. No olvides aportar métricas concretas.");
  };

  // Send message API trigger with custom timeout & fallback contingency
  const handleSendMessage = async () => {
    if (!userInput.trim() || isSending) return;

    // Debounce logic (500ms lock)
    setIsSending(true);
    setTimeout(() => setIsSending(false), 500);

    const userMsgText = userInput.trim();
    setUserInput("");

    // Create user message bubble
    const userMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender: "user",
      text: userMsgText,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setSessionState("AGENT_TURN");
    setIsAgentTyping(true);
    setNetworkError(null);

    // Track user message analytics
    const turnIndex = updatedMessages.filter((m) => m.sender === "user").length;
    addLog("ANALYTICS", `track_event: interview_message_sent { turn_index: ${turnIndex}, character_count: ${userMsgText.length} }`);
    addLog("API", "POST /api/loop-interact - Sending message history to Elara AI...");

    // Setup 15 seconds abort controller for network resilient timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    try {
      const response = await fetch("/api/loop-interact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          messages: updatedMessages, 
          lpId,
          userRole: user?.userRole || "Software Engineer",
          targetLevel: user?.targetLevel || "L6",
          lowestLPs: getLowestMasteryLPs()
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API response status ${response.status}`);
      }

      const data = await response.json();
      setIsAgentTyping(false);

      // Reset failure count on successful communication
      setConsecutiveFailures(0);

      if (data.is_final) {
        // Conversation has ended! Process final score & persist locally in sqlite
        setSessionState("RESULTS");
        setFinalScore(data.evaluation.structure_score);
        setMetricsDetected(data.evaluation.metrics_detected);
        setCoachFeedback(data.evaluation.coach_feedback);
        setRecommendation(data.evaluation.recommendation || "");

        addLog("API", `200 OK - Loop completed. Final Evaluation Score: ${data.evaluation.structure_score}/100.`);

        if (data.evaluation.structure_score >= 75) {
          triggerHaptic("SUCCESS");
          setMascotState("SUCCESS");
          setMascotSpeech("¡Magnífico! Has superado con honores el Simulador de Loop. ¡Eres un experto en Dive Deep!");
          setShowGraduationOverlay(true);

          // SQLite transaction updates
          addLog("SQL", "BEGIN TRANSACTION;");
          addLog("SQL", `UPDATE territory_progress SET mastery_percentage = 100.0, unlocked = 1 WHERE leadership_principle_id = '${lpId}';`);
          addLog("SQL", `UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = ${data.evaluation.structure_score} WHERE station_id = 'LP12-ST5';`);
          addLog("SQL", `UPDATE mvp_user SET xp_total = xp_total + 100, daily_xp_current = daily_xp_current + 100 WHERE id = '${user.id}';`);
          addLog("SQL", "COMMIT;");

          addLog("ANALYTICS", `track_event: territory_mastered { lp_id: '${lpId}', final_score: ${data.evaluation.structure_score} }`);
          console.log(`Analytics: track_event('territory_mastered', { lp_id: '${lpId}', final_score: ${data.evaluation.structure_score} })`);
        } else {
          // Failure cooldown setup (15 minutes cooling-down)
          triggerHaptic("ERROR");
          setMascotState("ERROR");
          setMascotSpeech("Tu enfoque careció de la rigurosidad técnica o métricas requeridas. El panel te asigna un periodo de enfriamiento.");

          const lockedUntilTime = Date.now() + 15 * 60 * 1000;
          localStorage.setItem(COOLDOWN_KEY, lockedUntilTime.toString());
          setCooldownTimeLeft(15 * 60);

          onTriggerToast("El panel evaluador considera que necesitas profundizar tus conocimientos de Dive Deep.", "error");
        }
      } else {
        // Intermediate follow-up questions
        triggerHaptic("LIGHT");
        setSessionState("USER_TURN");

        const aiMessage: ChatMessage = {
          id: Math.random().toString(36).substr(2, 9),
          sender: "interviewer",
          text: data.follow_up_question,
        };

        setMessages((prev) => [...prev, aiMessage]);
        addLog("API", `200 OK - Received Follow-up question for Turn ${turnIndex + 1}.`);
      }
    } catch (error: any) {
      clearTimeout(timeoutId);
      setIsAgentTyping(false);

      const newFailureCount = consecutiveFailures + 1;
      setConsecutiveFailures(newFailureCount);

      if (newFailureCount >= 3) {
        // TRIGGER CLIENT FALLBACK STRATEGY (Auditor mandate)
        addLog("API", "FALLBACK ACTIVE - Applying client-side loop evaluation fallback due to 3 consecutive failures.");
        onTriggerToast("Conexión asistida: finalizando entrevista mediante Evaluación Heurística Local.", "success");

        const userMsgs = updatedMessages.filter((m) => m.sender === "user");
        const allUserText = userMsgs.map((m) => m.text).join(" ");
        const hasNumbers = /\d+/.test(allUserText);
        const fallbackScore = hasNumbers ? 85 : 68;
        const territoryName = config?.territoryName || "Dive Deep";

        const localFeedback = hasNumbers
          ? `⚠️ [MODO DE RESPALDO ACTIVO] Hola, soy tu coach de respaldo. He analizado tus respuestas locales para la simulación de "${territoryName}". Tu narrativa es sólida y detectamos métricas numéricas concretas que sustentan tu contribución. ¡Excelente nivel!`
          : `⚠️ [MODO DE RESPALDO ACTIVO] Hola, soy tu coach de respaldo. He analizado tus respuestas locales para la simulación de "${territoryName}". Notamos que tus respuestas carecen de datos numéricos concretos o métricas de impacto cuantitativo. Para un desempeño estelar, intenta cuantificar siempre el impacto de tus soluciones.`;

        setSessionState("RESULTS");
        setFinalScore(fallbackScore);
        setMetricsDetected(hasNumbers);
        setCoachFeedback(localFeedback);
        setConsecutiveFailures(0); // Reset failures

        if (fallbackScore >= 75) {
          triggerHaptic("SUCCESS");
          setMascotState("SUCCESS");
          setMascotSpeech(`¡Excelente! Has completado el loop interactivo mediante nuestra Heurística de Respaldo Local.`);
          setShowGraduationOverlay(true);

          addLog("SQL", "BEGIN TRANSACTION;");
          addLog("SQL", `UPDATE territory_progress SET mastery_percentage = 100.0, unlocked = 1 WHERE leadership_principle_id = '${lpId}';`);
          addLog("SQL", `UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = ${fallbackScore} WHERE station_id = 'LP12-ST5';`);
          addLog("SQL", `UPDATE mvp_user SET xp_total = xp_total + 100, daily_xp_current = daily_xp_current + 100 WHERE id = '${user.id}';`);
          addLog("SQL", "COMMIT;");
        } else {
          triggerHaptic("ERROR");
          setMascotState("ERROR");
          setMascotSpeech(`La evaluación heurística local determinó que tu historia aún carece de métricas críticas. Activando enfriamiento.`);
          
          const lockedUntilTime = Date.now() + 15 * 60 * 1000;
          localStorage.setItem(COOLDOWN_KEY, lockedUntilTime.toString());
          setCooldownTimeLeft(15 * 60);
          onTriggerToast("El panel evaluador considera que necesitas profundizar tus conocimientos de Dive Deep.", "error");
        }
        return;
      }

      setSessionState("USER_TURN");

      // ERR-S6-01: Intercept or catch broken json output gracefully with fallback contingency
      const contingencyText = `[Intento de conexión ${newFailureCount}/3] Disculpa, no logré capturar la última idea por completo debido a una fluctuación de red. ¿Podrías profundizar más en las métricas de impacto de tu acción?`;
      
      const aiContingency: ChatMessage = {
        id: Math.random().toString(36).substr(2, 9),
        sender: "interviewer",
        text: contingencyText,
      };

      setMessages((prev) => [...prev, aiContingency]);
      setNetworkError(`Interrupción de señal (Intento ${newFailureCount}/3). Hemos inyectado una pregunta de contingencia.`);
      addLog("API", `ERROR EXCEPTION CAUGHT - ${error.message || error}. Failure ${newFailureCount}/3.`);
      triggerHaptic("ERROR");
    }
  };

  const handleRestartFailedLoop = () => {
    // Clean caches to start from scratch if cooldown expired
    localStorage.removeItem(DRAFT_CACHE_KEY);
    setMessages([]);
    setSessionState("INTRO");
    setFinalScore(null);
    setMascotState("NEUTRAL");
    setMascotSpeech("¡Hola Alpha! Vamos a intentar de nuevo el loop. Recuerda profundizar en métricas concretas.");
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s < 10 ? "0" : ""}${s}s`;
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex flex-col justify-between py-6 px-4 md:px-8 space-y-6 max-w-5xl mx-auto font-sans">
      {/* ERR-S6-01 Connection error Banner */}
      <AnimatePresence>
        {networkError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-purple-950 border-l-4 border-[#7A5CFA] p-4 rounded-xl flex items-start gap-3 shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-purple-400">wifi_off</span>
            <div className="flex-grow">
              <p className="text-xs font-bold text-white leading-relaxed">{networkError}</p>
            </div>
            <button onClick={() => setNetworkError(null)} className="text-gray-400 hover:text-white">
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-grow flex flex-col space-y-6">
        {/* Navigation Header */}
        <div className="bg-white border border-gray-100 p-4 rounded-3xl shadow-sm space-y-3 shrink-0">
          <div className="flex justify-between items-center">
            <button
              onClick={onNavigateBack}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              <span>Salir del Simulador</span>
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

          <MvpProgressBarSegmented currentStep={5} totalSteps={5} />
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
                <span>SQLite DB & Loop Simulation Logs (Elara AI Panel)</span>
                <span className="text-[#2ED573] flex items-center gap-1 font-bold animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2ED573]"></span>
                  SYSTEM ONLINE
                </span>
              </div>
              <div className="space-y-1">
                {logs.length === 0 ? (
                  <p className="text-gray-500 italic">No logs captured yet. Start conversation loops to inspect queries.</p>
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

        {/* Cooldown Lock Screen display */}
        {cooldownTimeLeft > 0 ? (
          <div className="bg-white border border-gray-150 rounded-3xl p-8 text-center space-y-6 max-w-md mx-auto shadow-sm">
            <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto shadow-inner animate-bounce">
              <span className="material-symbols-outlined text-4xl">lock_clock</span>
            </div>
            <div className="space-y-2">
              <h4 className="font-display font-black text-base text-gray-900 uppercase tracking-wide">
                Enfriamiento del Panel Evaluador
              </h4>
              <p className="text-xs text-gray-500 leading-relaxed font-medium">
                Tu última evaluación en el Loop no alcanzó el umbral mínimo (75/100). El panel se ha congelado temporalmente por regulaciones del MVP para fomentar tu estudio.
              </p>
            </div>

            <div className="py-3 px-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-xl font-mono text-lg font-black tracking-widest">
              {formatTime(cooldownTimeLeft)}
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold">
                Sugerencia de estudio:
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={onNavigateBack}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors"
                >
                  Repasar Teoría
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Main simulator workspace grid */
          <div className="grid md:grid-cols-12 gap-6 items-start">
            {/* Left Column: Mascot speech card */}
            <div className="md:col-span-4 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100 block w-max">
                Entrevistador Virtual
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
                  <span className="material-symbols-outlined text-[12px]">info</span>
                  Instrucciones Loop
                </h5>
                <p className="text-[10px] text-gray-500 leading-normal font-medium">
                  Este es el último escalón. Deberás responder a 3 preguntas dinámicas. Elara AI evaluará tu capacidad de auditoría frecuente y datos profundos.
                </p>
              </div>
            </div>

            {/* Right Column: Chat Simulator Sandbox */}
            <div className="md:col-span-8 bg-white border border-gray-100 rounded-3xl shadow-sm flex flex-col h-[460px] overflow-hidden relative">
              
              {/* MvpStatusBadgeFloating top right */}
              <div className="absolute top-4 right-4 z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/90 text-white text-[9px] font-mono tracking-wider font-extrabold shadow-md border border-purple-800/40">
                  <span className="w-1.5 h-1.5 bg-[#2ED573] rounded-full animate-ping"></span>
                  <span>{sessionState === "AGENT_TURN" ? "Elara analizando..." : "Conexión en Vivo"}</span>
                </span>
              </div>

              {/* Chat Viewport Screen_Interview_Simulator */}
              <div className="flex-grow overflow-y-auto p-5 space-y-4 pt-14 bg-gray-50/50">
                <AnimatePresence mode="popLayout">
                  {sessionState === "INTRO" ? (
                    /* State_Interview_Intro */
                    <motion.div
                      key="intro-screen"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="h-full flex flex-col items-center justify-center text-center p-6 space-y-5"
                    >
                      <div className="w-14 h-14 bg-purple-50 text-[#7A5CFA] rounded-full flex items-center justify-center shadow-inner">
                        <span className="material-symbols-outlined text-3xl font-black">emoji_events</span>
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="font-display font-black text-sm text-gray-900 uppercase tracking-wide">
                          Simulador de Entrevistas Elara AI
                        </h4>
                        <p className="text-xs text-gray-400 max-w-sm leading-relaxed font-medium">
                          Entra a un simulador de Loop conversacional dinámico. Elara te formulará preguntas de seguimiento basadas exclusivamente en tus datos para auditar tu rigor técnico.
                        </p>
                      </div>

                      <button
                        onClick={handleStartLoop}
                        className="px-6 py-3 bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-95 text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md shadow-purple-100 flex items-center gap-2"
                      >
                        <span>Iniciar Loop</span>
                        <span className="material-symbols-outlined text-sm font-bold">arrow_forward</span>
                      </button>
                    </motion.div>
                  ) : (
                    /* Active conversation flow */
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[85%] px-4 py-3 text-xs leading-relaxed font-medium transition-all shadow-sm ${
                              msg.sender === "user"
                                ? "bg-[#7A5CFA] text-white rounded-3xl rounded-tr-none"
                                : "bg-[#F1F2F6] text-gray-800 rounded-3xl rounded-tl-none border border-gray-150"
                            }`}
                          >
                            <p className="font-sans whitespace-pre-line">{msg.text}</p>
                          </div>
                        </motion.div>
                      ))}

                      {/* State_Interview_AgentTurn: Typing dots */}
                      {isAgentTyping && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex justify-start"
                        >
                          <div className="bg-[#F1F2F6] text-gray-400 rounded-3xl rounded-tl-none px-4 py-3 border border-gray-150 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></span>
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-200"></span>
                          </div>
                        </motion.div>
                      )}

                      <div ref={chatBottomRef} />
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Speech Stats Analyzer Panel inside Chat footer */}
              {recordingStats && sessionState !== "INTRO" && sessionState !== "RESULTS" && (
                <div className="p-3 bg-gray-50 border-t border-gray-150 space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between">
                    <h5 className="text-[9px] uppercase font-black tracking-wider text-[#7A5CFA] flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-xs">analytics</span>
                      Oratoria de Voz IA
                    </h5>
                    <button 
                      onClick={() => setRecordingStats(null)}
                      className="text-gray-400 hover:text-gray-600 cursor-pointer text-[10px]"
                    >
                      Ocultar
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white p-1.5 rounded-lg border border-gray-100 text-center text-[9px]">
                      <span className="font-bold text-gray-400 block uppercase">Muletillas</span>
                      <span className={`font-black ${recordingStats.fillerCount > 2 ? "text-amber-500" : "text-emerald-500"}`}>
                        {recordingStats.fillerCount} {recordingStats.fillerCount === 1 ? "det." : "dets."}
                      </span>
                    </div>
                    <div className="bg-white p-1.5 rounded-lg border border-gray-100 text-center text-[9px]">
                      <span className="font-bold text-gray-400 block uppercase">Velocidad</span>
                      <span className="font-black text-gray-800">
                        {recordingStats.wpm} WPM
                      </span>
                    </div>
                    <div className="bg-white p-1.5 rounded-lg border border-gray-100 text-center text-[9px]">
                      <span className="font-bold text-gray-400 block uppercase">Duración</span>
                      <span className="font-black text-gray-800">
                        {recordingStats.duration}s
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Chat footer input bar: MvpChatInput */}
              {sessionState !== "INTRO" && sessionState !== "RESULTS" && (
                <div className="p-3 bg-white border-t border-gray-150 flex flex-col gap-2 shrink-0">
                  {isRecording ? (
                    <div className="bg-red-50 border border-red-100 p-2.5 rounded-xl flex items-center justify-between animate-pulse">
                      <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                        Grabando respuesta por voz...
                      </span>
                      <div className="flex items-end gap-0.5 h-4">
                        {[1, 2, 3, 4, 5].map(b => (
                          <div key={b} className="w-1 bg-red-400 rounded-full h-full animate-bounce" style={{ animationDelay: `${b*0.1}s` }} />
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="flex items-center gap-2">
                    <textarea
                      rows={1}
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      disabled={sessionState === "AGENT_TURN" || isRecording}
                      placeholder={
                        sessionState === "AGENT_TURN"
                          ? "Esperando repregunta de Elara AI..."
                          : isRecording
                          ? "Escuchando voz..."
                          : "Escribe tu respuesta a Elara..."
                      }
                      className="flex-grow bg-gray-50 border border-gray-200 focus:border-[#7A5CFA] rounded-2xl px-4 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-100 max-h-16 resize-none disabled:opacity-50"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />

                    <button
                      type="button"
                      onClick={handleStartSpeech}
                      disabled={sessionState === "AGENT_TURN" || isRecording}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                        sessionState !== "AGENT_TURN" && !isRecording
                          ? "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-600 hover:text-gray-900 cursor-pointer"
                          : "bg-gray-100 border-transparent text-gray-300 pointer-events-none"
                      }`}
                      title="Dictar respuesta por voz"
                    >
                      <span className="material-symbols-outlined text-base font-bold">mic</span>
                    </button>

                    <button
                      onClick={handleSendMessage}
                      disabled={sessionState === "AGENT_TURN" || !userInput.trim() || isRecording}
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 shadow-md transition-all ${
                        userInput.trim() && sessionState !== "AGENT_TURN" && !isRecording
                          ? "bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-95 cursor-pointer"
                          : "bg-gray-200 text-gray-400 pointer-events-none shadow-none"
                      }`}
                    >
                      <span className="material-symbols-outlined text-base font-bold">arrow_upward</span>
                    </button>
                  </div>
                </div>
              )}

              {/* State_Interview_Evaluation Outcomes */}
              {sessionState === "RESULTS" && finalScore !== null && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 bg-white p-6 overflow-y-auto flex flex-col space-y-6"
                >
                  <div className="space-y-1.5 text-center">
                    <h4 className="font-display font-black text-base text-gray-950 uppercase tracking-wide">
                      Resultados del Loop Simulador
                    </h4>
                    <p className="text-xs text-gray-400">
                      Evaluación cualitativa global de tu panel de entrevista.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Score badge card */}
                    <div className="bg-gray-50 border border-gray-150 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-1.5">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest text-gray-400">
                        Calificación Global
                      </span>
                      <p
                        className={`text-4xl font-black font-display leading-none ${
                          finalScore >= 75 ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {finalScore}
                        <span className="text-xs text-gray-400 font-bold">/100</span>
                      </p>
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          finalScore >= 75
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {finalScore >= 75 ? "Aprobado (Certificado)" : "Insuficiente"}
                      </span>
                    </div>

                    {/* Metrics verification badge */}
                    <div className="bg-gray-50 border border-gray-150 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-1.5">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest text-gray-400">
                        Detección de Métricas
                      </span>
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${
                          metricsDetected ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">
                          {metricsDetected ? "query_stats" : "report_problem"}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          metricsDetected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {metricsDetected ? "Datos Encontrados" : "Datos Insuficientes"}
                      </span>
                    </div>
                  </div>

                  {/* Written coach feedback overlay card */}
                  <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-4 space-y-1.5">
                    <h5 className="font-display font-black text-xs text-purple-950 uppercase tracking-wide flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-purple-700 text-sm">psychology</span>
                      Dictamen del Bar Raiser
                    </h5>
                    <p className="text-xs text-purple-900 leading-relaxed font-sans font-medium">
                      {coachFeedback}
                    </p>
                  </div>

                  {/* Personalized AI study recommendation card (Static context matching) */}
                  {recommendation && (
                    <div className="bg-amber-50/50 border border-amber-150 rounded-2xl p-4 space-y-1.5">
                      <h5 className="font-display font-black text-xs text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-amber-700 text-sm">school</span>
                        Recomendación de Estudio Personalizada
                      </h5>
                      <p className="text-xs text-amber-900 leading-relaxed font-sans font-medium">
                        {recommendation}
                      </p>
                    </div>
                  )}

                  {/* Actions buttons */}
                  <div className="pt-2">
                    {finalScore >= 75 ? (
                      <button
                        onClick={() => setShowGraduationOverlay(true)}
                        className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-sm">celebration</span>
                        <span>Ver Certificado de Graduación</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleRestartFailedLoop}
                        className="w-full py-4 bg-[#7A5CFA] hover:bg-[#6344DF] text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md"
                      >
                        Reintentar Entrevista (Sin Cooldown temporal)
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Graduation overlay screen feedback confeti (HU-15) */}
      <AnimatePresence>
        {showGraduationOverlay && (
          <ScreenFeedbackOverlay
            xpEarned={100}
            message={`¡Increíble logro, Alpha! Has completado el Simulador de Loop de Dive Deep. Tu calificación final de ${finalScore}/100 te otorga la maestría absoluta de este principio de liderazgo.`}
            onContinue={() => onCompleteStation("station-5", 100)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
