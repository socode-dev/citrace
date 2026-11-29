from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pymupdf


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _artifact(
    path: Path,
    *,
    relative_path: str,
    record_count: int | None = None,
) -> dict[str, Any]:
    result: dict[str, Any] = {
        "path": relative_path,
        "sha256": _sha256(path),
        "sizeBytes": path.stat().st_size,
    }
    if record_count is not None:
        result["recordCount"] = record_count
    return result


def build_manifest(
    source_pdf: Path,
    dataset_root: Path,
    *,
    source_url: str,
    source_published_at: str,
) -> dict[str, Any]:
    lines_path = dataset_root / "lines.json"
    review_path = dataset_root / "review.json"
    evidence_pdf_path = dataset_root / "review/candidate-evidence.pdf"
    lines: list[dict[str, Any]] = json.loads(lines_path.read_text(encoding="utf-8"))
    review: list[dict[str, Any]] = json.loads(review_path.read_text(encoding="utf-8"))

    line_ids = [line["id"] for line in lines]
    if len(line_ids) != len(set(line_ids)):
        raise ValueError("Dataset contains duplicate budget line IDs")

    candidate_ids = [
        candidate.get("candidateId")
        for entry in review
        for candidate in entry.get("candidate2026AmountEvidence", [])
    ]
    candidates = [
        candidate
        for entry in review
        for candidate in entry.get("candidate2026AmountEvidence", [])
    ]
    if any(not candidate_id for candidate_id in candidate_ids):
        raise ValueError("Review candidate is missing its stable candidateId")
    if len(candidate_ids) != len(set(candidate_ids)):
        raise ValueError("Dataset contains duplicate review candidate IDs")

    review_counts = Counter(entry.get("reason", "unspecified") for entry in review)
    candidate_count = len(candidate_ids)
    with pymupdf.open(source_pdf) as source_document:
        source_page_count = len(source_document)
        source_pdf_metadata = source_document.metadata
    with pymupdf.open(evidence_pdf_path) as evidence_document:
        evidence_page_count = len(evidence_document)
    if candidate_count != evidence_page_count:
        raise ValueError(
            f"Candidate evidence mismatch: {candidate_count} candidates but "
            f"{evidence_page_count} evidence pages"
        )
    evidence_page_numbers = [candidate.get("evidencePdfPageNumber") for candidate in candidates]
    if sorted(evidence_page_numbers) != list(range(1, evidence_page_count + 1)):
        raise ValueError("Candidate evidence pages must map one-to-one to the evidence PDF")
    if any(
        candidate.get("evidencePdfPath") != "oyo-2026/review/candidate-evidence.pdf"
        for candidate in candidates
    ):
        raise ValueError("A review candidate points to an unexpected evidence PDF path")

    crops = sorted((dataset_root / "evidence").glob("*.webp"))
    missing_crops = [
        line["anchor"]["cropPath"]
        for line in lines
        if not (dataset_root.parent / line["anchor"]["cropPath"]).is_file()
    ]
    if missing_crops:
        raise ValueError(f"Missing {len(missing_crops)} referenced line evidence crops")
    if len(crops) != len(lines):
        raise ValueError(
            f"Expected one line crop per extracted line, found {len(crops)} crops for {len(lines)} lines"
        )

    package_version = importlib.metadata.version("citrace-indexer")
    return {
        "manifestVersion": 1,
        "datasetId": "oyo-2026",
        "datasetVersion": f"sha256:{_sha256(source_pdf)}",
        "title": "Oyo State FY 2026 NCOA Approved Budget",
        "jurisdiction": "Oyo State, Nigeria",
        "fiscalYear": 2026,
        "status": "indexed",
        "source": {
            "title": "OYO STATE FY 2026 NCOA APPROVED BUDGET",
            "publisher": "Oyo State Ministry of Budget and Economic Planning",
            "sourceUrl": source_url,
            "sourcePublishedAt": source_published_at,
            "retrievedAt": None,
            "retrievalDateNote": "The original download date was not recorded; it is intentionally left unknown.",
            "filename": source_pdf.name,
            "sha256": _sha256(source_pdf),
            "sizeBytes": source_pdf.stat().st_size,
            "pdfMetadataCreatedAt": source_pdf_metadata.get("creationDate") or None,
            "pageCount": source_page_count,
        },
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "indexerVersion": package_version,
        "lineCount": len(lines),
        "reviewEntryCount": len(review),
        "candidateAmountCount": candidate_count,
        "anomalyCount": None,
        "reviewCountsByReason": dict(sorted(review_counts.items())),
        "evidence": {
            "lineCropCount": len(crops),
            "lineCropBytes": sum(path.stat().st_size for path in crops),
            "candidateEvidencePageCount": evidence_page_count,
        },
        "artifacts": {
            "lines": _artifact(
                lines_path, relative_path="lines.json", record_count=len(lines)
            ),
            "review": _artifact(
                review_path, relative_path="review.json", record_count=len(review)
            ),
            "candidateEvidencePdf": _artifact(
                evidence_pdf_path,
                relative_path="review/candidate-evidence.pdf",
                record_count=evidence_page_count,
            ),
        },
        "limitations": [
            "One health-sector summary page was recognized as an unsupported layout and excluded from line extraction.",
            "Twenty amount candidates were withheld from accepted line records because their vertical alignment with the extracted description did not meet the configured threshold.",
            "Two repeated project-code rows were retained with distinct line IDs and flagged for human review.",
            "The dataset has not been human-verified; extracted records remain machine-extracted.",
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Write provenance metadata for an indexed dataset.")
    parser.add_argument("--input", type=Path, required=True, help="Original source PDF")
    parser.add_argument("--dataset-root", type=Path, required=True)
    parser.add_argument("--source-url", required=True)
    parser.add_argument("--source-published-at", required=True)
    args = parser.parse_args()

    manifest = build_manifest(
        args.input,
        args.dataset_root,
        source_url=args.source_url,
        source_published_at=args.source_published_at,
    )
    output = args.dataset_root / "manifest.json"
    output.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {output}: {manifest['lineCount']} lines, "
        f"{manifest['reviewEntryCount']} review entries, "
        f"{manifest['candidateAmountCount']} evidence candidates"
    )


if __name__ == "__main__":
    main()
