# Final Audit Report

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

| Topic | Finding |
|---|---|
| Scope | Revision 4: final correction pass on revision 3 plus the complete prototype-ready package. No application code, UI screens or deployments. SRS, CP and FS unchanged. |
| Ready for final human approval? | Yes, for your review: 49 of 49 automated checks pass (0 failures). AP-20 and all other approvals remain NOT APPROVED. |
| 91 vs 94 | 94 = 91 App F functions + 3 blueprint additions. The App F list on p.47 has 91 functions when split on its printed commas and "and". D01 lists 5 (Global configuration, users, roles, permissions, system governance); D13 lists 5 (Payments, commissions, settlements, refunds, payouts); D18 lists 4 (API health, payment callbacks, external integrations, failures). The extra rows were the system-health tile (D01), simulated PSP status changes (D13) and the duplicate-callback replay button (D18) – blueprint additions, now separated. |
| 161 permission cells | 216 cells = 18 capabilities × 12 roles. 55 need no decision (41 "not permitted" exactly as printed + 14 SRS-supported exactly as printed). 161 need a decision: R1 84 cells in the 7 proposed new rows; R2 11 SME cells (no SME column in App A); R3 11 Auditor cells (column blank in App A); R4 37 cells whose proposed value differs from the print; R5 18 cells that match the print but rest only on inference because App A is misaligned (CF-10). |
| Verification completed | 262 numbered IDs (page, text, priority), 186 SRS acceptance fields, 308 unnumbered statements (section/page placement + content), 20 App F rows, 91 App F functions, 108 screens, 22 conflicts, 22 approvals, 22 decisions, 12 TBDs, all cross-sheet IDs and page references. |
| Verification not fully possible | Figure pages (p.6, 8, 38, 39, 43, 44) have no text layer; 21 rows checked by eye. Unnumbered rows are paraphrases (content, not wording, verified). CP/FS page references in Conflicts were checked in revision 1; only brand references re-checked. Chapters 11, 12, 16 mapped at subsection level; 17–18 not mapped. |
| Assumptions | Body §1–16 outranks Appendices D–F (itself AP-21). Prototype is front-end only with mock services (AP-22). Technology choices, schema, API and design are proposals for your approval, not SRS requirements. |
| Unresolved | 22 approvals, 22 material decisions, 22 conflicts, 12 TBDs, 161 permission decisions, 35 App F functions without full FR coverage, ADR-001…008. |
| Not claimed | 100% SRS compliance is not claimed. This is a planning and traceability package, not an implementation. |

## All automated checks

