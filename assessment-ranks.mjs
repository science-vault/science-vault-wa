// Use the earliest eligible submission per enrolled student.
export function assessmentRanks(attempts, enrolled, task) {
  const first = new Map();
  for (const attempt of attempts) {
    if (!enrolled.has(attempt.studentUid) || attempt.kind !== 'quiz'
      || attempt.completed !== true || attempt.selfReported !== false || attempt.manualCount !== 0
      || attempt.course !== task.course || attempt.yearGroup !== task.yearGroup
      || !Number.isFinite(attempt.earned) || !Number.isFinite(attempt.max)
      || attempt.earned < 0 || attempt.earned > attempt.max || attempt.max <= 0
      || !attempt.createdAt) continue;
    const previous = first.get(attempt.studentUid);
    const compareTime = previous && (attempt.createdAt.seconds - previous.createdAt.seconds
      || attempt.createdAt.nanoseconds - previous.createdAt.nanoseconds);
    if (!previous || compareTime < 0 || (compareTime === 0 && attempt.id < previous.id)) {
      first.set(attempt.studentUid, attempt);
    }
  }
  const sorted = [...first.values()].sort((a, b) => b.earned - a.earned);
  if (sorted.some(result => result.max !== sorted[0].max)) {
    throw Error('These submissions have different maximum marks. Review the attempts before publishing.');
  }
  const total = sorted.length;
  if (total < 2) throw Error('At least two eligible submissions are needed to publish a class rank.');
  if (total > 499) throw Error('This assessment has too many results for one release.');
  const middle = Math.floor(total / 2);
  const median = (sorted[middle].earned + sorted[Math.floor((total - 1) / 2)].earned) / 2;
  let rank = 1;
  return sorted.map((attempt, index) => {
    if (index && sorted[index - 1].earned !== attempt.earned) rank = index + 1;
    return { uid: attempt.studentUid, rank, total, score: attempt.earned, max: attempt.max, median };
  });
}
