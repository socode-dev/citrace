import { useEffect, useState } from "react";
import type { CandidateAmountEvidence } from "../lib/extraction-review";

export const useCandidateEvidence = (reviewId: string, candidates: CandidateAmountEvidence[]) => {
  const [pdfIsOpen, setPdfIsOpen] = useState(false);
  const [pdfPageNumber, setPdfPageNumber] = useState<number | null>(
    candidates[0]?.evidencePdfPageNumber ?? null,
  );

  useEffect(() => {
    setPdfIsOpen(false);
    setPdfPageNumber(candidates[0]?.evidencePdfPageNumber ?? null);
  }, [reviewId, candidates]);

  const openPdf = (pageNumber: number): void => {
    setPdfPageNumber(pageNumber);
    setPdfIsOpen(true);
  };

  const closePdf = (): void => {
    setPdfIsOpen(false);
  };

  const selectPdfPage = (pageNumber: number): void => {
    setPdfPageNumber(pageNumber);
  };

  return {
    pdfIsOpen,
    pdfPageNumber,
    openPdf,
    closePdf,
    selectPdfPage,
  };
};
