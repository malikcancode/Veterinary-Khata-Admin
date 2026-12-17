type IconProps = { className?: string };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function DashboardIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4" y="3.5" width="16" height="17" rx="1.5" {...stroke} />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" {...stroke} />
    </svg>
  );
}

export function SettingsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="3" {...stroke} />
      <path
        d="M12 3.5v2.2M12 18.3V20.5M4.8 6.8l1.6 1.6M17.6 15.6l1.6 1.6M3.5 12h2.2M18.3 12H20.5M4.8 17.2l1.6-1.6M17.6 8.4l1.6-1.6"
        {...stroke}
      />
    </svg>
  );
}

export function LogoutIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M10 6.5H6.5v11H10" {...stroke} />
      <path d="M10.5 12H19" {...stroke} />
      <path d="M16 9l3 3-3 3" {...stroke} />
    </svg>
  );
}

export function SyncIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M20 12a8 8 0 0 1-13.5 5.8" {...stroke} />
      <path d="M4 12a8 8 0 0 1 13.5-5.8" {...stroke} />
      <path d="M16 4.5h2.5V7M8 19.5H5.5V17" {...stroke} />
    </svg>
  );
}

export function OverdueIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 4.5 3.5 19.5h17L12 4.5Z" {...stroke} />
      <path d="M12 10v4.5M12 17.2h.01" {...stroke} />
    </svg>
  );
}

export function TodayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="4" {...stroke} />
      <path d="M12 2.8v2.2M12 19v2.2M2.8 12h2.2M19 12h2.2" {...stroke} />
    </svg>
  );
}

export function TomorrowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4" y="5" width="16" height="15" rx="1.5" {...stroke} />
      <path d="M8 3.5v3M16 3.5v3M4 9.5h16" {...stroke} />
    </svg>
  );
}

export function WeekIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3.5" y="5" width="17" height="15" rx="1.5" {...stroke} />
      <path
        d="M3.5 9.5h17M8 3.5v3M16 3.5v3M8 13h2M12 13h2M16 13h.5M8 16.5h2"
        {...stroke}
      />
    </svg>
  );
}

export function DewormIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="9" y="3.5" width="6" height="4" rx="1" {...stroke} />
      <path d="M10 7.5h4l1 13H9l1-13Z" {...stroke} />
    </svg>
  );
}

export function PregnancyIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="8" r="3" {...stroke} />
      <path d="M7 20.5c.6-3.2 2.6-5 5-5s4.4 1.8 5 5" {...stroke} />
    </svg>
  );
}

export function VaccineIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M14 4.5 19.5 10M9 9.5 4.5 14l5.5 5.5 4.5-4.5" {...stroke} />
      <path d="m8.5 15 3-3M6 18.5l-1.5 1.5" {...stroke} />
    </svg>
  );
}

export function HeatIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 20.5a5 5 0 0 1-5-5c0-3.2 5-8.5 5-8.5s5 5.3 5 8.5a5 5 0 0 1-5 5Z"
        {...stroke}
      />
    </svg>
  );
}

export function CheckupIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M8 4.5h8v3.2a4 4 0 0 1-8 0V4.5Z" {...stroke} />
      <path d="M8 6.5H5.5v2a6.5 6.5 0 0 0 13 0v-2H16" {...stroke} />
      <path d="M12 14.5v4M10 16.5h4" {...stroke} />
    </svg>
  );
}

export function MilkIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M8 3.5h8l-1 4.2a6 6 0 1 1-6 0L8 3.5Z" {...stroke} />
      <path d="M9 14.5h6" {...stroke} />
    </svg>
  );
}

export function DoneIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 12.5 9.5 17 19 7.5" {...stroke} />
    </svg>
  );
}

export function ArrowOutIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M8 16 16 8M9 8h7v7" {...stroke} />
    </svg>
  );
}

export function AnimalsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="8.5" cy="9" r="2.5" {...stroke} />
      <circle cx="15.5" cy="9" r="2.5" {...stroke} />
      <path d="M4.5 18.5c.8-3 2.8-4.5 5.5-4.5s4.7 1.5 5.5 4.5" {...stroke} />
      <path d="M14 14c1.2-.6 2.6-.9 4.5-.9 2.2 0 3.8 1.1 4.5 3.4" {...stroke} />
    </svg>
  );
}

