import { useState } from "react";
import { AppColors } from "../constants/colors";

interface MvpFlashcardProps {
  key?: string;
  id: string;
  frontTitle: string;
  frontConcept: string;
  backExplanation: string;
  mascotUrl?: string;
  onFlip?: (id: string) => void;
}

export default function MvpFlashcard({
  id,
  frontTitle,
  frontConcept,
  backExplanation,
  mascotUrl = "https://lh3.googleusercontent.com/aida-public/AB6AXuBPBqrZ-wzx5kFwDmYHiwbBI-WwG7YNnJv3oWu35yoKR7FpUpycrp5_Z0J37T8JdXL8sf1smVEJrrFTrRYkVWLY-N6MowvA-KerQQLpzK2HHsc_JQ74DEuJuR92I3hcnV5IfNTOmqRPRaHNlCI2pUCR1Yut5zFoscSnyeCV9MeSXk2Dh3e3smauukDIgwx2WxuSJVZw68QyKtAPc4EZBOfwmp34J2HH6zqmlyMZYllmLwL-yTDoKXWxtHqS_Alh6wt03zcKGbA9b1ub",
  onFlip
}: MvpFlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasMascotError, setHasMascotError] = useState(false);

  const handleCardClick = () => {
    const nextState = !isFlipped;
    setIsFlipped(nextState);
    if (nextState && onFlip) {
      // Notify parent that this card was flipped to the back
      onFlip(id);
    }
  };

  return (
    <div 
      className="w-full h-80 cursor-pointer select-none group perspective-1000"
      onClick={handleCardClick}
      id={`flashcard-${id}`}
    >
      <div 
        className="relative w-full h-full transition-transform duration-500 ease-out preserve-3d"
        style={{
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* CARD FRONT */}
        <div 
          className="absolute inset-0 w-full h-full rounded-[24px] p-6 flex flex-col justify-between border border-gray-100 shadow-sm backface-hidden"
          style={{ backgroundColor: "#F1F2F6" }}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              Concepto Clave
            </span>
            <span className="material-symbols-outlined text-gray-400 text-lg group-hover:scale-110 transition-transform">
              flip_camera_android
            </span>
          </div>

          <div className="flex-grow flex flex-col justify-center items-center text-center px-4 space-y-4">
            {/* Mascot Integration with ERR-S2-01 Handling */}
            {!hasMascotError ? (
              <img 
                src={mascotUrl} 
                alt="LP Mascot Clue"
                className="w-16 h-16 object-contain animate-float"
                referrerPolicy="no-referrer"
                onError={() => {
                  console.error("ERR-S2-01: Asset Corrupto. Falling back gracefully.");
                  setHasMascotError(true);
                }}
              />
            ) : (
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: "#7A5CFA" }}
              >
                <span className="material-symbols-outlined text-2xl">emoji_nature</span>
              </div>
            )}

            <div className="space-y-1">
              <span className="text-[11px] font-mono font-medium text-gray-500">
                {frontTitle}
              </span>
              <h3 className="font-display font-black text-xl text-gray-900 leading-tight">
                {frontConcept}
              </h3>
            </div>
          </div>

          <p className="text-[10px] font-medium text-center text-gray-400">
            Haz clic para voltear la tarjeta
          </p>
        </div>

        {/* CARD BACK */}
        <div 
          className="absolute inset-0 w-full h-full rounded-[24px] p-6 flex flex-col justify-between text-white border border-[#7A5CFA]/20 shadow-lg backface-hidden rotateY-180"
          style={{ 
            backgroundColor: "rgb(235, 230, 255)", // Light purple background to match "muted #7A5CFA background"
            color: "#1E124C",
          }}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/70 border border-purple-200 text-[#1E124C] px-2.5 py-1 rounded-full">
              Conducta Esperada
            </span>
            <span className="material-symbols-outlined text-[#1E124C] text-lg">
              check_circle
            </span>
          </div>

          <div className="flex-grow flex flex-col justify-center px-4 py-2 space-y-3">
            <h4 className="font-display font-extrabold text-xs text-purple-700/80 uppercase tracking-widest">
              ¿Por qué es vital?
            </h4>
            <p className="font-sans text-sm text-gray-800 leading-relaxed font-medium">
              {backExplanation}
            </p>
          </div>

          <p className="text-[10px] font-bold text-center text-purple-600">
            Haz clic para volver al frente
          </p>
        </div>
      </div>
    </div>
  );
}
