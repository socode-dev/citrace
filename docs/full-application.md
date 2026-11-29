# Citrace: Full Application Vision

## Purpose

Citrace is an open-source civic evidence platform for making public budgets and procurement records easier to inspect, compare, and cite. It is intended for journalists, civil society organizations, researchers, community groups, and members of the public.

This document describes the long-term product. The fellowship prototype is deliberately smaller; see [prototype.md](prototype.md) and [implementation-batches.md](implementation-batches.md). Planned capabilities below are not claims that they already exist.

## Problem

Public spending information is often published in long, difficult-to-search documents. People may have limited bandwidth, time, or access to specialist tools. A useful audit workflow needs structured records, transparent checks, direct source evidence, and a clear way for people to review and correct extracted information.

## Principles

- Evidence comes before interpretation. Each record and signal must link to its source and dataset version.
- Deterministic rules identify review candidates before optional AI assistance.
- A machine-extracted record or signal is not a verified finding.
- Public browsing should work with low bandwidth and without an account.
- Methods, data models, limitations, and rule definitions should be open and documented.
- Language must not imply misconduct from an anomaly alone.

## Intended users

- Journalists investigating public budgets and procurement.
- Civil society and community groups monitoring allocations and projects.
- Researchers comparing public spending records.
- Public officials and agencies responding to evidence-based questions.
- Residents seeking understandable, cited information about public spending.

## Long-term capabilities

### Budget catalog and ingestion

Catalog documents by jurisdiction, institution, year, and type. Track source URLs, retrieval dates, checksums, versions, indexing status, extraction coverage, and limitations. A future ingestion service may fetch and index registered documents; it must expose status and provenance rather than imply that queued sources are already processed.

### Document processing

Extract text, tables, page references, and source coordinates. Identify supported layouts and preserve extraction uncertainty. Generate searchable records and readable page evidence. Re-indexing must create a traceable dataset version rather than silently overwrite prior review context.

### Deterministic audit rules

Potential rule families include duplicate or near-duplicate allocations, vague large lump sums, unusual unit costs among comparable purchases, arithmetic inconsistencies, and repeated allocations across years or agencies. Each rule must document its inputs, threshold, comparison group, limitations, and reason for emitting a signal. Insufficient comparison data should produce no signal.

### Optional AI assistance

AI may produce short plain-language explanations only after a deterministic rule selects a candidate. It must use supplied figures and evidence, avoid speculation, be labeled as generated, and have a deterministic fallback. Generated text is explanation, not evidence or a conclusion.

### Evidence and human review

Show the source document and relevant page context, with highlights only when coordinates are reliable. Let authorized reviewers confirm, correct, or leave a candidate uncertain. Keep reviewer, timestamp, dataset version, decision history, and notes. Future workflows may support disagreement and adjudication.

### Public access and exports

Keep public browsing open. Require authentication and authorization for review actions. Provide cited, versioned exports and machine-readable data. Exports must distinguish machine output from human-reviewed material and must not present unverified signals as established facts.

## Conceptual architecture

```mermaid
flowchart TD
  SOURCES[Official public documents] --> INGEST[Document registry and ingestion]
  INGEST --> PIPELINE[Extraction, validation, indexing]
  PIPELINE --> DATA[Versioned documents and datasets]
  PIPELINE --> RULES[Deterministic audit rules]
  RULES --> AI[Optional grounded explanation]
  DATA --> API[Application API]
  RULES --> API
  AI --> API
  API --> WEB[Public web application]
  WEB --> REVIEW[Authenticated human review]
  REVIEW --> DB[(Review and application database)]
  API --> EXPORT[Cited exports]
```

This is a target architecture. Components and hosting choices should be validated against user needs, maintenance capacity, security, and operating cost.

## Provenance and trust

Every record and signal should be traceable to the source document version, page and location where available, extraction or rule version, values used, and human review events. The interface must distinguish machine extraction, generated explanation, and human verification.

A flag is a lead for investigation. It does not establish fraud, corruption, intent, procurement completion, or actual expenditure. Citrace should publish extraction limitations, false-positive risks, correction procedures, and data usage terms.

## Delivery stages

1. Prototype: one Oyo budget, locally generated static artifacts, a small set of deterministic rules, cited evidence, and append-only anonymous community feedback persistence.
2. Pilot: a small number of additional documents and partner reviewers; improve extraction quality and usability through feedback.
3. Expansion: broader coverage, managed ingestion, richer comparisons, documented APIs, and evaluated AI assistance where useful.
4. Maintenance: dataset refreshes, security updates, rule review, documentation, and community governance.

Each stage depends on funding, source availability, user feedback, and the ability to maintain the system responsibly.

## Open source and sustainability

The project should publish its code, schemas, rule definitions, setup guidance, data provenance, limitations, and contribution process. Source-document licensing must be checked independently. Long-term operation requires continued maintenance of document parsers, infrastructure, security, and reviewer workflows.
