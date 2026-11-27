import { createFileRoute } from "@tanstack/react-router";
import { ExpenseTrackerDashboard } from "@/components/expense-tracker/expense-tracker-dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ميزانيتي | تتبّع مصاريفك الشهرية" },
      {
        name: "description",
        content: "سجّل مصاريفك اليومية، راجع توزيع إنفاقك حسب الفئة، وتابع ميزانيتك الشهرية بالجنيه المصري.",
      },
      { property: "og:title", content: "ميزانيتي | تتبّع مصاريفك الشهرية" },
      {
        property: "og:description",
        content: "سجّل مصاريفك اليومية، راجع توزيع إنفاقك حسب الفئة، وتابع ميزانيتك الشهرية بالجنيه المصري.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ExpenseTrackerDashboard />;
}
