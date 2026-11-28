import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownRight,
  BookOpen,
  CalendarDays,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Coffee,
  Ellipsis,
  HeartPulse,
  Pencil,
  Plus,
  ReceiptText,
  ShoppingBag,
  Trash2,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STORAGE_KEY,
  formatCurrency,
  formatExpenseDate,
  formatMonthLabel,
  getExpenseSummary,
  getLocalDateString,
  getMonthKey,
  readExpensesFromStorage,
  validateExpenseForm,
  type Expense,
  type ExpenseCategoryId,
  type ExpenseFormInput,
} from "@/lib/expense-tracker";

const CATEGORY_ICONS: Record<ExpenseCategoryId, LucideIcon> = {
  food: Coffee,
  transport: CarFront,
  shopping: ShoppingBag,
  entertainment: Clapperboard,
  bills: ReceiptText,
  education: BookOpen,
  healthcare: HeartPulse,
  other: Ellipsis,
};

const CATEGORY_TONES: Record<ExpenseCategoryId, string> = {
  food: "bg-chart-1/10 text-chart-1",
  transport: "bg-chart-2/10 text-chart-2",
  shopping: "bg-chart-3/10 text-chart-3",
  entertainment: "bg-chart-4/10 text-chart-4",
  bills: "bg-chart-5/10 text-chart-5",
  education: "bg-chart-6/10 text-chart-6",
  healthcare: "bg-chart-7/10 text-chart-7",
  other: "bg-chart-8/10 text-chart-8",
};

const CATEGORY_CHART_COLORS: Record<ExpenseCategoryId, string> = {
  food: "var(--chart-1)",
  transport: "var(--chart-2)",
  shopping: "var(--chart-3)",
  entertainment: "var(--chart-4)",
  bills: "var(--chart-5)",
  education: "var(--chart-6)",
  healthcare: "var(--chart-7)",
  other: "var(--chart-8)",
};

