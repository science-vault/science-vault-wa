const title = document.querySelector('#lesson-title');
const subject = document.querySelector('#lesson-subject');
const status = document.querySelector('#lesson-status');
const body = document.querySelector('#lesson-body');
const actions = document.querySelector('#lesson-actions');
const lessonId = new URLSearchParams(location.search).get('lesson');

function showStatus(message) {
  title.textContent = 'Subscriber lesson';
  subject.textContent = '';
  subject.hidden = true;
  body.replaceChildren();
  status.textContent = message;
  actions.hidden = false;
}

function renderLesson(lesson) {
  const sections = lesson.sections;
  if (typeof lesson.title !== 'string' || typeof lesson.subject !== 'string'
    || !Array.isArray(sections) || sections.length === 0
    || !sections.every(section => typeof section?.heading === 'string'
      && Array.isArray(section.paragraphs)
      && section.paragraphs.every(paragraph => typeof paragraph === 'string'))) {
    showStatus('This lesson could not be displayed.');
    return;
  }

  const content = document.createDocumentFragment();
  for (const section of sections) {
    const heading = document.createElement('h2');
    heading.textContent = section.heading;
    content.append(heading);
    for (const text of section.paragraphs) {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      content.append(paragraph);
    }
  }

  title.textContent = lesson.title;
  subject.textContent = lesson.subject;
  subject.hidden = false;
  body.replaceChildren(content);
  status.textContent = '';
  actions.hidden = true;
}

async function initialiseReader() {
  if (!lessonId || !/^[a-z0-9][a-z0-9-]{0,99}$/.test(lessonId)) {
    showStatus('Open a direct subscriber lesson link to view the lesson.');
    return;
  }

  try {
    const [{ db, observeAccess }, { doc, getDocFromServer, onSnapshot }] = await Promise.all([
      import('./access-client.mjs?v=2026.10.9-classes'),
      import('https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js'),
    ]);
    let stopGrant;
    let expirationTimer;
    let accountVersion = 0;
    let grantVersion = 0;
    function clearExpiry() {
      clearTimeout(expirationTimer);
    }

    observeAccess(state => {
      stopGrant?.();
      clearExpiry();
      const account = ++accountVersion;

      if (state.error) {
        showStatus('Your account could not be checked. Please refresh to try again.');
      } else if (!state.ready) {
        showStatus('Checking lesson access…');
      } else if (!state.user) {
        showStatus('Log in to open subscriber lessons.');
      } else if (!state.user.emailVerified) {
        showStatus('Verify your email address to open subscriber lessons.');
      } else if (state.member?.status !== 'active' || state.member.registrationVersion !== 2) {
        showStatus('An approved Learning Vault account is required.');
      } else {
        showStatus('Checking your membership…');
        stopGrant = onSnapshot(doc(db, 'subscriptionEntitlements', state.user.uid),
          { includeMetadataChanges: true },
          async snapshot => {
            if (account !== accountVersion) return;
            const grant = ++grantVersion;
            clearExpiry();
            if (snapshot.metadata.fromCache) {
              showStatus('Waiting to confirm your membership with Learning Vault.');
              return;
            }

            const membership = snapshot.data();
            const expiry = membership?.accessUntil?.toMillis?.();
            if (membership?.enabled !== true || !(expiry > Date.now())) {
              showStatus('An active membership is required to open this lesson.');
              return;
            }

            function checkExpiry() {
              const remaining = expiry - Date.now();
              if (remaining <= 0) {
                grantVersion++;
                showStatus('Your membership has expired.');
                return;
              }
              expirationTimer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
            }

            checkExpiry();
            showStatus('Opening subscriber lesson…');
            try {
              const lesson = await getDocFromServer(doc(db, 'subscriberLessons', lessonId));
              if (account !== accountVersion || grant !== grantVersion) return;
              if (lesson.exists()) renderLesson(lesson.data());
              else showStatus('This subscriber lesson is unavailable.');
            } catch (error) {
              if (account !== accountVersion || grant !== grantVersion) return;
              showStatus(error?.code === 'permission-denied'
                ? 'This lesson is unavailable with your current membership.'
                : 'The lesson could not be loaded. Please refresh to try again.');
            }
          },
          () => {
            if (account !== accountVersion) return;
            grantVersion++;
            clearExpiry();
            showStatus('Your membership could not be checked. Please refresh to try again.');
          });
      }
    });
  } catch {
    showStatus('The lesson service could not be loaded. Please refresh to try again.');
  }
}

initialiseReader();
