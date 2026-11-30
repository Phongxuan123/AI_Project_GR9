# PRD – PreOnic  (v1)

> Product Requirements Document written for **humans and coding agents**. Everything here was agreed by the team, except items listed under "Open questions" (section 9) and "Decisions taken in review" (section 10), which still need the whole team to confirm. Source: `docs/problem-statement.md` and the PM interview.

**Evidence status:** no user research has been done. No farmer or enterprise has been interviewed. The pains in section 1 are the team's own hypotheses, unverified.

## 1. Goal
PreOnic is a web app for guaranteed-purchase (bao tiêu) agricultural contracts between farmers and small or medium buying enterprises. It lets the two sides create and manage a contract, follow a fixed status flow, and track escrow milestones whose money is released only when both sides confirm. All money is simulated for the demo.

**If we can only do one thing:** create and manage guaranteed-purchase contracts (create, view, edit, delete).

**Demo success criteria (course demo, on localhost):**
1. A user can create a valid contract in under 2 minutes.
2. A contract can go from draft to completed, with every milestone confirmed by both sides.
3. A disputed milestone can never be released.

Real-world success (adoption, money saved): unknown, not measured.

**Hypothesised pains (unverified):**
- Deals are agreed by phone, messages or loose paper, each contract in a different format, hard to check later.
- Many intermediaries make price and terms unclear.
- Each side fears the other: the buyer may not pay in full, the seller may deliver the wrong quantity or quality.
- Farmers lack early warning about weather and crop loss.

## 2. Users & roles
No login in v1. Parties are recorded **by name** on the contract.

| Role | Description | What they can do |
|------|-------------|------------------|
| Farmer | Seller named on a contract (`farmer name`) | Confirm a milestone as the farmer; open a dispute on a milestone |
| Enterprise | Buyer named on a contract (`enterprise name`) | Confirm a milestone as the enterprise; open a dispute on a milestone |

Primary user (farmer or enterprise): not decided, see Open questions. Admin: out of scope.

## 3. User stories & acceptance criteria
Priority uses MoSCoW: **M**ust / **S**hould / **C**ould / **W**on't (this course).

### US-01 (Must) – Manage contracts (CRUD)
**As a** farmer or enterprise, **I want** to create, view, edit and delete a contract, **so that** the deal is recorded in one consistent format.

The main entity is **Contract** (`/api/contracts`). Required fields: product name, quantity (number > 0), unit, price per unit (integer VND > 0), delivery date, farmer name, enterprise name, payment terms (one of `50_50`, `30_70`, `100_delivery`, `100_upfront`). Computed: total value = quantity × price per unit.

Acceptance criteria:
- **AC1:** **Given** I fill the create form with product name "Cà phê Robusta", quantity 500, unit "kg", price per unit 60000, a delivery date, farmer name "Nguyễn Văn A", enterprise name "Công ty B" and payment terms `50_50`, **when** I submit, **then** the contract appears at the top of the list with status `draft` and total value 30000000, and it is still there after F5.
- **AC2:** **Given** any one required field is empty, **when** I submit, **then** I see "<field> is required" (for example "Product name is required"), no request is sent for a client-side check, and the API returns 400 `{ "error": "..." }` if the same body is posted directly.
- **AC3:** **Given** quantity is 0 or negative, or price per unit is 0 or negative, **when** I submit, **then** the API returns 400 `{ "error": "..." }` and nothing is saved.
- **AC4:** **Given** a `draft` contract, **when** I change its product name and save, **then** the list shows the new name and F5 keeps it.
- **AC5:** **Given** a `draft` contract, **when** I click Delete and confirm, **then** it disappears from the list and `GET /api/contracts/:id` returns 404.
- **AC6:** **Given** an id that does not exist, **when** I call `GET /api/contracts/:id`, **then** the API returns 404.
- **AC7:** **Given** a contract whose status is not `draft`, **when** I try to edit or delete it, **then** the API returns 400 `{ "error": "..." }` and the contract is unchanged.

### US-02 (Must) – Contract status flow
**As a** party to a contract, **I want** the contract to follow a fixed status flow, **so that** steps cannot be skipped.

Allowed transitions only: `draft` → `pending`, `pending` → `signed`, `signed` → `completed`, and `draft`/`pending`/`signed` → `cancelled`. `completed` and `cancelled` are final.

