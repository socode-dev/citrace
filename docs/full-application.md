# Citrace: Full Application

## What I am building

I am building Citrace as open-source civic infrastructure for inspecting public budgets and procurement records. I want journalists, civil society groups, researchers, community organizations, public officials, and residents to find a budget item, understand why it was flagged, and inspect its source page.

The live prototype is a small first release built around one Oyo State budget. This document describes the full application I intend to build, not features that are already live. See [prototype.md](prototype.md) for the current scope and [implementation-batches.md](implementation-batches.md) for completed work and fellowship milestones.

## The problem I want to address

Governments publish public spending information in long, difficult-to-search documents. On a phone with limited data, downloading and searching a large PDF can be impractical. Small newsrooms and civic groups may not have specialist data teams. I want Citrace to turn those documents into searchable records, transparent review signals, and source evidence that people can inspect and share.

## What the full application will provide

### Public, low-bandwidth access

Citrace will keep ordinary browsing open without requiring an account. People will be able to browse available budgets, extracted records, rule signals, explanations, and source citations. The application will load compact records first and retrieve a relevant evidence view only when someone asks to inspect it.

### Budget catalog and ingestion

The catalog will organize documents by jurisdiction, institution, fiscal year, and type. Each entry will show its source URL, retrieval date, checksum, dataset version, indexing status, extraction coverage, and known limitations. A queued document will never appear to be indexed.

I will build a managed service to fetch and index registered official documents while preserving their source and processing history. Re-indexing will create a traceable dataset version instead of silently replacing the context for earlier reviews.

### Document processing and evidence

Citrace will extract budget text, tables, page numbers, and source coordinates while recording uncertainty and unsupported layouts. Each published record will retain its source document version and page reference.

Every signal will cite the exact page in its source document and give people a direct way to inspect it. Its evidence view will show enough page context to check the cited line. Citrace will draw a highlight only when its coordinates are reliable. If the exact source page cannot be established, the limitation will be disclosed and the signal withheld from page-grounded presentation rather than guessed.

### Deterministic checks before explanation

Deterministic rules will decide which records become signals. Each rule will explain its inputs, comparison group, threshold, measurements, and limits. The rule library will cover repeated or near-repeated allocations, vague large lump sums, unusual unit costs among comparable purchases, arithmetic inconsistencies, and patterns across years or agencies. It will not emit a comparison signal when the available data is insufficient. Potential split-contract patterns will be treated as leads for source-document review, not findings.

A signal will identify an item for review. It will not claim fraud, corruption, intent, procurement completion, or actual expenditure.

### Controlled AI explanation for every signal

Every signal in the full application will receive a short, plain-language explanation. A deterministic rule will select the signal first; AI will explain it and will not create, suppress, or change signals. The model will receive only the figures and cited source context needed for its explanation. Its response will be checked for grounding, speculation, and format, and labeled as AI-generated.

The explanation step will always return text. If the AI service is unavailable or its response fails validation, Citrace will use a deterministic template based on the rule and its measured values. The template is a reliability fallback, not a reason to omit explanations. Neither AI text nor fallback text is evidence or a conclusion.

### Community feedback and formal human review

Anonymous community feedback will remain separate from formal review. Anyone will be able to leave an unverified response without an account; that response will not change a signal's verification status.

Formal review will require authenticated reviewer accounts and permissions. Reviewers will be able to confirm a record, correct it, or leave it unresolved. Citrace will preserve the reviewer, timestamp, dataset version, decision history, and notes. When reviewers disagree, the disagreement will remain visible, with an adjudication process rather than silent replacement of earlier decisions.

### Cited exports

Citrace will let people share and download versioned, cited records and reports. Every export will identify its source document and dataset version and distinguish machine-extracted data, generated explanations, anonymous feedback, and formal human review. Exports will not present an unverified signal as an established finding.

## How I expect the full application to fit together

```mermaid
flowchart TD
  SOURCES[Official public documents] --> INGEST[Document catalog and managed ingestion]
  INGEST --> PIPELINE[Extraction, validation, and indexing]
  PIPELINE --> DATA[Versioned records and source evidence]
  PIPELINE --> RULES[Deterministic audit rules]
  RULES --> AI[Controlled AI explanation with deterministic fallback]
  DATA --> API[Application API]
  RULES --> API
  AI --> API
  API --> WEB[Public, low-bandwidth application]
  WEB --> FEEDBACK[Anonymous community feedback]
  WEB --> REVIEW[Authenticated formal review]
  REVIEW --> DB[(Review history and application database)]
  API --> EXPORT[Cited, versioned exports]
```

This diagram describes the product I intend to build, not the architecture of the current prototype.

## Provenance, trust, and limits

Citrace will make each signal traceable to the source document version and exact page, the extraction and rule versions, the values used, and any formal review events. The interface and exports will distinguish machine extraction, AI explanation, anonymous community response, and human verification.

When the source page cannot be established, the item will not appear as a page-grounded signal. When coordinates are unreliable, the page citation will appear without a misleading highlight. A flag is a lead for investigation, not proof of wrongdoing. I will publish extraction gaps, false-positive risks, correction procedures, and data-use terms.

## Fellowship delivery plan

- **Q1, June-August 2027:** I will build the managed background fetcher, flexible PDF and OCR reader, and budget catalog, beginning with Nigerian federal and state budgets.
- **Q2, September-November 2027:** I will expand the open-source rule library and implement the controlled AI explanation step with deterministic fallback templates.
- **Q3, December 2027-February 2028:** I will build the full low-bandwidth evidence and reviewer workspace, add shareable reports, and test Citrace with three to five newsrooms and civic groups.
- **Q4, March-May 2028:** I will add support for international open-contracting formats and publish practical guides and datasets for reuse.

These are the outcomes I propose for the fellowship. Their delivery depends on source access, partner participation, and the time available for careful testing.

## Open source and long-term maintenance

The application code, schemas, rule definitions, setup guidance, dataset provenance, limitations, and contribution process will be published under an open-source license. I will check the reuse terms for each source document independently. Parser, infrastructure, security, and dataset maintenance will continue after the fellowship so the service remains useful.
