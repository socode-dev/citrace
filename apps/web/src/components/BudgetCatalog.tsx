import type { CatalogItem } from "../lib/dataset-catalog";

interface BudgetCatalogProps {
  items: CatalogItem[];
  loading: boolean;
  loadingDatasetId: string | null;
  error: string;
  onSelect: (item: CatalogItem) => void;
}

const BudgetCatalog = ({
  items,
  loading,
  loadingDatasetId,
  error,
  onSelect,
}: BudgetCatalogProps) => (
  <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <section className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-teal-800">
        Citrace budget catalog
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        Choose a budget to review
      </h1>
      <p className="mt-4 text-lg leading-7 text-slate-700">
        Pick a budget to see its listed items, the checks Citrace runs, and links to the source
        pages.
      </p>
    </section>

    {loading && (
      <p
        className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-slate-700"
        role="status"
      >
        Loading available budgets…
      </p>
    )}

    {error && (
      <p className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900" role="alert">
        {error}
      </p>
    )}

    {!loading && !error && items.length === 0 && (
      <p className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
        There are no budgets in the catalog yet.
      </p>
    )}

    {!loading && !error && items.length > 0 && (
      <section className="mt-8" aria-label="Available budgets">
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const isIndexed = item.status === "indexed";
            const isLoading = loadingDatasetId === item.id;

            return (
              <li key={item.id}>
                <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${
                        isIndexed
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {isIndexed ? "Ready to review" : "Not available yet"}
                    </span>
                    <span className="text-sm font-medium text-slate-600">{item.fiscalYear}</span>
                  </div>

                  <p className="mt-5 text-sm font-medium text-teal-800">{item.jurisdiction}</p>
                  <h2 className="mt-1 text-xl font-semibold leading-7">{item.title}</h2>

                  <p className="mt-3 grow text-sm leading-6 text-slate-600">
                    {isIndexed
                      ? "This budget is indexed. You can review its extracted items and the checks run on them."
                      : "This is a planned catalog entry. Its budget file has not been indexed and cannot be reviewed yet."}
                  </p>

                  {isIndexed && (
                    <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Budget items
                        </dt>
                        <dd className="mt-1 font-semibold tabular-nums">
                          {item.lineCount?.toLocaleString("en-NG") ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Reading problems
                        </dt>
                        <dd className="mt-1 font-semibold tabular-nums">
                          {item.reviewEntryCount?.toLocaleString("en-NG") ?? "—"}
                        </dd>
                      </div>
                    </dl>
                  )}

                  <button
                    className="mt-5 min-h-11 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                    type="button"
                    disabled={!isIndexed || isLoading}
                    onClick={() => onSelect(item)}
                  >
                    {isLoading
                      ? "Loading and checking this budget…"
                      : isIndexed
                        ? "Review this budget"
                        : "Unavailable"}
                  </button>
                </article>
              </li>
            );
          })}
        </ul>
      </section>
    )}

    <p className="mt-8 max-w-3xl text-sm leading-6 text-slate-600">
      Citrace’s automated checks point to items that may deserve a closer look. They do not prove
      that money was misused or that anyone did something wrong.
    </p>
  </main>
);

export default BudgetCatalog;