export function TrendUpIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 16 11 10l3 3 5-6" {...stroke} />
      <path d="M14 7h5v5" {...stroke} />
    </svg>
  );
}

export function TrendDownIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 8l6 6 3-3 5 6" {...stroke} />
      <path d="M14 17h5v-5" {...stroke} />
    </svg>
  );
}

export function RemindersIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5" {...stroke} />
      <path d="M5 16.5h14M10 19.5a2 2 0 0 0 4 0" {...stroke} />
    </svg>
  );
}

export function QuickAddIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="8.5" {...stroke} />
      <path d="M12 8.5v7M8.5 12h7" {...stroke} />
    </svg>
  );
}

export function HealthIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 20.5s-7-4.2-7-9.2A3.8 3.8 0 0 1 12 8.2a3.8 3.8 0 0 1 7 3.1c0 5-7 9.2-7 9.2Z"
        {...stroke}
      />
      <path d="M12 10v4.5M9.8 12.2h4.4" {...stroke} />
    </svg>
  );
}

export function BreedingIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="8" cy="9" r="2.5" {...stroke} />
      <circle cx="16" cy="9" r="2.5" {...stroke} />
      <path
        d="M8 11.5v4.5M16 11.5v4.5M6.5 19.5h3M14.5 19.5h3M10 14h4"
        {...stroke}
      />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="11" cy="11" r="6.5" {...stroke} />
      <path d="m16 16 3.5 3.5" {...stroke} />
    </svg>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4" y="5" width="16" height="15" rx="1.5" {...stroke} />
      <path
        d="M8 3.5v3M16 3.5v3M4 9.5h16M9 13h2M13 13h2M9 16.5h2"
        {...stroke}
      />
    </svg>
  );
}

export function ExportIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 4.5v10M8.5 8 12 4.5 15.5 8" {...stroke} />
      <path d="M5 15.5v3.5h14v-3.5" {...stroke} />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4.5 7h15M4.5 12h15M4.5 17h15" {...stroke} />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" {...stroke} />
    </svg>
  );
}

export function BellIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" {...stroke} />
      <path d="M10 20.5a2 2 0 0 0 4 0" {...stroke} />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 5v14M5 12h14" {...stroke} />
    </svg>
  );
}

export function EditIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4.5 19.5h4l10-10-4-4-10 10v4ZM13 7l4 4" {...stroke} />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"
        {...stroke}
      />
    </svg>
  );
}

export function OfflineIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M3 4l18 16M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4.2-2.4M19 13a10 10 0 0 0-3-1.9M2 9.5a15 15 0 0 1 5-2.9M22 9.5a15 15 0 0 0-10-3.8"
        {...stroke}
      />
      <circle cx="12" cy="19.5" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function ChevronIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="m9 6 6 6-6 6" {...stroke} />
    </svg>
  );
}

export function CycleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M19.5 12a7.5 7.5 0 0 1-13.3 4.8M4.5 12a7.5 7.5 0 0 1 13.3-4.8"
        {...stroke}
      />
      <path d="M18 3.5v3.9h-3.9M6 20.5v-3.9h3.9" {...stroke} />
      <path d="M12 8.5V12l2.2 1.6" {...stroke} />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" {...stroke} />
      <path d="M10 20.5a2 2 0 0 0 4 0M12 8v4M12 14.5v.01" {...stroke} />
    </svg>
  );
}

export function MoreIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="6" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="18" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="8.5" {...stroke} />
      <path d="M12 11v5" {...stroke} />
      <circle cx="12" cy="7.9" r="1.05" fill="currentColor" />
    </svg>
  );
}

export function ReportIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" {...stroke} />
      <path d="M8.5 16.5v-3M12 16.5v-6M15.5 16.5v-4.5" {...stroke} />
      <path d="M8.5 7.5h7" {...stroke} />
    </svg>
  );
}

export function PrintIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M7 8.5V4h10v4.5" {...stroke} />
      <rect x="4" y="8.5" width="16" height="7.5" rx="2" {...stroke} />
      <path d="M7.5 13.5h9V20h-9z" {...stroke} />
    </svg>
  );
}

export function WalletIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v2.5" {...stroke} />
      <rect x="4" y="7.5" width="16" height="11.5" rx="2.5" {...stroke} />
      <path d="M20 11.5h-3.5a1.75 1.75 0 0 0 0 3.5H20" {...stroke} />
    </svg>
  );
}
