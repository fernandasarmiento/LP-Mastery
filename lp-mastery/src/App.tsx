import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Header from "./components/Header";
import Toast from "./components/Toast";
import ScreenHomeMap from "./components/ScreenHomeMap";
import ScreenTerritoryHub from "./components/ScreenTerritoryHub";
import ScreenStationDetail from "./components/ScreenStationDetail";
import ScreenLessonRunner from "./components/ScreenLessonRunner";
import ScreenDecisionTreeRunner from "./components/ScreenDecisionTreeRunner";
import ScreenStarBuilderRunner from "./components/ScreenStarBuilderRunner";
import ScreenLoopSimulatorRunner from "./components/ScreenLoopSimulatorRunner";
import { 
  getOrCreateUserProfile, 
  getStationsProgress, 
  addUserXP, 
  updateStationState, 
  resetUserProfile,
  getTerritoriesProgress,
  saveUserProfile,
} from "./lib/userService";
import { UserProfile, StationState } from "./types";
import { AppColors } from "./constants/colors";

export default function App() {
  // Application local state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stationsProgress, setStationsProgress] = useState<{ [id: string]: StationState }>({});
  const [selectedLpId, setSelectedLpId] = useState<string>("LP-12"); // Default is LP-12 (Dive Deep)
  const [territoriesProgress, setTerritoriesProgress] = useState<{ [lpId: string]: any }>({});
  const [allConfigs, setAllConfigs] = useState<{ [lpId: string]: any }>({});
  
  // Navigation states
  const [currentScreen, setCurrentScreen] = useState<"map" | "hub" | "station">("map");
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);

  // Toast notifications states
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"error" | "success" | "info">("error");

  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(false);

  // Sync progress state on startup and lazy load selected LP config when selectedLpId changes
  useEffect(() => {
    const initializedUser = getOrCreateUserProfile();
    const initializedProgress = getStationsProgress(selectedLpId);
    const initializedTerritories = getTerritoriesProgress();
    setUser(initializedUser);
    setStationsProgress(initializedProgress);
    setTerritoriesProgress(initializedTerritories);

    // Lazy load specific LP configuration if not already cached in memory
    if (selectedLpId && !allConfigs[selectedLpId]) {
      setIsLoadingConfig(true);
      fetch(`/api/configs/${selectedLpId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.config) {
            setAllConfigs((prev) => ({
              ...prev,
              [selectedLpId]: data.config,
            }));
          }
        })
        .catch((err) => console.error(`Error loading dynamic LP config for ${selectedLpId}:`, err))
        .finally(() => setIsLoadingConfig(false));
    }
  }, [selectedLpId]);

  // Safe guard loading state
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-t-purple-600 border-purple-100 rounded-full animate-spin" />
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Cargando LP Mastery...</p>
        </div>
      </div>
    );
  }

  // Count of completed stations
  const completedCount = Object.values(stationsProgress).filter(s => s === "COMPLETED").length;

  // Custom Toast helper
  const handleTriggerToast = (message: string, type: "error" | "success" | "info" = "error") => {
    setToastMessage(message);
    setToastType(type);
    // Auto close after 3.5 seconds
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  // Reset progress callback
  const handleResetProgress = () => {
    const reseted = resetUserProfile();
    setUser(reseted);
    setSelectedLpId("LP-12");
    setStationsProgress(getStationsProgress("LP-12"));
    setTerritoriesProgress(getTerritoriesProgress());
    setCurrentScreen("map");
    setSelectedStationId(null);
    handleTriggerToast("Progreso de aprendizaje reiniciado correctamente.", "success");
  };

  const handleUpdateUser = (updatedProfile: UserProfile) => {
    setUser(updatedProfile);
    saveUserProfile(updatedProfile);
    handleTriggerToast("Perfil del candidato actualizado con éxito.", "success");
  };

  // Complete active station and unlock the next sequence
  const handleCompleteStation = (stationId: string, earnedXp: number) => {
    // 1. Update station state to completed
    const updatedProgress = updateStationState(stationId, "COMPLETED", selectedLpId);

    // 2. Add XP to the user
    const updatedUser = addUserXP(earnedXp);

    // 3. Unlock the next sequential station in the line
    const stationOrder = ["station-1", "station-2", "station-3", "station-4", "station-5"];
    const currentIndex = stationOrder.indexOf(stationId);
    
    if (currentIndex !== -1 && currentIndex < stationOrder.length - 1) {
      const nextStationId = stationOrder[currentIndex + 1];
      // Only unlock if not already completed
      if (updatedProgress[nextStationId] !== "COMPLETED") {
        updatedProgress[nextStationId] = "UNLOCKED";
        updateStationState(nextStationId, "UNLOCKED", selectedLpId);
      }
    }

    // Reactively update local state
    setUser(updatedUser);
    setStationsProgress(getStationsProgress(selectedLpId));
    setTerritoriesProgress(getTerritoriesProgress());

    // Navigate back to Territory Hub
    setCurrentScreen("hub");
    setSelectedStationId(null);
  };

  return (
    <div className="min-h-screen pb-24 font-sans select-none" style={{ backgroundColor: AppColors.background }}>
      {/* Top profile action header */}
      <Header user={user} onReset={handleResetProgress} />

      {/* Main Container spacing below Fixed Header */}
      <main className="pt-20">
        <AnimatePresence mode="wait">
          {currentScreen === "map" && (
            <motion.div
              key="map-screen"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ type: "spring", stiffness: 260, damping: 25 }}
            >
              <ScreenHomeMap 
                onNavigateToHub={(lpId) => {
                  setSelectedLpId(lpId);
                  setCurrentScreen("hub");
                }}
                completedCount={completedCount}
                onTriggerToast={handleTriggerToast}
                territoriesProgress={territoriesProgress}
                user={user}
                onUpdateUser={handleUpdateUser}
              />
            </motion.div>
          )}

          {currentScreen === "hub" && (
            <motion.div
              key="hub-screen"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ type: "spring", stiffness: 260, damping: 25 }}
            >
              {isLoadingConfig || !allConfigs[selectedLpId] ? (
                <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 border-4 border-t-[#7A5CFA] border-purple-100 rounded-full animate-spin mb-4" />
                  <h3 className="font-display font-bold text-lg text-gray-900">Sincronizando Territorio</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Cargando la cueva y misiones para {selectedLpId} bajo demanda...
                  </p>
                </div>
              ) : (
                <ScreenTerritoryHub 
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("map")}
                  onSelectStation={(stationId) => {
                    setSelectedStationId(stationId);
                    setCurrentScreen("station");
                  }}
                  onTriggerToast={handleTriggerToast}
                  completedCount={completedCount}
                  config={allConfigs[selectedLpId]}
                />
              )}
            </motion.div>
          )}

          {currentScreen === "station" && selectedStationId && (
            <motion.div
              key="station-screen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              {isLoadingConfig || !allConfigs[selectedLpId] ? (
                <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 border-4 border-t-[#7A5CFA] border-purple-100 rounded-full animate-spin mb-4" />
                  <h3 className="font-display font-bold text-lg text-gray-900">Preparando Estación</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Configurando simuladores de IA para {selectedLpId}...
                  </p>
                </div>
              ) : selectedStationId === "station-1" ? (
                <ScreenLessonRunner
                  stationId={selectedStationId}
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("hub")}
                  onCompleteStation={handleCompleteStation}
                  onTriggerToast={handleTriggerToast}
                />
              ) : selectedStationId === "station-3" ? (
                <ScreenDecisionTreeRunner
                  stationId={selectedStationId}
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("hub")}
                  onCompleteStation={handleCompleteStation}
                  onTriggerToast={handleTriggerToast}
                />
              ) : selectedStationId === "station-4" ? (
                <ScreenStarBuilderRunner
                  stationId={selectedStationId}
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("hub")}
                  onCompleteStation={handleCompleteStation}
                  onTriggerToast={handleTriggerToast}
                  lpId={selectedLpId}
                />
              ) : selectedStationId === "station-5" ? (
                <ScreenLoopSimulatorRunner
                  stationId={selectedStationId}
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("hub")}
                  onCompleteStation={handleCompleteStation}
                  onTriggerToast={handleTriggerToast}
                  lpId={selectedLpId}
                  config={allConfigs[selectedLpId]}
                />
              ) : (
                <ScreenStationDetail 
                  stationId={selectedStationId}
                  user={user}
                  stationsProgress={stationsProgress}
                  onNavigateBack={() => setCurrentScreen("hub")}
                  onCompleteStation={handleCompleteStation}
                  onTriggerToast={handleTriggerToast}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating alert banners with 12px radius */}
      <Toast 
        message={toastMessage} 
        type={toastType} 
        onClose={() => setToastMessage(null)} 
      />

      {/* Custom Bottom Menu for quick switches */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-100 flex items-center justify-around px-6 z-50 shadow-[0_-4px_16px_rgba(0,0,0,0.02)]">
        {/* Navigation Map Action */}
        <button
          onClick={() => {
            setCurrentScreen("map");
            setSelectedStationId(null);
          }}
          className="flex flex-col items-center gap-1 cursor-pointer transition-colors"
          style={{ color: currentScreen === "map" ? AppColors.primaryBrand : AppColors.slateSlate }}
        >
          <span 
            className="material-symbols-outlined text-xl"
            style={{ fontVariationSettings: currentScreen === "map" ? "'FILL' 1" : "'FILL' 0" }}
          >
            map
          </span>
          <span className="text-[10px] font-bold tracking-tight">LP Island</span>
        </button>

        {/* Navigation Explore Action */}
        <button
          onClick={() => {
            setCurrentScreen("hub");
            setSelectedStationId(null);
          }}
          className="flex flex-col items-center gap-1 cursor-pointer transition-colors"
          style={{ color: currentScreen === "hub" || currentScreen === "station" ? AppColors.primaryBrand : AppColors.slateSlate }}
        >
          <span 
            className="material-symbols-outlined text-xl"
            style={{ fontVariationSettings: currentScreen === "hub" || currentScreen === "station" ? "'FILL' 1" : "'FILL' 0" }}
          >
            explore
          </span>
          <span className="text-[10px] font-bold tracking-tight">The Caves</span>
        </button>

        {/* Fast Demonstration Info Button */}
        <button
          onClick={() => {
            handleTriggerToast("Sprint 1 MVP de LP Mastery. Diseños de Stitch aplicados.", "info");
          }}
          className="flex flex-col items-center gap-1 cursor-pointer text-[#A4B0BE]"
        >
          <span className="material-symbols-outlined text-xl">info</span>
          <span className="text-[10px] font-bold tracking-tight">Info MVP</span>
        </button>
      </nav>
    </div>
  );
}