Acceptance criteria:
- **AC1:** **Given** a `draft` contract, **when** I request status `pending`, **then** the status is saved as `pending`.
- **AC2:** **Given** a `draft` contract, **when** I request status `signed` (skipping `pending`), **then** the API returns 400 `{ "error": "..." }` and the status stays `draft`.
- **AC3:** **Given** a `completed` or `cancelled` contract, **when** I request any other status, **then** the API returns 400 and the status is unchanged.
- **AC4:** **Given** a `signed` contract with at least one milestone not released, **when** I request `completed`, **then** the API returns 400; **given** all milestones are released, **then** the request succeeds and the status is `completed`.

### US-03 (Must) – Escrow milestones
**As a** party to a contract, **I want** milestones generated from the payment terms when the contract is signed, **so that** payment follows steps both sides can see.

Acceptance criteria:
- **AC1:** **Given** a `pending` contract with payment terms `50_50` and total value 30000000, **when** it becomes `signed`, **then** exactly 2 milestones exist with amounts 15000000 and 15000000.
- **AC2:** **Given** payment terms `30_70` and total value 30000000, **when** the contract becomes `signed`, **then** 2 milestones exist with amounts 9000000 and 21000000; **given** `100_delivery` or `100_upfront`, **then** exactly 1 milestone exists with the full amount.
- **AC3:** **Given** a `signed` contract with total value 30000000, **when** I record a deposit of 10000000, **then** the deposited amount is 10000000; recording a further 25000000 returns 400 `{ "error": "..." }` because the deposited amount may never exceed the total value.
- **AC4:** **Given** a contract that is not `signed`, **when** I record a deposit, **then** the API returns 400.

### US-04 (Must) – Confirm and release
**As a** farmer or enterprise, **I want** a milestone to release its money only after both of us have confirmed it, **so that** neither side acts alone.

Confirmation names the party in the request body: `{ "party": "farmer" }` or `{ "party": "enterprise" }` (no login in v1).

Acceptance criteria:
- **AC1:** **Given** a milestone confirmed only by the farmer, **when** a release is requested, **then** the API returns 400 `{ "error": "..." }` and the milestone stays unreleased.
- **AC2:** **Given** a milestone confirmed by both sides, not disputed, and deposited amount minus already released amount is at least the milestone amount, **when** a release is requested, **then** the milestone is marked released and the contract's released amount increases by the milestone amount.
- **AC3:** **Given** both sides confirmed but the deposited amount minus the released amount is less than the milestone amount, **when** a release is requested, **then** the API returns 400 and nothing is released.
- **AC4:** **Given** a confirm request whose party is neither `farmer` nor `enterprise`, **then** the API returns 400.

### US-05 (Must) – Dispute
**As a** farmer or enterprise, **I want** to open a dispute on a milestone with a reason, **so that** its money is not released while we disagree.

Acceptance criteria:
- **AC1:** **Given** an unreleased milestone, **when** either side opens a dispute with reason "Wrong quantity delivered", **then** the milestone shows as disputed and the reason is stored.
- **AC2:** **Given** an empty reason, **when** I open a dispute, **then** I see "Reason is required" and the API returns 400.
- **AC3:** **Given** a disputed milestone confirmed by both sides, **when** a release is requested, **then** the API returns 400 and nothing is released.
- **AC4:** **Given** a milestone that is already released, **when** I try to open a dispute, **then** the API returns 400.

### US-06 (Should) – Browse and search products
**As a** user, **I want** to browse and search a product list, **so that** I can find products.

Acceptance criteria:
- **Given** a product list with "Cà phê", "Tiêu" and "Gạo", **when** I type "cà" in the search box, **then** only "Cà phê" is shown (case-insensitive).

### US-07 (Should) – Search and filter contracts by status
**As a** user, **I want** to search and filter contracts by status, **so that** I can find a contract quickly.

Acceptance criteria:
- **Given** several contracts in different statuses, **when** I filter by a status, **then** I see only contracts in that status.

### US-08 (Should) – Show platform commission
**As a** user, **I want** to see the 3% platform commission on each contract, **so that** I know the platform fee.

Acceptance criteria:
- **Given** a contract with total value 30000000, **when** I view it, **then** I see a platform commission of 900000 (3%), displayed only and not deducted.

