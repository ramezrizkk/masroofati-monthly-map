import { describe, expect, it } from "vitest";

import { getExpenseSummary, validateExpenseForm, type Expense } from "@/lib/expense-tracker";

const testExpenses: Expense[] = [
  { id: "one", description: "مشتريات", category: "food", amount: 900, date: "2026-11-04" },
  { id: "two", description: "مواصلات", category: "transport", amount: 300, date: "2026-11-12" },
  { id: "old", description: "فاتورة", category: "bills", amount: 500, date: "2026-10-28" },
];

describe("expense tracker calculations", () => {
  it("calculates total, count, highest expense, and current-month daily average", () => {
    const summary = getExpenseSummary(testExpenses, "2026-11", new Date(2026, 10, 15));

    expect(summary.total).toBe(1200);
    expect(summary.count).toBe(2);
    expect(summary.highestExpense?.amount).toBe(900);
    expect(summary.averageDaily).toBe(80);
  });

  it("uses every day in a past month for the daily average", () => {
    const summary = getExpenseSummary(testExpenses, "2026-10", new Date(2026, 10, 15));

    expect(summary.total).toBe(500);
    expect(summary.averageDaily).toBeCloseTo(500 / 31);
  });

  it("calculates category percentages from the selected month total", () => {
    const summary = getExpenseSummary(testExpenses, "2026-11", new Date(2026, 10, 15));

    expect(summary.categories.find((category) => category.category === "food")?.percentage).toBe(75);
    expect(summary.categories.find((category) => category.category === "transport")?.percentage).toBe(25);
    expect(summary.categories.find((category) => category.category === "bills")?.amount).toBe(0);
  });

  it("rejects zero, negative, and non-numeric amounts", () => {
    for (const amount of ["0", "-12", "not-a-number"]) {
      expect(
        validateExpenseForm({
          description: "مصروف",
          category: "food",
          amount,
          date: "2026-11-15",
        }).ok,
      ).toBe(false);
    }
  });
});