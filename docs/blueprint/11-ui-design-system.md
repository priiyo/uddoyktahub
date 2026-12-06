# UI Design System Specification

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Brand direction
**"Grounded growth."** UddoyktaHub should feel like a serious national institution that is warm and close to its users. It is a place where a first-time entrepreneur from Rangpur and a bank's CSR manager both feel respected.

**Visual sources:**
* Bangladesh's green, as a deep, calm teal-green that reads as trust and growth.
* Turmeric gold, as the accent for progress and achievement.
* Warm off-white backgrounds instead of cold grey.

**Avoid:** template dashboards, stock-photo heroes and neon gradients.

**Signature elements:**
* The value-chain ribbon (Learn → Build → Launch → Earn → Scale), with stage colours used across journeys.
* Subtle geometric patterns inspired by nakshi kantha stitching, used only in empty states and headers.
* Real-looking but clearly sample Bangladeshi content.

Working brand name: "UddoyktaHub Bangladesh" (AP-14 open).

## 2. Design tokens
All colour pairs used for text pass WCAG 2.2 AA (sheet *Contrast Check*).

| Group | Token | Value | Usage |
|---|---|---|---|
| color | brand.primary | #0F5C4D | Deep teal-green – trust, growth (primary actions, active nav) |
| color | brand.primary-hover | #0B4A3E |  |
| color | brand.accent | #E8A33D | Warm turmeric gold – highlights, value-chain progress, badges |
| color | brand.ink | #14213D | Headings and dark surfaces |
| color | neutral.0 | #FFFFFF | Surface |
| color | neutral.50 | #F7F7F4 | App background (warm off-white) |
| color | neutral.100 | #EFEEE9 | Subtle fills |
| color | neutral.300 | #CFCDC4 | Borders |
| color | neutral.500 | #8A877C | Muted text (on white ≥ 3:1, large text only) |
| color | neutral.700 | #4A4840 | Body text secondary (≥ 7:1) |
| color | neutral.900 | #1C1B17 | Body text |
| color | status.success | #1E7B4F | Paid, approved, completed |
| color | status.warning | #9A5B00 | Pending, due soon |
| color | status.danger | #B42318 | Failed, rejected, disputed |
| color | status.info | #1F5FA8 | Informational |
| color | demo.bg | #FFF4D6 | DEMO ribbon / simulated-service banners |
| color | demo.border | #E8A33D |  |
| color | demo.text | #6B4A00 |  |
| color | stage.learn | #1F5FA8 | Value-chain stage colour |
| color | stage.build | #6E4BB5 |  |
| color | stage.launch | #9A5B00 |  |
| color | stage.earn | #1E7B4F |  |
| color | stage.scale | #0F5C4D |  |
| font | family.bn | "Noto Sans Bengali", "Hind Siliguri", sans-serif | Bangla UI text; line-height 1.6–1.7 |
| font | family.en | "Inter", "Noto Sans", system-ui, sans-serif | Latin UI text; line-height 1.5 |
| font | family.display | "Noto Serif Bengali" (BN) / "Fraunces" (EN) | Large marketing headings only |
| font | family.mono | "JetBrains Mono", monospace | IDs, references, codes |
| type | scale | 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48 px | Base 16 px; Bangla body never below 15 px |
| space | scale | 4, 8, 12, 16, 24, 32, 40, 48, 64, 80 px | 4-px base grid |
| radius | scale | sm 6 · md 10 · lg 16 · full 9999 px |  |
| shadow | scale | sm 0 1px 2px / md 0 4px 12px / lg 0 12px 32px (ink at 8–12%) |  |
| breakpoint | sm | 360 px | Minimum supported width (SRS §2.4) |
| breakpoint | md | 768 px |  |
| breakpoint | lg | 1024 px |  |
| breakpoint | xl | 1280 px |  |
| breakpoint | 2xl | 1536 px |  |
| grid | columns | 4 (sm) / 8 (md) / 12 (lg+) | Gutter 16 px (sm) / 24 px (lg); max content 1280 px |
| motion | duration | 120 ms (micro) / 200 ms (panel) / 320 ms (page) | Respect prefers-reduced-motion |

| Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|
| brand.primary | neutral.0 | 7.9 | 4.5 | PASS |
| neutral.900 | neutral.50 | 16.06 | 4.5 | PASS |
| neutral.700 | neutral.0 | 9.16 | 7 | PASS |
| neutral.500 | neutral.0 | 3.6 | 3 | PASS |
| status.success | neutral.0 | 5.25 | 4.5 | PASS |
| status.warning | neutral.0 | 5.43 | 4.5 | PASS |
| status.danger | neutral.0 | 6.57 | 4.5 | PASS |
| status.info | neutral.0 | 6.44 | 4.5 | PASS |
| demo.text | demo.bg | 7.36 | 4.5 | PASS |
| neutral.0 | brand.primary | 7.9 | 4.5 | PASS |
| brand.ink | brand.accent | 7.41 | 4.5 | PASS |
| neutral.0 | brand.ink | 15.97 | 4.5 | PASS |

