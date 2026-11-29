import type { WorkspaceTab } from "../hooks/use-audit-workspace";

interface WorkspaceTabsProps {
  activeTab: WorkspaceTab;
  signalCount: number;
  reviewCount: number;
  onChange: (tab: WorkspaceTab) => void;
}

const WorkspaceTabs = ({ activeTab, signalCount, reviewCount, onChange }: WorkspaceTabsProps) => {
  const buttonClass = (active: boolean) =>
    `min-h-11 rounded-lg px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 ${
      active
        ? "bg-teal-800 text-white"
        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
    }`;

  return (
    <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Budget review sections">
      <button
        className={buttonClass(activeTab === "signals")}
        type="button"
        role="tab"
        aria-selected={activeTab === "signals"}
        onClick={() => onChange("signals")}
      >
        Items to check ({signalCount})
      </button>

      <button
        className={buttonClass(activeTab === "extraction-review")}
        type="button"
        role="tab"
        aria-selected={activeTab === "extraction-review"}
        onClick={() => onChange("extraction-review")}
      >
        Reading problems ({reviewCount})
      </button>
    </div>
  );
};

export default WorkspaceTabs;
