import type { CandidateAmountEvidence } from "../lib/extraction-review";
import { useCommunityReview } from "../hooks/use-community-review";
import type { CommunityDecision } from "../lib/community-reviews";

interface CandidateCommunityReviewProps {
  candidate: CandidateAmountEvidence;
  datasetVersion: string | null;
}

const decisionOptions: Array<{
  value: CommunityDecision;
  label: string;
}> = [
  { value: "confirmed", label: "Looks right" },
  { value: "incorrect", label: "Looks wrong" },
  { value: "uncertain", label: "I can’t tell" },
];

const CandidateCommunityReview = ({ candidate, datasetVersion }: CandidateCommunityReviewProps) => {
  const feedback = useCommunityReview(candidate.candidateId, datasetVersion);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <h3 className="text-lg font-semibold">Share your view</h3>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        Does the highlighted source page support this possible amount? Your response is anonymous
        community feedback. It does not verify the budget item.
      </p>

      {!feedback.isConfigured && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          Community feedback is unavailable because Supabase is not configured for this deployment.
        </p>
      )}

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void feedback.submit();
        }}
      >
        <fieldset disabled={!feedback.isConfigured || feedback.submitting}>
          <legend className="text-sm font-semibold text-slate-900">Choose one response</legend>

          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {decisionOptions.map((option) => (
              <label
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  feedback.decision === option.value
                    ? "border-teal-700 bg-teal-50"
                    : "border-slate-300 bg-white"
                }`}
                key={option.value}
              >
                <input
                  checked={feedback.decision === option.value}
                  name={`decision-${candidate.candidateId}`}
                  type="radio"
                  value={option.value}
                  onChange={() => feedback.setDecision(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-semibold text-slate-900">Add a note (optional)</span>
            <textarea
              className="mt-2 min-h-24 w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 disabled:bg-slate-100"
              maxLength={500}
              value={feedback.note}
              onChange={(event) => feedback.setNote(event.target.value)}
              placeholder="What did you notice on the source page?"
            />
          </label>

          <p className="mt-1 text-xs text-slate-600">
            Do not include names, contact details, or other personal information.{" "}
            {feedback.note.length}/500 characters.
          </p>

          <button
            className="mt-4 min-h-11 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            type="submit"
            disabled={!feedback.isConfigured || feedback.submitting || feedback.decision === null}
          >
            {feedback.submitting ? "Submitting…" : "Submit feedback"}
          </button>
        </fieldset>
      </form>

      {feedback.saved && (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" role="status">
          Your feedback was saved.
        </p>
      )}

      {feedback.submitError && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900" role="alert">
          {feedback.submitError}
        </p>
      )}

      {feedback.loadError && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950" role="status">
          Feedback totals could not be loaded. You can still submit a response.
        </p>
      )}

      <section className="mt-6 border-t border-slate-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold">Community responses</h4>
          <span className="text-xs text-slate-600">Anonymous and unverified</span>
        </div>

        <p className="mt-2 text-sm text-slate-700" aria-live="polite">
          Looks right: {feedback.counts.confirmed} · Looks wrong: {feedback.counts.incorrect} ·
          Can’t tell: {feedback.counts.uncertain}
        </p>

        {feedback.loading && (
          <p className="mt-3 text-sm text-slate-600" role="status">
            Loading community responses…
          </p>
        )}

        {!feedback.loading && feedback.reviews.length > 0 && (
          <ul className="mt-3 space-y-3">
            {feedback.reviews.map((review) => (
              <li className="rounded-lg bg-slate-50 p-3" key={review.id}>
                <p className="text-sm font-semibold">
                  {decisionOptions.find((option) => option.value === review.decision)?.label ??
                    "Community response"}
                </p>
                {review.note && (
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {review.note}
                  </p>
                )}
                <time className="mt-2 block text-xs text-slate-500" dateTime={review.created_at}>
                  {new Date(review.created_at).toLocaleString("en-NG")}
                </time>
              </li>
            ))}
          </ul>
        )}

        {!feedback.loading && !feedback.loadError && feedback.reviews.length === 0 && (
          <p className="mt-3 text-sm text-slate-600">
            No one has responded to this possible amount yet.
          </p>
        )}
      </section>
    </section>
  );
};

export default CandidateCommunityReview;