## 3. Typography: Bangla and English
* **Bangla:** Noto Sans Bengali for UI, with Hind Siliguri as fallback.
  * Body text at least 15 px, line-height 1.6–1.7, because Bangla conjuncts and matras need vertical room.
  * Never letter-space Bangla. Avoid all-caps styling in English labels that sit next to Bangla.
* **English:** Inter at the same optical size.
* **Mixed text:** in mixed-script strings the Bangla font comes first in the stack, so digits and Latin fall back cleanly.
* **Numbers:** shown in Bangla digits in the bn locale (optional per field: IDs and references always use Latin digits).
* **Currency:** "৳" prefix, with lakh/crore grouping in bn (১২,৩৪,৫৬৭) and international grouping in en.
* **Scale:** 12/14/16/18/20/24/30/36/48 px. Headings are semibold, not bold, for Bangla.

## 4. Layout, spacing and grid
* **Spacing:** 4-px base grid.
* **Columns:** 4 columns at 360 px, 8 at 768 px and 12 from 1024 px. Maximum content width 1280 px.
* **Dashboards:** KPI row (2–4 tiles), then a primary chart or queue, then secondary widgets. On mobile, a single column.
* **Cards:** 16 px radius and soft shadows. One primary action per card.

## 5. Components
* **Buttons:**
  * Variants: primary (teal), secondary (outline), tertiary (text), danger, and DEMO-action (gold outline with a DEMO badge).
  * Sizes 36 and 44 px; loading state; icon-left optional.
* **Forms:**
  * Labels always visible (no placeholder-only labels); helper text; bilingual error text under the field.
  * Required fields are marked with "*" and the words "required" or "আবশ্যক".
  * Mobile number input with a +880 prefix; OTP input as 6 boxes.
* **Cards:** listing card, course card, KPI tile, status card and profile card. Verification badges have a "what was checked" tooltip (FR-MKT-008).
* **Tables:**
  * Sticky header; zebra rows off; row hover; sortable columns.
  * Filter bar above the table, and a bulk-action bar when rows are selected.
  * Become stacked cards on mobile.
* **Navigation:** workspace side navigation with stage colour accents; breadcrumb in deep pages; bottom tabs on mobile.
* **Modals:** used only for focused tasks. Focus is trapped; Esc closes; destructive confirmations need a typed reason.
* **Notifications:** toasts (auto-dismiss after 5 s, except errors), the notification centre, and inline banners. DEMO banners use the demo palette.
* **Status indicators:**
  * One StatusChip with a colour, an icon and a text label, so meaning never relies on colour alone.
  * Order statuses (10), verification, moderation and payment states, plus prototype A–E badges in admin views.

## 6. Dashboards: consistency across all 20
* Every dashboard uses the same header: title, organization context and date filter.
* Every dashboard has the same widget kit and the same empty, loading and error states.
* Each workspace has its own accent colour: Learn blue, Build violet, Launch amber, Earn green, Scale teal, Govern ink.
* UI-only widgets show a dashed border and a "UI only – not functional" label. Simulated widgets show the DEMO badge.

## 7. Accessibility (WCAG 2.2 AA)
* **Contrast:** text at least 4.5:1, large text and UI components at least 3:1.
* **Focus:** a visible focus ring (2 px, teal with an offset).
* **Keyboard:** full keyboard access, with a skip-to-content link.
* **Screen readers:**
  * Correct `lang` attribute per locale and on mixed-language fragments.
  * Live regions announce toasts and status changes.
  * Charts have text summaries and table alternatives.
* **Interaction:**
  * Targets at least 24×24 CSS px (44 px recommended on touch).
  * No drag-only interactions: every drag on the canvas or kanban has a button alternative.
  * Error messages are linked to their fields.
* **Motion:** respects reduced-motion settings.
* **Testing:** axe-core in CI, plus manual NVDA/TalkBack checks on key journeys.

## 8. Reference websites (patterns only, no copying)
* **Learning:** 10 Minute School, Shikho, Coursera for Business.
* **Service marketplace:** Upwork, Fiverr.
* **Local commerce and payments:** Daraz, bKash, SSLCommerz.
* **Guided launch:** Shopify.
* **Calm premium dashboards:** Stripe, Linear.
* **Institutional tone:** Startup Bangladesh, SME Foundation.
