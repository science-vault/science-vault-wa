// Deploy only after explicit owner approval. This initial package is read-only.
import {readFileSync} from 'node:fs';
import {initializeApp,getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {createFirestoreBackend} from './store.mjs';
import {makeManualReview} from './manual-review.mjs';
import {makeReviewStore} from './review-store.mjs';
import {makeBackendHandler} from './http.mjs';
if(!getApps().length)initializeApp();
const rows=JSON.parse(readFileSync(new URL('../../private-catalogue.json',import.meta.url),'utf8'));
const catalogue=new Map(rows.map(r=>[r.base.id,r]));
const db=getFirestore(),backend=createFirestoreBackend({db,auth:getAuth(),catalogue});
// Strictly disabled initial deployment. Never enable from a query parameter or browser.
const live=false,writes=false;
const reviews=makeReviewStore({db,backend,catalogue,enabled:writes});
const manual=makeManualReview({db,backend,catalogue,enabled:writes});
const handler=makeBackendHandler({backend,reviews,manual,live,writes,provider:null});
// No provider secret binding is present in this initial package. No warm instances.
export const lvAiMarking=onRequest({region:'australia-southeast1',maxInstances:1,minInstances:0,concurrency:1,timeoutSeconds:45,memory:'256MiB'},handler);
