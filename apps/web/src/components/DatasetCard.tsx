import type { CatalogItem } from "../lib/dataset-catalog";

interface DatasetCardProps {
  item: CatalogItem;
  loading: boolean;
  error: string;
  onOpen: (item: CatalogItem) => void;
}

const DatasetCard = ({ item, loading, error, onOpen }: DatasetCardProps) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-medium text-teal-800">
          {item.jurisdiction} · {item.fiscalYear}
        </p>
        <h2 className="mt-1 text-xl font-semibold">{item.title}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {item.lineCount?.toLocaleString("en-NG") ?? "—"} extracted lines ·{" "}
          {item.reviewEntryCount ?? "—"} extraction-review entries
        </p>
      </div>

      <button
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
        type="button"
        disabled={loading}
        onClick={() => onOpen(item)}
      >
        {loading ? "Loading dataset…" : "Open audit workspace"}
      </button>
    </div>

    {error && (
      <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
        {error}
      </p>
    )}
  </section>
);

export default DatasetCard;
