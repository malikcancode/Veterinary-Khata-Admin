import { mutate, request } from "./client";
import type { Expense, ExpenseInput, FinanceSummary, Paged } from "@/types/api";

export type FinanceRange = { from?: string; to?: string; group?: "day" | "month" };

export type ExpenseFilters = {
  from?: string;
  to?: string;
  category?: string;
  page?: number;
  limit?: number;
};

export const financeApi = {
  summary: (range: FinanceRange = {}) =>
    request<FinanceSummary>("/finance/summary", { query: range }),
  /**
   * Works offline: queued and sent when the connection returns. `from` is
   * sent explicitly so a price saved offline today still starts today, even
   * if it only syncs tomorrow.
   */
  setMilkPrice: (price: number, from: string) =>
    mutate<Pick<FinanceSummary, "price" | "prices">>(
      "/finance/milk-price",
      "POST",
      { price, from },
      { label: `Milk price · Rs ${price}/L from ${from}`, kind: "other" },
    ),
  expenses: (filters: ExpenseFilters = {}) =>
    request<Paged<Expense> & { sum: number }>("/expenses", { query: filters }),
  /** Works offline: queued and sent when the connection returns. */
  addExpense: (input: ExpenseInput) =>
    mutate<{ record: Expense }>("/expenses", "POST", input, {
      label: `Expense · ${input.category} · ${input.date}`,
      kind: "other",
    }),
  updateExpense: (id: string, input: Partial<ExpenseInput>) =>
    request<{ record: Expense }>(`/expenses/${id}`, { method: "PATCH", body: input }),
  removeExpense: (id: string) =>
    request<void>(`/expenses/${id}`, { method: "DELETE" }),
};
