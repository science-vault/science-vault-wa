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

    let answered = 0;
    let correct = 0;
    const revisit = [];
    const answers = {};
    for (const quiz of quizzes) {
      const feedback = quiz.querySelector('.feedback');
      const selection = quiz.querySelector('input:checked');
      feedback.textContent = '';
      if (!selection) continue;
      answers[quiz.dataset.lesson] = selection.value;
      answered++;
      if (selection.value === quiz.dataset.answer) {
        correct++;
        feedback.textContent = 'Correct. ' + feedback.dataset.explanation;
      } else {
        revisit.push(quiz.closest('article').querySelector('h3').textContent);
        feedback.textContent = 'Try again. ' + feedback.dataset.explanation;
      }
    }
    find('quiz-progress').textContent = answered + ' of ' + quizzes.length
      + ' checks answered. ' + correct + ' currently correct.';
    const list = find('revisit');
    list.replaceChildren();
    for (const topic of revisit.length ? revisit : ['No topics to revisit yet.']) {
      const item = document.createElement('li');
      item.textContent = topic;
      list.append(item);
    }
    find('print-notes').textContent = notes.value || 'No parent notes recorded.';
    return { completed: activities.filter(activity => activity.checked).map(activity => activity.dataset.complete), answers, notes: notes.value };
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
