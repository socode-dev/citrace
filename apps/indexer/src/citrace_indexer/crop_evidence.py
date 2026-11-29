from __future__ import annotations

import argparse
import json
import math
import re
from pathlib import Path
from textwrap import wrap
from typing import Any

import pymupdf
from PIL import Image, ImageDraw


PAGE_MARGIN_PT = 10.0
RENDER_SCALE = 1.5
MAX_WEBP_BYTES = 120_000
PROJECT_CODE_X_MAX = 120.0
PROJECT_CODE_RE = re.compile(r"^\d{14}$")
REVIEW_PDF_WIDTH = 1200.0
REVIEW_PDF_MARGIN = 44.0
REVIEW_PDF_SOURCE_WIDTH = REVIEW_PDF_WIDTH - (2 * REVIEW_PDF_MARGIN)


def _validated_bbox(
    page: pymupdf.Page,
    bbox: list[float] | tuple[float, float, float, float],
) -> pymupdf.Rect:
    if len(bbox) != 4:
        raise ValueError("Evidence bbox must contain four coordinates")

    x0, y0, x1, y1 = (float(value) for value in bbox)
    if not all(math.isfinite(value) for value in (x0, y0, x1, y1)):
        raise ValueError("Evidence bbox coordinates must be finite")
    if x0 >= x1 or y0 >= y1:
        raise ValueError("Evidence bbox must have positive width and height")

    page_rect = page.rect
    highlight = pymupdf.Rect(x0, y0, x1, y1) & page_rect
    if highlight.is_empty:
        raise ValueError("Evidence bbox does not intersect the cited page")
    return highlight


def _crop_box(
    page: pymupdf.Page,
    bbox: list[float] | tuple[float, float, float, float],
) -> pymupdf.Rect:
    highlight = _validated_bbox(page, bbox)
    page_rect = page.rect

    clip = pymupdf.Rect(
        max(page_rect.x0, highlight.x0 - PAGE_MARGIN_PT),
        max(page_rect.y0, highlight.y0 - PAGE_MARGIN_PT),
        min(page_rect.x1, highlight.x1 + PAGE_MARGIN_PT),
        min(page_rect.y1, highlight.y1 + PAGE_MARGIN_PT),
    )
    return clip


def _write_webp(image: Image.Image, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    for quality in (82, 72, 62, 52, 42, 32):
        image.save(output_path, "WEBP", quality=quality, method=6)
        if output_path.stat().st_size <= MAX_WEBP_BYTES:
            return

    # Keep evidence legible if a complex crop cannot meet the preferred size.
    image.thumbnail((1000, 700), Image.Resampling.LANCZOS)
    image.save(output_path, "WEBP", quality=30, method=6)


def _render_highlighted_crop(
    page: pymupdf.Page,
    bbox: list[float] | tuple[float, float, float, float],
    output_path: Path,
    *,
    clip: pymupdf.Rect | None = None,
) -> int:
    clip = clip or _crop_box(page, bbox)
    highlight = _validated_bbox(page, bbox)
    pixmap = page.get_pixmap(matrix=pymupdf.Matrix(RENDER_SCALE, RENDER_SCALE), clip=clip, alpha=False)
    image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)

    scale = RENDER_SCALE
    x0 = round((highlight.x0 - clip.x0) * scale)
    y0 = round((highlight.y0 - clip.y0) * scale)
    x1 = round((highlight.x1 - clip.x0) * scale)
    y1 = round((highlight.y1 - clip.y0) * scale)
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rectangle((x0, y0, x1, y1), fill=(255, 221, 0, 74), outline=(226, 155, 0, 230), width=2)
    image = Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")
    _write_webp(image, output_path)
    return output_path.stat().st_size


