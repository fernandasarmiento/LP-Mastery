import { motion } from "motion/react";
import MvpOctopusWidget from "./MvpOctopusWidget";

interface ScreenFeedbackOverlayProps {
  xpEarned: number;
  message?: string;
  onContinue: () => void;
}

export default function ScreenFeedbackOverlay({
  xpEarned,
  message = "¡Fantástico! Has dominado las bases del principio Dive Deep. Has ganado experiencia para subir de rango en LP Island.",
  onContinue
}: ScreenFeedbackOverlayProps) {
  return (
    <div className="fixed inset-0 bg-[#0E0B1F]/90 z-50 flex flex-col items-center justify-center p-6 text-white backdrop-blur-md">
      {/* Confetti Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 24 }).map((_, i) => {
          const colors = ["#7A5CFA", "#FF2E93", "#3B82F6", "#FFD700", "#10B981"];
          const randomColor = colors[i % colors.length];
          const left = `${Math.random() * 100}%`;
          const delay = `${Math.random() * 2}s`;
          const duration = `${3 + Math.random() * 3}s`;
          const size = `${6 + Math.random() * 8}px`;

          return (
            <div
              key={i}
              className="absolute rounded-sm animate-fall"
              style={{
                left,
                top: "-5%",
                width: size,
                height: size,
                backgroundColor: randomColor,
                animationDelay: delay,
                animationDuration: duration,
                opacity: 0.8,
              }}
            />
          );
        })}
      </div>

      {/* Main Card Container */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="w-full max-w-md bg-white text-gray-900 rounded-[32px] p-8 shadow-2xl border border-gray-100 flex flex-col items-center text-center space-y-6 relative overflow-hidden"
      >
        {/* Decorative background radial glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-purple-100/40 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-purple-100/40 blur-3xl pointer-events-none" />

        {/* Mascot */}
        <div className="relative pt-2">
          <MvpOctopusWidget 
            state="SUCCESS" 
            size={180} 
            showBubble={false}
          />
        </div>

        {/* Big XP Badge */}
        <motion.div 
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          className="bg-purple-50 border border-purple-100 rounded-2xl px-6 py-3 flex items-center gap-3 shadow-inner"
        >
          <span className="material-symbols-outlined text-amber-500 fill-amber-500 text-3xl animate-bounce">
            stars
          </span>
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#7A5CFA]">
              Recompensa de Estación
            </span>
            <span className="block font-display font-black text-2xl text-purple-950 leading-none">
              +{xpEarned} XP
            </span>
          </div>
        </motion.div>

        {/* Text */}
        <div className="space-y-2">
          <h2 className="font-display font-black text-2xl text-gray-950 leading-tight">
            ¡Estación Completada!
          </h2>
          <p className="text-xs text-gray-500 font-sans leading-relaxed px-2 font-medium">
            {message}
          </p>
        </div>

        {/* Continue button */}
        <button
          onClick={onContinue}
          className="w-full py-4 bg-[#7A5CFA] hover:bg-[#6344DF] active:scale-[0.98] text-white font-display font-black text-sm rounded-2xl transition-all shadow-md shadow-purple-200 uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <span>Regresar al Territorio</span>
          <span className="material-symbols-outlined text-sm font-black">arrow_forward</span>
        </button>
      </motion.div>
    </div>
  );
}
