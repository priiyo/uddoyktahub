# Change Log

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

| Revision | # | Sheet / area | Change | Your request |
|---|---|---|---|---|
| R2 | 1 | Traceability Matrix | Reference type split into three categories: Numbered SRS requirement/item (262), Unnumbered SRS statement (308), Appendix F dashboard specification (20). Added "SRS item kind". | Request 1 |
| R2 | 2 | Traceability Matrix | Added "Origin" (SRS body vs SRS appendix vs appendix self-described as proposed/recommended) and "Description basis" (verbatim table text vs blueprint paraphrase). | Request 2 |
| R2 | 3 | Traceability Matrix | All blueprint mapping columns renamed with "(blueprint proposal)"; added "Acceptance criteria source" so SRS-given criteria are separated from blueprint-derived ones. | Request 2 |
| R2 | 4 | Proposals Register (new) | 19 blueprint proposals, inferences, recommendations and demo devices listed with their basis and approval ID; none carries an SRS ID. | Request 2 |
| R2 | 5 | Traceability Matrix | Added "Source evidence" on every row: document, section, page, location type (table / bullet / paragraph / figure) and original SRS ID or "none". | Request 3 |
| R2 | 6 | Appendix A – As Printed (new) | Verbatim transcription of App A from p.37 (11 columns, blank Auditor column, no SME column) plus legend. | Request 4 |
| R2 | 7 | Role-Permission (PROPOSED) | Renamed; added Row origin and per-row differences from App A as printed. Marked as needing AP-08. | Request 4 |
| R2 | 8 | Conflicts | CF-10 reworded: values are misaligned and no single-column shift explains all rows. | Request 4 |
| R2 | 9 | Dashboards | Split App F verbatim text from blueprint proposals; added per-function FR coverage, treatment of functions without FR coverage, and demo devices. | Request 5 |
| R2 | 10 | Screens | Added Origin, FR coverage and "Proposed or demo-only elements" for every screen. | Request 5 |
| R2 | 11 | Material Decisions (new) | 22 unresolved decisions that could change scope or architecture, with options and labelled recommendation. New approvals AP-21 (status of App D–F) and AP-22 (prototype technical approach). | Request 6 |
| R2 | 12 | Approvals Needed | Added Status column; AP-20 marked NOT APPROVED. | Request 6, 8 |
| R2 | 13 | Coverage Check | Added checks for the three reference-type counts, evidence/origin on every row, App A preservation and dashboard function coverage. | Request 8 |
| R2 | 14 | Source documents | SRS, Concept Proposal and Feasibility Study were not modified (read only). | Request 7 |
| R3 | 1 | Roadmap, Read me | Step 0 now names AP-01…AP-22 and the before-prototype set; Step 6 added for production decisions. | A1 |
| R3 | 2 | Approvals Needed | Gate category, blocks-prototype, blocks-production, links and "no default approval" added; AP-21 also settles CF-18/19/21; AP-20 needs explicit written approval. | A2, A3 |
| R3 | 3 | Material Decisions | Each decision now has why it matters, blocks prototype, blocks production, gate, primary approval, consequence if unresolved and page-verified sources; all marked NOT APPROVED. MD-21 source corrected to §10.2 p.25. | B |
| R3 | 4 | Permission Cell Audit (new) | 216 cells checked against §2.3 and FRs; classified SRS-supported / inferred / default deny; 161 need confirmation. | C |
| R3 | 5 | Role-Permission (PROPOSED) | 3 proposed cells corrected to match the SRS or App A (Manage own profile – Auditor Y; Create RFQ/order and View payment details – Platform admin R). App A untouched. | C |
| R3 | 6 | Dashboard Functions, Dashboards | Rebuilt from the printed App F text: 91 functions (was 90; "roles, permissions" split, blueprint tile removed). Support basis and status per function; ERD p.44 evidence added for budgets, sessions, inventory, employment. Dashboard status now Mixed where functions differ. | D |
| R3 | 7 | Screens | Support basis, cited priorities, derived status and cross-reference check per screen; 14 missing screen links added to the matrix. | D |
| R3 | 8 | Traceability Matrix | Source verification level, method and closest source excerpt added; 7 line-wrap hyphen errors fixed; NFR origin page corrected to p.20; acceptance criteria split into SRS / suggested prototype / suggested production; Linked decision(s) column added. | E |
| R3 | 9 | Conflicts, Entities, Workflows | Linked approval per conflict; origin and approval status for entities; ID check for workflows. | F |
| R3 | 10 | Coverage Check, Final Audit Report (new) | 49 checks incl. cross-sheet ID, page and approval consistency. | F, G |
| R4 | 1 | Dashboard Functions, Blueprint Dashboard Additions (new) | 91 vs 94 resolved: revision 3 listed the 91 App F functions plus 3 blueprint additions (D01 system-health tile, D13 simulated PSP status changes, D18 replay button) in one sheet. The 3 additions are not App F functions (checked against p.47) and now sit in their own sheet. No App F function was deleted or merged. | 2A |
| R4 | 2 | Permission Cell Audit, Permission Decisions (new) | Each of the 161 cells needing confirmation now has one reason (R1–R5) and a decision ID PD-001…PD-161 in a filterable sheet. Inferred values are marked not approved. | 2B |
| R4 | 3 | Approvals Needed | All 22 approvals now show decision, why it matters, blocks prototype, blocks production, recommendation, consequence and SRS evidence. | 2E |
| R4 | 4 | TBD Register (new) | 12 TBDs with owner/gate, prototype placeholder, linked approval and decision. | 2D |
| R4 | 5 | Screen & Journey Spec, Routes (new) | 108 screens with route, journey stage, workspace, components, interactions/validations, data, API endpoints, simulations, dependencies, status, SRS refs and acceptance criteria; 128 routes incl. 20 dashboards. | 4, 3E |
| R4 | 6 | API Catalogue (new) | 151 endpoints with method, purpose, roles, validation, request, response, audit and SRS refs. | 3D |
| R4 | 7 | DB Tables, DB Columns (new) | 102 tables, 952 columns, keys, indexes and tenant-isolation scope; no wallet/escrow. | 3C |
| R4 | 8 | Simulation Spec, Design Tokens, Contrast Check, Development Plan, Risks, Definition of Done (new) | Prototype simulation behaviour, design system tokens with contrast results, phases and effort. | 5, 6, 7 |
| R4 | 9 | Coverage Check | 15 additional cross-document checks (V4-*). | 9 |