def _project_row_clip(
    page: pymupdf.Page,
    project_code: str,
    bbox: list[float] | tuple[float, float, float, float],
) -> pymupdf.Rect:
    """Return the full-width page band for a project-code row and its amount."""
    markers = sorted(
        (
            (float(word[1]), str(word[4]))
            for word in page.get_text("words")
            if float(word[0]) < PROJECT_CODE_X_MAX
            and PROJECT_CODE_RE.fullmatch(str(word[4]))
        ),
        key=lambda marker: marker[0],
    )
    matches = [index for index, (_, code) in enumerate(markers) if code == project_code]
    page_rect = page.rect

    if matches:
        amount_midpoint = (float(bbox[1]) + float(bbox[3])) / 2
        marker_index = min(matches, key=lambda index: abs(markers[index][0] - amount_midpoint))
        marker_y = markers[marker_index][0]
        previous_y = markers[marker_index - 1][0] if marker_index > 0 else 0.0
        next_y = (
            markers[marker_index + 1][0]
            if marker_index + 1 < len(markers)
            else float(page_rect.height)
        )
        row_y0 = (previous_y + marker_y) / 2
        row_y1 = (marker_y + next_y) / 2
    else:
        # If the code is not extractable, show the complete page so the amount
        # remains locatable in its original table context.
        row_y0, row_y1 = page_rect.y0, page_rect.y1

    amount_y0, amount_y1 = float(bbox[1]), float(bbox[3])
    y0 = max(page_rect.y0, min(row_y0 - PAGE_MARGIN_PT, amount_y0 - PAGE_MARGIN_PT))
    y1 = min(page_rect.y1, max(row_y1 + PAGE_MARGIN_PT, amount_y1 + PAGE_MARGIN_PT))
    return pymupdf.Rect(page_rect.x0, y0, page_rect.x1, y1)


def _amount_text(value: float) -> str:
    return f"NGN {value:,.2f}"


def _budget_column_header(
    headers_by_page: dict[int, list[pymupdf.Rect]],
    source_page_number: int,
    row_midpoint: float,
) -> tuple[int, pymupdf.Rect]:
    source_page_index = source_page_number - 1
    page_headers = headers_by_page.get(source_page_index, [])
    if page_headers:
        return (
            source_page_index,
            min(
                page_headers,
                key=lambda rect: abs((rect.y0 + rect.y1) / 2 - row_midpoint),
            ),
        )
    for page_index in sorted(headers_by_page):
        fallback_headers = headers_by_page[page_index]
        if fallback_headers:
            return page_index, fallback_headers[0]
    raise ValueError("Could not locate the '2026 Approved Budget' column header in the source PDF")


