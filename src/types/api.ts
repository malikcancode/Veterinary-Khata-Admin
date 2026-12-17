export const SPECIES = [
  "cow",
  "buffalo",
  "goat",
  "sheep",
  "dog",
  "cat",
  "other",
] as const;
export type Species = (typeof SPECIES)[number];

export const GENDERS = ["female", "male"] as const;
export type Gender = (typeof GENDERS)[number];

export const ANIMAL_STATUSES = ["active", "sold", "deceased"] as const;
export type AnimalStatus = (typeof ANIMAL_STATUSES)[number];

export const HEALTH_TYPES = [
  "vaccination",
  "treatment",
  "checkup",
  "deworming",
] as const;
export type HealthType = (typeof HEALTH_TYPES)[number];

export const BREEDING_TYPES = [
  "heat",
  "insemination",
  "pregnancy_check",
  "birth",
] as const;
export type BreedingType = (typeof BREEDING_TYPES)[number];

export const PREGNANCY_RESULTS = [
  "pregnant",
  "not_pregnant",
  "inconclusive",
] as const;
export type PregnancyResult = (typeof PREGNANCY_RESULTS)[number];

export const INSEMINATION_METHODS = ["natural", "artificial"] as const;
export type InseminationMethod = (typeof INSEMINATION_METHODS)[number];

export const REMINDER_TYPES = [
  "heat",
  "pregnancy_check",
  "birth",
  "vaccination",
  "treatment",
  "checkup",
  "deworming",
  "milk_check",
  "custom",
] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];
export type ReminderStatus = "pending" | "done" | "cancelled";

export type Language = "en" | "ur";

/** ISO date string. Calendar dates are UTC midnight; use `.slice(0, 10)`. */
export type ISODate = string;

export type AnimalRef = {
  id: string;
  tag: string;
  name?: string;
  species?: Species;
};

export type Animal = {
  id: string;
  tag: string;
  name: string;
  species: Species;
  breed: string;
  gender: Gender;
  birthDate?: ISODate | null;
  mother?: string | AnimalRef | null;
  motherTag?: string;
  photoUrl?: string;
  notes: string;
  status: AnimalStatus;
  statusDate?: ISODate | null;
  /** This animal's own cycle lengths; an empty one uses the species default. */
  ownCycle?: OwnCycle | null;
  /** Owner-named cycles, e.g. "Hoof trimming every 3 months". */
  customCycles?: CustomCycle[];
  createdAt: ISODate;
  updatedAt: ISODate;
  /** Set on records created offline that are still waiting to sync. */
  pending?: boolean;
};

export type AnimalInput = {
  tag: string;
  name?: string;
  species: Species;
  breed?: string;
  gender: Gender;
  birthDate?: string | null;
  mother?: string | null;
  motherTag?: string;
  photoUrl?: string;
  notes?: string;
  status?: AnimalStatus;
  ownCycle?: OwnCycle;
  customCycles?: CustomCycleInput[];
  birthRecordId?: string | null;
};

export type CycleUnit = "days" | "months";
export type CycleSpan = { value: number; unit: CycleUnit };
export type OwnCycle = {
  heat?: CycleSpan | null;
  pregnancyCheck?: CycleSpan | null;
  gestation?: CycleSpan | null;
};
/** A custom cycle as the form sends it: `startDate` sets a new cycle's first reminder. */
export type CustomCycleInput = CustomCycle & { startDate?: string | null };

export type CustomCycle = {
  id?: string;
  name: string;
  value: number;
  unit: CycleUnit;
};

export type HealthRecord = {
  id: string;
  animal: string | AnimalRef;
  type: HealthType;
  date: ISODate;
  title: string;
  medicine: string;
  dose: string;
  vet: string;
  cost?: number | null;
  nextDueDate?: ISODate | null;
  repeatEveryDays?: number | null;
  notes: string;
  followUpReminder?: string | null;
  createdAt: ISODate;
};

export type HealthInput = {
  animal: string;
  type: HealthType;
  date: string;
  title?: string;
  medicine?: string;
  dose?: string;
  vet?: string;
  cost?: number | null;
  nextDueDate?: string | null;
  repeatEveryDays?: number | null;
  notes?: string;
  completesReminderId?: string | null;
};

export type BreedingRecord = {
  id: string;
  animal: string | AnimalRef;
  type: BreedingType;
  date: ISODate;
  method?: InseminationMethod;
  sire?: string;
  technician?: string;
  pregnancyResult?: PregnancyResult;
  offspringCount?: number | null;
  offspring?: Array<string | AnimalRef>;
  nextHeatDate?: ISODate | null;
  pregnancyCheckDate?: ISODate | null;
  expectedBirthDate?: ISODate | null;
  notes: string;
  createdAt: ISODate;
};

export type BreedingInput = {
  animal: string;
  type: BreedingType;
  date: string;
  method?: InseminationMethod | "";
  sire?: string;
  technician?: string;
  pregnancyResult?: PregnancyResult | "";
  offspringCount?: number | null;
  notes?: string;
  nextHeatDate?: string | null;
  pregnancyCheckDate?: string | null;
  expectedBirthDate?: string | null;
  /** Follow-up reminders the owner chose not to set. */
  skipFollowUps?: Array<
    "nextHeatDate" | "pregnancyCheckDate" | "expectedBirthDate"
  >;
};

export type NewbornDraft = {
  mother: string;
  species: Species;
  birthDate: ISODate;
  birthRecordId: string;
};

export type MilkRecord = {
  id: string;
  animal: string | AnimalRef;
  date: ISODate;
  morning: number;
  evening: number;
  total: number;
  notes?: string;
  dropAlert?: { percent: number; baseline: number } | null;
};

