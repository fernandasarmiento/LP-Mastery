import { motion, AnimatePresence } from "motion/react";
import { MascotState } from "../types";

interface MvpOctopusWidgetProps {
  state: MascotState;
  size?: number;
  className?: string;
  showBubble?: boolean;
  bubbleText?: string;
}

export default function MvpOctopusWidget({
  state,
  size = 180,
  className = "",
  showBubble = false,
  bubbleText,
}: MvpOctopusWidgetProps) {
  
  // Render high-fidelity custom SVGs for the mascot based on state
  const renderOctopusSVG = () => {
    switch (state) {
      case "SUCCESS":
        return (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-lg"
          >
            {/* Stars / Celebration Sparkles */}
            <motion.g
              animate={{ scale: [0.8, 1.2, 0.8], rotate: [0, 15, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <path d="M40 30 L43 38 L51 40 L43 42 L40 50 L37 42 L29 40 L37 38 Z" fill="#FFD700" />
              <path d="M160 50 L162 55 L167 57 L162 59 L160 64 L158 59 L153 57 L158 55 Z" fill="#FFD700" />
              <path d="M150 140 L151.5 143 L155 144 L151.5 145 L150 148 L148.5 145 L145 144 L148.5 143 Z" fill="#FFA500" />
            </motion.g>

            {/* Floating Confetti */}
            <motion.circle cx="30" cy="80" r="3" fill="#FF2E93" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.5 }} />
            <motion.circle cx="170" cy="90" r="4" fill="#3B82F6" animate={{ y: [0, -15, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} />
            <motion.polygon points="80,20 84,25 78,24" fill="#10B981" />

            {/* Body */}
            <rect x="50" y="70" width="100" height="90" rx="45" fill="#7A5CFA" />
            
            {/* Waving Tentacles */}
            <motion.path
              d="M50 140 C35 145 30 160 40 170 C48 165 50 150 50 140 Z"
              fill="#6344DF"
              animate={{ rotate: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1 }}
            />
            <motion.path
              d="M150 140 C165 145 170 160 160 170 C152 165 150 150 150 140 Z"
              fill="#6344DF"
              animate={{ rotate: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 1 }}
            />
            
            {/* Bottom Tentacles */}
            <path d="M75 155 C70 170 85 175 90 170 C90 160 80 155 75 155 Z" fill="#6344DF" />
            <path d="M100 157 C95 172 105 175 110 170 C110 160 102 157 100 157 Z" fill="#6344DF" />
            <path d="M125 155 C120 170 130 175 135 170 C135 160 128 155 125 155 Z" fill="#6344DF" />

            {/* Happy Closed Eyes (V-shapes) */}
            <path d="M75 105 L83 111 L75 117" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" transform="rotate(-90 79 111)" />
            <path d="M117 105 L125 111 L117 117" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" transform="rotate(-90 121 111)" />

            {/* Rosy Cheeks */}
            <circle cx="68" cy="122" r="7" fill="#FF8BB5" opacity="0.8" />
            <circle cx="132" cy="122" r="7" fill="#FF8BB5" opacity="0.8" />

            {/* Big Joyful Smile */}
            <path d="M90 120 Q100 135 110 120" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" />
            
            {/* Celebration Party Hat */}
            <polygon points="100,30 85,73 115,73" fill="#FFD700" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="100" cy="27" r="5" fill="#FF2E93" />
            <circle cx="95" cy="55" r="2" fill="#FFFFFF" />
            <circle cx="105" cy="62" r="2" fill="#FFFFFF" />
          </svg>
        );

      case "ERROR":
        return (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-lg"
          >
            {/* Analytical / Mining Helmet Base */}
            <rect x="50" y="70" width="100" height="90" rx="45" fill="#7A5CFA" />

            {/* Waving Tentacles */}
            <path d="M50 140 C38 145 35 155 42 165 C48 160 50 150 50 140 Z" fill="#6344DF" />
            <path d="M150 140 C162 145 165 155 158 165 C152 160 150 150 150 140 Z" fill="#6344DF" />
            
            {/* Bottom Tentacles */}
            <path d="M75 155 C70 168 80 172 85 168 C85 160 78 155 75 155 Z" fill="#6344DF" />
            <path d="M125 155 C120 168 130 172 135 168 C135 160 128 155 125 155 Z" fill="#6344DF" />

            {/* Helmet (Miner helmet like the Dino) */}
            <path d="M60 75 C60 52 140 52 140 75 Z" fill="#B0BEC5" />
            <rect x="70" y="72" width="60" height="8" rx="3" fill="#90A4AE" />
            {/* Glowing Lamp */}
            <rect x="90" y="52" width="20" height="15" rx="2" fill="#FFE082" stroke="#455A64" strokeWidth="2" />
            <polygon points="100,52 85,30 115,30" fill="#FFF59D" opacity="0.3" />
            <circle cx="100" cy="59" r="4" fill="#FFD54F" />

            {/* Analytical Focused Eyes with Glasses or Eyebrows */}
            {/* Angry/Focused Eyebrows */}
            <path d="M70 98 L85 104" stroke="#455A64" strokeWidth="3" strokeLinecap="round" />
            <path d="M130 98 L115 104" stroke="#455A64" strokeWidth="3" strokeLinecap="round" />

            {/* Eye Glasses */}
            <circle cx="78" cy="112" r="12" stroke="#FFFFFF" strokeWidth="3" fill="none" />
            <circle cx="122" cy="112" r="12" stroke="#FFFFFF" strokeWidth="3" fill="none" />
            <line x1="90" y1="112" x2="110" y2="112" stroke="#FFFFFF" strokeWidth="3" />

            <circle cx="78" cy="112" r="4" fill="#FFFFFF" />
            <circle cx="122" cy="112" r="4" fill="#FFFFFF" />

            {/* Shy/Determined Smile */}
            <path d="M92 130 Q100 124 108 130" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />

            {/* Blushing Cheeks (Slightly smaller, representing focused thinking) */}
            <circle cx="62" cy="124" r="5" fill="#FF8BB5" opacity="0.5" />
            <circle cx="138" cy="124" r="5" fill="#FF8BB5" opacity="0.5" />

            {/* Magnifying Glass (Deep Investigation Symbol) */}
            <motion.g
              animate={{ rotate: [-5, 5, -5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              style={{ originX: "60px", originY: "135px" }}
            >
              <line x1="50" y1="135" x2="35" y2="155" stroke="#8D6E63" strokeWidth="5" strokeLinecap="round" />
              <circle cx="55" cy="130" r="10" stroke="#CFD8DC" strokeWidth="3" fill="#E0F7FA" fillOpacity="0.6" />
            </motion.g>
          </svg>
        );

      case "NEUTRAL":
      default:
        return (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-lg"
          >
            {/* Standard Soft Glow behind */}
            <circle cx="100" cy="115" r="55" fill="#7A5CFA" opacity="0.08" className="animate-pulse-soft" />

            {/* Body */}
            <rect x="50" y="70" width="100" height="90" rx="45" fill="#7A5CFA" />

            {/* Cute Tentacles waving/moving */}
            <motion.path
              d="M50 140 C35 142 28 152 35 162 C43 158 48 148 50 140 Z"
              fill="#6344DF"
              animate={{ y: [0, -3, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <motion.path
              d="M150 140 C165 142 172 152 165 162 C157 158 152 148 150 140 Z"
              fill="#6344DF"
              animate={{ y: [0, 3, 0] }}
              transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
            />
            
            {/* Bottom Tentacles */}
            <path d="M72 155 C68 168 78 172 82 168 C82 160 75 155 72 155 Z" fill="#6344DF" />
            <path d="M98 157 C94 170 104 174 108 170 C108 160 101 157 98 157 Z" fill="#6344DF" />
            <path d="M124 155 C120 168 130 172 134 168 C134 160 127 155 124 155 Z" fill="#6344DF" />

            {/* Cute Big Cartoon Eyes */}
            <g>
              <circle cx="80" cy="110" r="10" fill="#FFFFFF" />
              <circle cx="120" cy="110" r="10" fill="#FFFFFF" />
              {/* Pupils with sparkles */}
              <circle cx="82" cy="110" r="6" fill="#191C1D" />
              <circle cx="122" cy="110" r="6" fill="#191C1D" />
              <circle cx="80" cy="108" r="2.5" fill="#FFFFFF" />
              <circle cx="120" cy="108" r="2.5" fill="#FFFFFF" />
            </g>

            {/* Blush Cheeks */}
            <circle cx="66" cy="122" r="6" fill="#FF8BB5" opacity="0.7" />
            <circle cx="134" cy="122" r="6" fill="#FF8BB5" opacity="0.7" />

            {/* Gentle smile */}
            <path d="M94 121 Q100 129 106 121" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" />
            
            {/* Small book or magnifying glass indicator on head for Learn / Curious vibe */}
            <g opacity="0.9">
              <path d="M90 68 H110 V71 H90 Z" fill="#B0BEC5" />
            </g>
          </svg>
        );
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* Speech Bubble above Octopus if requested */}
      <AnimatePresence mode="wait">
        {showBubble && bubbleText && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.2 }}
            className="mb-3 max-w-[240px] bg-white border border-[#7A5CFA]/20 px-4 py-2.5 rounded-2xl shadow-md relative text-center"
          >
            <p className="text-xs font-medium text-[#191C1D] leading-relaxed">
              {bubbleText}
            </p>
            {/* Triangle pointing down */}
            <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-[#7A5CFA]/20 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mascot Render with smooth crossfade and gentle float */}
      <motion.div
        className="relative"
        style={{ width: size, height: size }}
        animate={{ y: [0, -4, 0] }}
        transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={state}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }} // Exact 150ms crossfade
            className="w-full h-full"
          >
            {renderOctopusSVG()}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
