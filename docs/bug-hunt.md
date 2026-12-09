# Lab 08 bug hunt

The sandbox baseline `545c79e` passed clean installation, 118 server tests, 23 client tests, five E2E tests and both typechecks. Diagnosis used the reported symptoms, the sandbox source and its tests. The application in this repository was outside the patch's scope.

| Bug | Type | Root location in sandbox | Initial failures → passing regression cases | Approx. elapsed |
| --- | --- | --- | --- | --- |
| BH1 | Input validation | `server/src/schemas/milestones.ts:53` | 2 → 2 | 54 s |
| BH2 | Client state | `client/src/pages/contracts-page.tsx:118–123` | 1 → 1 | 53 s |
| BH3 | Presentation | `client/src/components/contract-form.tsx:28` | 1 → 1 | 57 s |
| BH4 | Input validation | `server/src/schemas/contract.ts:56` | 2 → 3, including the leap-day control | 51 s |
| BH5 | Collection query | `server/src/routes/contracts.ts:67–73` | 1 → 1 | 44 s |

Elapsed time is measured from the start of each test cycle to its green result and fix commit. Seven assertions failed at baseline across eight added cases. The valid leap day already passed. The first hypothesis held in all five cases. No other symptom was reproduced in this pass.

## BH1 · Vietnamese dispute reason rejected

1. **Reproduce.** `npm test -w server -- bh1-dispute-reason` failed both 200- and 500-character cases with `Reason must be at most 500 characters`. Red commit `eaad450`.
2. **Isolate.** Supertest reached the API without the form. The response text pointed to the schema. A Node check measured 200 string units and 600 UTF-8 bytes for the same sample.
3. **Hypothesis.** The schema counts UTF-8 bytes where the user-facing limit and form use string units.
4. **Fix.** Use the schema's length check after trim. The maximum remains 500, aligned with the form. Fix commit `948e479`.
5. **Regression.** `npm test -w server -- bh1-dispute-reason us-05-dispute` passed 22 cases. The new cases verify the saved text, including exactly 500 units.

## BH2 · Deleting the edited draft leaves the edit form open

1. **Reproduce.** `npm test -w client -- bh2-delete-edited-contract` failed. The list showed `No contracts yet.` while the form still showed `Save changes`. Red commit `4a26a0c`.
2. **Isolate.** The fetch stub returned 204 and the list refreshed. The page's delete-success callback omitted the reset used by the other form actions.
3. **Hypothesis.** A successful delete of the selected draft leaves both the edit ID and form fields in memory.
4. **Fix.** Reset the form after successful deletion when its contract is the one being edited. Fix commit `8b6ded7`.
5. **Regression.** `npm test -w client` passed 24 cases at this step. The test checks that Save disappears, Create returns and the product field is empty.

## BH3 · Reversed 30/70 payment label

1. **Reproduce.** `npm test -w client -- bh3-payment-label` failed. The selected value was `30_70`, while the display value was `70% / 30% (30_70)`. Red commit `559cb87`.
2. **Isolate.** The server maps `30_70` to a first installment of 30. The form and table use the same client label map.
3. **Hypothesis.** The shared client label reverses the order while the API value keeps its meaning.
4. **Fix.** Put 30% first in the shared label. Fix commit `6911e40`.
5. **Regression.** `npm test -w client` passed 25 cases. The test checks both the value and the label.

## BH4 · Impossible delivery dates roll into the next month

1. **Reproduce.** `npm test -w server -- bh4-calendar-date` reported two failures. The API returned `2026-03-03` for `2026-02-31` and `2026-05-01` for `2026-04-31`. The valid leap-day case passed. Red commit `69f71ec`.
2. **Isolate.** The date was already changed in the HTTP response. A Node UTC conversion reproduced the rollover and the schema only checked whether the parsed timestamp was NaN.
3. **Hypothesis.** A finite timestamp can represent a different calendar date once JavaScript normalizes the submitted day.
4. **Fix.** Require the UTC date to round-trip to the input. Fix commit `37b6c6d`.
5. **Regression.** `npm test -w server -- bh4-calendar-date contracts-crud` passed 28 cases. The test also checks that an invalid submission leaves the collection empty and a valid `2028-02-29` round-trips.

## BH5 · Cancelled contract missing from the collection

1. **Reproduce.** `npm test -w server -- bh5-cancelled-list` failed. Both the transition and detail request succeeded, while the collection returned only the active draft. Red commit `baff4c2`.
2. **Isolate.** The mismatch preceded client rendering. The Prisma collection query excluded cancelled rows.
3. **Hypothesis.** The unconditional collection filter discards the terminal state even when the UI requests all statuses.
4. **Fix.** Return all contracts in the collection so the explicit, existing UI filter can select a status. Fix commit `84774ef`.
5. **Regression.** `npm test -w server -- bh5-cancelled-list status-flow` passed 12 cases. The collection test requires both the draft and the cancelled record.

## Lessons

- Pair label tests with values. BH3 passed the value assertion while the display assertion failed.
- Preserve validation boundaries with a representative fixture and an exact-limit control. BH1's prior suite covered length without exposing byte-versus-string semantics.
- Check the rendered form and list separately after a write. BH2's refreshed list concealed stale form state.
- Compare public API surfaces before changing the UI. BH4's response already contained the wrong date, and BH5's detail and collection responses narrowed the defect to one query.

## Prompts and tools

For each symptom, define the smallest failing assertion, run it and commit it. Then ask which boundary produced the observation, state a hypothesis and make the smallest source change that tests it. Isolation used the assertions, targeted source searches and Node probes for UTF-8 length and UTC date parsing. No temporary logs were needed.

[Patch](bug-hunt/sandbox-fixes.patch) · [Regression test copies](bug-hunt/regression-tests/)

The final sandbox at `84774ef` passed 124 server tests, 25 client tests, five E2E tests and both typechecks. The patch is the sandbox's `git diff baseline..HEAD -- server client` and includes the same five regression files distributed separately. The original sandbox tests stayed unchanged.
