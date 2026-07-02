import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, StationState, MascotState } from "../types";
import MvpProgressBarSegmented from "./MvpProgressBarSegmented";
import MvpOctopusWidget from "./MvpOctopusWidget";
import MvpBadgeTag from "./MvpBadgeTag";
import ScreenFeedbackOverlay from "./ScreenFeedbackOverlay";

interface ScreenDecisionTreeRunnerProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
  onLoseLife?: () => void;
}

interface DecisionStep {
  id: string;
  text: string;
}

interface TreeSequence {
  index: number;
  title: string;
  incidentDescription: string;
  solutionOrder: DecisionStep[];
  timeLimitSeconds: number;
}

interface AnalyticsLog {
  id: string;
  timestamp: string;
  type: "ANALYTICS" | "SQL" | "HAPTIC";
  message: string;
  details?: any;
}

export default function ScreenDecisionTreeRunner({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast,
  onLoseLife
}: ScreenDecisionTreeRunnerProps) {
  // 3 sequential incident scenarios as requested
  const sequences: TreeSequence[] = [
    {
      index: 1,
      title: "Caída de Base de Datos de Órdenes",
      incidentDescription: "Durante las horas pico de pedidos, la base de datos de órdenes muestra un aumento del 300% en latencia y una caída abrupta del 15% en las confirmaciones de compra. El equipo reporta que 'el sistema se siente lento'.",
      solutionOrder: [
        { id: "s1-p1", text: "Analizar la telemetría de CloudWatch y latencias de base de datos." },
        { id: "s1-p2", text: "Aislar el microservicio corrupto de procesamiento de pagos." },
        { id: "s1-p3", text: "Auditar los commits y deploys recientes en producción." }
      ],
      timeLimitSeconds: 30
    },
    {
      index: 2,
      title: "Cuello de Botella en Logística y Envíos",
      incidentDescription: "Las métricas consolidadas muestran un retraso promedio de 48 horas en la entrega de paquetes de la zona norte. Los reportes globales están en verde, pero las quejas individuales de clientes se están disparando.",
      solutionOrder: [
        { id: "s2-p1", text: "Analizar el tiempo promedio de tránsito por región y transportista detalladamente." },
        { id: "s2-p2", text: "Auditar muestras individuales y crudas de tickets de entrega fallida." },
        { id: "s2-p3", text: "Renegociar el acuerdo de nivel de servicio (SLA) con el transportista defectuoso." }
      ],
      timeLimitSeconds: 35
    },
    {
      index: 3,
      title: "Pérdida de Conversión en Pasarela de Pagos",
      incidentDescription: "El checkout de la aplicación móvil muestra una caída del 8% de conversión. El procesador de pagos indica 'operación normal (HTTP 200)' en su dashboard público principal.",
      solutionOrder: [
        { id: "s3-p1", text: "Extraer logs de red y errores de transacción HTTP crudos del checkout." },
        { id: "s3-p2", text: "Recrear e inspeccionar la sesión de usuario afectada usando el ID de dispositivo." },
        { id: "s3-p3", text: "Desplegar un hotfix de emergencia para corregir la API de pagos." }
      ],
      timeLimitSeconds: 30
    }
  ];

  // Screen States: "INIT" | "COUNTDOWN" | "TIMEOUT" | "RESULT"
  const [screenState, setScreenState] = useState<"INIT" | "COUNTDOWN" | "TIMEOUT" | "RESULT">("INIT");
  const [currentSeqIndex, setCurrentSeqIndex] = useState<number>(0);
  const currentSequence = sequences[currentSeqIndex];

  // Drag and Drop ordering state
  const [orderedItems, setOrderedItems] = useState<DecisionStep[]>([]);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  // Timer state
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [successCount, setSuccessCount] = useState<number>(0);

  // Mascot and Overlay states
  const [mascotState, setMascotState] = useState<MascotState>("NEUTRAL");
  const [mascotSpeech, setMascotSpeech] = useState<string>("¡Hola Alpha! Enfrentemos este incidente crítico con todo el rigor de Dive Deep.");
  const [showFeedbackOverlay, setShowFeedbackOverlay] = useState<boolean>(false);
  const [showResultCard, setShowResultCard] = useState<boolean>(false);
  const [isValidationCorrect, setIsValidationCorrect] = useState<boolean>(false);

  // Telemetry Console
  const [logs, setLogs] = useState<AnalyticsLog[]>([]);
  const [isLogPanelExpanded, setIsLogPanelExpanded] = useState<boolean>(true);

  // Guards
  const [isCompletedGuard, setIsCompletedGuard] = useState<boolean>(false);

  // Audio / Haptic simulation helpers
  const triggerHaptic = (type: "LIGHT" | "SUCCESS" | "ERROR") => {
    let message = "haptic_feedback: light vibration emitted";
    if (type === "SUCCESS") message = "haptic_feedback: DOUBLE SUCCESS PULSE EMITTED (Success chime played)";
    if (type === "ERROR") message = "haptic_feedback: LONG ERROR VIBRATION EMITTED (Alert tone played)";

    addLog("HAPTIC", message);
    console.log(`[HapticService] ${message}`);
  };

  const addLog = (type: "ANALYTICS" | "SQL" | "HAPTIC", message: string, details?: any) => {
    const newLog: AnalyticsLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      details
    };
    setLogs(prev => [newLog, ...prev]);
  };

  // Fisher-Yates Shuffle that guarantees the order is NOT the solution order
  const shuffleItemsAndVerify = (items: DecisionStep[]): DecisionStep[] => {
    let shuffled = [...items];
    let isSame = true;
    let attempts = 0;

    while (isSame && attempts < 100) {
      shuffled = shuffled.sort(() => Math.random() - 0.5);
      // Check if they are identical to solution
      isSame = shuffled.every((val, index) => val.id === items[index].id);
      attempts++;
    }
    return shuffled;
  };

  // State_Tree_Init: Simulate asynchronous loading of sequence and metadata (600ms)
  useEffect(() => {
    // Analytics: Station Entry
    addLog("ANALYTICS", "track_event: station_entry", { lp_id: "LP-12", station_id: "LP12-ST3" });
    console.log("Analytics: track_event('station_entry', { lp_id: 'LP-12', station_id: 'LP12-ST3' })");

    loadSequence(0);
  }, []);

  const loadSequence = (index: number) => {
    setScreenState("INIT");
    setMascotState("NEUTRAL");
    setMascotSpeech("Cargando base de conocimientos del incidente...");
    setShowResultCard(false);

    setTimeout(() => {
      const seq = sequences[index];
      const randomized = shuffleItemsAndVerify(seq.solutionOrder);
      setOrderedItems(randomized);
      setTimeLeft(seq.timeLimitSeconds);
      setScreenState("COUNTDOWN");
      setIsPaused(false);
      setMascotState("NEUTRAL");
      setMascotSpeech(`¡Incidente #${seq.index} activo! Reordena los pasos verticalmente y presiona "Validar Secuencia" antes de que el reloj expire.`);
      addLog("ANALYTICS", "track_event: decision_tree_step_start", { step_index: seq.index });
    }, 600); // 600ms shimmer effect as requested in HU-05/State_Tree_Init
  };

  // Timer Tick implementation (continuous decrecer)
  useEffect(() => {
    if (screenState !== "COUNTDOWN" || isPaused) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0.1) {
          clearInterval(interval);
          handleTimeout();
          return 0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);

    return () => clearInterval(interval);
  }, [screenState, isPaused]);

  // ERR-S4-01: Handle app minimized / tab blur (pause and restore timer)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPaused(true);
        addLog("ANALYTICS", "track_event: app_paused_timer_saved", { time_left_seconds: timeLeft });
        console.log(`[ERR-S4-01] Tab hidden. Saved time: ${timeLeft}s`);
      } else {
        setIsPaused(false);
        addLog("ANALYTICS", "track_event: app_resumed_timer_restored");
        console.log(`[ERR-S4-01] Tab visible. Restored countdown from ${timeLeft}s`);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [timeLeft]);

  // Handle Timeout event (State_Tree_Timeout)
  const handleTimeout = () => {
    setScreenState("TIMEOUT");
    triggerHaptic("ERROR");
    setMascotState("ERROR");
    setMascotSpeech("El tiempo ha expirado. En Amazon, la parálisis por análisis ante incidentes graves afecta el Bias for Action y debilita el Dive Deep.");
    setIsValidationCorrect(false);
    setShowResultCard(true);

    if (onLoseLife) {
      onLoseLife();
    }

    // Track timeout analytics
    addLog("ANALYTICS", "track_event: decision_tree_timeout", { step_index: currentSequence.index });
    console.log(`Analytics: track_event('decision_tree_timeout', { step_index: ${currentSequence.index} })`);
  };

  // Validate the sequence (State_Tree_Result)
  const handleValidateSequence = () => {
    if (screenState !== "COUNTDOWN") return;

    // Freeze timer / interface immediately (Inmutabilidad Post-Envío)
    setScreenState("RESULT");
    setIsPaused(true);

    const isCorrect = orderedItems.every(
      (item, idx) => item.id === currentSequence.solutionOrder[idx].id
    );

    setIsValidationCorrect(isCorrect);
    setShowResultCard(true);

    if (isCorrect) {
      setSuccessCount(prev => prev + 1);
      triggerHaptic("SUCCESS");
      setMascotState("SUCCESS");
      setMascotSpeech("¡Secuencia correcta! Has aislado la causa raíz de forma lógica y rápida, asegurando el estándar operativo de Dive Deep.");
      
      addLog("ANALYTICS", "track_event: decision_tree_validated", { 
        steps_correct: true, 
        time_remaining_seconds: Math.floor(timeLeft) 
      });
      console.log(`Analytics: track_event('decision_tree_validated', { steps_correct: true, time_remaining_seconds: ${Math.floor(timeLeft)} })`);
    } else {
      triggerHaptic("ERROR");
      setMascotState("ERROR");
      setMascotSpeech("El orden de resolución no es el óptimo. Saltarse pasos lógicos o no auditar los datos crudos primero viola el método de resolución sistémica.");
      
      if (onLoseLife) {
        onLoseLife();
      }

      addLog("ANALYTICS", "track_event: decision_tree_validated", { 
        steps_correct: false, 
        time_remaining_seconds: Math.floor(timeLeft) 
      });
      console.log(`Analytics: track_event('decision_tree_validated', { steps_correct: false, time_remaining_seconds: ${Math.floor(timeLeft)} })`);
    }
  };

  // Move forward to next sequence or complete station
  const handleNextAction = () => {
    if (currentSeqIndex < 2) {
      // Proceed to next sequence
      setCurrentSeqIndex(prev => prev + 1);
      loadSequence(currentSeqIndex + 1);
    } else {
      // End of all 3 sequences. Compute final result (Cascade unlock rule)
      const finalPassed = successCount >= 2;

      if (finalPassed) {
        // Successful unlock and SQLite persistent write
        setShowFeedbackOverlay(true);

        // SQLite transactions simulator
        addLog("SQL", "BEGIN TRANSACTION;");
        addLog("SQL", "UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = 100.0 WHERE station_id = 'LP12-ST3';");
        addLog("SQL", "UPDATE mvp_station_progress SET status = 'UNLOCKED' WHERE station_id = 'LP12-ST4';");
        addLog("SQL", `UPDATE mvp_user SET xp_total = xp_total + 100, daily_xp_current = daily_xp_current + 100 WHERE id = '${user.id}';`);
        addLog("SQL", "COMMIT;");

        addLog("ANALYTICS", "track_event: station_completed", { 
          lp_id: "LP-12", 
          station_id: "LP12-ST3", 
          success_sequences: successCount,
          passed: true 
        });
      } else {
        // Did not pass (less than 2 successful sequences)
        onTriggerToast("No has alcanzado la precisión requerida (mínimo 2 correctas). Intentemos el simulador desde el inicio.", "error");
        // Reset to first sequence
        setSuccessCount(0);
        setCurrentSeqIndex(0);
        loadSequence(0);
      }
    }
  };

  // HTML5 Drag and drop handlers with 200ms transition effects
  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (screenState !== "COUNTDOWN") return;
    e.dataTransfer.setData("text/plain", index.toString());
    setDraggingIndex(index);
    triggerHaptic("LIGHT");
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    if (screenState !== "COUNTDOWN") return;
    e.preventDefault(); // allow drop
    if (draggingIndex === null || draggingIndex === index) return;

    // Live re-order array
    const newList = [...orderedItems];
    const draggedItem = newList[draggingIndex];
    newList.splice(draggingIndex, 1);
    newList.splice(index, 0, draggedItem);
    setOrderedItems(newList);
    setDraggingIndex(index);
  };

  const handleDragEnd = () => {
    setDraggingIndex(null);
  };

  // Manual fallback up/down arrows for alternative accessibility in iframes
  const handleMoveUp = (index: number) => {
    if (screenState !== "COUNTDOWN" || index === 0) return;
    const newList = [...orderedItems];
    const temp = newList[index];
    newList[index] = newList[index - 1];
    newList[index - 1] = temp;
    setOrderedItems(newList);
    triggerHaptic("LIGHT");
  };

  const handleMoveDown = (index: number) => {
    if (screenState !== "COUNTDOWN" || index === orderedItems.length - 1) return;
    const newList = [...orderedItems];
    const temp = newList[index];
    newList[index] = newList[index + 1];
    newList[index + 1] = temp;
    setOrderedItems(newList);
    triggerHaptic("LIGHT");
  };

  // Calculate percentage for timer bar
  const maxTime = currentSequence.timeLimitSeconds;
  const timerPercentage = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100));

  // Determine timer bar color based on percentage
  const getTimerColor = () => {
    if (timerPercentage >= 40) return "#2ED573"; // Green
    if (timerPercentage >= 15) return "#FFA502"; // Orange
    return "#FF4757"; // Red
  };

  const isTimerLow = timerPercentage < 15;

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex flex-col justify-between py-6 px-4 md:px-8 space-y-6 max-w-5xl mx-auto font-sans">
      
      {/* State_Tree_Init: loading state with full shimmer effects */}
      <AnimatePresence mode="wait">
        {screenState === "INIT" ? (
          <motion.div
            key="shimmer-loading"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex flex-col justify-center items-center py-16 space-y-6"
          >
            <div className="w-full max-w-2xl bg-white border border-gray-100 p-8 rounded-[32px] space-y-6 animate-pulse shadow-sm">
              <div className="h-6 bg-gray-200 rounded-full w-1/4"></div>
              <div className="h-10 bg-gray-200 rounded-full w-2/3"></div>
              
              <div className="space-y-4 pt-4">
                <div className="h-20 bg-gray-100 rounded-2xl w-full"></div>
                <div className="h-14 bg-gray-100 rounded-xl w-full"></div>
                <div className="h-14 bg-gray-100 rounded-xl w-full"></div>
                <div className="h-14 bg-gray-100 rounded-xl w-full"></div>
              </div>
            </div>
            <p className="text-[11px] font-mono text-purple-600 font-bold uppercase tracking-wider animate-pulse">
              Descargando escenario del incidente crítico...
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="tree-active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-grow flex flex-col space-y-6"
          >
            {/* Top Hub Navigation and Segmented progress */}
            <div className="bg-white border border-gray-100 p-4 rounded-3xl shadow-sm space-y-3">
              <div className="flex justify-between items-center">
                <button
                  onClick={onNavigateBack}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">arrow_back</span>
                  <span>Volver al Territorio</span>
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-amber-50 border border-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                    Puntaje: {successCount}/3 Correctas
                  </span>
                  <button
                    onClick={() => setIsLogPanelExpanded(!isLogPanelExpanded)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono font-extrabold border transition-all ${
                      isLogPanelExpanded
                        ? "bg-[#7A5CFA] border-[#7A5CFA] text-white"
                        : "bg-purple-50/50 border-purple-100 text-[#7A5CFA] hover:bg-purple-50"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12px] font-bold">terminal</span>
                    <span>Consola {isLogPanelExpanded ? "▲" : "▼"}</span>
                  </button>
                </div>
              </div>

              {/* Segmented Lesson progress */}
              <MvpProgressBarSegmented currentStep={3} totalSteps={3} />

              {/* MvpTimerBar decreasing progress bar under the segment progress */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center text-[10px] font-mono text-gray-500 px-1">
                  <span className="font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px] animate-spin-slow">timer</span>
                    TIEMPO RESTANTE
                  </span>
                  <span className={`font-black ${isTimerLow ? "text-[#FF4757] animate-pulse" : ""}`}>
                    {timeLeft.toFixed(1)}s
                  </span>
                </div>
                
                <div className="w-full h-3.5 bg-gray-100 rounded-full overflow-hidden p-0.5 border border-gray-200/50 relative">
                  <motion.div
                    className="h-full rounded-full transition-all duration-100"
                    style={{
                      width: `${timerPercentage}%`,
                      backgroundColor: getTimerColor(),
                    }}
                    animate={isTimerLow ? { opacity: [0.6, 1, 0.6] } : {}}
                    transition={{ repeat: Infinity, duration: 0.5 }}
                  />
                </div>
              </div>
            </div>

            {/* Simulated Live Analytics and SQLite Terminal Console */}
            <AnimatePresence>
              {isLogPanelExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-[#0E0B1F] text-[#A9B1D6] rounded-2xl p-4 border border-purple-900/30 shadow-inner font-mono text-[10px] overflow-hidden flex flex-col space-y-2 max-h-48 overflow-y-auto"
                >
                  <div className="flex justify-between items-center text-[9px] text-purple-400 uppercase tracking-widest border-b border-purple-950 pb-1.5 font-bold">
                    <span>Telemetría de Incidentes y Consola SQLite (Dive Deep ST-3)</span>
                    <span className="animate-pulse text-[#2ED573] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2ED573]"></span>
                      SYSTEM ONLINE
                    </span>
                  </div>
                  <div className="space-y-1 leading-relaxed">
                    {logs.length === 0 ? (
                      <p className="text-gray-500 italic">No hay logs generados todavía. Interactúa con las tarjetas para registrar eventos.</p>
                    ) : (
                      logs.map(log => (
                        <div key={log.id} className="flex items-start gap-1.5">
                          <span className="text-gray-500 shrink-0">[{log.timestamp}]</span>
                          <span className={`font-black shrink-0 ${
                            log.type === "SQL" ? "text-amber-400" : log.type === "HAPTIC" ? "text-cyan-400" : "text-[#2ED573]"
                          }`}>
                            {log.type}:
                          </span>
                          <span className="text-gray-200">{log.message}</span>
                          {log.details && (
                            <span className="text-purple-300 text-[9px] bg-purple-950/60 px-1 rounded ml-1">
                              {JSON.stringify(log.details)}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Split Screen Layout: Left Incident Description & Mascot | Right Sortable Decision Tree */}
            <div className="grid md:grid-cols-12 gap-6 items-start">
              
              {/* Left Column (Mascot and Description) */}
              <div className="md:col-span-5 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-5">
                <div className="space-y-1.5">
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                    Incidente Crítico #{currentSequence.index} de 3
                  </span>
                  <h3 className="font-display font-black text-lg text-gray-950 leading-tight">
                    {currentSequence.title}
                  </h3>
                </div>

                <div className="p-4 bg-gray-50 border border-gray-150 rounded-2xl">
                  <p className="text-xs text-gray-600 leading-relaxed font-sans font-medium">
                    {currentSequence.incidentDescription}
                  </p>
                </div>

                <hr className="border-gray-100" />

                {/* Live Mascot widget with feedback */}
                <div className="flex flex-col items-center py-2 bg-purple-50/20 border border-purple-100/30 rounded-2xl">
                  <MvpOctopusWidget 
                    state={mascotState} 
                    size={110} 
                    showBubble={true}
                    bubbleText={mascotSpeech}
                  />
                </div>
              </div>

              {/* Right Column (Decision Tree Drag/Drop Container) */}
              <div className="md:col-span-7 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-6">
                <div className="space-y-1">
                  <h4 className="font-display font-black text-sm text-gray-950 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#7A5CFA] text-base">alt_route</span>
                    Secuencia del Árbol de Decisiones
                  </h4>
                  <p className="text-xs text-gray-500 font-sans leading-relaxed">
                    Arrastra de forma vertical u ordena usando los botones para lograr la secuencia óptima desde la alerta hasta el despliegue del fix.
                  </p>
                </div>

                {/* MvpDragDropContainer with 200ms layout animations */}
                <div className="space-y-3 p-1.5 bg-gray-50 border border-gray-150 rounded-[24px]">
                  <AnimatePresence mode="popLayout">
                    {orderedItems.map((item, index) => {
                      const isDragging = draggingIndex === index;
                      const isLocked = screenState === "TIMEOUT" || screenState === "RESULT";

                      return (
                        <motion.div
                          key={item.id}
                          layout
                          transition={{ type: "spring", stiffness: 300, damping: 25, duration: 0.2 }}
                          draggable={!isLocked}
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDragEnd={handleDragEnd}
                          id={`sortable-card-${item.id}`}
                          className={`relative select-none p-4 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                            isDragging 
                              ? "scale-[1.02] bg-purple-50 border-[#7A5CFA] opacity-90 shadow-md cursor-grabbing" 
                              : isLocked 
                              ? "bg-gray-100 border-gray-200 text-gray-400 pointer-events-none" 
                              : "bg-white border-gray-150 hover:bg-gray-50/50 cursor-grab"
                          }`}
                          style={{
                            borderWidth: "1.5px"
                          }}
                        >
                          {/* Left Drag indicator / numbers */}
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-purple-50 border border-purple-100 text-[10px] font-mono font-black text-[#7A5CFA]">
                              {index + 1}
                            </div>
                            
                            {!isLocked && (
                              <span className="material-symbols-outlined text-gray-400 text-lg select-none">
                                drag_indicator
                              </span>
                            )}

                            <p className="text-xs font-semibold text-gray-800 leading-normal font-sans pr-4">
                              {item.text}
                            </p>
                          </div>

                          {/* Fallback Buttons for ultimate multi-platform reliability (HU-10 physics support) */}
                          {!isLocked && (
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleMoveUp(index); }}
                                disabled={index === 0}
                                className={`p-1.5 rounded-md hover:bg-gray-100 transition-colors ${
                                  index === 0 ? "text-gray-200" : "text-gray-500"
                                }`}
                              >
                                <span className="material-symbols-outlined text-sm font-black leading-none">expand_less</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleMoveDown(index); }}
                                disabled={index === orderedItems.length - 1}
                                className={`p-1.5 rounded-md hover:bg-gray-100 transition-colors ${
                                  index === orderedItems.length - 1 ? "text-gray-200" : "text-gray-500"
                                }`}
                              >
                                <span className="material-symbols-outlined text-sm font-black leading-none">expand_more</span>
                              </button>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Verify Sequence control button */}
                {screenState === "COUNTDOWN" && (
                  <button
                    onClick={handleValidateSequence}
                    className="w-full py-4 bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-[0.98] text-white font-display font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-md shadow-purple-100 flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm font-black">verified_user</span>
                    <span>Validar Secuencia</span>
                  </button>
                )}

                {/* Interactive Results Alert Modal (HU-11 Outcome flow) */}
                <AnimatePresence>
                  {showResultCard && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 15 }}
                      className={`p-5 rounded-2xl border flex flex-col sm:flex-row gap-4 items-start ${
                        isValidationCorrect 
                          ? "bg-emerald-50/50 border-emerald-200 text-emerald-950" 
                          : "bg-red-50/50 border-red-200 text-red-950"
                      }`}
                    >
                      <div className={`p-3 rounded-xl shrink-0 ${isValidationCorrect ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                        <span className="material-symbols-outlined text-xl">
                          {isValidationCorrect ? "task_alt" : "gpp_maybe"}
                        </span>
                      </div>
                      
                      <div className="space-y-3 flex-grow">
                        <div className="space-y-1">
                          <h4 className="font-display font-black text-xs uppercase tracking-wider">
                            {isValidationCorrect ? "¡Validación Exitosa!" : "Secuencia Errónea"}
                          </h4>
                          <p className="text-xs leading-relaxed font-sans font-medium">
                            {isValidationCorrect 
                              ? "Fabuloso. Has completado el orden de mitigación de forma excelente. Te otorgamos +20 XP parciales."
                              : screenState === "TIMEOUT"
                              ? "El tiempo ha expirado. En Amazon, la parálisis por análisis ante incidentes graves afecta el Bias for Action y debilita el Dive Deep."
                              : "La secuencia seleccionada contiene saltos de paso incoherentes. Auditar las métricas del sistema y logs crudos siempre precede a la corrección del código."
                            }
                          </p>
                        </div>

                        <button
                          onClick={handleNextAction}
                          className={`px-5 py-2.5 font-display font-black text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-sm ${
                            isValidationCorrect
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-red-600 hover:bg-red-700 text-white"
                          }`}
                        >
                          {currentSeqIndex < 2 ? "Siguiente Incidente" : "Finalizar Simulación"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* ScreenFeedbackOverlay for final successful completed station */}
      <AnimatePresence>
        {showFeedbackOverlay && (
          <ScreenFeedbackOverlay 
            xpEarned={100}
            message={`¡Increíble, Alpha! Completaste el simulador de incidentes en tiempo real de Dive Deep con éxito (${successCount} de 3 resueltos correctamente). Has certificado tus habilidades operativas.`}
            onContinue={() => onCompleteStation("station-3", 100)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