export type MilkInput = {
  animal: string;
  date: string;
  morning?: number;
  evening?: number;
  notes?: string;
};

export type MilkDayPoint = {
  date: string;
  morning: number;
  evening: number;
  total: number;
  animals?: number;
};

export type MilkStats = {
  from: string;
  to: string;
  series: MilkDayPoint[];
  perAnimal: Array<{
    animal: AnimalRef;
    total: number;
    days: number;
    average: number;
  }>;
  today: { total: number; animals: number };
  yesterday: { total: number };
  changePercent: number | null;
  rangeTotal: number;
  alerts: MilkRecord[];
};

export type Reminder = {
  id: string;
  animal?: string | AnimalRef | null;
  type: ReminderType;
  title: string;
  notes: string;
  dueDate: ISODate;
  status: ReminderStatus;
  completedAt?: ISODate | null;
  cancelReason?: string;
  sourceType: "health" | "breeding" | "milk" | "manual" | "cycle";
  repeatEveryDays?: number | null;
  /** Repeat length of a custom-cycle reminder. */
  repeatSpan?: CycleSpan | null;
  stagesSent: Array<{ lead: number; sentAt: ISODate; channels: string[] }>;
  createdAt: ISODate;
};

export type ReminderInput = {
  animal?: string | null;
  type: ReminderType;
  title?: string;
  notes?: string;
  dueDate: string;
  repeatEveryDays?: number | null;
};

export type ReminderWindow =
  "overdue" | "today" | "tomorrow" | "week" | "upcoming" | "all";

export type Dashboard = {
  today: string;
  farmName: string;
  tasks: {
    overdue: Reminder[];
    today: Reminder[];
    tomorrow: Reminder[];
    week: Reminder[];
  };
  counts: {
    overdue: number;
    today: number;
    tomorrow: number;
    week: number;
    completedWeek: number;
    /** Pending reminders due after the next 7 days. */
    later: number;
  };
  animals: {
    total: number;
    bySpecies: Array<{ species: Species; count: number }>;
  };
  milk: {
    today: number;
    yesterday: number;
    trend: MilkDayPoint[];
    dropAlerts: number;
  };
  unreadNotifications: number;
};

export type SpeciesRule = {
  heatCycleDays: number;
  pregnancyCheckDays: number;
  gestationDays: number;
  milkTracking: boolean;
};

export type FarmSettings = {
  id: string;
  farmName: string;
  timezone: string;
  language: Language;
  speciesRules: Record<Species, SpeciesRule>;
  reminderLeadDays: number[];
  milkDropPercent: number;
  milkBaselineDays: number;
  notifications: {
    inApp: boolean;
    push: boolean;
    email: boolean;
    whatsapp: boolean;
  };
  notificationEmail: string;
  /** Digits with country code, e.g. 923001234567. */
  whatsappNumber: string;
};

export type SettingsResponse = {
  settings: FarmSettings;
  defaults: { speciesRules: Record<Species, SpeciesRule> };
  server: {
    emailConfigured: boolean;
    pushConfigured: boolean;
    whatsappConfigured: boolean;
    /** linked: a number linked like WhatsApp Web; cloud: Meta Cloud API. */
    whatsappProvider: "linked" | "cloud";
  };
};

export type SettingsInput = Partial<
  Omit<FarmSettings, "id" | "speciesRules" | "notifications"> & {
    speciesRules: Partial<Record<Species, Partial<SpeciesRule>>>;
    notifications: Partial<FarmSettings["notifications"]>;
  }
>;

export type AppNotification = {
  id: string;
  kind: "reminder" | "milk_drop" | "system";
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: ISODate;
};

export type User = {
  id: string;
  email: string;
  name: string;
  lastLoginAt?: ISODate;
};

export type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
};

export type ScheduleSuggestion = {
  nextHeatDate?: ISODate;
  pregnancyCheckDate?: ISODate;
  expectedBirthDate?: ISODate;
  nextDueDate?: ISODate;
};

/** Result of a mutation that may have been queued offline. */
export type Queued = { queued: true; clientId: string; tempId: string };

export type WhatsAppLinkStatus =
  | "DISCONNECTED"
  | "INITIALIZING"
  | "QR_READY"
  | "CODE_READY"
  | "AUTHENTICATING"
  | "CONNECTED"
  | "FAILED";

export type WhatsAppLink = {
  provider: "linked" | "cloud";
  /** False where the server cannot keep a linked number (e.g. Vercel). */
  supported?: boolean;
  status: WhatsAppLinkStatus;
  qr: string | null;
  pairingCode: string | null;
  phone: string | null;
  name: string | null;
  error: string | null;
};

/* ---- income & expenses ---- */
export type Expense = {
  id: string;
  date: ISODate;
  /** A preset key (fodder, feed, …) or the owner's own text. */
  category: string;
  amount: number;
  notes?: string;
};

export type ExpenseInput = {
  date: string;
  category: string;
  amount: number;
  notes?: string;
};

export type FinancePoint = {
  /** Day (YYYY-MM-DD), or the 1st of the month when grouped by month. */
  date: string;
  litres: number;
  income: number;
  expenses: number;
  profit: number;
};

export type FinanceSummary = {
  from: string;
  to: string;
  group: "day" | "month";
  /** Price per litre today; null until one is set. */
  price: number | null;
  prices: Array<{ from: string; price: number }>;
  totals: { litres: number; income: number; expenses: number; profit: number };
  series: FinancePoint[];
  byCategory: Array<{ category: string; total: number; count: number }>;
};
