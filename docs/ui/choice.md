# Contracts layout decision

The group vote uses the four PRD criteria below. The recorded scores are the AI-assisted technical assessment of both prototypes and their 375 px captures.

| Criterion | A · Filtered list | B · Delivery cards |
| --- | --- | --- |
| Fewest steps for the main flow (US-01–US-05) | 3 · One status filter and next actions in each row. | 2 · Actions are visible, but finding a particular status requires scanning the cards. |
| Important information visible (US-01, US-03–US-05) | 3 · Amount, status and parties can be compared in a single row. | 2 · The delivery date dominates the card, which makes status and value less prominent. |
| 375 px usability | 2 · The list wraps without page overflow. Each row still needs space for parties, terms and controls. | 2 · Cards are readable, but the floating action overlaps the second status badge in the capture. |
| Fit with the existing app | 3 · The list can use the existing table and action handlers. | 2 · Replacing the table with cards would break existing row-based locators. |
| Total | **11 / 12** | **8 / 12** |

Use A's filter and list as the foundation, with B's status badges and stacked mobile details. Each contract remains a `<tr>` inside a `<table>` so the current browser tests and data relationships hold.
