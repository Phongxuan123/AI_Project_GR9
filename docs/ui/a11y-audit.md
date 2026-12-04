# Contracts accessibility audit

Scope covers the Contracts screen, its shared styles, the form, filter, milestone and dispute controls. Baseline locations refer to `main` at `6e822a7`.

| Severity | Baseline finding | Change and verification |
| --- | --- | --- |
| High | `client/src/pages/contracts-page.tsx:483` used a placeholder as the only deposit label. | A visible label is associated with the amount input. The state suite and the 375 px browser spec verify the control's name. |
| High | `client/src/styles.css:18` and `:20` forced a horizontal table scroll, hiding status and actions at narrow widths. | The responsive table wraps into cards while retaining table roles. The 375 px browser spec checks page width before and after opening dispute controls. |
| High | `client/src/pages/contracts-page.tsx:312` presented loading as a plain paragraph. | The list exposes busy state and a loading status. A deferred API response in the state suite checks both. |
| Medium | `client/src/pages/contracts-page.tsx:252`, `:280` and `:462` had invalid flags without error descriptions. | Error messages have their own IDs and are linked with `aria-describedby`. Form and dispute validation continue to pass the original tests. |
| Medium | `client/src/pages/contracts-page.tsx:155` scrolled to Edit without moving keyboard focus into the form. | Edit and New contract move focus to Product name. The keyboard spec enters through New contract and verifies the focus ring on each target. |
| Medium | `client/src/styles.css:9` used a light control border (`#cbd2d9` on white) and defined no app-level keyboard ring. | The new border passes 3:1 on white and a themed ring is visible while tabbing. The browser spec inspects computed focus styles. |
| Medium | `client/src/pages/contracts-page.tsx:330` left the action column header unnamed. | Every column has a header and actions use real buttons. The browser spec finds the table rows by role and verifies all visible button names. |
| Medium | `client/src/pages/contracts-page.tsx:403–411` showed “Confirm as …” with the different accessible label “Confirm milestone N as …”. Lighthouse flagged this comparison on the first pass. | The visible label now includes the milestone number. The accessible name comes from the same text, so the original browser locators remain valid. |

The 375 × 667 browser check used Tab, Shift+Tab, Enter, Space and keyboard text entry. It also checked labels and button names with the dispute form open. There are no content images in the Contracts screen. Audit screenshots are documentation assets.

## Lighthouse

Lighthouse 13.7.0 on headless Chrome measured **100/100** at both [1280 × 900](lighthouse-desktop.json) and [375 × 667](lighthouse-mobile.json), with zero failed scored audits after the milestone-label change. The threshold is 90/100. The API was running and seeded with all four Vietnamese examples.

```sh
npx --yes lighthouse@13.7.0 http://localhost:5173 --only-categories=accessibility --chrome-flags="--headless" --preset=desktop --screenEmulation.width=1280 --screenEmulation.height=900 --screenEmulation.deviceScaleFactor=1 --output=json --output-path=docs/ui/lighthouse-desktop.json
npx --yes lighthouse@13.7.0 http://localhost:5173 --only-categories=accessibility --chrome-flags="--headless" --screenEmulation.mobile --screenEmulation.width=375 --screenEmulation.height=667 --screenEmulation.deviceScaleFactor=1 --output=json --output-path=docs/ui/lighthouse-mobile.json
```

[Final desktop](final-desktop.png) · [Final 375 px](final-mobile.png) · [API stopped](error-state.png)

Remaining improvements are tracked as [feedback drafts](mvp-feedback.md), including reducing the amount of tabbing after a status action and placing a rejected action near its originating control.
