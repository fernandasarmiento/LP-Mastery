import { AppColors } from "../constants/colors";

interface MvpBadgeTagProps {
  label: string;
  icon?: string;
  className?: string;
}

export default function MvpBadgeTag({ label, icon, className = "" }: MvpBadgeTagProps) {
  return (
    <div 
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full select-none transition-all hover:scale-105 ${className}`}
      style={{
        backgroundColor: "rgba(122, 92, 250, 0.15)", // #7A5CFA with 15% opacity as specified
        border: "1px solid rgba(122, 92, 250, 0.25)"
      }}
    >
      {icon && (
        <span 
          className="material-symbols-outlined text-xs shrink-0 select-none"
          style={{ color: AppColors.primaryBrand }}
        >
          {icon}
        </span>
      )}
      <span 
        className="font-display font-extrabold text-[10px] uppercase tracking-wider whitespace-nowrap"
        style={{ color: AppColors.primaryBrandDark }}
      >
        {label}
      </span>
    </div>
  );
}
