from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path
from statistics import median
from typing import Any

import pymupdf

from .models import BudgetLineItem, EvidenceAnchor


# Coordinates are points on this PDF's landscape pages (792 x 612 pt).
PROJECT_CODE_X_MAX = 120.0
DESCRIPTION_X = (118.0, 241.0)
ECONOMIC_X = (241.0, 319.0)
FUNCTION_X = (319.0, 397.0)
APPROVED_2026_X = (625.0, 663.0)
AMOUNT_ROW_MAX_DISTANCE = 3.0
AMOUNT_SELECTION_MARGIN = 2.0
DESCRIPTION_BOUNDARY_BIAS = 0.25

# 12-digit codes mark organizations; 14-digit codes mark budget lines.
CODE_RE = re.compile(r"^\d{12,14}$")
PROJECT_CODE_LENGTH = 14
MONEY_RE = re.compile(r"^(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}$")


@dataclass(frozen=True)
class Word:
    x0: float
    y0: float
    x1: float
    y1: float
    text: str


@dataclass(frozen=True)
class CodeMarker:
    code: str
    y0: float


def _stable_id(prefix: str, identity: dict[str, Any]) -> str:
    canonical = json.dumps(identity, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:24]
    return f"{prefix}_{digest}"


def _words(page: pymupdf.Page) -> list[Word]:
    return [
        Word(float(w[0]), float(w[1]), float(w[2]), float(w[3]), str(w[4]))
        for w in page.get_text("words")
    ]


def _column_lines(
    words: list[Word],
    x_range: tuple[float, float],
) -> list[tuple[float, list[Word]]]:
    x_min, x_max = x_range
    selected = sorted(
        (word for word in words if x_min <= word.x0 < x_max),
        key=lambda word: (word.y0, word.x0),
    )
    lines: list[list[Word]] = []

    for word in selected:
        if not lines or abs(lines[-1][0].y0 - word.y0) > 2.5:
            lines.append([word])
        else:
            lines[-1].append(word)

    return [
        (min(word.y0 for word in line), sorted(line, key=lambda word: word.x0))
        for line in lines
    ]


def _column_text(words: list[Word], x_range: tuple[float, float]) -> str:
    lines = _column_lines(words, x_range)
    return " ".join(
        " ".join(word.text for word in line)
        for _, line in lines
    ).strip()


def _clean_classification(text: str) -> str:
    return re.sub(r"^\s*\d{5,14}\s*-\s*", "", text).strip()


def _code_markers(words: list[Word]) -> list[CodeMarker]:
    markers = [
        CodeMarker(word.text, word.y0)
        for word in words
        if word.x0 < PROJECT_CODE_X_MAX and CODE_RE.fullmatch(word.text)
    ]
    markers.sort(key=lambda marker: marker.y0)
    return markers


def _money_words(
    words: list[Word],
    y_start: float,
    y_end: float,
) -> list[tuple[float, float, float, float, float]]:
    x_min, x_max = APPROVED_2026_X
    matches = []

    for word in words:
        if not (x_min <= word.x0 < x_max and y_start <= word.y0 < y_end):
            continue

        token = word.text.replace("₦", "").strip()
        if MONEY_RE.fullmatch(token):
            amount = float(token.replace(",", ""))
            matches.append((word.x0, word.y0, word.x1, word.y1, amount))

    return matches


