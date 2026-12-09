# Lab 07 read-only source review

Reviewed the application, workflow and dependency declarations at `4e30690`. The observations below describe defensive impact and mitigation. Verification uses source inspection, package advisories and regression assertions.

| Location at baseline | Severity | Observation and defensive change |
| --- | --- | --- |
| `server/src/routes/contracts.ts:95–134,243–330` | H | v1 has no caller identity. Draft writes and milestone party selection have no ownership check. Introduce authenticated actors, ownership and participant authorization together before shared deployment. |
| `server/src/schemas/contract.ts:11–47,80–89`, `server/src/schemas/milestones.ts:20–32` | M | Contract fields lack business-size bounds and derived money is not checked against the Prisma Int range. Apply field and total bounds before persistence and guard legacy contracts before escrow writes. |
| `server/src/app.ts:5–9` | L | The API identifies Express and lacks response headers for content sniffing, framing and referrer policy. Apply the headers at the API boundary. |
| `server/src/app.ts:16–23` | M | The error boundary turns supported parser errors into 500 and forwards the raw error object to the server logger. Keep expected 4xx responses generic and exclude request, database and stack detail from logs. |
| `server/src/routes/contracts.ts:275–299,310–330` | M | Release serialization covers only releases in one process. The database does not enforce release prerequisites at write time. Fence release and dispute writes with database predicates. |
| `server/src/routes/contracts.ts:96–195,249–262` | M | Other state-changing routes validate status before a separate write. This review records a remaining consistency concern pending a broader state-transition transaction design. |

The router uses Prisma model operations and parsed Zod fields. Input fields and the dispute reason render as React text. The app has no account table, password flow, custom CORS middleware or runtime shell execution. The list response selects fields explicitly, without raw Prisma metadata. Repository history checks and scanner evidence are recorded in the report.