const createEmptyForm = (): ExpenseFormInput => ({
  description: "",
  category: "food",
  amount: "",
  date: getLocalDateString(new Date()),
});

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  accent: "mint" | "blue" | "amber" | "coral";
}) {
  const accentClass = accent === "blue" ? "metric-card--blue" : accent === "amber" ? "metric-card--amber" : accent === "coral" ? "metric-card--coral" : "";

  return (
    <section className={`tracker-card metric-card ${accentClass} flex min-h-36 flex-col justify-between p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-3 break-words text-2xl font-semibold leading-tight text-foreground sm:text-3xl" dir="auto">
            {value}
          </p>
        </div>
        <span className="metric-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">{note}</p>
    </section>
  );
}

export function ExpenseTrackerDashboard() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(new Date()));
  const [isLoaded, setIsLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ExpenseFormInput>(createEmptyForm);
  const [formError, setFormError] = useState("");
  const today = new Date();
  const currentMonth = getMonthKey(today);

  useEffect(() => {
    try {
      const savedExpenses = readExpensesFromStorage(window.localStorage, new Date());
      setExpenses(savedExpenses);
    } catch {
      setExpenses([]);
    }
    setIsLoaded(true);
  }, []);

  const summary = useMemo(
    () => getExpenseSummary(expenses, selectedMonth, today),
    [expenses, selectedMonth, today.getDate(), today.getMonth(), today.getFullYear()],
  );

  const recentExpenses = useMemo(
    () => [...summary.expenses].sort((first, second) => second.date.localeCompare(first.date)),
    [summary.expenses],
  );

  const chartData = summary.categories.filter((category) => category.amount > 0);

  const persistExpenses = (nextExpenses: Expense[]) => {
    setExpenses(nextExpenses);
    try {
      window.localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(nextExpenses));
    } catch {
      setFormError("تعذّر حفظ التغييرات على هذا الجهاز.");
    }
  };

  const openNewExpense = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError("");
    setDialogOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingId(expense.id);
    setForm({
      description: expense.description,
      category: expense.category,
      amount: String(expense.amount),
      date: expense.date,
    });
    setFormError("");
    setDialogOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingId(null);
      setFormError("");
    }
  };

  const changeSelectedMonth = (offset: number) => {
    const [yearText, monthText] = selectedMonth.split("-");
    if (!yearText || !monthText) return;
    setSelectedMonth(getMonthKey(new Date(Number(yearText), Number(monthText) - 1 + offset, 1)));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateExpenseForm(form);
    if (!validation.ok) {
      setFormError(validation.message);
      return;
    }

    if (editingId) {
      persistExpenses(expenses.map((expense) => (expense.id === editingId ? { ...expense, ...validation.value } : expense)));
    } else {
      const nextExpense: Expense = { id: window.crypto.randomUUID(), ...validation.value };
      persistExpenses([nextExpense, ...expenses]);
    }
    setDialogOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const deleteExpense = (id: string) => {
    persistExpenses(expenses.filter((expense) => expense.id !== id));
  };

  const updateForm = (field: keyof ExpenseFormInput, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (formError) setFormError("");
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="dashboard-shell mx-auto px-4 pb-10 pt-5 sm:px-7 sm:pt-8 lg:px-10 lg:pt-10">
        <header className="flex flex-col gap-6 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between sm:pb-7">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground" aria-hidden="true">
              <WalletCards size={24} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-lg font-semibold leading-tight">ميزانيتي</p>
              <p className="mt-1 text-xs text-muted-foreground">مصروفاتك اليومية، بصورة أوضح</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-1 sm:min-w-56">
              <Button
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-md text-muted-foreground"
                aria-label="الشهر السابق"
                title="الشهر السابق"
                onClick={() => changeSelectedMonth(-1)}
              >
                <ChevronRight size={17} />
              </Button>
              <span className="min-w-32 text-center text-sm font-medium" aria-live="polite">{formatMonthLabel(selectedMonth)}</span>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-md text-muted-foreground"
                aria-label="الشهر التالي"
                title="الشهر التالي"
                onClick={() => changeSelectedMonth(1)}
              >
                <ChevronLeft size={17} />
              </Button>
            </div>
            {selectedMonth !== currentMonth && (
              <Button variant="outline" className="h-11 rounded-lg border-border" onClick={() => setSelectedMonth(currentMonth)}>
                هذا الشهر
              </Button>
            )}
            <Button className="h-11 rounded-lg px-5" onClick={openNewExpense}>
              <Plus size={18} />
              <span>مصروف جديد</span>
            </Button>
          </div>
        </header>

        <section className="pt-7 sm:pt-9" aria-labelledby="dashboard-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                ملخص الإنفاق
              </p>
              <h1 id="dashboard-heading" className="text-2xl font-semibold leading-tight sm:text-3xl">نظرة عامة</h1>
            </div>
            <p className="text-sm text-muted-foreground">{formatMonthLabel(selectedMonth)}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <MetricCard
              label="إجمالي المصروفات"
              value={formatCurrency(summary.total)}
              note={formatMonthLabel(selectedMonth)}
              icon={WalletCards}
              accent="mint"
            />
            <MetricCard
              label="عدد المصروفات"
              value={new Intl.NumberFormat("ar-EG").format(summary.count)}
              note="عملية مسجّلة هذا الشهر"
              icon={ReceiptText}
              accent="blue"
            />
            <MetricCard
              label="أعلى مصروف"
              value={summary.highestExpense ? formatCurrency(summary.highestExpense.amount) : formatCurrency(0)}
              note={summary.highestExpense?.description ?? "لا توجد مصروفات مسجّلة"}
              icon={ArrowDownRight}
              accent="coral"
            />
            <MetricCard
              label="متوسط الإنفاق اليومي"
              value={formatCurrency(summary.averageDaily)}
              note={selectedMonth < currentMonth ? "محسوب على أيام الشهر كاملة" : "محسوب حتى اليوم"}
              icon={CalendarDays}
              accent="amber"
            />
          </div>
        </section>

        <section className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" aria-label="تفاصيل المصروفات">
          <section className="tracker-card min-w-0 p-5 sm:p-6" aria-labelledby="category-heading">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="category-heading" className="text-base font-semibold">توزيع المصروفات</h2>
                <p className="mt-1 text-xs text-muted-foreground">حسب الفئة خلال {formatMonthLabel(selectedMonth)}</p>
              </div>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground" aria-hidden="true">
                <ReceiptText size={17} />
              </span>
            </div>

            {chartData.length > 0 ? (
              <>
                <div className="donut-wrap mt-3" role="img" aria-label="مخطط دائري يوضح توزيع المصروفات حسب الفئة">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="amount"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        startAngle={90}
                        endAngle={-270}
                        innerRadius={69}
                        outerRadius={96}
                        paddingAngle={3}
                        isAnimationActive={false}
                        stroke="none"
                      >
                        {chartData.map((item) => (
                          <Cell key={item.category} fill={CATEGORY_CHART_COLORS[item.category]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center">
                    <span className="text-xs text-muted-foreground">إجمالي الشهر</span>
                    <strong className="max-w-[155px] text-center text-base font-semibold" dir="auto">{formatCurrency(summary.total)}</strong>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-x-5 sm:grid-cols-2">
                  {summary.categories.map((category) => {
                    const Icon = CATEGORY_ICONS[category.category];
                    return (
                      <div className="flex min-w-0 items-center justify-between gap-3 border-t border-border py-3" key={category.category}>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${CATEGORY_TONES[category.category]}`} aria-hidden="true">
                            <Icon size={15} strokeWidth={1.8} />
                          </span>
                          <span className="truncate text-xs text-foreground">{category.label}</span>
                        </div>
                        <div className="shrink-0 text-end">
                          <p className="text-xs font-medium" dir="auto">{formatCurrency(category.amount)}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 1 }).format(category.percentage)}٪</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground" aria-hidden="true">
                  <ReceiptText size={22} />
                </span>
                <p className="mt-4 text-sm font-medium">لا توجد مصروفات لهذا الشهر</p>
                <p className="mt-1 max-w-xs text-xs leading-6 text-muted-foreground">أضف أول مصروف لتظهر لك تفاصيل الإنفاق حسب الفئة.</p>
                <Button variant="outline" className="mt-4 rounded-lg" onClick={openNewExpense}>
                  <Plus size={16} />
                  <span>إضافة مصروف</span>
                </Button>
              </div>
            )}
          </section>

          <section className="tracker-card min-w-0 p-5 sm:p-6" aria-labelledby="transactions-heading">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="transactions-heading" className="text-base font-semibold">أحدث المصروفات</h2>
                <p className="mt-1 text-xs text-muted-foreground">{new Intl.NumberFormat("ar-EG").format(summary.count)} عملية في {formatMonthLabel(selectedMonth)}</p>
              </div>
              {expenses.length > 0 && (
                <Button variant="ghost" size="icon" className="size-9 shrink-0 rounded-lg text-muted-foreground hover:text-destructive" aria-label="مسح كل المصروفات" title="مسح كل المصروفات" onClick={() => setClearDialogOpen(true)}>
                  <Trash2 size={17} />
                </Button>
              )}
            </div>

            {recentExpenses.length > 0 ? (
              <div className="expense-list-scroll mt-4">
                {recentExpenses.map((expense) => {
                  const Icon = CATEGORY_ICONS[expense.category];
                  const category = EXPENSE_CATEGORIES.find((item) => item.id === expense.category);
                  return (
                    <article className="expense-row flex items-center gap-3 border-t border-border px-1 py-3.5 sm:gap-4" key={expense.id}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${CATEGORY_TONES[expense.category]}`} aria-hidden="true">
                        <Icon size={18} strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{expense.description}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{category?.label ?? "أخرى"} <span aria-hidden="true">·</span> {formatExpenseDate(expense.date)}</p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold" dir="auto">{formatCurrency(expense.amount)}</p>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button variant="ghost" size="icon" className="icon-action size-8 rounded-md text-muted-foreground hover:text-primary" aria-label={`تعديل ${expense.description}`} title="تعديل المصروف" onClick={() => openEditExpense(expense)}>
                          <Pencil size={15} />
                        </Button>
                        <Button variant="ghost" size="icon" className="icon-action size-8 rounded-md text-muted-foreground hover:text-destructive" aria-label={`حذف ${expense.description}`} title="حذف المصروف" onClick={() => deleteExpense(expense.id)}>
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground" aria-hidden="true">
                  <WalletCards size={22} />
                </span>
                <p className="mt-4 text-sm font-medium">لا توجد مصروفات مسجّلة</p>
                <p className="mt-1 max-w-xs text-xs leading-6 text-muted-foreground">ابدأ بإضافة مصروفك الأول لهذا الشهر.</p>
                <Button variant="outline" className="mt-4 rounded-lg" onClick={openNewExpense}>
                  <Plus size={16} />
                  <span>إضافة مصروف</span>
                </Button>
              </div>
            )}
          </section>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-muted-foreground">
          <span>ميزانيتي <span aria-hidden="true">·</span> مصروفاتك محفوظة على هذا الجهاز</span>
          <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground" onClick={() => setClearDialogOpen(true)} disabled={expenses.length === 0}>
            <Trash2 size={13} aria-hidden="true" />
            مسح كل البيانات
          </Button>
        </footer>
      </div>

      <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-xl rounded-lg border-border bg-card p-0 [&>button]:left-4 [&>button]:right-auto">
          <DialogHeader className="px-6 pt-6 text-right">
            <DialogTitle className="text-lg">{editingId ? "تعديل المصروف" : "إضافة مصروف جديد"}</DialogTitle>
            <DialogDescription>أدخل تفاصيل المصروف لمتابعة إنفاقك بدقة.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
            <div className="space-y-2">
              <Label htmlFor="expense-description">وصف المصروف</Label>
              <Input id="expense-description" className="form-control rounded-lg text-sm" value={form.description} onChange={(event) => updateForm("description", event.target.value)} placeholder="مثال: مشتريات المنزل" maxLength={100} autoFocus />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="expense-amount">المبلغ بالجنيه</Label>
                <Input id="expense-amount" className="form-control rounded-lg text-sm" type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={(event) => updateForm("amount", event.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expense-date">التاريخ</Label>
                <Input id="expense-date" className="form-control rounded-lg text-sm" type="date" value={form.date} onChange={(event) => updateForm("date", event.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-category">الفئة</Label>
              <Select value={form.category} onValueChange={(value) => updateForm("category", value)}>
                <SelectTrigger id="expense-category" className="form-control rounded-lg text-sm">
                  <SelectValue placeholder="اختر الفئة" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {EXPENSE_CATEGORIES.map((category) => {
                    const Icon = CATEGORY_ICONS[category.id];
                    return (
                      <SelectItem value={category.id} key={category.id}>
                        <span className="flex items-center gap-2"><Icon size={15} /><span>{category.label}</span></span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            {formError && <p className="text-sm text-destructive" role="alert">{formError}</p>}
            <DialogFooter className="gap-2 pt-2 sm:space-x-0">
              <Button type="submit" className="h-11 rounded-lg px-5">
                <Check size={17} />
                <span>{editingId ? "حفظ التعديلات" : "إضافة المصروف"}</span>
              </Button>
              <Button type="button" variant="outline" className="h-11 rounded-lg" onClick={() => handleDialogOpenChange(false)}>
                <X size={16} />
                <span>إلغاء</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-lg border-border bg-card" dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>مسح كل المصروفات؟</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف جميع المصروفات المحفوظة على هذا الجهاز. لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogAction className="rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => persistExpenses([])}>
              مسح البيانات
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-lg border-border bg-secondary text-secondary-foreground hover:bg-accent">إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}