def _write_review_pdf(
    doc: pymupdf.Document,
    review: list[dict[str, Any]],
    dataset_root: Path,
) -> tuple[int, str]:
    output_path = dataset_root / "oyo-2026/review/candidate-evidence.pdf"
    output_path.parent.mkdir(parents=True, exist_ok=True)
    evidence_pdf = pymupdf.open()
    pdf_page_number = 0
    headers_by_page = {
        page_index: page.search_for("2026 Approved Budget")
        for page_index, page in enumerate(doc)
    }
    headers_by_page = {
        page_index: headers
        for page_index, headers in headers_by_page.items()
        if headers
    }

    for review_index, entry in enumerate(review, start=1):
        candidates = entry.get("candidate2026AmountEvidence", [])
        page_number = entry.get("pageNumber")
        if not candidates:
            continue
        if not isinstance(page_number, int) or not 1 <= page_number <= len(doc):
            raise ValueError(f"Review entry {review_index} refers to invalid page {page_number}")

        source_page = doc[page_number - 1]
        for candidate in candidates:
            pdf_page_number += 1
            bbox = candidate["bbox"]
            highlight_bbox = _validated_bbox(source_page, bbox)
            source_clip = _project_row_clip(
                source_page,
                entry.get("projectCode", ""),
                [highlight_bbox.x0, highlight_bbox.y0, highlight_bbox.x1, highlight_bbox.y1],
            )
            header_page_index, header_text_bbox = _budget_column_header(
                headers_by_page,
                page_number,
                (highlight_bbox.y0 + highlight_bbox.y1) / 2,
            )
            header_page = doc[header_page_index]
            header_clip = pymupdf.Rect(
                header_page.rect.x0,
                max(header_page.rect.y0, header_text_bbox.y0 - 3.0),
                header_page.rect.x1,
                min(header_page.rect.y1, header_text_bbox.y1 + 6.0),
            )
            description = str(entry.get("description", "(No description extracted)"))
            description_lines = wrap(description, width=142, break_long_words=False) or [""]
            description_height = max(44.0, len(description_lines) * 18.0 + 6.0)
            header_height = header_clip.height * REVIEW_PDF_SOURCE_WIDTH / header_clip.width
            source_height = source_clip.height * REVIEW_PDF_SOURCE_WIDTH / source_clip.width
            header_label_y = 222.0 + description_height
            header_top = header_label_y + 14.0
            source_label_y = header_top + header_height + 21.0
            source_top = source_label_y + 14.0
            page_height = source_top + source_height + 42.0
            output_page = evidence_pdf.new_page(width=REVIEW_PDF_WIDTH, height=page_height)

            output_page.insert_text(
                (REVIEW_PDF_MARGIN, 56),
                "Citrace | Oyo 2026 candidate evidence",
                fontname="hebo",
                fontsize=24,
                color=(0.08, 0.16, 0.25),
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, 88),
                f"Source PDF page {page_number}    Project code {entry.get('projectCode', 'unknown')}",
                fontname="helv",
                fontsize=15,
                color=(0.25, 0.30, 0.36),
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, 124),
                f"Candidate amount: {_amount_text(float(candidate['amountNgn']))}",
                fontname="hebo",
                fontsize=19,
                color=(0.08, 0.16, 0.25),
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, 151),
                "Machine-extracted; not yet human verified.",
                fontname="helv",
                fontsize=13,
                color=(0.55, 0.25, 0.08),
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, 190),
                "Machine-extracted description",
                fontname="hebo",
                fontsize=14,
                color=(0.08, 0.16, 0.25),
            )
            description_box = pymupdf.Rect(
                REVIEW_PDF_MARGIN,
                202,
                REVIEW_PDF_WIDTH - REVIEW_PDF_MARGIN,
                202 + description_height,
            )
            output_page.insert_textbox(
                description_box,
                description,
                fontname="helv",
                fontsize=13,
                lineheight=1.25,
                color=(0.15, 0.18, 0.22),
            )

            output_page.insert_text(
                (REVIEW_PDF_MARGIN, header_label_y),
                f"Source table column header (PDF page {header_page_index + 1})",
                fontname="hebo",
                fontsize=12,
                color=(0.08, 0.16, 0.25),
            )
            header_rect = pymupdf.Rect(
                REVIEW_PDF_MARGIN,
                header_top,
                REVIEW_PDF_WIDTH - REVIEW_PDF_MARGIN,
                header_top + header_height,
            )
            output_page.show_pdf_page(
                header_rect,
                doc,
                header_page_index,
                clip=header_clip,
                keep_proportion=False,
            )
            header_scale = REVIEW_PDF_SOURCE_WIDTH / header_clip.width
            header_highlight = pymupdf.Rect(
                header_rect.x0 + (header_text_bbox.x0 - header_clip.x0) * header_scale,
                header_rect.y0 + (header_text_bbox.y0 - header_clip.y0) * header_scale,
                header_rect.x0 + (header_text_bbox.x1 - header_clip.x0) * header_scale,
                header_rect.y0 + (header_text_bbox.y1 - header_clip.y0) * header_scale,
            )
            output_page.draw_rect(
                header_highlight,
                color=(0.0, 0.35, 0.75),
                width=1.5,
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, source_label_y),
                f"Source row excerpt (PDF page {page_number}); amount highlighted in orange",
                fontname="hebo",
                fontsize=12,
                color=(0.08, 0.16, 0.25),
            )
            source_rect = pymupdf.Rect(
                REVIEW_PDF_MARGIN,
                source_top,
                REVIEW_PDF_WIDTH - REVIEW_PDF_MARGIN,
                source_top + source_height,
            )
            output_page.show_pdf_page(
                source_rect,
                doc,
                page_number - 1,
                clip=source_clip,
                keep_proportion=False,
            )
            scale = REVIEW_PDF_SOURCE_WIDTH / source_clip.width
            source_bbox = highlight_bbox
            highlight_rect = pymupdf.Rect(
                source_rect.x0 + (source_bbox.x0 - source_clip.x0) * scale,
                source_rect.y0 + (source_bbox.y0 - source_clip.y0) * scale,
                source_rect.x0 + (source_bbox.x1 - source_clip.x0) * scale,
                source_rect.y0 + (source_bbox.y1 - source_clip.y0) * scale,
            )
            output_page.draw_rect(
                highlight_rect,
                color=(0.9, 0.35, 0.0),
                fill=(1.0, 0.86, 0.0),
                fill_opacity=0.28,
                width=1.5,
            )
            output_page.insert_text(
                (REVIEW_PDF_MARGIN, page_height - 22),
                "Source excerpts are preserved from the original PDF; the blue box marks the 2026 column header.",
                fontname="helv",
                fontsize=10,
                color=(0.32, 0.36, 0.4),
            )

            candidate["evidencePdfPath"] = "oyo-2026/review/candidate-evidence.pdf"
            candidate["evidencePdfPageNumber"] = pdf_page_number
            candidate.pop("cropPath", None)

    if pdf_page_number:
        evidence_pdf.set_metadata({
            "title": "Citrace Oyo 2026 Candidate Evidence",
            "subject": "Machine-extracted budget amount candidates with source PDF excerpts",
            "creator": "Citrace local indexer",
        })
        evidence_pdf.save(output_path, garbage=4, deflate=True)
    else:
        evidence_pdf.close()
        output_path.unlink(missing_ok=True)
        return 0, "oyo-2026/review/candidate-evidence.pdf"

    evidence_pdf.close()
    return pdf_page_number, "oyo-2026/review/candidate-evidence.pdf"


