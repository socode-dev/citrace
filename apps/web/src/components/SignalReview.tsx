import type { AnomalySignal, BudgetLineItem } from "@citrace/contracts";
import type { RuleFilter } from "../hooks/use-audit-workspace";
import {
  formatMetricLabel,
  formatMetricValue,
  formatNgn,
  ruleExplanations,
  ruleLabels,
} from "../lib/audit-format";

interface SignalReviewProps {
  signals: AnomalySignal[];
  selectedSignal: AnomalySignal | null;
  relatedLines: BudgetLineItem[];
  ruleFilter: RuleFilter;
  search: string;
  sourceUrl: string | null;
  onRuleFilterChange: (filter: RuleFilter) => void;
  onSearchChange: (value: string) => void;
  onSelectSignal: (id: string) => void;
}

const SignalReview = ({
  signals,
  selectedSignal,
  relatedLines,
  ruleFilter,
  search,
  sourceUrl,
  onRuleFilterChange,
  onSearchChange,
  onSelectSignal,
}: SignalReviewProps) => (
  <section className="grid min-h-128 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
    <div className="border-b border-slate-200 lg:border-b-0 lg:border-r">
      <div className="space-y-3 border-b border-slate-200 p-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-800">
            Find a budget item
          </span>
          <input
            className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Type part of a description or ministry"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-800">Show</span>
          <select
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            value={ruleFilter}
            onChange={(event) => onRuleFilterChange(event.target.value as RuleFilter)}
          >
            <option value="all">All items to check</option>
            {Object.entries(ruleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="max-h-136 overflow-y-auto p-2">
        {signals.length === 0 && (
          <p className="p-4 text-sm leading-6 text-slate-700">
            No items match these choices. Try another search or choose “All items to check.”
          </p>
        )}

        {signals.map((signal) => (
          <button
            className={`mb-2 block w-full rounded-xl border p-3 text-left transition ${
              selectedSignal?.id === signal.id
                ? "border-teal-700 bg-teal-50"
                : "border-transparent hover:border-slate-200 hover:bg-slate-50"
            }`}
            key={signal.id}
            type="button"
            aria-pressed={selectedSignal?.id === signal.id}
            onClick={() => onSelectSignal(signal.id)}
          >
            <span className="block font-semibold leading-5">{signal.primaryLine.description}</span>
            <span className="mt-2 block text-sm text-slate-700">
              {formatNgn(signal.primaryLine.amountNgn)}
            </span>
            <span className="mt-1 block text-xs leading-5 text-slate-600">
              {signal.primaryLine.ministry} · page {signal.primaryLine.anchor.pageNumber}
            </span>
          </button>
        ))}
      </div>
    </div>

    {selectedSignal ? (
      <article className="min-w-0 p-5 sm:p-7">
        <p className="text-sm font-semibold text-teal-800">Item to check</p>
        <h2 className="mt-2 text-xl font-semibold leading-7 sm:text-2xl">
          {selectedSignal.primaryLine.description}
        </h2>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
          <p>
            <span className="font-semibold">Amount:</span>{" "}
            {formatNgn(selectedSignal.primaryLine.amountNgn)}
          </p>
          <p>
            <span className="font-semibold">Agency:</span> {selectedSignal.primaryLine.ministry}
          </p>
          <p>
            <span className="font-semibold">Budget page:</span>{" "}
            {selectedSignal.primaryLine.anchor.pageNumber}
          </p>
        </div>

        <section className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4">
          <h3 className="font-semibold">Why Citrace picked this item</h3>
          <p className="mt-2 text-sm leading-6 text-slate-800">
            {ruleExplanations[selectedSignal.ruleType]}
          </p>
          <p className="mt-3 text-xs leading-5 text-slate-700">
            This is an automated check, not proof that anything improper happened.
          </p>
        </section>

        {relatedLines.length > 0 && (
          <section className="mt-6">
            <h3 className="font-semibold">Other budget lines compared</h3>
            <ul className="mt-2 space-y-2">
              {relatedLines.map((line) => (
                <li className="rounded-lg border border-slate-200 p-3 text-sm" key={line.id}>
                  <p className="font-medium">{line.description}</p>
                  <p className="mt-1 text-slate-700">
                    {line.ministry} · {formatNgn(line.amountNgn)} · page {line.anchor.pageNumber}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6 rounded-xl border border-slate-200 p-4">
          <h3 className="font-semibold">Source information</h3>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            This item is listed on page {selectedSignal.primaryLine.anchor.pageNumber} of the
            budget. Citrace has not yet made a highlighted evidence PDF for automated checks.
          </p>
          {sourceUrl && (
            <a
              className="mt-3 inline-flex min-h-10 items-center font-semibold text-teal-900 underline underline-offset-4"
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open the budget source page
            </a>
          )}
        </section>

        <details className="mt-5 rounded-xl border border-slate-200 p-4">
          <summary className="cursor-pointer font-semibold">Show technical check details</summary>
          <dl className="mt-3 divide-y divide-slate-100">
            <div className="py-2 text-sm">
              <dt className="text-slate-600">Check used</dt>
              <dd className="mt-1 font-medium">{ruleLabels[selectedSignal.ruleType]}</dd>
            </div>
            {Object.entries(selectedSignal.metrics).map(([key, value]) => (
              <div className="py-2 text-sm" key={key}>
                <dt className="text-slate-600">{formatMetricLabel(key)}</dt>
                <dd className="mt-1 font-medium">{formatMetricValue(value)}</dd>
              </div>
            ))}
            <div className="py-2 text-sm">
              <dt className="text-slate-600">Source coordinates</dt>
              <dd className="mt-1 wrap-break-words font-mono text-xs">
                {selectedSignal.primaryLine.anchor.bbox.join(", ")}
              </dd>
            </div>
          </dl>
        </details>
      </article>
    ) : (
      <p className="p-8 text-slate-700">No items match these choices.</p>
    )}
  </section>
);

export default SignalReview;
