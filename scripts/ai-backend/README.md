# Learning Vault WA — AI marking backend (Stage 10)

This is a separate, disabled Firebase Functions package. GitHub Pages does not publish the server directory or generated private catalogue. No credentials, API calls, Firebase writes or deployments have been made by this build.

## Preparation (owner or developer)
1. Build the existing adaptive and rubric catalogues (the Pages workflow already does this): `node scripts/build-adaptive-studio.cjs` then `node scripts/build-ai-marking-rubrics.mjs`.
2. Run `node scripts/prepare-ai-backend.mjs` in a clean checkout. The generated .ai-backend-build directory is local only; do not commit it. It contains a separate firebase.json and functions package. Install dependencies and run emulator tests in an isolated test project before any deployment.
3. Confirm your Firebase project, Australian region, billing plan, privacy and school/student-data obligations, budget and retention policy. Do not deploy or enable paid services until the owner explicitly approves. Firebase can incur hosting, database and function costs independent of AI API costs.
4. Initial Functions entry is deliberately read-only, with both live and permanent writes hard-coded false. It exports one HTTP function, lvAiMarking; the status action requires a verified owner ID token. The package does not change your existing firestore.rules or Firebase config.
5. A future activation must configure server-only policy and verified entitlement records, review source rubrics through the owner approval route, provision a provider secret through Secret Manager, choose an explicitly priced model and review provider retention terms. The adapter supports text-only Structured Outputs; image marking is not supported. No actual student submissions are permitted before this.
6. Use a separate emulator and verify revoked tokens, permissions, concurrent quota reservations, duplicate requests, rejected malformed results, cost overruns and recovery from a failed settlement. Do not use real student information for testing. Then test read-only readiness and a tiny approved paid pilot separately.

## Server-only collections
- aiMarkingConfig/policy (enabled false, halted false, providerApproved false, siteMonthlyMicros 0, maxRequestMicros 0, maxPendingPerLearner 1 until owner approval)
- aiMarkingEntitlements/{uid}: server-verified membership plan, version, status, validUntil
- aiMarkingApprovals/{questionId}: current source-linked owner approval and revision
- aiMarkingReservations/{hashed UID and request ID}: unique reservation and reconciled charge
- aiMarkingSiteMonths, aiMarkingLearnerMonths, aiMarkingLearnerLocks: transactional accounting
- aiMarkingFinalReviews and aiWrittenEvidence: private final review and evidence; no current browser write path or live student records
All default Firestore client access is denied; use Admin SDK only. Never place keys, tokens, student answers or real private records in GitHub or static Pages assets. In production implement an authenticated reviewer interface, immutable audit trail, explicit withdrawal/revocation workflow, server-side retention and reconciliation jobs, and authorized student/teacher/parent report read paths. The current review evidence publisher only operates on a separately established final review record; it does not create that record.

The quota adapter reserves a conservative integer micro-USD ceiling before a paid call and conservatively books unknown provider charges. A real provider may exceed an estimated ceiling: actual cost is booked and new reservations halted. This is not a guarantee of total cloud spend. Keep live safeguards disabled until real provider terms and costs are confirmed.
