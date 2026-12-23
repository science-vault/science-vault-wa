# Adaptive progress analytics
The student results page and teacher classes page present formative scope-level adaptive evidence. These are browser-calculated practice results, not mastery or psychometrically scaled scores.

## Existing class records
Class sharing uses the existing immutable /classes/{code}/progress/{attemptId} rule. Only a selected enrolled class receives a compact summary (no answers), with earned/max both zero; existing grade displays exclude the marker. Students may explicitly opt in to future class sharing for one subject from their browser and stop that setting later. Cross-device student history can read the student's own class-shared summaries; teachers can read only records in their own approved classes. Class rules must already be published in the project. Authenticated end-to-end verification requires approved student and teacher accounts.

## Private account storage (requires owner activation)
The repository firestore.rules includes the new, self-only /members/{uid}/adaptiveReports/{attemptId} collection. GitHub Pages publication does not deploy Firestore rules. The project owner must review and test the rule changes (including a Firebase emulator test for own-vs-other student reads and teacher denial), then publish these rules to the existing science-vault-wa Firebase project. Prefer the Firebase Console Rules editor or the authenticated Firebase CLI, using the exact existing rules file rather than replacing it with a fragment. Do not enable public reads. Prior to publication, the student dashboard handles permission-denied and retains local and class-shared results. After activation, students can opt in to private saving, upload browser summaries in batches and access summaries on another device. Detailed feedback and question exposure remain browser-local. Stopping future sync does not erase existing documents.

## Parent/carer report
A signed-in student can print or save a PDF report (optionally including their display name). It does not expose individual answers, account IDs, class codes or an unauthenticated sharing URL. A separate verified guardian account/consent and revocation workflow is intentionally not part of this release.

## Regression tests
Run node --test tests/progress-analytics.test.cjs. The Pages build invokes it from lesson-catalogue-foundation.test.cjs against the artifact. Tests use mock Firebase/DOM and do not contact the production project.