| Request | Check | Result | Detail |
|---|---|---|---|
| E1 | All numbered SRS IDs in the PDF text are in the matrix | PASS | 262 distinct IDs found by pattern in the PDF text layer; 262 in matrix |
| E1 | No numbered ID in the matrix is absent from the SRS | PASS | Proposals are kept out of the matrix (see Proposals Register) |
| E1 | Each numbered ID verified on its cited page, with text and priority | PASS – 262/262 on cited page; 254/262 text matched automatically; rest checked manually | Priorities matched on the ID row for 168 of 168 prioritised IDs. Line-wrap hyphen artefacts fixed in 7 descriptions/criteria (e.g. 'organization-level'). |
| E1 | SRS acceptance / verification fields matched to the PDF | PASS – 183/186 automated; 3 manual | FR acceptance, UC outcome, App B expected result, BO measure, risk response/owner, TBD owner/gate, ADR owner |
| E2 | Unnumbered statements: cited page lies inside the cited section | PASS | 308 + 20 rows checked against section headings in the PDF text layer |
| E2 | Unnumbered statements: content verified | PASS (paraphrase – see limitation) | Verified – key terms (paraphrase): 286; Verified – manual (paraphrase): 1; Verified – verbatim (automated + manual check): 9; Verified – verbatim (automated): 273; Verified – visual check of figure (paraphrase): 21 |
| E3 | Reference type counts 262 / 308 / 20 | PASS | {'Numbered SRS requirement/item': 262, 'Unnumbered SRS statement': 308, 'Appendix F dashboard specification': 20} |
| E4 | Every matrix row states its description basis; no inferred or proposed item in the matrix | PASS | Bases used: verbatim / verbatim composed / paraphrased. Inferred requirements and proposed additions live only in 'Proposals Register'. |
| E5 | SRS acceptance criteria separated from suggested prototype criteria | PASS | Three columns: original SRS (verbatim), suggested prototype (NOT APPROVED), suggested production verification where SRS gives none (NOT APPROVED) |
| E6 | No row is treated as verified merely because it exists | PASS | Every row carries a verification level and method; none says "Not verified": confirmed |
| — | FR priorities preserved (74 P0 / 49 P1 / 7 P2) | PASS |  |
| — | NFR priorities preserved (23 P0 / 15 P1) | PASS |  |
| — | All 12 user classes represented | PASS |  |
| C1 | Appendix A preserved exactly as printed | PASS | 11 rows × 11 printed role columns; Auditor blank; transcribed from rendered p.37 |
| C3 | Every proposed permission cell audited against SRS | PASS – 216 cells | Inferred: 89; Not permitted (default deny): 89; SRS-supported: 38 |
| C4 | Cells needing stakeholder confirmation identified | 161 cells | Column "Needs stakeholder confirmation" in Permission Cell Audit |
| C5 | Original permission values never changed | PASS | App A sheet is a literal transcription; 3 proposed cells were corrected in revision 3 (proposal only) and logged |
| D1 | All App F functions audited individually | PASS – 91 functions (split exactly on the printed commas and "and") | 56 SRS-supported by FR; 35 partly or not covered |
| D2 | All screens audited individually | PASS – 108 screens | Inferred (SRS appendix only, no FR): 6; Inferred (SRS body text, no FR): 5; SRS-supported (FR): 97 |
| D5 | No dashboard labelled fully interactive unless every function is | PASS | 3 of 20 dashboards fully interactive; 15 mixed; 2 UI-only |
| D6 | All 20 Appendix F dashboards preserved | PASS |  |
| F | Every AP / CF / MD / PR / WF / dashboard reference resolves | PASS | Cross-sheet scan of all sheets |
| F | Every SRS ID cited outside the matrix exists in the matrix | PASS | 165 distinct IDs cited in other sheets |
| F | Screen codes: every code used in the matrix exists in Screens | PASS | Screens never cited by a matrix row: N-02, P-02, X-21 (no FR basis – expected) |
| F | Page references in authored sheets agree with the matrix | PASS | §x.y p.N and ID p.N patterns in Material Decisions, Dashboard Functions, Permission Cell Audit |
| F | Every conflict maps to an approval | PASS | Conflicts sheet column "Linked approval" |
| F | Every status-E row links to a decision | PASS | Matrix column "Linked decision(s)" |
| F | Decisions that block the prototype map to a before-prototype approval | PASS |  |
| A | Approvals AP-01…AP-22 consistent across Read me, Roadmap, Approvals, Material Decisions | PASS | 11 before prototype; 11 may stay open; 17 block production |
| A3 | No approval is marked approved; AP-20 needs explicit written approval | PASS | AP-20 status text forbids approval by silence, time or other approvals |
| — | Prototype status distribution (blueprint proposal) | INFO | A – Interactive: 251; B – Simulated: 74; C – UI / architecture only: 122; D – Deferred: 87; E – Needs clarification: 41; Mixed (App F dashboards): 15 |
| G | Source documents unchanged | PASS | Only read. File modification times: UddoyktaHub.pdf 05 Dec 2026 11:38; UddoyktaHub_Bangladesh_Investment_Grade_Feasibility_Study_Business_Plan.pdf 05 Dec 2026 11:38; UddoyktaHub_Bangladesh_SRS_v1.1.pdf 05 Dec 2026 11:38 |
| G | Claim of 100% SRS compliance | NOT CLAIMED | Planning and traceability workbook, not an implementation |
| G | AP-20 (approval of this blueprint) | NOT APPROVED | Awaiting your explicit written approval |
| V4-A | Dashboard Functions sheet has exactly the 91 App F functions; 3 blueprint additions moved to their own sheet | PASS | 91 App F functions + 3 additions (D01, D13, D18) = the 94 rows seen in revision 3 |
| V4-B | Permission cells needing confirmation reconcile to 161 | PASS | R1 – cell in a proposed new row (not in App A): 84; R2 – SME client has no column in App A: 11; R3 – Auditor column blank in App A: 11; R4 – proposed value differs from App A as printed: 37; R5 – matches App A, but App A is misaligned (CF-10) and the value is only inferred: 18 |
| V4-C | Every screen has a spec row and a route | PASS | 108 screens; 128 routes incl. 20 dashboards |
| V4-C | No duplicate routes | PASS |  |
| V4-C | Every simulated (B) screen names its simulation | PASS |  |
| V4-C | Simulation IDs used by screens exist | PASS | 19 simulations |
| V4-D | Every P0 FR has a screen (or is cross-cutting) | PASS | 74 P0 FRs; cross-cutting: FR-ADM-001, FR-AI-002, FR-AI-004, FR-AI-006, FR-GOV-001, FR-GOV-003, FR-IAM-007, FR-MKT-008, FR-MKT-010, FR-ORD-006, FR-ORG-007, FR-PAY-001, FR-PAY-012 |
| V4-D | Every P0 FR has an API endpoint (or is cross-cutting) | PASS | 151 endpoints |
| V4-D | API endpoints reference existing tables and SRS IDs | PASS |  |
| V4-D | Screen data references existing tables | PASS |  |
| V4-D | Every foreign key points to an existing table | PASS | 102 tables, 952 columns |
| V4-D | No wallet, escrow or stored-value structure in the schema | PASS | BR-012, C-02, AP-02 |
| V4-D | TBD register complete | PASS | 12 TBDs, each with placeholder and approval link |
| V4-E | Approval register: every AP has decision, why, blocks prototype/production, recommendation, consequence, evidence | PASS |  |
| V4-6 | Design-token colour pairs meet WCAG 2.2 AA contrast | PASS | brand.primary on neutral.0 7.9:1; neutral.900 on neutral.50 16.06:1; neutral.700 on neutral.0 9.16:1; neutral.500 on neutral.0 3.6:1; status.success on neutral.0 5.25:1; status.warning on neutral.0 5.43:1; status.danger on neutral.0 6.57:1; status.info on neutral.0 6.44:1; demo.text on demo.bg 7.36: |
