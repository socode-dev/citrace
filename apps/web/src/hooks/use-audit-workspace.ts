import { useEffect, useMemo, useState } from "react";
import type { AnomalySignal, BudgetLineItem } from "@citrace/contracts";
import {
  candidateEvidencePdfUrl,
  loadCatalog,
  loadOyoBudgetLines,
  loadOyoExtractionReviews,
  type CatalogItem,
} from "../lib/dataset-catalog";
import { getSignals } from "../lib/audit-format";
import type { ExtractionReviewEntry } from "../lib/extraction-review";

export type WorkspaceTab = "signals" | "extraction-review";
export type RuleFilter = "all" | AnomalySignal["ruleType"];
export type AppScreen = "catalog" | "workspace";

export const useAuditWorkspace = () => {
  const [screen, setScreen] = useState<AppScreen>("catalog");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingDatasetId, setLoadingDatasetId] = useState<string | null>(null);
  const [datasetError, setDatasetError] = useState("");
  const [activeDataset, setActiveDataset] = useState<CatalogItem | null>(null);

  const [lines, setLines] = useState<BudgetLineItem[]>([]);
  const [reviews, setReviews] = useState<ExtractionReviewEntry[]>([]);
  const [signals, setSignals] = useState<AnomalySignal[]>([]);
  const [loadedDatasetId, setLoadedDatasetId] = useState<string | null>(null);

  const [tab, setTab] = useState<WorkspaceTab>("signals");
  const [ruleFilter, setRuleFilter] = useState<RuleFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedSignalId, setSelectedSignalId] = useState("");
  const [selectedReviewId, setSelectedReviewId] = useState("");

  useEffect(() => {
    let active = true;

    void loadCatalog()
      .then((items) => {
        if (active) setCatalog(items);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCatalogError(
          error instanceof Error ? error.message : "The budget list could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const openDataset = async (item: CatalogItem): Promise<void> => {
    if (item.status !== "indexed") return;

    setDatasetError("");
    setActiveDataset(item);

    if (loadedDatasetId === item.id) {
      setScreen("workspace");
      return;
    }

    setLoadingDatasetId(item.id);

    try {
      // This prototype loads the indexed Oyo data from the workspace bundle.
      // It does not fetch or parse queued budgets.
      const [loadedLines, loadedReviews] = await Promise.all([
        loadOyoBudgetLines(),
        loadOyoExtractionReviews(),
      ]);

      const detectedSignals = getSignals(loadedLines);

      setLines(loadedLines);
      setReviews(loadedReviews);
      setSignals(detectedSignals);
      setLoadedDatasetId(item.id);
      setSelectedSignalId(detectedSignals[0]?.id ?? "");
      setSelectedReviewId(loadedReviews[0]?.reviewId ?? "");
      setTab("signals");
      setScreen("workspace");
    } catch (error) {
      setActiveDataset(null);
      setDatasetError(error instanceof Error ? error.message : "This budget could not be loaded.");
    } finally {
      setLoadingDatasetId(null);
    }
  };

  const backToCatalog = (): void => {
    setScreen("catalog");
    setDatasetError("");
  };

  const visibleSignals = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("en");

    return signals.filter((signal) => {
      const matchesRule = ruleFilter === "all" || signal.ruleType === ruleFilter;

      const searchableText = [
        signal.title,
        signal.primaryLine.ministry,
        signal.primaryLine.subHead,
        signal.primaryLine.description,
      ]
        .join(" ")
        .toLocaleLowerCase("en");

      return matchesRule && (!query || searchableText.includes(query));
    });
  }, [signals, ruleFilter, search]);

  const selectedSignal = useMemo(
    () =>
      visibleSignals.find((signal) => signal.id === selectedSignalId) ?? visibleSignals[0] ?? null,
    [visibleSignals, selectedSignalId],
  );

  const selectedReview = useMemo(
    () => reviews.find((review) => review.reviewId === selectedReviewId) ?? reviews[0] ?? null,
    [reviews, selectedReviewId],
  );

  const relatedLines = useMemo(() => {
    if (!selectedSignal) return [];

    const relatedIds = new Set(selectedSignal.relatedLineIds);
    return lines.filter((line) => relatedIds.has(line.id));
  }, [lines, selectedSignal]);

  return {
    screen,
    catalog,
    catalogError,
    loadingCatalog,
    loadingDatasetId,
    datasetError,
    activeDataset,
    lines,
    reviews,
    signals,
    visibleSignals,
    selectedSignal,
    selectedReview,
    relatedLines,
    tab,
    setTab,
    ruleFilter,
    setRuleFilter,
    search,
    setSearch,
    selectSignal: setSelectedSignalId,
    selectReview: setSelectedReviewId,
    openDataset,
    backToCatalog,
    candidateEvidencePdfUrl,
  };
};
