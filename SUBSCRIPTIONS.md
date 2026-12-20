# Learning Vault memberships

The membership page reuses the existing Firebase account and approval flow. The two planned paid options are single subject and all access. Checkout and prices must be configured separately.

## Protected lesson access

The new Firestore collections are independent of existing member and classroom data.

- `subscriptionEntitlements/{uid}`: `enabled` (boolean), `accessUntil` (Firestore timestamp), `allAccess` (boolean), and `subjects` (array of subject strings). The account owner can read the grant. Use trusted server code to write it.
- `subscriberLessons/{lessonId}`: `subject` (string matching the entitlement), plus private lesson data. Listing and client writes are denied. The pilot reader at `subscriber-lesson.html?lesson=your-lesson-id` fetches the document from the server. Use a lowercase slug up to 100 characters. Store `title` and `subject` as strings and `sections` as an array of maps with a string `heading` and a `paragraphs` array of strings.

Deploy the Firestore rules to a test project and verify with approved, pending, expired, and cross-subject accounts. An approved and email-verified account needs an enabled, unexpired grant for the requested subject or all access. Test anonymous access, self-grant writes, and subscriber-lesson listing. The public lesson reader still loads its existing GitHub Pages files.

## Before enabling subscriptions

1. Seed a test lesson and entitlement in a test Firebase project. Keep subscriber lesson content and private media outside GitHub Pages. Treat existing public copies and Git history as public.
2. Configure Stripe test-mode products and prices. Connect authenticated Checkout and the customer portal. A verified Stripe webhook should update grants from current subscription state, including renewals, cancellations and expiration.
3. Verify success, cancellation, renewal and wrong-subject access end to end. Publish prices and enable live checkout after the test flow passes.

## Local Physics pilot

Run from the repository root with Node and Java installed:

```sh
npm install --prefix tests/subscriptions
npx --yes --package firebase-tools@14.27.0 firebase emulators:exec --only auth,firestore --project demo-learning-vault 'node tests/subscriptions/pilot.test.mjs'
```

The test seeds a demonstration lesson and checks free, Physics, Chemistry, all-access and expired memberships with email-verified accounts in the Auth emulator.
