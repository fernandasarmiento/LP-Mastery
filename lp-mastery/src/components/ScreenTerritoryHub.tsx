import { motion } from "motion/react";
import territoryConfig from "../data/lp_12_dive_deep.json";
import { AppColors } from "../constants/colors";
import { UserProfile, StationState, Station } from "../types";
import MvpOctopusWidget from "./MvpOctopusWidget";
import { useState } from "react";

interface ScreenTerritoryHubProps {
  user: UserProfile;
  stationsProgress: { [stationId: string]: StationState };
  onNavigateBack: () => void;
  onSelectStation: (stationId: string) => void;
  onTriggerToast: (message: string, type: "error" | "success") => void;
  completedCount: number;
  config?: any;
}

export default function ScreenTerritoryHub({
  user,
  stationsProgress,
  onNavigateBack,
  onSelectStation,
  onTriggerToast,
  completedCount,
  config,
}: ScreenTerritoryHubProps) {
  const [shakingStationId, setShakingStationId] = useState<string | null>(null);

  // Read config dynamically as requested by HU-02
  const activeConfig = config || territoryConfig;
  const { name: territoryTitle, territoryName, accentColor, description } = activeConfig;
  const stations: Station[] = activeConfig.stations;

  // Calculate dynamic mascot state and speech bubbles based on progress
  let mascotState: "NEUTRAL" | "SUCCESS" | "ERROR" = "NEUTRAL";
  let mascotBubbleText = `¡Hola Alpha! Soy ${activeConfig.mascotName || "Deep Octopus"}. Bienvenido a ${territoryTitle}. Comencemos con 'Comprender' para aprender a bajar al detalle.`;

  if (completedCount === 1) {
    mascotState = "NEUTRAL";
    mascotBubbleText = `¡Excelente primer paso! Has dominado 'Comprender'. ¡Vamos a 'Explorar' los datos crudos!`;
  } else if (completedCount === 2) {
    mascotState = "NEUTRAL";
    mascotBubbleText = `¡Increíble! Lograste una reducción de costos del 12%. Sigamos investigando con 'Aplicar'.`;
  } else if (completedCount === 3) {
    mascotState = "SUCCESS";
    mascotBubbleText = `¡Muy bien pensado! Supiste buscar anomalías en las transacciones de ventas. ¡Vamos a 'Dominar'!`;
  } else if (completedCount === 4) {
    mascotState = "SUCCESS";
    mascotBubbleText = `¡Narrativa STAR estructurada perfectamente! Tu historia es contundente. ¿Listo para el 'Desafío Final'?`;
  } else if (completedCount === 5) {
    mascotState = "SUCCESS";
    mascotBubbleText = `¡Soberbio! Has dominado el principio de ${territoryName} al 100%. ¡Eres todo un experto!`;
  }

  // Handle station click with sequential locking checks
  const handleStationClick = (station: Station, index: number) => {
    const currentProgressState = stationsProgress[station.id] || "LOCKED";

    // LOCKED state checking
    if (currentProgressState === "LOCKED") {
      setShakingStationId(station.id);
      setTimeout(() => setShakingStationId(null), 400);

      // Play web haptic vibration if supported
      if (navigator.vibrate) {
        navigator.vibrate(80);
      }

      // Display warning Toast specified in HU-02 Criterios de Aceptación
      onTriggerToast(
        "Esta estación se encuentra bloqueada. Domina la estación anterior primero.",
        "error"
      );
    } else {
      // Unlocked or Completed - let them enter
      onSelectStation(station.id);
    }
  };

  // Find next station to complete for bottom button redirection
  const handleContinueJourney = () => {
    const nextLockedIndex = stations.findIndex(st => stationsProgress[st.id] === "UNLOCKED" || stationsProgress[st.id] === "IN_PROGRESS");
    if (nextLockedIndex !== -1) {
      onSelectStation(stations[nextLockedIndex].id);
    } else {
      // If all completed or none unlocked, open station-1
      onSelectStation(stations[0].id);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 pt-2 pb-36 font-sans">
      
      {/* Header Bar with dynamic back transition */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={onNavigateBack}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white border border-gray-100 rounded-full text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm leading-none">arrow_back</span>
          <span>LP Island</span>
        </button>

        <div className="text-right">
          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider leading-none">Territorio</span>
          <span 
            className="font-display font-extrabold text-sm leading-none"
            style={{ color: accentColor }}
          >
            {territoryName}
          </span>
        </div>
      </div>

      {/* Mascot Card section with dynamic bubbles */}
      <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm mb-8 flex flex-col items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-purple-50 rounded-full blur-2xl opacity-60" />
        
        {/* Dynamic speech bubble & MvpOctopusWidget */}
        <MvpOctopusWidget 
          state={mascotState} 
          size={120} 
          showBubble={true} 
          bubbleText={mascotBubbleText} 
        />
        
        <h3 className="font-display font-extrabold text-lg text-gray-900 leading-none mt-2 text-center">
          {territoryTitle}
        </h3>
        <p className="text-gray-500 text-[11px] leading-relaxed font-sans text-center mt-2 max-w-sm">
          {description}
        </p>
      </div>

      {/* Vertical Crystalline Cave learning trail */}
      <div className="relative py-4 px-6 flex flex-col items-center">
        {/* Cave vertical pathway vector line */}
        <div className="absolute top-0 bottom-0 w-1 bg-gray-100 left-1/2 -translate-x-1/2 z-0">
          {/* Unlocked green progression trail line */}
          <div 
            className="w-full bg-emerald-400 rounded-full transition-all duration-700" 
            style={{ 
              height: `${Math.max(0, (completedCount / 5) * 100)}%`,
              backgroundColor: AppColors.tertiary
            }}
          />
        </div>

        {/* Stations Loop */}
        <div className="relative z-10 flex flex-col items-center gap-24 w-full">
          {stations.map((station, idx) => {
            const progressState: StationState = stationsProgress[station.id] || "LOCKED";
            const isCompleted = progressState === "COMPLETED";
            const isUnlocked = progressState === "UNLOCKED" || progressState === "IN_PROGRESS";
            const isLocked = progressState === "LOCKED";
            const isShaking = shakingStationId === station.id;

            return (
              <motion.div
                key={station.id}
                animate={isShaking ? { x: [-5, 5, -5, 5, 0] } : {}}
                transition={{ duration: 0.4 }}
                className={`flex flex-col items-center w-full max-w-xs transition-opacity duration-300 ${isLocked ? "opacity-45" : "opacity-100"}`}
              >
                {/* Visual Circle button representation */}
                <div className="relative flex items-center justify-center">
                  
                  {/* Pulsating visual rings for currently active node */}
                  {isUnlocked && !isCompleted && (
                    <>
                      <div 
                        className="absolute w-16 h-16 rounded-full border-4 opacity-50 animate-ping"
                        style={{ borderColor: accentColor }}
                      />
                      <div 
                        className="absolute w-20 h-20 rounded-full border border-dashed opacity-40 animate-pulse-soft"
                        style={{ borderColor: accentColor }}
                      />
                    </>
                  )}

                  {/* Node Circle body */}
                  <button
                    onClick={() => handleStationClick(station, idx)}
                    className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer border-2"
                    style={{
                      backgroundColor: isCompleted 
                        ? AppColors.tertiary 
                        : isUnlocked 
                        ? accentColor 
                        : AppColors.slateSlate,
                      borderColor: "#FFFFFF"
                    }}
                  >
                    <span className="material-symbols-outlined text-white text-xl">
                      {isCompleted ? "check" : isUnlocked ? station.icon : "lock"}
                    </span>
                  </button>

                  {/* Floating floating badge for XP reward */}
                  <div className="absolute -top-3.5 bg-white border px-2 py-0.5 rounded-full shadow-sm">
                    <span 
                      className="font-display font-extrabold text-[9px] whitespace-nowrap"
                      style={{ 
                        color: isCompleted 
                          ? AppColors.tertiary 
                          : isUnlocked 
                          ? accentColor 
                          : AppColors.slateSlate 
                      }}
                    >
                      +{station.xp} XP
                    </span>
                  </div>
                </div>

                {/* Text descriptor labels under circle */}
                <div className="mt-3 text-center px-4">
                  <h4 className="font-display font-extrabold text-xs text-gray-950 leading-none">
                    {station.name}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-sans mt-1">
                    {station.subtitle}
                  </p>
                  
                  {/* Status Indicator text badge */}
                  <div className="mt-1">
                    {isCompleted ? (
                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                        Completado
                      </span>
                    ) : isUnlocked ? (
                      <span className="text-[9px] font-bold text-[#7A5CFA] bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-full animate-pulse">
                        En curso
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
                        Bloqueado
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Sticky continue action widget */}
      <div 
        className="fixed bottom-24 left-4 right-4 md:left-auto md:right-auto md:w-[480px] md:translate-x-1/2 md:right-1/2 bg-white/95 backdrop-blur-md border border-gray-100 p-4 shadow-xl z-40"
        style={{ 
          borderRadius: "20px",
          boxShadow: "0 10px 30px rgba(122,92,250,0.1)"
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-gray-500 font-sans">
            Progreso del Territorio
          </span>
          <span 
            className="font-display font-extrabold text-xs"
            style={{ color: accentColor }}
          >
            {Math.round((completedCount / 5) * 100)}%
          </span>
        </div>
        
        <button
          onClick={handleContinueJourney}
          className="w-full text-white font-display font-bold text-xs py-3 rounded-full flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer active:scale-98"
          style={{ backgroundColor: accentColor }}
        >
          <span>{completedCount === 5 ? "Repasar Territorio" : "Continuar Desafío"}</span>
          <span className="material-symbols-outlined text-sm leading-none">play_arrow</span>
        </button>
      </div>
    </div>
  );
}
