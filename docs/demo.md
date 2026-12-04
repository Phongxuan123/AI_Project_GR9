# PreOnic · Three-minute MVP demo

Farmers and buying enterprises use PreOnic to track purchase commitments, deposits and milestone decisions in one place.

## Prepare

Use a dedicated SQLite database so the seed leaves existing data alone. In PowerShell, use the same environment for migrations and the dev server.

```powershell
$env:DATABASE_URL = "file:./demo.db"
npm run db:deploy -w server
npm run dev
```

In another terminal run `npm run demo:seed`, then open `http://localhost:5173`. The seed populates a draft, a pending contract, a funded signed contract and a signed contract with a disputed milestone.

## Live flow

| Time | Show |
| --- | --- |
| 0:00–0:45 | Open Contracts. Filter by `signed` to point out the funded coffee contract. Switch back to all statuses and use **New contract** to create a draft with the farmer, buyer, quantity, price, delivery date and 50% / 50% terms. |
| 0:45–1:30 | In the new row, choose **Mark pending** and **Mark signed**. Enter the full amount in **Deposit amount (VND)** and choose **Record deposit**. Point out the two milestone amounts. |
| 1:30–2:20 | Confirm milestone 1 as farmer and enterprise, then release it. Refresh and verify the released amount is still visible. |
| 2:20–3:00 | Find the seeded hồ tiêu contract and show the reason on its disputed milestone. Use the 375 px viewport to show the same controls stacked for mobile. |

Next, define who can resolve a dispute and which decisions should be recorded before adding a resolution flow.
