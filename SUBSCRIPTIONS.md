# Learning Vault memberships

The membership page reuses the existing Firebase account and approval flow. The two planned paid options are single subject and all access. Checkout and prices must be configured separately.

## Protected lesson access

The new Firestore collections are independent of existing member and classroom data.

- `subscriptionEntitlements/{uid}`: `enabled` (boolean), `accessUntil` (Firestore timestamp), `allAccess` (boolean), and `subjects` (array of subject strings). The account owner can read the grant. Use trusted server code to write it.
- `subscriberLessons/{lessonId}`: `subject` (string matching the entitlement), plus private lesson data. The reader must fetch by document ID. Listing and client writes are denied.

Deploy the Firestore rules to a test project and verify with approved, pending, expired, and cross-subject accounts. An approved and email-verified account needs an enabled, unexpired grant for the requested subject or all access. Test anonymous access, self-grant writes, and subscriber-lesson listing. The public lesson reader still loads its existing GitHub Pages files.

## Before enabling subscriptions

1. Store new subscriber lessons and their private media outside GitHub Pages and wire the reader to fetch them only after sign-in. Treat existing public copies and Git history as public.
2. Configure Stripe test-mode products and prices. Connect authenticated Checkout and the customer portal. A verified Stripe webhook should update grants from current subscription state, including renewals, cancellations and expiration.
3. Verify success, cancellation, renewal and wrong-subject access end to end. Publish prices and enable live checkout after the test flow passes.
