import { AppColors } from "../constants/colors";

interface MvpProgressBarSegmentedProps {
  currentStep: number;
  totalSteps: number;
}

export default function MvpProgressBarSegmented({
  currentStep,
  totalSteps
}: MvpProgressBarSegmentedProps) {
  return (
    <div className="w-full flex flex-col gap-2">
      {/* Percentage / Step Counter */}
      <div className="flex justify-between items-center px-1">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7A5CFA] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
          Lección Activa
        </span>
        <span className="font-mono text-[11px] font-black text-gray-500">
          Estación {currentStep} de {totalSteps}
        </span>
      </div>

      {/* Segmented bar */}
      <div className="grid grid-cols-3 gap-2.5 w-full">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepIndex = index + 1;
          const isActive = stepIndex === currentStep;
          const isCompleted = stepIndex < currentStep;

          return (
            <div 
              key={index} 
              className="h-2 rounded-full overflow-hidden bg-gray-200/80 relative"
            >
              {/* Completed background segment */}
              <div 
                className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                  isCompleted 
                    ? "w-full bg-[#7A5CFA]" 
                    : isActive 
                    ? "w-full bg-[#7A5CFA] animate-pulse" 
                    : "w-0 bg-gray-200"
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
