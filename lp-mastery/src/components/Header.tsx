import { UserProfile } from "../types";
import { AppColors } from "../constants/colors";

interface HeaderProps {
  user: UserProfile;
  onReset: () => void;
}

export default function Header({ user, onReset }: HeaderProps) {
  // Calculate daily target progress percentage
  const progressPercent = Math.min(100, Math.round((user.daily_xp_current / user.daily_xp_target) * 100));

  // Stitch Entrepreneur style high-key avatar from image uploads
  const avatarUrl = "https://lh3.googleusercontent.com/aida-public/AB6AXuAiny3s7wVQVhy8xGd-QxuRxDJnrPFTDt768Gjpn9NGGWxnFoj-RSwaYmsCK8vdZWFivogWvohNYF7HI49_IoGlPf98BJCtB2hwrHWKzrbxH-Vf81ir1-1YaiC6oiTET7i_S--1zBRaJcY_HqyTov19QcQx4EgMASS5zTgS2wA-EtePjcYGRSlV1H8ndcrNKHdJGyfrKItqnOOZSZYoBKh6jwp19Mfs9L1APT2uWSgUrcgik5R39_5rv6UupgMYMAHfTt9otYw6H-go";

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] h-16 flex items-center justify-between px-4 bg-white shadow-sm border-b border-gray-100">
      <div className="flex items-center gap-3">
        {/* Profile Avatar */}
        <div 
          className="w-10 h-10 rounded-full overflow-hidden border-2 cursor-pointer hover:scale-105 transition-transform"
          style={{ borderColor: AppColors.primaryBrand }}
          onClick={() => {
            if (window.confirm("¿Deseas reiniciar tu progreso para volver a jugar el Sprint 1?")) {
              onReset();
            }
          }}
          title="Haz clic para reiniciar progreso"
        >
          <img 
            className="w-full h-full object-cover" 
            src={avatarUrl} 
            alt="Candidate_Alpha Profile"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Level and XP Bar */}
        <div className="flex flex-col">
          <span 
            className="font-display text-[11px] font-bold tracking-wider uppercase leading-none"
            style={{ color: AppColors.primaryBrand }}
          >
            Lvl 12
          </span>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="w-20 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ 
                  width: `${progressPercent}%`,
                  backgroundColor: AppColors.primaryBrand 
                }}
              />
            </div>
            <span className="text-[10px] font-bold text-gray-500 leading-none">
              {progressPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Title */}
      <span className="hidden sm:block font-display font-extrabold text-sm tracking-tight text-gray-800">
        AMAZON LP MASTERY
      </span>

      {/* Streak / XP Stats */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Lives Economy */}
        <div className="flex items-center gap-0.5 px-2 py-1 bg-rose-50 rounded-full border border-rose-100" title={`Tienes ${typeof user.lives === "number" ? user.lives : 3} vidas`}>
          {[1, 2, 3].map((heartIdx) => {
            const livesCount = typeof user.lives === "number" ? user.lives : 3;
            return (
              <span 
                key={heartIdx}
                className={`material-symbols-outlined text-sm ${heartIdx <= livesCount ? "text-rose-500 font-bold" : "text-gray-300"}`}
                style={{ fontVariationSettings: heartIdx <= livesCount ? "'FILL' 1" : "'FILL' 0" }}
              >
                favorite
              </span>
            );
          })}
        </div>

        {/* Bolt Currency */}
        <div className="flex items-center gap-1 px-2.5 py-1 bg-gray-50 rounded-full border border-gray-100">
          <span 
            className="material-symbols-outlined text-base"
            style={{ color: AppColors.primaryBrand, fontVariationSettings: "'FILL' 1" }}
          >
            bolt
          </span>
          <span className="font-display font-bold text-xs text-gray-700 leading-none">
            1,250
          </span>
        </div>

        {/* Flame Streak */}
        <div className="flex items-center gap-1 px-2.5 py-1 bg-gray-50 rounded-full border border-gray-100">
          <span 
            className="material-symbols-outlined text-base"
            style={{ color: AppColors.error, fontVariationSettings: "'FILL' 1" }}
          >
            local_fire_department
          </span>
          <span 
            className="font-display font-bold text-xs leading-none"
            style={{ color: AppColors.error }}
          >
            {user.streak_days}
          </span>
        </div>

        {/* Total XP Badge */}
        <div className="flex items-center gap-1 px-2.5 py-1 bg-purple-50 rounded-full border border-purple-100">
          <span 
            className="material-symbols-outlined text-sm"
            style={{ color: AppColors.primaryBrand, fontVariationSettings: "'FILL' 1" }}
          >
            stars
          </span>
          <span 
            className="font-display font-bold text-xs leading-none"
            style={{ color: AppColors.primaryBrand }}
          >
            {user.xp_total} XP
          </span>
        </div>
      </div>
    </header>
  );
}
