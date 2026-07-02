import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import territoryConfig from "../data/lp_12_dive_deep.json";
import { UserProfile, StationState } from "../types";
import MvpProgressBarSegmented from "./MvpProgressBarSegmented";
import MvpOctopusWidget from "./MvpOctopusWidget";
import MvpBadgeTag from "./MvpBadgeTag";
import MvpFlashcard from "./MvpFlashcard";
import MvpTextCard from "./MvpTextCard";
import ScreenFeedbackOverlay from "./ScreenFeedbackOverlay";

interface ScreenLessonRunnerProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
}

interface AnalyticsLog {
  id: string;
  timestamp: string;
  type: "ANALYTICS" | "SQL";
  message: string;
  details?: any;
}

export default function ScreenLessonRunner({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast
}: ScreenLessonRunnerProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [flippedCards, setFlippedCards] = useState<string[]>([]);
  const [showFeedbackOverlay, setShowFeedbackOverlay] = useState<boolean>(false);
  const [logs, setLogs] = useState<AnalyticsLog[]>([]);
  const [isLogPanelExpanded, setIsLogPanelExpanded] = useState<boolean>(false);
  
  // Double-tap and re-render protection guards
  const [isCompletedGuard, setIsCompletedGuard] = useState<boolean>(false);

  // Behavior list for MvpTextCard on step 1 (Intro)
  const introBehaviors = [
    { id: "b1", text: "Mantenerse conectado con los detalles de todos los niveles operativos.", completed: true },
    { id: "b2", text: "Realizar auditorías minuciosas y periódicas del flujo de datos.", completed: true },
    { id: "b3", text: "Dudar profundamente cuando las anécdotas individuales contradicen las métricas consolidadas.", completed: true }
  ];

  // Behaviors for step 3 (Checklist de Consolidación)
  const consolidationBehaviors = [
    { id: "c1", text: "Entiendo que Dive Deep no es micromanagement sino control selectivo del estándar.", completed: false },
    { id: "c2", text: "Comprendo la metodología de los '5 Porqués' para llegar al origen sistémico.", completed: false },
    { id: "c3", text: "Sé que debo desconfiar de los promedios agrupados y auditar datos crudos.", completed: false }
  ];
  const [checkboxState, setCheckboxState] = useState(consolidationBehaviors);

  // Helper to add event logs to on-screen console
  const addLog = (type: "ANALYTICS" | "SQL", message: string, details?: any) => {
    const newLog: AnalyticsLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      details
    };
    setLogs(prev => [newLog, ...prev]);
  };

  // Simulate loading json data
  useEffect(() => {
    setIsLoading(true);
    // Track lesson_start on mount
    addLog("ANALYTICS", "track_event: lesson_start", { lp_id: "LP-12", station_id: "LP12-ST1" });
    console.log("Analytics: track_event('lesson_start', { lp_id: 'LP-12', station_id: 'LP12-ST1' })");

    const timer = setTimeout(() => {
      setIsLoading(false);
      // Log initial load step
      addLog("ANALYTICS", "track_event: lesson_step_advance", { step: 1, total_steps: 3 });
    }, 600); // 600ms shimmer effect for State_Intro_Loading as specified in HU-05

    return () => clearTimeout(timer);
  }, []);

  const handleNextStep = () => {
    if (currentStep < 3) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      addLog("ANALYTICS", "track_event: lesson_step_advance", { step: nextStep, total_steps: 3 });
      console.log(`Analytics: track_event('lesson_step_advance', { step: ${nextStep}, total_steps: 3 })`);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Track cards flipped
  const handleCardFlip = (cardId: string) => {
    if (!flippedCards.includes(cardId)) {
      const updated = [...flippedCards, cardId];
      setFlippedCards(updated);
      addLog("ANALYTICS", `track_event: flashcard_interacted`, { card_id: cardId, total_flipped: updated.length });
    }
  };

  // HU-07 Completion action with Double-Tap protection
  const handleFinalizeStation = () => {
    if (isCompletedGuard) return; // Prevent double tap action
    
    // Check if step 3 consolidation checklist is fully checked
    const allChecked = checkboxState.every(c => c.completed);
    if (!allChecked) {
      onTriggerToast("Por favor, marca todo el checklist de consolidación para certificar tu comprensión.", "error");
      return;
    }

    setIsCompletedGuard(true);
    
    // Show Feedback Overlay
    setShowFeedbackOverlay(true);

    // Simulate robust local SQL transaction logs in real-time
    addLog("SQL", "BEGIN TRANSACTION;");
    addLog("SQL", "UPDATE mvp_station_progress SET status = 'COMPLETED', score_percentage = 100.0 WHERE station_id = 'LP12-ST1';");
    addLog("SQL", "UPDATE mvp_station_progress SET status = 'UNLOCKED' WHERE station_id = 'LP12-ST2';");
    addLog("SQL", `UPDATE mvp_user SET xp_total = xp_total + 100, daily_xp_current = daily_xp_current + 100 WHERE id = '${user.id}';`);
    addLog("SQL", "COMMIT;");

    // Track analytics events
    addLog("ANALYTICS", "track_event: lesson_completed", { lp_id: "LP-12", station_id: "LP12-ST1", xp_earned: 100 });
    console.log("Analytics: track_event('lesson_completed', { lp_id: 'LP-12', station_id: 'LP12-ST1', xp_earned: 100 })");

    const newXpTotal = user.xp_total + 100;
    addLog("ANALYTICS", "track_event: user_xp_updated", { new_xp_total: newXpTotal });
    console.log(`Analytics: track_event('user_xp_updated', { new_xp_total: ${newXpTotal} })`);
  };

  const handleConfirmFeedbackAndExit = () => {
    // Commit actual persistence using parent's onCompleteStation
    onCompleteStation("station-1", 100);
  };

  // Toggle log console
  const toggleLogPanel = () => {
    setIsLogPanelExpanded(!isLogPanelExpanded);
  };

  // Flashcard Deck Definition
  const flashcardDeck = [
    {
      id: "f1",
      frontTitle: "Táctica de Diagnóstico",
      frontConcept: "Síntoma vs Causa Raíz",
      backExplanation: "El método de los 5 Porqués (5 Whys). Desciende paso a paso preguntando '¿Por qué?' hasta llegar al origen sistémico o fallo de proceso, superando la superficie.",
    },
    {
      id: "f2",
      frontTitle: "Enfoque de Validación",
      frontConcept: "Datos vs Instinto",
      backExplanation: "Audita de primera mano. Los líderes desconfían de las métricas agregadas y promedios generales. Buscan anécdotas crudas o logs crudos para validar la hipótesis.",
    },
    {
      id: "f3",
      frontTitle: "Garantía de Estándar",
      frontConcept: "Auditoría Frecuente",
      backExplanation: "Implementa mecanismos de control regulares sin micromanagement. Audita profundamente muestras aleatorias periódicas para asegurar el correcto flujo.",
    }
  ];

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex flex-col justify-between py-6 px-4 md:px-8 space-y-6 max-w-5xl mx-auto">
      
      {/* State_Intro_Loading Shimmer Mode */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div 
            key="shimmer-loading"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex flex-col justify-center items-center py-20 space-y-6"
          >
            {/* Shimmer skeleton of the layout */}
            <div className="w-full max-w-2xl bg-gray-50 border border-gray-100 p-8 rounded-3xl space-y-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded-full w-1/4"></div>
              <div className="h-10 bg-gray-200 rounded-full w-2/3"></div>
              
              <div className="flex flex-col md:flex-row items-center gap-6 py-4">
                <div className="w-24 h-24 rounded-full bg-gray-200 shrink-0"></div>
                <div className="flex-grow space-y-3 w-full">
                  <div className="h-4 bg-gray-200 rounded-full w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded-full w-full"></div>
                  <div className="h-4 bg-gray-200 rounded-full w-5/6"></div>
                </div>
              </div>

              <div className="h-32 bg-gray-200 rounded-2xl w-full"></div>
              <div className="h-12 bg-gray-200 rounded-xl w-1/3 mx-auto"></div>
            </div>
            <p className="text-xs font-mono text-gray-400">Loading Dive Deep JSON resources...</p>
          </motion.div>
        ) : (
          <motion.div 
            key="lesson-active-runner"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-grow flex flex-col space-y-6"
          >
            
            {/* Top Navigation & Progress */}
            <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm space-y-3">
              <div className="flex justify-between items-center">
                <button 
                  onClick={onNavigateBack}
                  className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">arrow_back</span>
                  <span>Volver al Territorio</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleLogPanel}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                      isLogPanelExpanded 
                        ? "bg-[#7A5CFA] border-[#7A5CFA] text-white" 
                        : "bg-purple-50/50 border-purple-100 text-[#7A5CFA] hover:bg-purple-50"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12px] font-bold">terminal</span>
                    <span>Logs y Analítica {isLogPanelExpanded ? "▲" : "▼"}</span>
                  </button>
                </div>
              </div>

              {/* Progress Segmented */}
              <MvpProgressBarSegmented currentStep={currentStep} totalSteps={3} />
            </div>

            {/* Simulated Live Analytics Panel */}
            <AnimatePresence>
              {isLogPanelExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-[#120F24] text-[#A9B1D6] rounded-2xl p-4 border border-purple-900/40 shadow-inner font-mono text-[11px] overflow-hidden flex flex-col space-y-2.5 max-h-52 overflow-y-auto"
                >
                  <div className="flex justify-between items-center text-[10px] text-purple-400 uppercase tracking-widest border-b border-purple-950 pb-1.5 font-bold">
                    <span>Consola de Telemetría e Inyección SQL</span>
                    <span className="animate-pulse">● LIVE CONSOLE</span>
                  </div>
                  <div className="space-y-1.5 leading-relaxed">
                    {logs.length === 0 ? (
                      <p className="text-gray-500 italic">No hay logs en esta sesión aún.</p>
                    ) : (
                      logs.map(log => (
                        <div key={log.id} className="flex items-start gap-1.5">
                          <span className="text-gray-500 shrink-0 select-none">[{log.timestamp}]</span>
                          <span className={`font-bold shrink-0 select-none ${log.type === "SQL" ? "text-amber-400" : "text-[#2ED573]"}`}>
                            {log.type}:
                          </span>
                          <span className={log.type === "SQL" ? "text-amber-100 font-bold" : "text-gray-200"}>
                            {log.message}
                          </span>
                          {log.details && (
                            <span className="text-blue-300 text-[10px] bg-blue-950/40 px-1 rounded ml-1">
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

            {/* Screen Content Render with dynamic lateral slide transition (HU-05) */}
            <div className="relative overflow-hidden flex-grow">
              <AnimatePresence mode="wait">
                
                {/* STEP 1: INTRODUCTION AND DEFINITION */}
                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ x: 100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -100, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="space-y-6"
                  >
                    <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
                      <div className="flex flex-col md:flex-row items-center gap-6">
                        {/* Mascot widget */}
                        <div className="w-36 h-36 bg-purple-50 rounded-full flex items-center justify-center p-2 border border-purple-100 shrink-0">
                          <MvpOctopusWidget 
                            state="NEUTRAL" 
                            size={120} 
                            showBubble={false}
                          />
                        </div>
                        <div className="space-y-2 text-center md:text-left">
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                            Principio de Liderazgo
                          </span>
                          <h2 className="font-display font-black text-2xl text-gray-950 tracking-tight">
                            {territoryConfig.title}
                          </h2>
                          <p className="text-xs text-gray-500 font-sans leading-relaxed">
                            {territoryConfig.description}
                          </p>
                        </div>
                      </div>

                      <hr className="border-gray-100" />

                      {/* Official definition and behaviors */}
                      <MvpTextCard 
                        title="Qué significa Dive Deep"
                        subtitle="Criterios oficiales y conductas requeridas en el estándar de LP Mastery:"
                        behaviors={introBehaviors}
                        interactive={false}
                      />

                      {/* Contrasting What it is NOT section with high text contrast (WCAG AA compliant) */}
                      <div className="p-6 rounded-3xl border border-red-200/60 bg-red-50/50 space-y-3 shadow-sm">
                        <h4 className="font-display font-black text-sm text-red-900 flex items-center gap-2">
                          <span className="material-symbols-outlined text-red-600 text-lg">cancel</span>
                          Qué NO significa (Evitar Anti-patrones)
                        </h4>
                        <div className="grid md:grid-cols-2 gap-4 text-xs font-sans leading-relaxed text-red-950">
                          <div className="space-y-1">
                            <span className="font-extrabold block text-red-800 text-[11px] uppercase tracking-wider">
                              1. Micromanagement Opresivo
                            </span>
                            <p className="text-red-900/90 font-medium">
                              No significa sofocar la autonomía de tu equipo ni controlar cada minuto de sus tareas diarias. Se enfoca en la calidad y en auditar el sistema, no en supervisar personas de forma intrusiva.
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="font-extrabold block text-red-800 text-[11px] uppercase tracking-wider">
                              2. Parálisis por Análisis
                            </span>
                            <p className="text-red-900/90 font-medium">
                              No significa detener decisiones de negocio de forma indefinida por recolectar el último decimal de datos secundarios. La investigación profunda siempre busca acelerar la acción con precisión.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Area */}
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={handleNextStep}
                        className="px-8 py-3.5 bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-[0.98] text-white font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-md shadow-purple-200 flex items-center gap-2"
                      >
                        <span>Continuar</span>
                        <span className="material-symbols-outlined text-xs font-black">arrow_forward</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: INTERACTIVE FLASHCARDS */}
                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ x: 100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -100, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="space-y-6"
                  >
                    <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
                      <div className="space-y-1">
                        <h3 className="font-display font-black text-xl text-gray-950">
                          Módulo de Memorización Activa
                        </h3>
                        <p className="text-xs text-gray-500 font-sans leading-relaxed">
                          La memorización activa mejora la retención. Voltea las siguientes 3 tarjetas sobre señales de entrevista para entender la conducta esperada de Dive Deep.
                        </p>
                      </div>

                      {/* Elastic grid of keywords (MvpBadgeTags) as specified in HU-06 */}
                      <div className="flex flex-wrap gap-2.5 p-4 bg-purple-50/40 rounded-2xl border border-purple-100/50 justify-center">
                        <MvpBadgeTag label="Causa Raíz" icon="explore" />
                        <MvpBadgeTag label="Métricas" icon="bar_chart" />
                        <MvpBadgeTag label="Auditoría Frecuente" icon="assignment_turned_in" />
                        <MvpBadgeTag label="Datos Vs Instinto" icon="analytics" />
                      </div>

                      {/* 3 Flashcards Deck container */}
                      <div className="grid md:grid-cols-3 gap-5 pt-2">
                        {flashcardDeck.map(card => (
                          <MvpFlashcard 
                            key={card.id}
                            id={card.id}
                            frontTitle={card.frontTitle}
                            frontConcept={card.frontConcept}
                            backExplanation={card.backExplanation}
                            onFlip={handleCardFlip}
                          />
                        ))}
                      </div>

                      {/* Progress statement of cards flipped */}
                      <div className="flex justify-between items-center text-xs font-sans px-2">
                        <span className="text-gray-500 font-medium">
                          Tarjetas exploradas: <strong className="text-purple-700">{flippedCards.length}/3</strong>
                        </span>
                        {flippedCards.length === 3 ? (
                          <span className="text-[#2ED573] font-bold flex items-center gap-1 animate-pulse">
                            <span className="material-symbols-outlined text-sm">check_circle</span>
                            ¡Tarjetas memorizadas!
                          </span>
                        ) : (
                          <span className="text-amber-600 font-bold italic">
                            * Voltea todas las tarjetas para desbloquear
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Area */}
                    <div className="flex justify-between pt-2">
                      <button
                        onClick={handlePrevStep}
                        className="px-6 py-3.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-xs font-black">arrow_back</span>
                        <span>Atrás</span>
                      </button>

                      <button
                        onClick={handleNextStep}
                        disabled={flippedCards.length < 3}
                        className={`px-8 py-3.5 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 ${
                          flippedCards.length === 3 
                            ? "bg-[#7A5CFA] hover:bg-[#6344DF] text-white shadow-md shadow-purple-200 cursor-pointer" 
                            : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                        }`}
                      >
                        <span>Continuar</span>
                        <span className="material-symbols-outlined text-xs font-black">arrow_forward</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: CONSOLIDATION CHECKLIST & COMPLETION */}
                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ x: 100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -100, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="space-y-6"
                  >
                    <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
                      <div className="space-y-1">
                        <h3 className="font-display font-black text-xl text-gray-950">
                          Consolidación y Cierre de Lección
                        </h3>
                        <p className="text-xs text-gray-500 font-sans leading-relaxed">
                          Antes de acreditar tus <strong className="text-purple-700">+100 XP</strong> y desbloquear la estación 2, realiza este autochequeo interactivo para validar tu aprendizaje de los conceptos.
                        </p>
                      </div>

                      {/* Interactive MvpTextCard with checklist */}
                      <MvpTextCard 
                        title="Autocertificación del Candidato"
                        subtitle="Marca las conductas que ya dominas para continuar:"
                        behaviors={checkboxState}
                        interactive={true}
                        onBehaviorChange={(updated) => {
                          setCheckboxState(updated as any);
                          const count = updated.filter(c => c.completed).length;
                          addLog("ANALYTICS", "track_event: checklist_interacted", { completed_count: count });
                        }}
                      />

                      <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-[#7A5CFA] shrink-0">
                          <span className="material-symbols-outlined">stars</span>
                        </div>
                        <div className="text-xs">
                          <p className="font-extrabold text-[#7A5CFA] uppercase tracking-wider text-[10px]">
                            Recompensa Disponible
                          </p>
                          <p className="text-gray-600 font-medium">
                            Completar esta estación te otorgará <strong className="text-purple-700">100 puntos de Experiencia (XP)</strong> y desbloqueará el siguiente nodo en el hub.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Area */}
                    <div className="flex justify-between pt-2">
                      <button
                        onClick={handlePrevStep}
                        className="px-6 py-3.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-xs font-black">arrow_back</span>
                        <span>Atrás</span>
                      </button>

                      {/* Finalize button with Double-tap protection */}
                      <button
                        onClick={handleFinalizeStation}
                        disabled={!checkboxState.every(c => c.completed) || isCompletedGuard}
                        className={`px-8 py-3.5 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 ${
                          checkboxState.every(c => c.completed) && !isCompletedGuard
                            ? "bg-[#2ED573] hover:bg-[#26af5f] text-white shadow-md shadow-green-100 cursor-pointer" 
                            : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                        }`}
                      >
                        <span>Finalizar Estación</span>
                        <span className="material-symbols-outlined text-xs font-black">celebration</span>
                      </button>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* ScreenFeedbackOverlay for full-screen completion state */}
      <AnimatePresence>
        {showFeedbackOverlay && (
          <ScreenFeedbackOverlay 
            xpEarned={100}
            onContinue={handleConfirmFeedbackAndExit}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
