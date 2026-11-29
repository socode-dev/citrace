import { useCallback, useEffect, useMemo, useState } from "react";
import {
  listCommunityReviews,
  submitCommunityReview,
  type CommunityDecision,
  type CommunityReview,
} from "../lib/community-reviews";
import { isSupabaseConfigured } from "../lib/supabase";

const DATASET_ID = "oyo-2026" as const;

export const useCommunityReview = (candidateId: string, datasetVersion: string | null) => {
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [decision, setDecision] = useState<CommunityDecision | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const loadReviews = useCallback(async () => {
    if (!datasetVersion || !candidateId || !isSupabaseConfigured) {
      setReviews([]);
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const result = await listCommunityReviews({
        datasetId: DATASET_ID,
        datasetVersion,
        candidateId,
      });
      setReviews(result);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Community feedback could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [candidateId, datasetVersion]);

  useEffect(() => {
    setDecision(null);
    setNote("");
    setSaved(false);
    setSubmitError("");
    void loadReviews();
  }, [loadReviews]);

  const submit = async (): Promise<void> => {
    if (!isSupabaseConfigured) {
      setSubmitError("Community feedback is not available right now.");
      return;
    }

    if (!datasetVersion || !candidateId) {
      setSubmitError("This possible amount is missing its review details.");
      return;
    }

    if (!decision) {
      setSubmitError("Choose one response before submitting.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setSaved(false);

    try {
      await submitCommunityReview({
        target: {
          datasetId: DATASET_ID,
          datasetVersion,
          candidateId,
        },
        decision,
        note,
      });

      // The insert succeeded. Show saved only after Supabase confirms it.
      setSaved(true);
      setNote("");
      setDecision(null);

      // Refresh the list separately. A refresh failure does not undo the
      // successful insert.
      await loadReviews();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Your feedback could not be submitted. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(
    () => ({
      confirmed: reviews.filter((review) => review.decision === "confirmed").length,
      incorrect: reviews.filter((review) => review.decision === "incorrect").length,
      uncertain: reviews.filter((review) => review.decision === "uncertain").length,
    }),
    [reviews],
  );

  return {
    reviews,
    counts,
    decision,
    setDecision,
    note,
    setNote,
    loading,
    submitting,
    saved,
    loadError,
    submitError,
    isConfigured: isSupabaseConfigured,
    submit,
  };
};
