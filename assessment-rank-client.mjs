import { db } from './access-client.mjs?v=2026.10.9-classes';
import { assessmentRanks } from './assessment-ranks.mjs';
import { collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, query, where, writeBatch } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

const taskPath = (code, taskId) => ['classes', code, 'tasks', taskId];
const releaseRef = (code, taskId) => doc(db, ...taskPath(code, taskId), 'rankRelease', 'current');

export async function prepareRanks(code, task) {
  const [students, attempts] = await Promise.all([
    getDocsFromServer(collection(db, 'classes', code, 'students')),
    getDocsFromServer(query(collection(db, 'classes', code, 'progress'), where('taskId', '==', task.id))),
  ]);
  return assessmentRanks(
    attempts.docs.map(result => ({ ...result.data(), id: result.id })),
    new Set(students.docs.map(student => student.id)),
    task,
  );
}

export async function publishRanks(code, taskId, rows) {
  const release = crypto.randomUUID();
  const batch = writeBatch(db);
  batch.set(releaseRef(code, taskId), { release });
  for (const { uid, ...marks } of rows) {
    batch.set(doc(db, ...taskPath(code, taskId), 'privateRanks', uid), { release, ...marks });
  }
  await batch.commit();
}

export async function withdrawRanks(code, taskId) {
  await deleteDoc(releaseRef(code, taskId));
}

export async function ownRank(code, taskId, uid) {
  try {
    const result = await getDocFromServer(doc(db, ...taskPath(code, taskId), 'privateRanks', uid));
    return result.data();
  } catch (error) {
    if (error.code === 'permission-denied') return undefined;
    throw error;
  }
}
