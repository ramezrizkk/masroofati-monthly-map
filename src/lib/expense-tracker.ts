export const EXPENSE_STORAGE_KEY = "mizaniyati-expenses-v1";

export const EXPENSE_CATEGORIES = [
  { id: "food", label: "أكل ومشروبات" },
  { id: "transport", label: "مواصلات" },
  { id: "shopping", label: "تسوّق" },
  { id: "entertainment", label: "ترفيه" },
  { id: "bills", label: "فواتير وخدمات" },
  { id: "education", label: "تعليم" },
  { id: "healthcare", label: "صحة" },
  { id: "other", label: "أخرى" },
] as const;

export type ExpenseCategoryId = (typeof EXPENSE_CATEGORIES)[number]["id"];

export type Expense = {
  id: string;
  description: string;
  category: ExpenseCategoryId;
  amount: number;
  date: string;
};

export type ExpenseFormInput = {
  description: string;
  category: string;
  amount: string;
  date: string;
};

export type ExpenseDraft = Omit<Expense, "id">;

export type ExpenseValidation =
  | { ok: true; value: ExpenseDraft }
  | { ok: false; message: string };

export type CategorySummary = {
  category: ExpenseCategoryId;
  label: string;
  amount: number;
  percentage: number;
};

export type ExpenseSummary = {
  expenses: Expense[];
  total: number;
  count: number;
  highestExpense: Expense | null;
  averageDaily: number;
  categories: CategorySummary[];
};

const isCategoryId = (value: string): value is ExpenseCategoryId =>
  EXPENSE_CATEGORIES.some((category) => category.id === value);

const isValidDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  if (!yearText || !monthText || !dayText) return false;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
};

export function isExpense(value: unknown): value is Expense {
  if (typeof value !== "object" || value === null) return false;
  const expense = value as Record<string, unknown>;
  return (
    typeof expense["id"] === "string" &&
    expense["id"].length > 0 &&
    typeof expense["description"] === "string" &&
    expense["description"].trim().length > 0 &&
    typeof expense["category"] === "string" &&
    isCategoryId(expense["category"]) &&
    typeof expense["amount"] === "number" &&
    Number.isFinite(expense["amount"]) &&
    expense["amount"] > 0 &&
    typeof expense["date"] === "string" &&
    isValidDate(expense["date"])
  );
}

export function validateExpenseForm(input: ExpenseFormInput): ExpenseValidation {
  const description = input.description.trim();
  const amount = Number(input.amount);

  if (!description) return { ok: false, message: "اكتب وصف المصروف أولاً." };
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: "أدخل مبلغاً أكبر من صفر." };
  }
  if (!isCategoryId(input.category)) {
    return { ok: false, message: "اختر فئة صحيحة للمصروف." };
  }
  if (!isValidDate(input.date)) {
    return { ok: false, message: "اختر تاريخاً صحيحاً للمصروف." };
  }

  return {
    ok: true,
    value: { description, category: input.category, amount, date: input.date },
  };
}

export function getLocalDateString(date: Date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMonthKey(date: Date) {
  return getLocalDateString(date).slice(0, 7);
}

export function createSampleExpenses(today: Date): Expense[] {
  const samples: Array<Pick<Expense, "description" | "category" | "amount"> & { daysAgo: number }> = [
    { description: "قهوة الصباح", category: "food", amount: 85, daysAgo: 0 },
    { description: "مشوار العمل", category: "transport", amount: 46.5, daysAgo: 1 },
    { description: "اشتراك الإنترنت", category: "bills", amount: 599, daysAgo: 2 },
    { description: "مستلزمات المنزل", category: "shopping", amount: 720, daysAgo: 3 },
    { description: "غداء مع الأصدقاء", category: "food", amount: 245, daysAgo: 5 },
    { description: "كتاب جديد", category: "education", amount: 320, daysAgo: 7 },
  ];

  return samples.map((sample, index) => {
    const sampleDate = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - sample.daysAgo));
    return {
      id: `sample-${index + 1}`,
      description: sample.description,
      category: sample.category,
      amount: sample.amount,
      date: getLocalDateString(sampleDate),
    };
  });
}

export function readExpensesFromStorage(storage: Pick<Storage, "getItem" | "setItem">, today: Date) {
  const stored = storage.getItem(EXPENSE_STORAGE_KEY);
  if (stored !== null) {
    try {
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.filter(isExpense) : [];
    } catch {
      return [];
    }
  }

  const samples = createSampleExpenses(today);
  storage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(samples));
  return samples;
}

export function getExpenseSummary(expenses: Expense[], month: string, today: Date): ExpenseSummary {
  const monthExpenses = expenses.filter((expense) => expense.date.slice(0, 7) === month);
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const highestExpense = monthExpenses.reduce<Expense | null>(
    (highest, expense) => (highest === null || expense.amount > highest.amount ? expense : highest),
    null,
  );
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const validMonth = Boolean(yearText && monthText && monthNumber >= 1 && monthNumber <= 12);
  const monthDays = validMonth ? new Date(year, monthNumber, 0).getDate() : 0;
  const currentMonth = getMonthKey(today);
  const daysElapsed = month === currentMonth ? today.getDate() : month < currentMonth ? monthDays : 0;
  const categories = EXPENSE_CATEGORIES.map((category) => {
    const amount = monthExpenses
      .filter((expense) => expense.category === category.id)
      .reduce((sum, expense) => sum + expense.amount, 0);
    return {
      category: category.id,
      label: category.label,
      amount,
      percentage: total === 0 ? 0 : (amount / total) * 100,
    };
  });

  return {
    expenses: monthExpenses,
    total,
    count: monthExpenses.length,
    highestExpense,
    averageDaily: daysElapsed === 0 ? 0 : total / daysElapsed,
    categories,
  };
}

export function formatCurrency(amount: number) {
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(amount)} جنيه`;
}

export function formatExpenseDate(date: string) {
  const [yearText, monthText, dayText] = date.split("-");
  if (!yearText || !monthText || !dayText) return date;
  const parsed = new Date(Number(yearText), Number(monthText) - 1, Number(dayText));
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(parsed);
}

export function formatMonthLabel(month: string) {
  const [yearText, monthText] = month.split("-");
  if (!yearText || !monthText) return month;
  const parsed = new Date(Number(yearText), Number(monthText) - 1, 1);
  return new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric" }).format(parsed);
}