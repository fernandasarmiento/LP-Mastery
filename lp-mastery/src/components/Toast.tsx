import { motion, AnimatePresence } from "motion/react";
import { AppColors } from "../constants/colors";

interface ToastProps {
  message: string | null;
  type?: "error" | "success" | "info";
  onClose: () => void;
}

export default function Toast({ message, type = "error", onClose }: ToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <div className="fixed bottom-28 left-0 right-0 z-50 flex justify-center pointer-events-none px-4">
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: 1,
              // Shake slightly if it's an error haptic response
              x: type === "error" ? [0, -6, 6, -4, 4, 0] : 0
            }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="pointer-events-auto flex items-center gap-3.5 px-5 py-3.5 shadow-xl border max-w-sm w-full"
            style={{
              borderRadius: "12px", // Exact 12px radius requested in HU-01
              backgroundColor: type === "error" ? AppColors.errorContainer : type === "success" ? AppColors.tertiaryContainer : AppColors.surface,
              borderColor: type === "error" ? "#FFCAD4" : type === "success" ? "#C6F6D5" : "#E2E8F0",
              color: type === "error" ? "#7A1C1C" : type === "success" ? "#1A5235" : AppColors.textDark,
            }}
          >
            {/* Status Icon */}
            <span 
              className="material-symbols-outlined text-[20px] shrink-0"
              style={{ 
                color: type === "error" ? AppColors.error : type === "success" ? AppColors.tertiary : AppColors.primaryBrand 
              }}
            >
              {type === "error" ? "warning" : type === "success" ? "check_circle" : "info"}
            </span>

            {/* Message text */}
            <span className="text-xs font-semibold leading-relaxed font-sans">
              {message}
            </span>

            {/* Close Button */}
            <button 
              onClick={onClose}
              className="ml-auto hover:opacity-75 transition-opacity focus:outline-none"
            >
              <span className="material-symbols-outlined text-sm leading-none block">close</span>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