def extract_budget(
    pdf_path: Path,
    *,
    document_id: str = "oyo-2026",
) -> tuple[list[BudgetLineItem], list[dict[str, Any]]]:
    doc = pymupdf.open(pdf_path)
    records: list[BudgetLineItem] = []
    review: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    try:
        for page_index, page in enumerate(doc):
            page_number = page_index + 1
            page_text = page.get_text()
            if (
                "Sector, Objective and Programme" in page_text
                and "Total Capital Health Sector Expenditure" in page_text
            ):
                review.append({
                    "reviewId": _stable_id("review", {
                        "documentId": document_id,
                        "pageNumber": page_number,
                        "reason": "unsupported_page_layout",
                    }),
                    "pageNumber": page_number,
                    "reason": "unsupported_page_layout",
                    "detectedLayout": "health_sector_summary",
                })
                continue

            words = _words(page)
            # This PDF's text map misdecodes a visible em dash in one description.
            words = [
                Word(word.x0, word.y0, word.x1, word.y1, word.text.replace("â€”", "—"))
                for word in words
            ]
            markers = _code_markers(words)
            project_markers = [
                (marker_index, marker)
                for marker_index, marker in enumerate(markers)
                if len(marker.code) == PROJECT_CODE_LENGTH
            ]
            if not project_markers:
                continue

            row_data = [
                {"markerIndex": marker_index, "project": project}
                for marker_index, project in project_markers
            ]

            for row_index, row in enumerate(row_data):
                project: CodeMarker = row["project"]
                previous_y = (
                    markers[row["markerIndex"] - 1].y0
                    if row["markerIndex"] > 0
                    else 0.0
                )
                next_marker_index = row["markerIndex"] + 1
                next_y = (
                    markers[next_marker_index].y0
                    if next_marker_index < len(markers)
                    else float(page.rect.height)
                )
                code_band_start = (previous_y + project.y0) / 2.0
                code_band_end = (project.y0 + next_y) / 2.0
                if row_index == 0:
                    code_band_start = max(code_band_start, project.y0 - 8.0)
                description_band_start = code_band_start + DESCRIPTION_BOUNDARY_BIAS
                description_band_end = code_band_end + DESCRIPTION_BOUNDARY_BIAS
                code_band_words = [
                    word for word in words
                    if code_band_start <= word.y0 < code_band_end
                ]
                description_words = [
                    word for word in words
                    if description_band_start <= word.y0 < description_band_end
                    if DESCRIPTION_X[0] <= word.x0 < DESCRIPTION_X[1]
                ]
                description = _column_text(description_words, DESCRIPTION_X)
                economic = _clean_classification(
                    _column_text(code_band_words, ECONOMIC_X)
                )
                function = _clean_classification(
                    _column_text(code_band_words, FUNCTION_X)
                )
                amounts = _money_words(words, code_band_start, code_band_end)

                base_review = {
                    "reviewId": _stable_id("review", {
                        "documentId": document_id,
                        "pageNumber": page_number,
                        "projectCode": project.code,
                        "projectCodeY0Pt": round(project.y0, 2),
                    }),
                    "pageNumber": page_number,
                    "projectCode": project.code,
                    "projectCodeY0Pt": round(project.y0, 2),
                    "description": description,
                    "economicClassification": economic,
                    "functionClassification": function,
                    "candidate2026AmountsNgn": [amount[4] for amount in amounts],
                }

                if not description:
                    review.append({
                        **base_review,
                        "reason": "description_not_found_in_code_band",
                    })
                    continue

                if "\ufffd" in description:
                    review.append({
                        **base_review,
                        "reason": "unreadable_description_character",
                    })
                    continue

                if not amounts:
                    review.append({
                        **base_review,
                        "reason": "no_2026_amount_in_line_band",
                    })
                    continue

                description_baseline = median(
                    {word.y0 for word in description_words}
                )
                ranked_amounts = sorted(
                    amounts,
                    key=lambda amount: abs(amount[1] - description_baseline),
                )
                amount_entry = ranked_amounts[0]
                nearest_distance = abs(amount_entry[1] - description_baseline)
                next_distance = (
                    abs(ranked_amounts[1][1] - description_baseline)
                    if len(ranked_amounts) > 1
                    else float("inf")
                )
                if (
                    nearest_distance > AMOUNT_ROW_MAX_DISTANCE
                    or (
                        len(ranked_amounts) > 1
                        and next_distance - nearest_distance <= AMOUNT_SELECTION_MARGIN
                    )
                ):
                    reason = (
                        "ambiguous_2026_amount_candidates"
                        if len(ranked_amounts) > 1
                        else "amount_not_aligned_to_description"
                    )
                    candidate_evidence = [
                        {
                            "candidateId": _stable_id("candidate", {
                                "documentId": document_id,
                                "pageNumber": page_number,
                                "projectCode": project.code,
                                "amountNgn": amount[4],
                                "bbox": [round(value, 3) for value in amount[:4]],
                            }),
                            "amountNgn": amount[4],
                            "bbox": [amount[0], amount[1], amount[2], amount[3]],
                            "distanceFromDescriptionBaselinePt": round(
                                abs(amount[1] - description_baseline), 2
                            ),
                        }
                        for amount in ranked_amounts
                    ]
                    review.append({
                        **base_review,
                        "reason": reason,
                        "descriptionBaselineY0Pt": round(description_baseline, 2),
                        "candidate2026AmountEvidence": candidate_evidence,
                    })
                    continue

                if not description_words:
                    review.append({
                        **base_review,
                        "reason": "description_bbox_missing",
                    })
                    continue

                bbox = (
                    min(min(word.x0 for word in description_words), amount_entry[0]),
                    min(min(word.y0 for word in description_words), amount_entry[1]),
                    max(max(word.x1 for word in description_words), amount_entry[2]),
                    max(max(word.y1 for word in description_words), amount_entry[3]),
                )

                line_id = f"oyo-2026-p{page_number}-{project.code}"
                if line_id in seen_ids:
                    review.append({
                        **base_review,
                        "reason": "duplicate_project_code_on_page",
                    })
                    line_id = f"{line_id}-{row_index + 1}"
                seen_ids.add(line_id)

                records.append(
                    BudgetLineItem(
                        id=line_id,
                        ministry=function or "Unclassified function",
                        sub_head=economic or "Unclassified economic code",
                        description=description,
                        amount_ngn=amount_entry[4],
                        anchor=EvidenceAnchor(
                            document_id=document_id,
                            page_number=page_number,
                            bbox=bbox,
                            crop_path=f"oyo-2026/evidence/{line_id}.webp",
                        ),
                    )
                )
    finally:
        doc.close()

    return records, review


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract Oyo budget lines and 2026 approved allocations."
    )
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--review-output", type=Path, required=True)
    parser.add_argument("--document-id", default="oyo-2026")
    args = parser.parse_args()

    lines, review = extract_budget(args.input, document_id=args.document_id)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.review_output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(
            [line.model_dump(by_alias=True) for line in lines],
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    args.review_output.write_text(
        json.dumps(review, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"Extracted {len(lines)} line items to {args.output}")
    print(f"Wrote {len(review)} review entries to {args.review_output}")


if __name__ == "__main__":
    main()

