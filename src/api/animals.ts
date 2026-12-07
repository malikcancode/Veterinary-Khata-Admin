import { listOutbox, TEMP_PREFIX } from "@/lib/offline/outbox";
import { mutate, request } from "./client";
import type {
  Animal,
  AnimalInput,
  AnimalStatus,
  BreedingRecord,
  Gender,
  HealthRecord,
  MilkRecord,
  Paged,
  Reminder,
  Species,
} from "@/types/api";

export type AnimalFilters = {
  q?: string;
  species?: Species | "";
  status?: AnimalStatus | "";
  gender?: Gender | "";
  milkable?: boolean;
  page?: number;
  limit?: number;
};

export type AnimalOverview = {
  animal: Animal;
  offspring: Animal[];
  health: HealthRecord[];
  breeding: BreedingRecord[];
  milk: MilkRecord[];
  reminders: Reminder[];
  milkTracking: boolean;
  /** Last date and count per health / breeding activity type. */
  activity: Partial<Record<string, { last: string; count: number }>>;
};

/** Animals created offline and still waiting to sync, shaped like server records. */
async function pendingAnimals(): Promise<Animal[]> {
  const items = await listOutbox();
  return items
    .filter((i) => i.kind === "animal" && i.method === "POST" && i.tempId)
    .map((i) => {
      const body = i.body as AnimalInput;
      return {
        id: i.tempId!,
        tag: body.tag,
        name: body.name ?? "",
        species: body.species,
        breed: body.breed ?? "",
        gender: body.gender,
        birthDate: body.birthDate ?? null,
        notes: body.notes ?? "",
        status: body.status ?? "active",
        createdAt: new Date(i.createdAt).toISOString(),
        updatedAt: new Date(i.createdAt).toISOString(),
        pending: true,
      } satisfies Animal;
    });
}

export const animalsApi = {
  async list(filters: AnimalFilters = {}): Promise<Paged<Animal>> {
    const page = await request<Paged<Animal>>("/animals", {
      query: { ...filters, milkable: filters.milkable ? "true" : undefined, limit: filters.limit ?? 500 },
    });
    // Animals still waiting to sync are shown on the first page only.
    const firstPage = (filters.page ?? 1) === 1;
    const pending = (firstPage ? await pendingAnimals() : []).filter(
      (a) =>
        (!filters.species || a.species === filters.species) &&
        (!filters.status || a.status === filters.status) &&
        (!filters.gender || a.gender === filters.gender) &&
        (!filters.q || `${a.tag} ${a.name} ${a.breed}`.toLowerCase().includes(filters.q.toLowerCase())),
    );
    return { ...page, items: [...pending, ...page.items], total: page.total + pending.length };
  },
  get: (id: string) => request<{ animal: Animal; offspring: Animal[] }>(`/animals/${id}`),
  overview: (id: string) => request<AnimalOverview>(`/animals/${id}/overview`),
  create: (input: AnimalInput) =>
    mutate<{ animal: Animal }>("/animals", "POST", input, {
      label: `New animal · Tag ${input.tag}`,
      kind: "animal",
      createsTempId: true,
    }),
  update: (id: string, input: Partial<AnimalInput>) =>
    mutate<{ animal: Animal }>(`/animals/${id}`, "PATCH", input, {
      label: `Update animal${input.tag ? ` · Tag ${input.tag}` : ""}`,
      kind: "animal",
    }),
  remove: (id: string) => request<void>(`/animals/${id}`, { method: "DELETE" }),
  /**
   * Is this tag free? Checks animals still waiting to sync on this device, then
   * the server. Offline (server unreachable) resolves to `available: true,
   * checked: false`; the server still rejects a duplicate when the record syncs.
   */
  async checkTag(tag: string, excludeId?: string): Promise<{ available: boolean; animal: Animal | null; checked: boolean }> {
    const wanted = tag.trim().toLowerCase();
    const local = (await pendingAnimals()).find((a) => a.id !== excludeId && a.tag.trim().toLowerCase() === wanted);
    if (local) return { available: false, animal: local, checked: true };
    try {
      const res = await request<{ available: boolean; animal: Animal | null }>("/animals/tag-available", {
        query: { tag: tag.trim(), exclude: excludeId && !excludeId.startsWith(TEMP_PREFIX) ? excludeId : undefined },
      });
      return { ...res, checked: true };
    } catch {
      return { available: true, animal: null, checked: false };
    }
  },
  isPending: (id: string) => id.startsWith(TEMP_PREFIX),
};
