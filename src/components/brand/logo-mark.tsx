import { BRAND } from "@/lib/brand/logo";

/** The Veterinary Khata mark for use inside the interface. */
export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="15" fill={BRAND.tile} />
      <rect x="17" y="11" width="31" height="42" rx="5" fill={BRAND.cover} />
      <rect x="17" y="11" width="9" height="42" rx="5" fill={BRAND.spine} />
      <rect x="22" y="11" width="4" height="42" fill={BRAND.spine} />
      <rect x="34" y="18" width="6" height="16" rx="1.5" fill={BRAND.cross} />
      <rect x="29" y="23" width="16" height="6" rx="1.5" fill={BRAND.cross} />
      <rect x="30" y="40" width="13" height="2.6" rx="1.3" fill={BRAND.lines} />
      <rect x="30" y="45" width="9" height="2.6" rx="1.3" fill={BRAND.lines} />
    </svg>
  );
}
