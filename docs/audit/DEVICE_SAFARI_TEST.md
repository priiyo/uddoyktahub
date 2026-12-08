# Phone and Safari check (08 Dec 2026)

Boss asked for the live prototype to be checked on real phones and Safari.

## What was tested

| Check | How | Result |
|---|---|---|
| All 138 routes, phone profiles | `node scripts/device-sweep.mjs "<device>" en/bn` — Playwright device profiles (mobile user agent, touch, real screen size and pixel ratio) on Chrome: Galaxy S9+ 320px (EN+BN), Galaxy S24 360px (BN), iPhone SE 375px (EN+BN), iPhone 17 402px (BN), Pixel 8 412px (EN), iPhone 17 Pro Max 440px (EN), iPad Mini 768px (EN+BN) | Clean after fixes: no side-scroll, no console errors, no crashes, no form field under 16px |
| All 138 routes, Safari engine | `xvfb-run -a python3 scripts/webkit-sweep.py <w> <h> en/bn` — WebKitGTK 2.x (the open-source WebKit engine that Safari is built on) at 320 EN, 320 BN, 375 EN, 375 BN, 390 EN, 768 EN (re-run after the glass navigation merge: 320 EN, 375 BN) | Clean: no side-scroll, no crash, no JS errors; Bangla font (Hind Siliguri) renders correctly |
| Touch journeys | `e2e/mobile-touch.spec.ts`, 7 tests × 5 devices = 35: public menu, language switch, sign-in by tap, workspace drawer, bottom dialog fits screen, marketplace filter sheet + sort, order chat input on screen, Bangla widths | 35/35 pass |
| Regression | full e2e suite on production build | 207/207 pass (172 old + 35 new) |

## Bugs found and fixed

1. **iPhone zooms the page when you tap a field** (66 pages). iOS Safari zooms in when a field's text is under 16px; ours were 12.5–15.5px. Fix: on touch screens all fields use 16px (`globals.css`, `@media (pointer: coarse)`).
2. **Side-scroll on small Android phones (320px)**: mentor sessions page, marketplace (sort box), seller page header when signed in. Fix: grids now start with `grid-cols-1` (190 grids), marketplace sort box narrower on phones, header spacing and language icon tightened below 360px.
3. **Bangla header too wide on 400–640px phones when signed in** ("ওয়ার্কস্পেস খুলুন" label). Fix: label shows from 640px; icon button below.
4. **Portfolio delete button invisible on phones** (only appeared on mouse hover). Fix: always visible on touch screens.
5. **Order chat box height** used `100vh`, which on iPhone Safari includes the hidden toolbar area, so the send box could sit under the toolbar. Fix: `100dvh`.
7. **New glass header (landed on main during this check) overflowed at 320px** (logo + language + "Get started"). Fix: below 360px the header shows the logo mark only. Also checked: the new mobile bottom dock does not cover dialog buttons or the order chat box (tests added), and its blur renders in WebKit.
6. **No iPhone home-screen icon** (iOS ignores SVG icons). Added `apple-touch-icon.png` (180px).

## Not covered (honest limits)

- **No physical phone and no real iOS Safari.** The cloud cannot reach real devices, and Apple's Safari only runs on Apple hardware. WebKitGTK shares Safari's engine (layout, CSS, JS) but not iOS-only behaviour: the collapsing address bar, the notch/home-bar safe areas, the on-screen keyboard pushing content, iOS date/select pickers, momentum scroll, and Apple font hinting.
- For real-device proof: open https://uddoyktahub.vercel.app on an iPhone (Safari) and an Android phone (Chrome), or use a real-device cloud such as BrowserStack/LambdaTest (paid). Suggested 10-minute hand check: sign in, open the menu, switch to Bangla, open a dialog, type in a form field (page must not zoom), send an order message with the keyboard open, add the site to Home Screen.
- Old iPhones: the styles (Tailwind 4) need Safari 16.4+ (iOS 16.4, March 2023). Older iPhones will show broken styling.


## Recheck 08 Dec 2026 (after the redesigns)

Re-ran on the production build after today's UI changes: device profiles iPhone SE 320 BN, iPhone 13 390 EN, Pixel 7 412 BN, Galaxy S9+ 320 EN, iPad 810 EN (136 pages each) and WebKitGTK at 390 BN and 1280 EN (136 pages each). All clean: no side-scroll, no console errors, no field under 16 px. Touch tests 35/35 pass. The new AI card, assistant page, sign-in/sign-up pages and dock were included. Real-phone hand check is still pending.
