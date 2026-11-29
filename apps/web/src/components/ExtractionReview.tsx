import CandidateCommunityReview from "./CandidateCommunityReview";
import type { ExtractionReviewEntry } from "../lib/extraction-review";
import { useCandidateEvidence } from "../hooks/use-candidate-evidence";
import { formatNgn } from "../lib/audit-format";

interface ExtractionReviewProps {
  reviews: ExtractionReviewEntry[];
  selectedReview: ExtractionReviewEntry | null;
  pdfUrl: string;
  datasetVersion: string | null;
  onSelectReview: (id: string) => void;
}

const reviewReason = (reason: string): string => {
  switch (reason) {
    case "amount_not_aligned_to_description":
      return "A figure was near this description, but its position did not clearly show that it belonged to this item.";
    case "duplicate_project_code_on_page":
      return "This budget reference appears more than once on the page.";
    case "unsupported_page_layout":
      return "This page uses a layout Citrace cannot read reliably yet.";
    default:
      return "Citrace could not confidently read this part of the budget.";
  }
};

const ExtractionReview = ({
  reviews,
  selectedReview,
  pdfUrl,
  datasetVersion,
  onSelectReview,
}: ExtractionReviewProps) => {
  const candidates = selectedReview?.candidate2026AmountEvidence ?? [];

  const evidence = useCandidateEvidence(selectedReview?.reviewId ?? "", candidates);

  const selectedCandidate =
    candidates.find((candidate) => candidate.evidencePdfPageNumber === evidence.pdfPageNumber) ??
    candidates[0] ??
    null;

  return (
    <section className="relative grid min-h-128 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[minmax(18rem,36.36%)_minmax(0,1fr)]">
      <div className="overflow-y-auto overscroll-contain border-b border-slate-200 p-2 lg:absolute lg:inset-y-0 lg:left-0 lg:w-[36.36%] lg:border-b-0 lg:border-r">
        {reviews.map((review) => {
          const description =
            review.description || review.detectedLayout || "Budget page needs review";

          return (
            <button
              className={`mb-2 block w-full rounded-xl border p-3 text-left ${
                selectedReview?.reviewId === review.reviewId
                  ? "border-teal-700 bg-teal-50"
                  : "border-transparent hover:border-slate-200 hover:bg-slate-50"
              }`}
              key={review.reviewId}
              type="button"
              aria-pressed={selectedReview?.reviewId === review.reviewId}
              onClick={() => onSelectReview(review.reviewId)}
            >
              <span className="block font-semibold leading-5">{description}</span>
              <span className="mt-2 block text-xs text-slate-600">
                Budget page {review.pageNumber}
                {review.projectCode ? ` · reference ${review.projectCode}` : ""}
              </span>
              <span className="mt-1 block text-sm text-amber-800">
                {review.candidate2026AmountEvidence?.length
                  ? `${review.candidate2026AmountEvidence.length} possible amount(s) to check`
                  : "No possible amount was identified"}
              </span>
            </button>
          );
        })}
      </div>

      {selectedReview ? (
        <article className="min-w-0 p-5 sm:p-7 lg:col-start-2">
          <p className="text-sm font-semibold text-amber-800">
            Reading problem · amount not confirmed
          </p>

          <h2 className="mt-2 text-xl font-semibold leading-7 sm:text-2xl">
            {selectedReview.description ||
              selectedReview.detectedLayout ||
              "This part of the budget needs review"}
          </h2>

          {selectedReview.projectCode && (
            <p className="mt-2 text-sm text-slate-600">
              Budget reference: {selectedReview.projectCode}
            </p>
          )}

          <section className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="font-semibold">Why this needs checking</h3>
            <p className="mt-2 text-sm leading-6 text-slate-800">
              {reviewReason(selectedReview.reason)}
            </p>
            <p className="mt-2 text-sm text-slate-700">
              Source budget page: {selectedReview.pageNumber}
            </p>
          </section>

          {candidates.length > 0 ? (
            <section className="mt-6">
              <h3 className="font-semibold">Possible amounts</h3>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                These figures were found near the description. Check the source before treating one
                as the amount for this budget item.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {candidates.map((candidate) => (
                  <button
                    className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
                    key={candidate.candidateId}
                    type="button"
                    onClick={() => evidence.selectPdfPage(candidate.evidencePdfPageNumber)}
                  >
                    {formatNgn(candidate.amountNgn)} · evidence page{" "}
                    {candidate.evidencePdfPageNumber}
                  </button>
                ))}
              </div>

              {evidence.pdfIsOpen && evidence.pdfPageNumber !== null ? (
                <div className="mt-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-700">
                      Zoomable source evidence · PDF page {evidence.pdfPageNumber}
                    </p>
                    <button
                      className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                      type="button"
                      onClick={evidence.closePdf}
                    >
                      Close evidence
                    </button>
                  </div>
                  <iframe
                    className="h-[70vh] min-h-112 w-full rounded-xl border border-slate-300 bg-slate-100"
                    title="Zoomable source evidence for the selected possible amount"
                    src={`${pdfUrl}#page=${evidence.pdfPageNumber}`}
                    key={evidence.pdfPageNumber}
                  />
                </div>
              ) : (
                <button
                  className="mt-4 min-h-11 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
                  type="button"
                  onClick={() => {
                    const firstCandidate = candidates[0];
                    if (firstCandidate) {
                      evidence.openPdf(firstCandidate.evidencePdfPageNumber);
                    }
                  }}
                >
                  View highlighted source page
                </button>
              )}
            </section>
          ) : (
            <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              Citrace has marked this page for a closer look, but it did not find a possible amount
              with a matching evidence page.
            </p>
          )}

          {selectedCandidate && (
            <CandidateCommunityReview
              key={selectedCandidate.candidateId}
              candidate={selectedCandidate}
              datasetVersion={datasetVersion}
            />
          )}
        </article>
      ) : (
        <p className="p-8 text-slate-700">There are no reading problems in this budget.</p>
      )}
    </section>
  );
};

export default ExtractionReview;
