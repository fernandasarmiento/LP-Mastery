import { useState } from "react";

interface BehaviorItem {
  id: string;
  text: string;
  completed?: boolean;
}

interface MvpTextCardProps {
  title: string;
  subtitle?: string;
  behaviors: BehaviorItem[];
  interactive?: boolean;
  onBehaviorChange?: (behaviors: BehaviorItem[]) => void;
}

export default function MvpTextCard({
  title,
  subtitle,
  behaviors: initialBehaviors,
  interactive = false,
  onBehaviorChange
}: MvpTextCardProps) {
  const [behaviors, setBehaviors] = useState<BehaviorItem[]>(initialBehaviors);

  const handleToggle = (id: string) => {
    if (!interactive) return;
    const updated = behaviors.map(b => 
      b.id === id ? { ...b, completed: !b.completed } : b
    );
    setBehaviors(updated);
    if (onBehaviorChange) {
      onBehaviorChange(updated);
    }
  };

  return (
    <div 
      className="p-6 rounded-3xl border border-gray-150 shadow-sm space-y-4"
      style={{ backgroundColor: "#F1F2F6" }}
    >
      <div className="space-y-1">
        <h4 className="font-display font-black text-base text-gray-950 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#7A5CFA] shrink-0"></span>
          {title}
        </h4>
        {subtitle && (
          <p className="text-xs text-gray-500 font-sans leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      <div className="space-y-2.5 pt-1">
        {behaviors.map((item) => (
          <div 
            key={item.id}
            onClick={() => handleToggle(item.id)}
            className={`flex items-start gap-3 p-3 rounded-xl transition-all ${
              interactive 
                ? "cursor-pointer hover:bg-white/40 active:scale-[0.99]" 
                : ""
            } ${item.completed ? "bg-white/65" : "bg-white/30"}`}
          >
            <div className="pt-0.5 shrink-0">
              {interactive ? (
                <div 
                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                    item.completed 
                      ? "bg-[#7A5CFA] border-[#7A5CFA] text-white" 
                      : "border-gray-300 bg-white"
                  }`}
                >
                  {item.completed && (
                    <span className="material-symbols-outlined text-sm font-bold">check</span>
                  )}
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-[#7A5CFA]">
                  <span className="material-symbols-outlined text-[14px] font-bold">check</span>
                </div>
              )}
            </div>
            <p className={`text-xs leading-relaxed font-sans font-medium text-gray-800 ${
              item.completed && interactive ? "line-through text-gray-400" : ""
            }`}>
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
