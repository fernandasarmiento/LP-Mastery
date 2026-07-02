import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import territoryConfig from "../data/lp_12_dive_deep.json";
import { AppColors } from "../constants/colors";
import { UserProfile, StationState, Station } from "../types";
import MvpOctopusWidget from "./MvpOctopusWidget";

interface ScreenStationDetailProps {
  stationId: string;
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onCompleteStation: (stationId: string, earnedXp: number) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
}

export default function ScreenStationDetail({
  stationId,
  user,
  stationsProgress,
  onNavigateBack,
  onCompleteStation,
  onTriggerToast,
}: ScreenStationDetailProps) {
  const stations: Station[] = territoryConfig.stations;
  const currentStation = stations.find(s => s.id === stationId) || stations[0];
  const currentStationIndex = stations.findIndex(s => s.id === stationId);

  // States for interactive answers / inputs
  const [selectedScenarioOption, setSelectedScenarioOption] = useState<string | null>(null);
  const [starForm, setStarForm] = useState({
    situation: "Durante el Prime Day, el embudo de checkout mostró una caída anormal del 5% en conversiones en la categoría de moda.",
    task: "Identificar la causa raíz exacta del fallo técnico para detener la pérdida de ingresos de inmediato.",
    action: "Ejecuté un query en Athena para examinar los registros crudos de peticiones de red por país, aislando respuestas HTTP 402 en la pasarela de pago europea.",
    result: "Detectamos una discrepancia de timeout de 200ms en el microservicio. Se corrigió de inmediato, recuperando el 100% de la conversión."
  });
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState<"IDLE" | "RECORDING" | "COMPLETED">("IDLE");
  const [seconds, setSeconds] = useState(0);

  // Confetti local visual effect state
  const [showConfetti, setShowConfetti] = useState(false);

  // Mascot feedback states
  const [mascotState, setMascotState] = useState<"NEUTRAL" | "SUCCESS" | "ERROR">("NEUTRAL");
  const [mascotSpeech, setMascotSpeech] = useState<string | null>(null);

  // Trigger confetti particles
  const triggerConfettiEffect = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2500);
  };

  // Option select trigger for Station 3 (Aplicar)
  const handleScenarioSelect = (optionKey: string) => {
    setSelectedScenarioOption(optionKey);
    if (optionKey === "C") {
      setMascotState("SUCCESS");
      setMascotSpeech("¡Excelente elección Alpha! Investigar los registros crudos de transacciones es el verdadero significado de 'Dive Deep'.");
      onTriggerToast("¡Correcto! Has seleccionado la acción con mayor rigor analítico.", "success");
    } else if (optionKey === "B") {
      setMascotState("NEUTRAL");
      setMascotSpeech("Pedir más promedios o reportes resumidos no te llevará a la causa raíz. ¡Busca los datos crudos!");
      onTriggerToast("Opción parcial. Los reportes acumulados a menudo ocultan anomalías.", "error");
    } else {
      setMascotState("ERROR");
      setMascotSpeech("Aceptar el reporte simplificado viola el principio de Dive Deep. Los líderes dudan cuando la data no coincide.");
      onTriggerToast("Respuesta incorrecta. Nunca te quedes únicamente en la superficie.", "error");
    }
  };

  // Action completion trigger
  const handleComplete = () => {
    // If it is station 3 (Aplicar), check if they solved it correctly first
    if (stationId === "station-3" && selectedScenarioOption !== "C") {
      onTriggerToast("Debes seleccionar la opción correcta (C) para poder completar esta estación.", "error");
      setMascotState("ERROR");
      return;
    }

    setMascotState("SUCCESS");
    triggerConfettiEffect();

    const xpToEarn = currentStation.xp;
    onTriggerToast(`¡Felicitaciones! Has completado ${currentStation.name} y ganado +${xpToEarn} XP.`, "success");

    setTimeout(() => {
      onCompleteStation(stationId, xpToEarn);
    }, 1800);
  };

  // Simulate interview recording
  const handleRecordClick = () => {
    if (recordingStatus === "IDLE") {
      setRecordingStatus("RECORDING");
      setIsPlayingAudio(true);
      setMascotState("NEUTRAL");
      setMascotSpeech("Te escucho... Recuerda mencionar métricas y la causa raíz exacta.");
    } else if (recordingStatus === "RECORDING") {
      setRecordingStatus("COMPLETED");
      setIsPlayingAudio(false);
      setMascotState("SUCCESS");
      setMascotSpeech("¡Magnífica respuesta! Estructuraste tu respuesta usando datos concretos.");
    }
  };

  // Render dynamic screen content depending on station ID
  const renderStationContent = () => {
    switch (stationId) {
      case "station-1": // Comprender
        return (
          <div className="space-y-6 animate-fade-in">
            {/* Dinosaur with magnifying glass card */}
            <div className="relative overflow-hidden bg-white border border-gray-100 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-center gap-6">
              <div className="w-40 h-40 shrink-0 bg-purple-50 rounded-full flex items-center justify-center p-3">
                <img 
                  className="w-full h-full object-contain animate-float"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBPBqrZ-wzx5kFwDmYHiwbBI-WwG7YNnJv3oWu35yoKR7FpUpycrp5_Z0J37T8JdXL8sf1smVEJrrFTrRYkVWLY-N6MowvA-KerQQLpzK2HHsc_JQ74DEuJuR92I3hcnV5IfNTOmqRPRaHNlCI2pUCR1Yut5zFoscSnyeCV9MeSXk2Dh3e3smauukDIgwx2WxuSJVZw68QyKtAPc4EZBOfwmp34J2HH6zqmlyMZYllmLwL-yTDoKXWxtHqS_Alh6wt03zcKGbA9b1ub"
                  alt="Deep Investigation Dino"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="space-y-2 text-center md:text-left">
                <span className="text-[10px] font-bold uppercase text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
                  Métrica Clave
                </span>
                <h4 className="font-display font-extrabold text-base text-gray-900 leading-tight">
                  Data Verificada de Primera Mano
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed font-sans">
                  No confíes ciegamente en resúmenes. Dive Deep requiere descender hasta el origen del evento, cruzando métricas agregadas con anécdotas individuales.
                </p>
              </div>
            </div>

            {/* Bento Grid Concept Elements */}
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm space-y-4">
              <h4 className="font-display font-extrabold text-sm text-gray-950 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#7A5CFA] text-base">layers</span>
                Investigación Multinivel
              </h4>
              <p className="text-xs text-gray-500 leading-relaxed font-sans">
                Entiende el hilo conductor que enlaza la métrica de alto nivel en tu Dashboard con los datos atómicos del sistema.
              </p>
              
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl flex flex-col items-center text-center">
                  <span className="material-symbols-outlined text-[#7A5CFA] text-xl mb-1">database</span>
                  <span className="font-display font-bold text-[10px] text-purple-950">Data Cruda</span>
                </div>
                <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl flex flex-col items-center text-center">
                  <span className="material-symbols-outlined text-[#7A5CFA] text-xl mb-1">monitoring</span>
                  <span className="font-display font-bold text-[10px] text-purple-950">Métricas</span>
                </div>
                <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl flex flex-col items-center text-center">
                  <span className="material-symbols-outlined text-[#7A5CFA] text-xl mb-1">psychology</span>
                  <span className="font-display font-bold text-[10px] text-purple-950">Causa Raíz</span>
                </div>
                <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl flex flex-col items-center text-center">
                  <span className="material-symbols-outlined text-[#7A5CFA] text-xl mb-1">fact_check</span>
                  <span className="font-display font-bold text-[10px] text-purple-950">Auditoría</span>
                </div>
              </div>
            </div>

            {/* What it is NOT card */}
            <div className="bg-red-50/50 border border-red-100 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-red-600 text-lg">block</span>
                <h4 className="font-display font-extrabold text-sm text-red-950">Lo que NO es</h4>
              </div>
              <p className="text-xs text-red-900 font-sans leading-relaxed">
                Comprender los detalles no justifica la parálisis por análisis (Analysis Paralysis) ni la microgestión obsesiva (Micromanagement). Se profundiza con el propósito de resolver y liderar, no de asfixiar el flujo de entrega.
              </p>
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-2 text-xs font-bold text-red-950">
                  <span className="material-symbols-outlined text-red-500 text-base">warning</span>
                  <span>Evita: Parálisis por Análisis</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-red-950">
                  <span className="material-symbols-outlined text-red-500 text-base">warning</span>
                  <span>Evita: Micromanagement</span>
                </div>
              </div>
            </div>
          </div>
        );

      case "station-2": // Explorar
        return (
          <div className="space-y-6 animate-fade-in font-sans">
            {/* Cover illustration representing shipping logistics analysis */}
            <div className="relative overflow-hidden bg-white border border-gray-100 p-6 rounded-2xl shadow-sm flex flex-col items-center gap-4 text-center">
              <div className="w-full h-36 rounded-xl overflow-hidden bg-slate-50 relative flex items-center justify-center">
                <span className="material-symbols-outlined text-5xl text-[#7A5CFA] animate-pulse">local_shipping</span>
                <div className="absolute top-2 left-2 bg-blue-50 text-blue-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  Logística
                </div>
              </div>
              <h4 className="font-display font-extrabold text-base text-gray-900 leading-tight">
                Caso Real #1: Costos de Envío Ocultos
              </h4>
            </div>

            {/* Analysis sequence */}
            <div className="space-y-4">
              {/* Problem */}
              <div className="bg-white border border-gray-150 p-5 rounded-2xl space-y-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-500 text-lg">warning</span>
                  <span className="font-display font-extrabold text-xs uppercase tracking-wider text-amber-800">El Desafío</span>
                </div>
                <p className="text-xs text-gray-700 font-sans leading-relaxed">
                  Los costos agregados de envío aumentaron un <span className="font-bold text-red-600">15% trimestral</span> a nivel global sin una causa aparente identificable en los reportes e informes consolidados habituales.
                </p>
              </div>

              {/* Action */}
              <div className="bg-purple-50/40 border border-purple-100 p-5 rounded-2xl space-y-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#7A5CFA] text-lg">search</span>
                  <span className="font-display font-extrabold text-xs uppercase tracking-wider text-purple-800">Deep Dive en Acción</span>
                </div>
                <p className="text-xs text-gray-700 font-sans leading-relaxed">
                  El líder de operaciones no aceptó los promedios globales y extrajo <span className="font-bold text-[#7A5CFA]">5,000 registros individuales</span> de tránsito. Descubrió que una sola ruta secundaria cobraba recargos de combustible duplicados.
                </p>
              </div>

              {/* Result */}
              <div className="bg-emerald-50/40 border border-emerald-100 p-5 rounded-2xl space-y-2 text-center">
                <span className="font-display font-extrabold text-xs uppercase tracking-wider text-emerald-800">Resultado Obtenido</span>
                <p className="font-display font-extrabold text-3xl text-emerald-600 leading-none">12%</p>
                <p className="text-xs text-gray-700 font-sans leading-relaxed">
                  Reducción inmediata de costos operativos totales de distribución mediante la desactivación y redireccionamiento de rutas.
                </p>
              </div>

              {/* Core lesson card with rounded corners 16px */}
              <div className="bg-gray-50 border border-gray-150 p-5 rounded-2xl space-y-2">
                <h5 className="font-display font-extrabold text-xs text-gray-900">¿Por qué esto representa el principio de Dive Deep?</h5>
                <p className="text-xs text-gray-500 font-sans leading-relaxed">
                  Porque el líder se rehusó a conformarse con explicaciones promediadas de nivel superior. Al examinar directamente los <span className="italic font-bold text-gray-800">datos crudos</span> desglosados, logró desenmascarar el desvío exacto.
                </p>
              </div>
            </div>
          </div>
        );

      case "station-3": // Aplicar (Interactive Scenario choice)
        return (
          <div className="space-y-6 animate-fade-in font-sans">
            {/* Robot assistant visual layout */}
            <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex flex-col items-center text-center gap-3">
              <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center text-3xl animate-float">
                🤖
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  Práctica Interactiva
                </span>
                <h4 className="font-display font-extrabold text-base text-gray-950">
                  ¿Qué decisión tomarías tú?
                </h4>
              </div>
            </div>

            {/* Critical Scenario Definition */}
            <div className="bg-[#7A5CFA]/5 border border-[#7A5CFA]/15 p-5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#7A5CFA] text-lg">priority_high</span>
                <span className="font-display font-extrabold text-xs uppercase tracking-wider text-purple-900">Escenario Crítico</span>
              </div>
              <p className="text-xs text-gray-800 font-semibold leading-relaxed">
                Un reporte trimestral indica una caída repentina de ventas del 10% en el mercado nacional de Amazon. El equipo de finanzas afirma que se debe simplemente a "tendencias cíclicas de mercado". ¿Qué haces?
              </p>
            </div>

            {/* Multiple Choice interactive list */}
            <div className="space-y-3">
              {/* Option A */}
              <button
                onClick={() => handleScenarioSelect("A")}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${selectedScenarioOption === "A" ? "bg-red-50 border-red-200" : "bg-white border-gray-150 hover:bg-gray-50"}`}
              >
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-display font-bold text-xs flex items-center justify-center shrink-0">
                  A
                </div>
                <div className="space-y-1">
                  <h5 className="font-display font-extrabold text-xs text-gray-950">Aceptar el reporte</h5>
                  <p className="text-[11px] text-gray-500 leading-relaxed font-sans">
                    Confiar en la explicación cíclica de finanzas y reasignar presupuestos a otras actividades.
                  </p>
                </div>
              </button>

              {/* Option B */}
              <button
                onClick={() => handleScenarioSelect("B")}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${selectedScenarioOption === "B" ? "bg-amber-50 border-amber-200" : "bg-white border-gray-150 hover:bg-gray-50"}`}
              >
                <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 font-display font-bold text-xs flex items-center justify-center shrink-0">
                  B
                </div>
                <div className="space-y-1">
                  <h5 className="font-display font-extrabold text-xs text-gray-950">Solicitar más reportes acumulados</h5>
                  <p className="text-[11px] text-gray-500 leading-relaxed font-sans">
                    Pedir otro informe comparativo a finanzas que compare contra promedios del año anterior.
                  </p>
                </div>
              </button>

              {/* Option C - Correct */}
              <button
                onClick={() => handleScenarioSelect("C")}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${selectedScenarioOption === "C" ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200" : "bg-white border-gray-150 hover:bg-gray-50"}`}
              >
                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-display font-bold text-xs flex items-center justify-center shrink-0">
                  C
                </div>
                <div className="space-y-1">
                  <h5 className="font-display font-extrabold text-xs text-gray-950 text-emerald-950">Investigar registros individuales de transacciones</h5>
                  <p className="text-[11px] text-gray-500 leading-relaxed font-sans">
                    Hacer un 'Deep Dive' manual de base de datos para inspeccionar transacciones atómicas, detectando pasarelas de pago caídas.
                  </p>
                </div>
              </button>
            </div>
          </div>
        );

      case "station-4": // Dominar (STAR Builder concept template display)
        return (
          <div className="space-y-6 animate-fade-in font-sans">
            {/* Header intro block */}
            <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-700">
                <span className="material-symbols-outlined text-2xl">auto_fix</span>
              </div>
              <div>
                <h4 className="font-display font-extrabold text-base text-gray-900 leading-tight">STAR Builder</h4>
                <p className="text-[11px] text-gray-500 font-sans">Estructura tu narrativa profesional con rigor cuantitativo.</p>
              </div>
            </div>

            {/* STAR Builder preview form fields (Prepopulated for demonstration) */}
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm space-y-5">
              <div className="space-y-1.5">
                <label className="font-display font-extrabold text-[10px] uppercase tracking-wider text-gray-400">
                  Situación (S)
                </label>
                <textarea
                  value={starForm.situation}
                  onChange={(e) => setStarForm({ ...starForm, situation: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#7A5CFA] focus:ring-1 focus:ring-[#7A5CFA] rounded-xl p-3 text-xs text-gray-700 leading-relaxed min-h-[70px] resize-none font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-display font-extrabold text-[10px] uppercase tracking-wider text-gray-400">
                  Tarea (T)
                </label>
                <textarea
                  value={starForm.task}
                  onChange={(e) => setStarForm({ ...starForm, task: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#7A5CFA] focus:ring-1 focus:ring-[#7A5CFA] rounded-xl p-3 text-xs text-gray-700 leading-relaxed min-h-[60px] resize-none font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-display font-extrabold text-[10px] uppercase tracking-wider text-gray-400">
                  Acción (A)
                </label>
                <textarea
                  value={starForm.action}
                  onChange={(e) => setStarForm({ ...starForm, action: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#7A5CFA] focus:ring-1 focus:ring-[#7A5CFA] rounded-xl p-3 text-xs text-gray-700 leading-relaxed min-h-[80px] resize-none font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-display font-extrabold text-[10px] uppercase tracking-wider text-gray-400">
                  Resultado (R)
                </label>
                <textarea
                  value={starForm.result}
                  onChange={(e) => setStarForm({ ...starForm, result: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#7A5CFA] focus:ring-1 focus:ring-[#7A5CFA] rounded-xl p-3 text-xs text-gray-700 leading-relaxed min-h-[70px] resize-none font-sans"
                />
              </div>
            </div>

            {/* Coach Tip */}
            <div className="bg-purple-50 border border-purple-100 p-4 rounded-xl flex items-start gap-3">
              <span className="text-xl">🦖</span>
              <p className="text-[11px] text-purple-950 italic leading-relaxed font-sans">
                "Consejo: Incluye métricas explícitas. El equipo de entrevistas de Amazon busca el 'Saber por qué' acompañado de porcentajes concretos de éxito."
              </p>
            </div>
          </div>
        );

      case "station-5": // Desafío Final (Elara Interview Simulation)
        return (
          <div className="space-y-6 animate-fade-in font-sans">
            {/* Elara AI Coach Intro Card */}
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm flex flex-col items-center text-center gap-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-blue-50 rounded-full blur-2xl" />
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-purple-200 shadow-sm shrink-0">
                <img 
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmCLl3Io4-zgizRiTDyGyEC4nILfB5rnDF0-rWW3ZQkMKyhWIPbUlI_QKOgdYeeFXJcyLZ_CMgoXXg_Avj4PNC2-TgiV6QjS3x7oddpUiuEC-gMUvxvnTW_9rtQs842y5DzfZHM2EgTQn3bnZcezwUAqi_ugZOIjBoNlM1DGVqSHqKqKA_Leme7WxTU_n2YVL3LeTrFgATs9CiAY1rlsZwdv2gfcJmhhbkaKdqOw5wUpYQjnkS8bITsm3Res4fetbX4FbqY6w7eOnT"
                  alt="AI Coach Elara"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
                  Interviewer AI: Elara
                </span>
                <p className="font-display font-extrabold text-sm text-gray-950 italic px-4 leading-relaxed mt-2">
                  "Háblame de una ocasión en la que tuviste que profundizar en la data para resolver un problema técnico de alta prioridad."
                </p>
              </div>
            </div>

            {/* Recording audio simulator widget */}
            <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm space-y-4 text-center flex flex-col items-center">
              <span className="font-display font-bold text-[10px] uppercase text-gray-400">
                {recordingStatus === "RECORDING" ? "GRABANDO RESPUESTA..." : recordingStatus === "COMPLETED" ? "RESPUESTA COMPLETADA" : "TU TURNO"}
              </span>

              {/* Animated audio waveforms */}
              <div className="h-8 flex items-center justify-center gap-1 w-full max-w-[200px]">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((bar) => (
                  <motion.div
                    key={bar}
                    animate={isPlayingAudio ? { height: [8, 28, 8] } : { height: 8 }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.6 + bar * 0.1,
                      ease: "easeInOut",
                    }}
                    className="w-1.5 bg-[#7A5CFA] rounded-full"
                  />
                ))}
              </div>

              {/* Central Mic Button */}
              <button
                onClick={handleRecordClick}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-transform active:scale-95 cursor-pointer ${recordingStatus === "RECORDING" ? "bg-red-500" : "bg-[#7A5CFA]"}`}
              >
                <span className="material-symbols-outlined text-2xl">
                  {recordingStatus === "RECORDING" ? "stop" : "mic"}
                </span>
              </button>

              <p className="text-[10px] text-gray-500 font-sans">
                {recordingStatus === "RECORDING" ? "Toca para pausar la grabación" : recordingStatus === "COMPLETED" ? "Grabación guardada correctamente." : "Toca el micrófono para comenzar a hablar"}
              </p>
            </div>

            {/* Core metrics feedback placeholder */}
            {recordingStatus === "COMPLETED" && (
              <div className="bg-purple-50/50 border border-purple-100 p-5 rounded-2xl space-y-3 animate-fade-in">
                <h5 className="font-display font-extrabold text-xs text-purple-950">
                  Pre-evaluación de Inteligencia Artificial
                </h5>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[11px] font-sans">
                    <span className="text-gray-600">Rigor de Data Cruda:</span>
                    <span className="font-bold text-emerald-600">95% (Sobresaliente)</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: "95%" }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[11px] font-sans">
                    <span className="text-gray-600">Estructura STAR:</span>
                    <span className="font-bold text-emerald-600">88% (Excelente)</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: "88%" }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 pt-2 pb-36 font-sans relative">
      {/* Dynamic float confetti container */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="text-center">
            <p className="text-5xl animate-bounce">🎉✨🌟</p>
          </div>
        </div>
      )}

      {/* Top action header */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={onNavigateBack}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white border border-gray-100 rounded-full text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm leading-none">arrow_back</span>
          <span>Regresar</span>
        </button>

        <span className="text-[10px] font-extrabold uppercase bg-[#7A5CFA]/10 text-[#7A5CFA] border border-[#7A5CFA]/20 px-3 py-1 rounded-full">
          Paso {currentStationIndex + 1} de 5
        </span>
      </div>

      {/* Hero Header */}
      <div className="mb-6 space-y-1">
        <h2 className="font-display font-extrabold text-xl md:text-2xl text-gray-950 tracking-tight leading-tight">
          {currentStation.name}
        </h2>
        <p className="text-xs text-gray-500 font-sans">
          {currentStation.subtitle}
        </p>
      </div>

      {/* Dynamic Content Body */}
      <div className="mb-8">
        {renderStationContent()}
      </div>

      {/* Stateful Octopus mascot side container representing active feedback */}
      <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm mb-6 flex items-center gap-4">
        <MvpOctopusWidget state={mascotState} size={70} showBubble={false} />
        <div className="space-y-1">
          <h5 className="font-display font-bold text-xs text-gray-900 leading-none">
            Deep Octopus
          </h5>
          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed font-sans italic">
            {mascotSpeech || "Estoy analizando tu método. Sigue los pasos para dominar el principio de Dive Deep."}
          </p>
        </div>
      </div>

      {/* Sticky Bottom Actions footer */}
      <div 
        className="fixed bottom-24 left-4 right-4 md:left-auto md:right-auto md:w-[480px] md:translate-x-1/2 md:right-1/2 bg-white/95 backdrop-blur-md border border-gray-100 p-4 shadow-xl z-40"
        style={{ borderRadius: "20px" }}
      >
        <button
          onClick={handleComplete}
          className="w-full text-white font-display font-bold text-xs py-3.5 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md active:scale-98"
          style={{ 
            backgroundColor: AppColors.primaryBrand,
            // If it's the final interview simulation and they completed it, render final trophy
            boxShadow: `0 6px 20px -3px rgba(122,92,250,0.25)`
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = AppColors.primaryBrandDark;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = AppColors.primaryBrand;
          }}
        >
          <span>
            {stationId === "station-5" 
              ? (recordingStatus === "COMPLETED" ? "Finalizar Entrevista (+50 XP)" : "Terminar Simulación")
              : "Completar Estación y Continuar (+25 XP)"}
          </span>
          <span className="material-symbols-outlined text-sm leading-none">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}
