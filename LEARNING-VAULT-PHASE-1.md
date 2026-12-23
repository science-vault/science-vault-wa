# Learning Vault foundation: content and data quality
## Current inventory (23 December 2026)
The existing 2027 curriculum planner manifests contain 8,880 unique lesson routes across 60 year/subject combinations (Years 7–10: 960 each; Year 11: 2,580; Year 12: 2,460). These are inventory entries, not an assertion of 100% syllabus completeness or reviewed educational quality.
- Public curriculum catalogue uses the same data as the teacher planner. It shows live inventory counts, filters and stable lesson links.
- The build test compares every planner entry against the current lesson reader, verifies required files in the deploy artifact, rejects duplicate IDs and validates every compressed Physics teaching document.
- Authored Business ATAR course modules are kept separately from legacy source references. Updated Year 12 Human Biology inventory reflects the current reader.
- Lesson links retain the destination through account sign-in. Existing Firebase account and subject permissions remain enforced.
## Lesson authoring standard
A lesson is ready for editorial approval only when it has:
1. A specific learning intention and observable success criteria mapped to a current syllabus descriptor or content point.
2. A short retrieval activity addressing a relevant prerequisite.
3. Explicit teaching: coherent concept explanations, examples, vocabulary, and accurate labelled diagrams where relevant.
4. A fully worked I Do example and supported We Do application (including units, reasoning and checking for numerical work).
5. Independent You Do practice with non-repeated, subject-appropriate questions and detailed feedback/solutions; senior courses include original exam-style questions and marks.
6. A short exit check tied to the success criteria, and recommendations for revisiting misconceptions.
7. Accessibility (alt text, keyboard controls, legible mobile layout), valid references and no unauthorised copyrighted material.
Metadata present is not evidence of a passing content review. Keep content status as unreviewed until a human subject expert checks it.
## Curriculum verification
Use SCSA's current WA P–10 Curriculum and Assessment Outline and current ATAR syllabuses. For each verified descriptor, record syllabus version, course/year, descriptor identifier or authored reference, evidence lesson IDs, reviewer/date and coverage status (not started, partial, taught, assessed). Count unique verified required descriptors once; only then calculate syllabus coverage against the complete official descriptor denominator. Do not infer syllabus completion from number of lessons.
## Data foundation
Firebase Auth and Firestore already exist for accounts, classes and submitted work. Existing membership/paid lesson access is in draft PR #24; do not merge or deploy payment changes as part of this content fix. The current static site remains unsuitable for storing confidential lesson content or student records in public GitHub files. A client-side gate is not a secrecy boundary.
Use the canonical lesson identity as `year|course|lessonId` (plus immutable contentRevision for attempts). Catalogue content and private records must be separate. The next database migration should introduce validated server-controlled lesson metadata, per-question correct answers/feedback, learning attempts with timestamps and scoring mode, dashboard summaries, class membership and explicitly authorised parent-child links.
- Preserve existing account and class rules; apply least privilege. Students only access their own detailed records, teachers only authorised class records, parents only explicitly linked children. No public student rankings or personal records.
- Progress should distinguish student-reported completion, automatic quiz marks, and teacher-verified scores.
- Do not store student data in public GitHub, URL parameters or unauthenticated browser storage. No real account data is used in tests.
- Validate production security rules in Firestore emulator before migrating; test cross-account denial, access expiry, revoked access, and role changes. Production database migration/Stripe setup not performed during this catalogue release.
## Remaining work
Descriptor-by-descriptor verification and individual lesson editorial review (including media/diagrams and assessment quality) remain outstanding. The source audit does not establish that every lesson's instructional content or quiz is correct. Test approved student and teacher accounts after deployment; signed-out browser testing verifies the expected login gate only.
