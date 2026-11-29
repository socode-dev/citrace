import type { CatalogItem } from "../lib/dataset-catalog";

interface SelectedBudgetHeaderProps {
  budget: CatalogItem;
  onBack: () => void;
}

const SelectedBudgetHeader = ({ budget, onBack }: SelectedBudgetHeaderProps) => (
  <section className="mb-8">
    <button
      className="rounded-md text-sm font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-950 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
      type="button"
      onClick={onBack}
    >
      ← Back to budgets
    </button>

    <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-teal-800">
      {budget.jurisdiction} · {budget.fiscalYear}
    </p>
    <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{budget.title}</h1>
    <p className="mt-3 max-w-3xl leading-7 text-slate-700">
      Browse the items Citrace checked and inspect the source information. Automated checks are
      prompts for review, not conclusions.
    </p>
  </section>
);

export default SelectedBudgetHeader;