def generate_evidence(
    pdf_path: Path,
    lines_path: Path,
    review_path: Path,
    dataset_root: Path,
    *,
    review_only: bool = False,
) -> tuple[int, int]:
    lines: list[dict[str, Any]] = json.loads(lines_path.read_text(encoding="utf-8"))
    review: list[dict[str, Any]] = json.loads(review_path.read_text(encoding="utf-8"))
    line_count = 0
    review_count = 0

    doc = pymupdf.open(pdf_path)
    try:
        for line in ([] if review_only else lines):
            anchor = line["anchor"]
            page_number = int(anchor["pageNumber"])
            if not 1 <= page_number <= len(doc):
                raise ValueError(f"Line {line['id']} refers to missing page {page_number}")
            relative_path = Path(anchor["cropPath"])
            if relative_path.is_absolute() or ".." in relative_path.parts:
                raise ValueError(f"Unsafe crop path for line {line['id']}: {relative_path}")
            target = dataset_root / relative_path
            _render_highlighted_crop(doc[page_number - 1], anchor["bbox"], target)
            line_count += 1

        review_count, _ = _write_review_pdf(doc, review, dataset_root)
    finally:
        doc.close()

    review_path.write_text(
        json.dumps(review, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return line_count, review_count


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Render line-item WebP crops and a zoomable PDF for uncertain amount candidates."
    )
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--lines", type=Path, required=True)
    parser.add_argument("--review", type=Path, required=True)
    parser.add_argument("--dataset-root", type=Path, required=True)
    parser.add_argument("--review-only", action="store_true")
    args = parser.parse_args()

    line_count, review_count = generate_evidence(
        args.input,
        args.lines,
        args.review,
        args.dataset_root,
        review_only=args.review_only,
    )
    print(f"Rendered {line_count} line evidence crops and {review_count} candidate pages in packages/datasets/oyo-2026/review/candidate-evidence.pdf")


if __name__ == "__main__":
    main()
