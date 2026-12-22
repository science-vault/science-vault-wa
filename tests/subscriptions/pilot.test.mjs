import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { initializeApp, deleteApp } from 'firebase/app';
import { applyActionCode, connectAuthEmulator, createUserWithEmailAndPassword, getAuth, sendEmailVerification, signOut } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, setDoc, Timestamp } from 'firebase/firestore';
import { pilotId, pilotLesson } from './physics-pilot.mjs';

const projectId = 'demo-learning-vault';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(authHost ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
assert.match(firestoreHost ?? '', /^(127\.0\.0\.1|localhost):\d+$/);

const test = await initializeTestEnvironment({ projectId, firestore: {
  rules: readFileSync('firestore.rules', 'utf8'),
}});
const app = initializeApp({ projectId, apiKey: 'demo-key' });
try {
  const auth = getAuth(app);
  const authOrigin = 'http://' + authHost;
  connectAuthEmulator(auth, authOrigin, { disableWarnings: true });

  const db = getFirestore(app);
  const [host, port] = firestoreHost.split(':');
  connectFirestoreEmulator(db, host, Number(port));
  const lessonRef = doc(db, 'subscriberLessons', pilotId);
  const cases = [
    { name: 'free', expected: false },
    { name: 'physics', subjects: ['Physics ATAR'], expected: true },
    { name: 'chemistry', subjects: ['Chemistry ATAR'], expected: false },
    { name: 'all', subjects: [], allAccess: true, expected: true },
    { name: 'expired', subjects: ['Physics ATAR'], expired: true, expected: false },
  ];

  await test.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'subscriberLessons', pilotId), pilotLesson);
  });

  for (const scenario of cases) {
    const email = scenario.name + '@example.test';
    const { user } = await createUserWithEmailAndPassword(auth, email, 'test-only-password');
    await sendEmailVerification(user);
    const codes = await fetch(authOrigin + '/emulator/v1/projects/' + projectId + '/oobCodes');
    assert.ok(codes.ok);
    const challenge = (await codes.json()).oobCodes.find(code => code.email === email);
    assert.ok(challenge, 'Expected a verification code for ' + email);
    await applyActionCode(auth, challenge.oobCode);
    await user.reload();
    assert.equal(user.emailVerified, true);
    await user.getIdToken(true);

    await test.withSecurityRulesDisabled(async context => {
      const admin = context.firestore();
      await setDoc(doc(admin, 'members', user.uid), { status: 'active', registrationVersion: 2 });
      if (scenario.subjects) {
        await setDoc(doc(admin, 'subscriptionEntitlements', user.uid), {
          enabled: true,
          accessUntil: Timestamp.fromMillis(Date.now() + (scenario.expired ? -3600000 : 3600000)),
          allAccess: scenario.allAccess === true,
          subjects: scenario.subjects,
        });
      }
    });

    if (scenario.expected) {
      assert.deepEqual((await getDocFromServer(lessonRef)).data(), pilotLesson);
    } else {
      await assertFails(getDocFromServer(lessonRef));
    }
    await signOut(auth);
    console.log(scenario.name + ': ' + (scenario.expected ? 'lesson available' : 'access denied'));
  }
} finally {
  await deleteApp(app);
  await test.cleanup();
}