### US-09 (Could) – Messaging between the two sides
**As a** party, **I want** to message the other side, **so that** we can talk about the deal.
Acceptance criteria: **Given** time remains after all Must and Should stories, **when** the team picks this story, **then** its criteria are written first. Not built otherwise.

### US-10 (Could) – Weather alerts for farmers
**As a** farmer, **I want** weather alerts, **so that** I get early warning.
Acceptance criteria: same as US-09. Not built otherwise.

### US-11 (Could) – Ratings after completion
**As a** party, **I want** to rate the other side after completion, **so that** others can judge reliability.
Acceptance criteria: same as US-09. Not built otherwise.

### Won't (this course)
Each of these is **not built**. Acceptance criterion for all: **Given** the v1 product, **when** a user looks for the feature, **then** it does not exist.
- US-12 (Won't) – Real payment gateway
- US-13 (Won't) – Login and user accounts (Session 7 at the earliest)
- US-14 (Won't) – Mobile app
- US-15 (Won't) – Push notifications
- US-16 (Won't) – Real-time chat
- US-17 (Won't) – Admin back office
- US-18 (Won't) – Logistics tracking
- US-19 (Won't) – AI or IoT features

## 4. Data model (first version)
Derived from the stories above. Field names beyond the agreed contract fields are provisional.

| Entity | Key fields | Relations |
|--------|-----------|-----------|
| Contract | id, product name, quantity, unit, price per unit, delivery date, farmer name, enterprise name, payment terms, status, deposited amount, released amount (total value and commission are computed) | 1–n Milestone |
| Milestone | id, contract, step, amount, confirmed by farmer, confirmed by enterprise, released, disputed | n–1 Contract; 0–1 Dispute |
| Dispute | id, milestone, reason, opened by (farmer or enterprise), created at | 1–1 Milestone |

## 5. Main screens / flow
Screens were not designed yet. The flow implied by the stories:
1. Create a contract (US-01), status `draft`.
2. Move it through `pending` and `signed` (US-02); milestones are generated and the deposit is recorded (US-03).
3. Both sides confirm each milestone; money is released (US-04), or a side opens a dispute (US-05).
4. When all milestones are done, the contract becomes `completed`.

## 6. Non-functional requirements
- A user can create a valid contract in under 2 minutes (demo success criterion 1).
- Invalid status transitions and releases of disputed or half-confirmed milestones are rejected (US-02, US-04, US-05).
- Web on desktop and laptop first. No mobile app.

## 7. Out of scope
Real payment gateway, login and user accounts (Session 7 at the earliest), mobile app, push notifications, real-time chat, admin back office, logistics tracking, AI or IoT features. See US-12 to US-19.

## 8. Constraints
- Stack (fixed): React + Vite + TypeScript, Node.js + Express + TypeScript, Prisma + SQLite, zod.
- Platform commission: 3% of the contract value.
- All money is simulated: escrow is only numbers in the database.
- Team of 4 students, part-time, about 7 weeks planned. Demo date and time already used: unknown.
- Runs on localhost for the demo.

## 9. Open questions
1. **How does a dispute end, and who decides?** Undecided. In v1 a disputed milestone stays disputed and cannot be released; there is no admin and no resolution flow (US-05, US-17).
2. Primary user: farmer or enterprise? No evidence yet.
3. Are the pain hypotheses true? Their sources are unknown. Will the team interview 3–5 people, and through what channel? Access to real users is unknown.
4. Demo date and time already used. The problem statement says 9 weeks; the team plans about 7.
5. Is holding funds for others legally restricted in Vietnam? Unknown (the demo uses simulated money only).
6. Do farmers use devices and accept electronic contracts? Unverified.
7. Final screen list and layout.

## 10. Decisions taken in review
These resolve earlier open questions so that every acceptance criterion can be tested. They were written during the PRD review and still need the whole team to confirm.
- Required contract fields, validation rules and money in integer VND are as listed under US-01.
- A contract can be edited or deleted only while `draft` (US-01 AC4, AC5, AC7).
- Status transitions are as listed under US-02; `completed` needs every milestone released.
- Milestones per payment term: `50_50` → 50% + 50%; `30_70` → 30% + 70%; `100_delivery` and `100_upfront` → one milestone of 100% (US-03).
- Without login, a confirmation names the party in the request body. This is an honour system for v1 and gives no real identity check.
- The 3% commission is only displayed, not deducted at release (US-08).
- A release also needs enough deposited money (US-04 AC3).
