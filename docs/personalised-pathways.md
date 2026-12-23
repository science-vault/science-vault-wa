# Personalised learning pathways
The student dashboard and My results page provide a suggested next-action plan over the same 259 core scopes that the adaptive assessment and independent checks use. The pathway reads account-specific browser lesson, adaptive, targeted, mastery and revision records and available cloud adaptive summaries. It never writes a mastery status or grades. No external AI service or new student data transfer is used.

- Incomplete adaptive/targeted activities can be resumed.
- A due initial pass routes to the independent retention check (the original 24-hour gate remains in place).
- Weak sampled evidence suggests a real mapped lesson, targeted practice or reassessment. Lesson title/topic similarity is heuristic, and missing skill labels fall back to scope-based learning.
- Strong targeted practice (4/5) recommends adaptive reassessment; a strong adaptive result can recommend the reserved initial independent check. Neither practice threshold certifies mastery.
- A used failed independent form remains review evidence. Fresh teacher-assessed evidence is needed; the pathway does not re-award mastery using exposed questions.
- If an independently secure scope later shows weak practice, the pathway recommends review without changing the existing secure-at-follow-up record.
- Five-question practice uses existing authored adaptive bank items and prioritises available missed skill labels and unexposed IDs. Questions displayed in targeted practice (including abandoned sets) count as exposed for subsequent adaptive attempts. An in-progress adaptive assessment for that scope must be completed before targeted practice; an in-progress targeted set must be completed or explicitly discarded before another adaptive attempt.
- Detailed targeted feedback and exposure are browser-local. Private cross-device sync of adaptive summaries still requires the previously prepared Firebase rules to be activated. Class-shared summaries can guide the pathway but do not contain item/skill detail.
- Regression tests: node --test tests/personalised-pathways.test.cjs. They exercise all 259 scope banks and mapped lessons in the Pages artifact, plus mock account and UI transitions.
