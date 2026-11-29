import type { AnomalySignal, BudgetLineItem } from "@citrace/contracts";
import type { RuleFilter, WorkspaceTab } from "../hooks/use-audit-workspace";
import type { ExtractionReviewEntry } from "../lib/extraction-review";
import ExtractionReview from "./ExtractionReview";
import SignalReview from "./SignalReview";
import StatCard from "./StatCard";
import WorkspaceTabs from "./WorkspaceTabs";

interface AuditWorkspaceProps {
  lineCount: number;
  signals: AnomalySignal[];
  reviews: ExtractionReviewEntry[];
  selectedSignal: AnomalySignal | null;
  selectedReview: ExtractionReviewEntry | null;
  relatedLines: BudgetLineItem[];
  tab: WorkspaceTab;
  ruleFilter: RuleFilter;
  search: string;
  sourceUrl: string | null;
  candidateEvidencePdfUrl: string;
  onTabChange: (tab: WorkspaceTab) => void;
  onRuleFilterChange: (filter: RuleFilter) => void;
  onSearchChange: (value: string) => void;
  onSelectSignal: (id: string) => void;
  onSelectReview: (id: string) => void;
  datasetVersion: string | null;
}

const AuditWorkspace = (props: AuditWorkspaceProps) => (
  <>
    <section className="mb-6 grid gap-3 sm:grid-cols-3">
      <StatCard label="Items in this budget" value={props.lineCount.toLocaleString("en-NG")} />
      <StatCard label="Items to check" value={props.signals.length.toLocaleString("en-NG")} />
      <StatCard label="Reading problems" value={props.reviews.length.toLocaleString("en-NG")} />
    </section>

    <WorkspaceTabs
      activeTab={props.tab}
      signalCount={props.signals.length}
      reviewCount={props.reviews.length}
      onChange={props.onTabChange}
    />

    {props.tab === "signals" ? (
      <SignalReview
        signals={props.signals}
        selectedSignal={props.selectedSignal}
        relatedLines={props.relatedLines}
        ruleFilter={props.ruleFilter}
        search={props.search}
        sourceUrl={props.sourceUrl}
        onRuleFilterChange={props.onRuleFilterChange}
        onSearchChange={props.onSearchChange}
        onSelectSignal={props.onSelectSignal}
      />
    ) : (
      <ExtractionReview
        reviews={props.reviews}
        selectedReview={props.selectedReview}
        pdfUrl={props.candidateEvidencePdfUrl}
        datasetVersion={props.datasetVersion}
        onSelectReview={props.onSelectReview}
      />
    )}

    <p className="mt-5 text-sm leading-6 text-slate-600">
      “Items to check” are selected by automatic comparisons. “Reading problems” are places where
      the extracted figures or descriptions need a person to check them against the source. Neither
      is proof of wrongdoing.
    </p>
  </>
);

export default AuditWorkspace;
