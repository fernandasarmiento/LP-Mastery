import { motion } from "motion/react";
import { PRINCIPLES_DATA } from "../data/principlesData";
import { AppColors } from "../constants/colors";
import { useState } from "react";
import { UserProfile } from "../types";

interface ScreenHomeMapProps {
  onNavigateToHub: (lpId: string) => void;
  completedCount: number;
  onTriggerToast: (message: string, type: "error" | "success") => void;
  territoriesProgress: { [id: string]: { id: string; unlocked: boolean; mastery_percentage: number } };
  user: UserProfile | null;
  onUpdateUser: (updated: UserProfile) => void;
}

export default function ScreenHomeMap({
  onNavigateToHub,
  completedCount,
  onTriggerToast,
  territoriesProgress,
  user,
  onUpdateUser,
}: ScreenHomeMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempRole, setTempRole] = useState(user?.userRole || "Software Engineer");
  const [tempLevel, setTempLevel] = useState(user?.targetLevel || "L6");

  const unlockedCount = Object.values(territoriesProgress).filter((p) => p.unlocked).length;

  const handleSaveProfile = () => {
    if (user && onUpdateUser) {
      onUpdateUser({
        ...user,
        userRole: tempRole,
        targetLevel: tempLevel,
      });
      setIsEditingProfile(false);
    }
  };

  // Trigger navigation or shake for locked nodes
  const handleNodeClick = (id: string, name: string) => {
    const isUnlocked = territoriesProgress[id]?.unlocked;
    if (isUnlocked) {
      // Unlocked - navigate with elastic animation
      onNavigateToHub(id);
    } else {
      // Locked Node - trigger shake effect
      setShakingId(id);
      setTimeout(() => setShakingId(null), 400);

      // Play web haptic vibration if supported
      if (navigator.vibrate) {
        navigator.vibrate([60, 40, 60]);
      }

      // Display the Toast specified in HU-01 Criterios de Aceptación
      onTriggerToast(
        `El territorio "${name}" está bloqueado. Domina Dive Deep (LP-12) primero para abrir nuevos caminos.`,
        "error"
      );
    }
  };

  // Define pathways to connect islands visually
  const connections = [
    { from: "LP-01", to: "LP-02" },
    { from: "LP-02", to: "LP-03" },
    { from: "LP-01", to: "LP-04" },
    { from: "LP-02", to: "LP-05" },
    { from: "LP-03", to: "LP-06" },
    { from: "LP-04", to: "LP-16" },
    { from: "LP-05", to: "LP-16" },
    { from: "LP-06", to: "LP-16" },
    { from: "LP-16", to: "LP-08" },
    { from: "LP-16", to: "LP-11" },
    { from: "LP-07", to: "LP-10" },
    { from: "LP-10", to: "LP-13" },
    { from: "LP-11", to: "LP-14" },
    { from: "LP-14", to: "LP-13" },
    { from: "LP-08", to: "LP-09" },
    { from: "LP-09", to: "LP-12" },
    { from: "LP-12", to: "LP-15" },
    { from: "LP-14", to: "LP-15" },
  ];

  return (
    <div className="relative w-full max-w-4xl mx-auto px-4 pt-4 pb-36">
      {/* Visual Title Header */}
      <div className="text-center mb-6">
        <h2 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight text-gray-950">
          LP Island
        </h2>
        <p className="text-xs text-gray-500 font-sans mt-1">
          Domina los Principios de Liderazgo de Amazon. Territorios desbloqueados: <span className="font-bold text-[#7A5CFA]">{unlockedCount} / 16</span>
        </p>
      </div>

      {/* Candidate Profile Widget (Static Context Memory Layer) */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-6 shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-all">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#7A5CFA] text-lg">psychology</span>
            <h3 className="font-display font-bold text-xs text-gray-900 tracking-tight uppercase">
              Static Context Memory (Amazon Candidate Profile)
            </h3>
          </div>
          <button
            onClick={() => setIsEditingProfile(!isEditingProfile)}
            className="text-[10px] font-bold text-[#7A5CFA] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-xs">edit</span>
            <span>{isEditingProfile ? "Cancelar" : "Editar Contexto"}</span>
          </button>
        </div>

        {isEditingProfile ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                Role / Domain
              </label>
              <select
                value={tempRole}
                onChange={(e) => setTempRole(e.target.value)}
                className="w-full bg-gray-50 border border-gray-150 rounded-xl px-3 py-2 text-xs font-sans font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#7A5CFA]"
              >
                <option value="Software Engineer">Software Engineer (SDE)</option>
                <option value="Product Manager">Product Manager (PMT)</option>
                <option value="Solutions Architect">Solutions Architect (SA)</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="Engineering Manager">Engineering Manager (SDM)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                Target Amazon Level
              </label>
              <div className="flex gap-2">
                <select
                  value={tempLevel}
                  onChange={(e) => setTempLevel(e.target.value)}
                  className="flex-1 bg-gray-50 border border-gray-150 rounded-xl px-3 py-2 text-xs font-sans font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#7A5CFA]"
                >
                  <option value="L4">L4 - Entry Level / SDE I</option>
                  <option value="L5">L5 - Intermediate / SDE II</option>
                  <option value="L6">L6 - Senior / Senior PMT / SDE III</option>
                  <option value="L7">L7 - Principal / Principal SDE / SDM II</option>
                  <option value="L8">L8 - Director</option>
                </select>
                <button
                  onClick={handleSaveProfile}
                  className="bg-[#7A5CFA] hover:bg-[#684ddc] text-white font-sans font-bold text-xs px-4 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Rol:</span>
              <span className="text-xs font-sans font-semibold text-gray-700 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                {user?.userRole || "Software Engineer"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Nivel Target:</span>
              <span className="text-xs font-sans font-semibold text-gray-700 bg-[#7A5CFA]/5 px-2.5 py-1 rounded-lg border border-[#7A5CFA]/10 text-[#7A5CFA]">
                {user?.targetLevel || "L6"}
              </span>
            </div>
            <p className="text-[10px] text-gray-400 font-sans italic ml-auto hidden md:block">
              *Este contexto se inyecta dinámicamente en los prompts de los agentes de IA.
            </p>
          </div>
        )}
      </div>

      {/* Main Map Container Card with exact custom 16px to 24px borders as per spec */}
      <div 
        className="relative w-full overflow-hidden border border-gray-150/80 bg-slate-50"
        style={{ 
          borderRadius: "24px", // Matches validation checklist (16px to 24px)
          aspectRatio: "3/4",
          boxShadow: "0 10px 30px -5px rgba(0,0,0,0.03)",
        }}
      >
        {/* Subdued clean tech grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03]" 
          style={{
            backgroundImage: "radial-gradient(#000000 1.5px, transparent 1.5px)",
            backgroundSize: "24px 24px"
          }}
        />

        {/* Crystalline and landscape background atmospheric shaders */}
        <div className="absolute top-[15%] left-[10%] w-48 h-48 bg-sky-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-[20%] right-[10%] w-56 h-56 bg-[#7A5CFA]/10 rounded-full blur-3xl animate-pulse-soft" />

        {/* Pathway SVG Lines Drawing Connections */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <defs>
            <linearGradient id="unlockedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7A5CFA" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#A4B0BE" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {connections.map((conn, idx) => {
            const startNode = PRINCIPLES_DATA.find(n => n.id === conn.from);
            const endNode = PRINCIPLES_DATA.find(n => n.id === conn.to);
            if (!startNode || !endNode) return null;

            // Connection is active/unlocked if both nodes are unlocked
            const isUnlockedConn = !!(territoriesProgress[conn.from]?.unlocked && territoriesProgress[conn.to]?.unlocked);

            return (
              <path
                key={idx}
                d={`M ${startNode.coordinates.x}% ${startNode.coordinates.y}% Q ${(startNode.coordinates.x + endNode.coordinates.x)/2 + (idx%2===0 ? 4 : -4)}% ${(startNode.coordinates.y + endNode.coordinates.y)/2 + (idx%2===0 ? -4 : 4)}% ${endNode.coordinates.x}% ${endNode.coordinates.y}%`}
                fill="none"
                stroke={isUnlockedConn ? "#7A5CFA" : "#A4B0BE"}
                strokeWidth={isUnlockedConn ? 3.5 : 2}
                strokeOpacity={isUnlockedConn ? 0.8 : 0.25}
                strokeDasharray={isUnlockedConn ? "" : "4, 6"}
              />
            );
          })}
        </svg>

        {/* Principles Node Buttons */}
        {PRINCIPLES_DATA.map((node) => {
          const isUnlocked = !!territoriesProgress[node.id]?.unlocked;
          const isShaking = shakingId === node.id;
          const isHovered = hoveredId === node.id;
          const nodeColor = isUnlocked ? node.color : "#D9DADB";

          return (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
              style={{
                left: `${node.coordinates.x}%`,
                top: `${node.coordinates.y}%`,
              }}
            >
              {/* Node Body with animations */}
              <motion.button
                onClick={() => handleNodeClick(node.id, node.name)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`relative flex items-center justify-center cursor-pointer transition-shadow`}
                style={{
                  width: isUnlocked ? "62px" : "50px",
                  height: isUnlocked ? "62px" : "50px",
                }}
                animate={
                  isShaking 
                    ? { x: [0, -6, 6, -4, 4, 0] } 
                    : isUnlocked 
                    ? { y: [0, -3, 0] } 
                    : {}
                }
                transition={
                  isUnlocked 
                    ? { repeat: Infinity, duration: 3, ease: "easeInOut" } 
                    : { duration: 0.3 }
                }
              >
                {/* Node circle background and border shadows */}
                <div 
                  className="absolute inset-0 rounded-full flex items-center justify-center transition-transform"
                  style={{
                    backgroundColor: nodeColor,
                    opacity: isUnlocked ? 1 : 0.4, // Locked has 40% opacity as per HU-01
                    border: isUnlocked ? "4px solid #FFFFFF" : "2px solid #A4B0BE",
                    boxShadow: isUnlocked 
                      ? `0 0 16px ${nodeColor}7F` 
                      : "none",
                  }}
                />

                {/* Star overlay badge for unlocked status */}
                {isUnlocked && (
                  <div className="absolute -top-1 -right-1 bg-yellow-400 w-5 h-5 rounded-full flex items-center justify-center border border-white shadow-sm">
                    <span 
                      className="material-symbols-outlined text-[11px] text-white"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      star
                    </span>
                  </div>
                )}

                {/* Inner Icon */}
                <span 
                  className={`material-symbols-outlined relative z-10 select-none ${isUnlocked ? "text-white text-2xl" : "text-gray-500 text-lg"}`}
                  style={{
                    fontVariationSettings: isUnlocked ? "'FILL' 1" : "'FILL' 0"
                  }}
                >
                  {isUnlocked ? node.icon : "lock"}
                </span>
              </motion.button>

              {/* Node Title Overlay with tooltip structure */}
              <div 
                className="mt-1.5 px-2.5 py-0.5 rounded-full select-none text-center max-w-[110px] shadow-[0_2px_8px_rgba(0,0,0,0.02)] border"
                style={{
                  backgroundColor: isUnlocked ? `${nodeColor}19` : "#F1F2F3",
                  borderColor: isUnlocked ? `${nodeColor}4C` : "#E2E8F0",
                  opacity: isUnlocked ? 1 : 0.4,
                }}
              >
                <p 
                  className="font-display font-bold truncate tracking-tight text-[10px]"
                  style={{ color: isUnlocked ? nodeColor : AppColors.textMuted }}
                >
                  {node.translatedName}
                </p>
              </div>

              {/* Dynamic hover description tooltip */}
              {isHovered && (
                <div 
                  className="absolute bottom-16 w-48 bg-white border border-gray-150 p-2.5 shadow-xl rounded-xl z-50 text-center"
                  style={{
                    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)",
                  }}
                >
                  <p className="font-display font-extrabold text-xs text-gray-900 leading-none mb-1">
                    {node.translatedName}
                  </p>
                  <p className="text-[10px] text-gray-500 leading-relaxed font-sans">
                    {node.description}
                  </p>
                  <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-2 h-2 bg-white border-r border-b border-gray-150 rotate-45" />
                </div>
              )}
            </div>
          );
        })}

        {/* Central Academia Marker Decoration */}
        <div className="absolute top-[48%] left-[50%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-0">
          <div className="w-14 h-14 bg-white/40 border border-white/60 backdrop-blur-sm rounded-full flex items-center justify-center animate-pulse-soft">
            <span className="material-symbols-outlined text-[#A4B0BE] text-2xl">castle</span>
          </div>
        </div>
      </div>

      {/* Floating Progress Card at the bottom with 16px-24px rounded corners */}
      <div 
        className="fixed bottom-24 left-4 right-4 md:left-auto md:right-auto md:w-[480px] md:translate-x-1/2 md:right-1/2 bg-white border border-gray-100 p-5 shadow-xl z-40 transition-transform"
        style={{ 
          borderRadius: "20px", // Exactly matches criteria (16px to 24px)
          boxShadow: "0 12px 36px -4px rgba(122,92,250,0.12)"
        }}
      >
        <div className="flex justify-between items-center mb-3">
          <div>
            <h3 className="font-display font-extrabold text-base text-gray-950 tracking-tight leading-snug">
              The Crystal Caves
            </h3>
            <p className="text-gray-500 text-xs font-semibold font-sans">
              {completedCount} de 5 Estaciones completadas
            </p>
          </div>
          
          {/* Goal Indicator Badge */}
          <div 
            className="w-11 h-11 rounded-xl flex flex-col items-center justify-center border shadow-sm shrink-0"
            style={{ 
              backgroundColor: "rgba(122,92,250,0.06)",
              borderColor: "rgba(122,92,250,0.15)"
            }}
          >
            <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Goal</span>
            <span 
              className="font-display font-extrabold text-sm leading-none"
              style={{ color: AppColors.primaryBrand }}
            >
              100
            </span>
          </div>
        </div>

        {/* Progress Bar Container */}
        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden mb-4 border border-gray-50">
          <div 
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{ 
              width: `${(completedCount / 5) * 100}%`,
              backgroundColor: AppColors.primaryBrand
            }}
          />
        </div>

        {/* Interactive "Continue/Start" Action button */}
        <button 
          onClick={() => onNavigateToHub("LP-12")}
          className="w-full text-white font-display font-bold text-xs py-3.5 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-lg active:scale-98"
          style={{ 
            backgroundColor: AppColors.primaryBrand,
            boxShadow: `0 6px 20px -3px rgba(122,92,250,0.3)`
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = AppColors.primaryBrandDark;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = AppColors.primaryBrand;
          }}
        >
          <span>{completedCount === 0 ? "Comenzar Exploración" : "Continuar Exploración"}</span>
          <span className="material-symbols-outlined text-sm leading-none">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}
