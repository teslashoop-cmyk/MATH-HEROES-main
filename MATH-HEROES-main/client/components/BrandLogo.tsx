import { useI18n } from "@/lib/i18n";

export function BrandLogo({ compact = false, iconOnly = false }: { compact?: boolean; iconOnly?: boolean }) {
  const { t } = useI18n();
  return <div className={`flex items-center ${compact ? "gap-2" : "gap-3"}`} aria-label="Math Heroes">
    <svg viewBox="0 0 52 52" className={iconOnly ? "h-10 w-10" : compact ? "h-10 w-10" : "h-12 w-12"} role="img" aria-hidden="true">
      <path d="M26 3 31 9l8-1 1 8 7 4-4 7 4 7-7 4-1 8-8-1-5 6-6-6-8 1-1-8-7-4 4-7-4-7 7-4 1-8 8 1 6-6Z" fill="#6048e8" />
      <path d="m16 29 6-6 5 5 10-11" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
      <circle cx="17" cy="18" r="3" fill="#ffbf36" /><path d="M35 32h-8M31 28v8" stroke="#ffbf36" strokeLinecap="round" strokeWidth="3" />
    </svg>
    {!iconOnly && <div className="min-w-0"><p className={`font-display font-black tracking-tight ${compact ? "text-lg" : "text-xl"}`}>MATH <span className="text-[#6048e8]">HEROES</span></p><p className="text-[9px] font-black uppercase tracking-[.22em] text-slate-400">{t("brand.tagline")}</p></div>}
  </div>;
}
