import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, StationState, MascotState } from "../types";
import MvpProgressBarSegmented from "./MvpProgressBarSegmented";
import MvpOctopusWidget from "./MvpOctopusWidget";
import { AppColors } from "../constants/colors";
import ScreenFeedbackOverlay from "./ScreenFeedbackOverlay";

interface ScreenQuizRunnerProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
  lpId: string;
  onLoseLife: () => void;
  config: any;
}

interface QuizOption {
  id: string;
  text: string;
  is_correct: boolean;
}

interface QuizData {
  scenario_context: string;
  question: string;
  options: QuizOption[];
  explanations: {
    correct_justification: string;
    why_not_others: string;
  };
}

export default function ScreenQuizRunner({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast,
  lpId,
  onLoseLife,
  config
}: ScreenQuizRunnerProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean>(false);
  const [mascotState, setMascotState] = useState<MascotState>("NEUTRAL");
  const [mascotSpeech, setMascotSpeech] = useState<string>("");
  const [showFeedback, setShowFeedback] = useState<boolean>(false);

  // Load dynamic quiz scenario on mount
  useEffect(() => {
    fetchQuiz();
  }, [lpId]);

  const fetchQuiz = async () => {
    setIsLoading(true);
    setSelectedOptionId(null);
    setHasSubmitted(false);
    setMascotState("NEUTRAL");
    setMascotSpeech(`Generando caso de estudio adaptado para tu nivel y rol por ${config?.mascotName || "Deep Octopus"}...`);

    try {
      const response = await fetch("/api/generate-scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lpId,
          userRole: user.userRole || "Software Engineer",
          targetLevel: user.targetLevel || "L6",
          lowestLPs: []
        })
      });

      if (!response.ok) {
        throw new Error("Failed to generate quiz");
      }

      const data = await response.json();
      setQuiz(data);
      setMascotSpeech(`¡Caso generado! Analiza con rigor este escenario crítico de ${config?.translatedName || "el principio"} y elige la respuesta correcta.`);
    } catch (err: any) {
      console.error("Error loading quiz:", err);
      onTriggerToast("Error al conectar con la IA para generar el Quiz. Cargando plantilla de respaldo.", "error");
      
      // Standby offline fallback quiz for Dive Deep
      setQuiz({
        scenario_context: "Durante el Prime Day, el embudo de checkout móvil desveló una pérdida silenciosa del 8% en conversiones. Las llamadas al microservicio de pagos retornaban HTTP 200 de manera consolidada, ocultando anomalías por región.",
        question: "¿Cuál de las siguientes acciones representa la conducta con mayor rigor analítico (Dive Deep) para mitigar esta anomalía?",
        options: [
          { id: "A", text: "Auditar los logs de red crudos y excepciones de transacciones fallidas de manera aleatoria a nivel de dispositivo individual.", is_correct: true },
          { id: "B", text: "Aceptar que se trata de variaciones cíclicas del Prime Day y esperar al reporte consolidado semanal de finanzas.", is_correct: false },
          { id: "C", text: "Pedir un reporte de promedios agregados adicionales a los ingenieros de soporte para analizar la latencia media.", is_correct: false },
          { id: "D", text: "Reiniciar de inmediato los contenedores de la API de pagos para ver si el error se disipa por completo.", is_correct: false }
        ],
        explanations: {
          correct_justification: "Auditar logs crudos y anécdotas individuales desglosadas supera la parálisis de los promedios agrupados y detecta la causa raíz real.",
          why_not_others: "Aceptar justificaciones superficiales, depender de promedios agregados o aplicar reinicios a ciegas viola el rigor analítico esperado en Amazon."
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionSelect = (optionId: string) => {
    if (hasSubmitted) return;
    setSelectedOptionId(optionId);
  };

  const handleSubmit = () => {
    if (!quiz || !selectedOptionId || hasSubmitted) return;

    const selectedOption = quiz.options.find(opt => opt.id === selectedOptionId);
    const correct = !!selectedOption?.is_correct;
    
    setHasSubmitted(true);
    setIsAnswerCorrect(correct);

    if (correct) {
      setMascotState("SUCCESS");
      setMascotSpeech(`¡Soberbio, Alpha! Has respondido correctamente. ${quiz.explanations.correct_justification}`);
      onTriggerToast("¡Respuesta Correcta! Excelente rigor analítico.", "success");
      
      // Haptic vibrate success if supported
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
    } else {
      setMascotState("ERROR");
      setMascotSpeech(`Incorrecto. ${quiz.explanations.why_not_others}`);
      onTriggerToast("Respuesta incorrecta. Pierdes 1 vida. ¡Analiza e inténtalo de nuevo!", "error");
      onLoseLife();
      
      // Haptic vibrate error if supported
      if (navigator.vibrate) {
        navigator.vibrate(250);
      }
    }
  };

  const handleComplete = () => {
    setShowFeedback(true);
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 pt-2 pb-36 font-sans relative">
      <AnimatePresence>
        {showFeedback && (
          <ScreenFeedbackOverlay
            xpEarned={25}
            message={`¡Extraordinario! Has analizado el caso crítico de ${config?.translatedName || "el principio"} con éxito y has ganado +25 XP.`}
            onContinue={() => onCompleteStation(stationId, 25)}
          />
        )}
      </AnimatePresence>

      {/* Header bar */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onNavigateBack}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white border border-gray-100 rounded-full text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer animate-fade-in"
        >
          <span className="material-symbols-outlined text-sm leading-none">arrow_back</span>
          <span>Regresar</span>
        </button>

        <span className="text-[10px] font-extrabold uppercase bg-[#7A5CFA]/10 text-[#7A5CFA] border border-[#7A5CFA]/20 px-3 py-1 rounded-full">
          Estación 2: Explorar
        </span>
      </div>

      <MvpProgressBarSegmented currentStep={2} totalSteps={5} className="mb-6" />

      {/* Hero Header */}
      <div className="mb-6 space-y-1">
        <h2 className="font-display font-extrabold text-xl text-gray-950 tracking-tight leading-tight">
          Estación 2: Explorar (Exploration)
        </h2>
        <p className="text-xs text-gray-500 font-sans leading-relaxed">
          Enfrenta simulaciones reales de alta ambigüedad para desglosar métricas operativas y descubrir cuellos de botella.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 bg-white border border-gray-100 rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 border-4 border-t-[#7A5CFA] border-purple-100 rounded-full animate-spin" />
          <p className="text-xs text-gray-500 font-sans font-semibold">Generando tu caso crítico de negocio con Gemini IA...</p>
        </div>
      ) : quiz ? (
        <div className="space-y-6 animate-fade-in">
          {/* Scenario Text Card */}
          <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
            <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100 block w-max">
              CASO DE ESTUDIO DE AMBIGÜEDAD
            </span>
            <p className="text-xs text-gray-800 leading-relaxed font-sans font-medium">
              {quiz.scenario_context}
            </p>
            <div className="border-t border-gray-100 pt-3">
              <h4 className="font-display font-black text-sm text-gray-950 leading-snug">
                {quiz.question}
              </h4>
            </div>
          </div>

          {/* Options list */}
          <div className="space-y-3">
            {quiz.options.map((option, idx) => {
              const charOption = String.fromCharCode(65 + idx); // A, B, C, D
              const isSelected = selectedOptionId === option.id;
              
              let optionStyles = "bg-white border-gray-150 hover:bg-gray-50";
              let badgeStyles = "bg-gray-100 text-gray-600";

              if (isSelected) {
                optionStyles = "bg-purple-50/70 border-[#7A5CFA] ring-2 ring-purple-100";
                badgeStyles = "bg-[#7A5CFA] text-white";
              }

              if (hasSubmitted) {
                if (option.is_correct) {
                  optionStyles = "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-100";
                  badgeStyles = "bg-emerald-500 text-white";
                } else if (isSelected) {
                  optionStyles = "bg-rose-50 border-rose-400 ring-2 ring-rose-100";
                  badgeStyles = "bg-rose-500 text-white";
                } else {
                  optionStyles = "bg-gray-50/50 border-gray-100 opacity-60 pointer-events-none";
                }
              }

              return (
                <button
                  key={option.id}
                  onClick={() => handleOptionSelect(option.id)}
                  disabled={hasSubmitted}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 cursor-pointer ${optionStyles}`}
                >
                  <div className={`w-7 h-7 rounded-xl font-display font-black text-xs flex items-center justify-center shrink-0 shadow-sm ${badgeStyles}`}>
                    {charOption}
                  </div>
                  <span className="text-xs text-gray-800 leading-relaxed font-sans font-medium">
                    {option.text}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Justification Box when submitted */}
          {hasSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-5 rounded-3xl border space-y-2 ${
                isAnswerCorrect ? "bg-emerald-50/60 border-emerald-100" : "bg-rose-50/60 border-rose-100"
              }`}
            >
              <h5 className={`font-display font-black text-xs uppercase tracking-wider ${
                isAnswerCorrect ? "text-emerald-800" : "text-rose-800"
              }`}>
                {isAnswerCorrect ? "✓ Justificación del Éxito" : "✗ ¿Por qué falló este enfoque?"}
              </h5>
              <p className="text-xs leading-relaxed text-gray-700 font-sans font-medium">
                {isAnswerCorrect ? quiz.explanations.correct_justification : quiz.explanations.why_not_others}
              </p>
            </motion.div>
          )}
        </div>
      ) : null}

      {/* Mascot Side Widget */}
      <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm my-6 flex items-center gap-4">
        <MvpOctopusWidget state={mascotState} size={70} showBubble={false} />
        <div className="space-y-1">
          <h5 className="font-display font-bold text-xs text-gray-900 leading-none">
            {config?.mascotName || "Deep Octopus"}
          </h5>
          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed font-sans italic">
            {mascotSpeech || "Analiza el escenario y elige la mejor ruta para continuar tu entrenamiento."}
          </p>
        </div>
      </div>

      {/* Action Footer Button */}
      {!isLoading && quiz && (
        <div
          className="fixed bottom-24 left-4 right-4 md:left-auto md:right-auto md:w-[480px] md:translate-x-1/2 md:right-1/2 bg-white/95 backdrop-blur-md border border-gray-100 p-4 shadow-xl z-40"
          style={{ borderRadius: "20px" }}
        >
          {!hasSubmitted ? (
            <button
              onClick={handleSubmit}
              disabled={!selectedOptionId}
              className={`w-full font-display font-bold text-xs py-3.5 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md ${
                selectedOptionId
                  ? "bg-[#7A5CFA] hover:bg-[#6344DF] text-white"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
              }`}
            >
              <span>Validar Decisión</span>
              <span className="material-symbols-outlined text-sm leading-none">fact_check</span>
            </button>
          ) : isAnswerCorrect ? (
            <button
              onClick={handleComplete}
              className="w-full text-white font-display font-bold text-xs py-3.5 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md bg-emerald-600 hover:bg-emerald-700"
            >
              <span>Completar Estación (+25 XP)</span>
              <span className="material-symbols-outlined text-sm leading-none">arrow_forward</span>
            </button>
          ) : (
            <button
              onClick={fetchQuiz}
              disabled={user.lives === 0}
              className="w-full text-white font-display font-bold text-xs py-3.5 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md bg-rose-600 hover:bg-rose-700"
            >
              <span>Intentar Otro Caso</span>
              <span className="material-symbols-outlined text-sm leading-none">refresh</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
