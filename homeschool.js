(() => {
  const key = 'learning-vault-homeschool-year7-week1';
  const find = id => document.getElementById(id);
  const activities = Array.from(document.querySelectorAll('[data-complete]'));
  const quizzes = Array.from(document.querySelectorAll('[data-lesson]'));
  const notes = find('parent-notes');
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    find('storage-status').textContent = 'Saved progress could not be loaded.';
  }

  const checkpoints = Array.from(document.querySelectorAll('[data-checkpoint]'));
  const submitted = {};
  for (const form of checkpoints) {
    const stage = form.dataset.checkpoint;
    submitted[stage] = saved.submitted?.[stage] === true;
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (submitted[stage] || !form.reportValidity()) return;
      submitted[stage] = true;
      save();
    });
  }

  function render() {
    const remaining = activities.filter(activity => !activity.checked);
    const next = find('next-lesson');
    find('completion').textContent = (activities.length - remaining.length)
      + ' of ' + activities.length + ' activities complete.';
    next.hidden = !remaining.length;
    if (remaining.length) {
      const article = remaining[0].closest('article');
      next.href = '#' + article.id;
      next.textContent = 'Next: ' + article.querySelector('h3').textContent;
    }

    const scores = {
      starting: { answered: 0, correct: 0, total: 0 },
      practice: { answered: 0, correct: 0, total: 0 },
      review: { answered: 0, correct: 0, total: 0 },
    };
    const revisit = new Set();
    const answers = {};
    for (const quiz of quizzes) {
      const stage = quiz.dataset.stage;
      const score = scores[stage];
      score.total++;
      const feedback = quiz.querySelector('.feedback');
      const selection = quiz.querySelector('input:checked');
      feedback.textContent = '';
      if (!selection) continue;
      answers[quiz.dataset.lesson] = selection.value;
      if (stage !== 'practice' && !submitted[stage]) continue;
      score.answered++;
      if (selection.value === quiz.dataset.answer) {
        score.correct++;
        feedback.textContent = 'Correct. ' + feedback.dataset.explanation;
      } else {
        if (stage === 'review' || (stage === 'practice' && !submitted.review)) revisit.add(quiz.dataset.topic);
        feedback.textContent = (stage === 'practice' ? 'Try again. ' : 'Revisit this idea. ') + feedback.dataset.explanation;
      }
    }

    for (const form of checkpoints) {
      const stage = form.dataset.checkpoint;
      const done = submitted[stage];
      const score = scores[stage];
      for (const fieldset of form.querySelectorAll('fieldset')) fieldset.disabled = done;
      form.querySelector('button').disabled = done;
      find(stage + '-status').textContent = done
        ? 'Submitted. ' + score.correct + ' of ' + score.total + ' correct.'
        : '';
      const title = stage === 'starting' ? 'Starting quiz' : 'End-of-week review';
      find(stage + '-progress').textContent = done
        ? title + ' — ' + score.correct + ' of ' + score.total + ' correct.'
        : title + ' pending.';
    }
    const practice = scores.practice;
    find('quiz-progress').textContent = practice.answered + ' of ' + practice.total
      + ' lesson questions answered. ' + practice.correct + ' currently correct.';
    const list = find('revisit');
    list.replaceChildren();
    for (const topic of revisit.size ? revisit : ['No topics to revisit yet.']) {
      const item = document.createElement('li');
      item.textContent = topic;
      list.append(item);
    }
    find('print-notes').textContent = notes.value || 'No parent notes recorded.';
    return { completed: activities.filter(activity => activity.checked).map(activity => activity.dataset.complete), answers, submitted, notes: notes.value };
  }

  function save() {
    const progress = render();
    try {
      localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      find('storage-status').textContent = 'Progress is available until you reload or close this page.';
    }
  }

  const completed = Array.isArray(saved.completed) ? saved.completed : [];
  for (const activity of activities) {
    activity.checked = completed.includes(activity.dataset.complete);
    activity.addEventListener('change', save);
  }
  for (const quiz of quizzes) {
    for (const option of quiz.querySelectorAll('input')) {
      option.checked = saved.answers?.[quiz.dataset.lesson] === option.value;
      option.addEventListener('change', save);
    }
  }
  notes.value = typeof saved.notes === 'string' ? saved.notes.slice(0, 2000) : '';
  notes.addEventListener('input', save);
  const print = find('print-record');
  print.hidden = false;
  print.addEventListener('click', () => window.print());
  render();
})();
