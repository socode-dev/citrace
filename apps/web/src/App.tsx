import AppHeader from "./components/AppHeader";
import AuditWorkspace from "./components/AuditWorkspace";
import BudgetCatalog from "./components/BudgetCatalog";
import SelectedBudgetHeader from "./components/SelectedBudgetHeader";
import { useAuditWorkspace } from "./hooks/use-audit-workspace";

const App = () => {
  const workspace = useAuditWorkspace();

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      <AppHeader />

      {workspace.screen === "catalog" && (
        <BudgetCatalog
          items={workspace.catalog}
          loading={workspace.loadingCatalog}
          loadingDatasetId={workspace.loadingDatasetId}
          error={workspace.catalogError || workspace.datasetError}
          onSelect={(item) => void workspace.openDataset(item)}
        />
      )}

      {workspace.screen === "workspace" && workspace.activeDataset && (
        <main className="mx-auto max-w-screen-2xl px-4 py-8 sm:px-6 lg:px-8">
          <SelectedBudgetHeader budget={workspace.activeDataset} onBack={workspace.backToCatalog} />

          <AuditWorkspace
            lineCount={workspace.lines.length}
            signals={workspace.visibleSignals}
            reviews={workspace.reviews}
            selectedSignal={workspace.selectedSignal}
            selectedReview={workspace.selectedReview}
            relatedLines={workspace.relatedLines}
            tab={workspace.tab}
            ruleFilter={workspace.ruleFilter}
            search={workspace.search}
            sourceUrl={workspace.activeDataset.sourceUrl}
            candidateEvidencePdfUrl={workspace.candidateEvidencePdfUrl}
            onTabChange={workspace.setTab}
            onRuleFilterChange={workspace.setRuleFilter}
            onSearchChange={workspace.setSearch}
            onSelectSignal={workspace.selectSignal}
            onSelectReview={workspace.selectReview}
            datasetVersion={workspace.activeDataset.manifest?.datasetVersion ?? null}
          />
        </main>
      )}

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span>Citrace · Open civic evidence</span>
          <span>Prototype dataset: Oyo State FY 2026</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
