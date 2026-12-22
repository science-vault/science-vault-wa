const status = document.querySelector('#membership-status');

async function initialiseMembership() {
  try {
    const [{ db, observeAccess }, { doc, onSnapshot }] = await Promise.all([
      import('./access-client.mjs?v=2026.10.9-classes'),
      import('https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js'),
    ]);

    let stopMembership;
    let expirationTimer;
    observeAccess(state => {
      stopMembership?.();
      clearTimeout(expirationTimer);

      if (state.error) {
        status.textContent = 'Your account could not be loaded. Please refresh to try again.';
      } else if (!state.ready) {
        status.textContent = 'Checking membership…';
      } else if (!state.user) {
        status.textContent = 'Log in to see your membership.';
      } else if (!state.user.emailVerified) {
        status.textContent = 'Verify your email address to use subscriber access.';
      } else if (state.member?.status !== 'active' || state.member.registrationVersion !== 2) {
        status.textContent = 'Complete registration and wait for account approval to use subscriber access.';
      } else {
        stopMembership = onSnapshot(
          doc(db, 'subscriptionEntitlements', state.user.uid),
          { includeMetadataChanges: true },
          snapshot => {
            clearTimeout(expirationTimer);
            if (snapshot.metadata.fromCache) {
              status.textContent = 'Waiting to confirm your membership with Learning Vault.';
              return;
            }

            const membership = snapshot.data();
            const expiresAt = membership?.accessUntil?.toMillis?.();
            function render() {
              const remaining = expiresAt - Date.now();
              if (!membership?.enabled || !(remaining > 0)) {
                status.textContent = 'You currently have a free account.';
                return;
              }

              status.textContent = membership.allAccess === true
                ? 'All-access membership is active.'
                : 'Active subjects: ' + (Array.isArray(membership.subjects) ? membership.subjects.join(', ') : 'none');
              expirationTimer = setTimeout(render, Math.min(remaining, 2147483647));
            }
            render();
          },
          () => {
            clearTimeout(expirationTimer);
            status.textContent = 'Membership could not be verified. Please refresh to try again.';
          },
        );
      }
    });
  } catch {
    status.textContent = 'Membership could not be loaded. Please refresh to try again.';
  }
}

initialiseMembership();
