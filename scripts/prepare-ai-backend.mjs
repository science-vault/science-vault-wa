// Builds a separate Firebase Functions package, NEVER publishes or deploys it.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';
import {sourceMatches} from '../learning-vault-assets/ai-marking-2027/moderation-core.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const check=process.argv.includes('--check'),out=check?fs.mkdtempSync(path.join(os.tmpdir(),'lv-ai-backend-')):path.join(root,'.ai-backend-build');
if(!check&&fs.existsSync(out))throw Error('Output already exists. Move the previous .ai-backend-build before creating another.');
const f=path.join(out,'functions');fs.mkdirSync(f,{recursive:true});
try{
 const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')),bank=read('learning-vault-assets/ai-marking-2027/rubric-bank.json'),mapping=new Map(bank.masteryMappings.map(r=>[r.questionId,r])),cache=new Map(),rows=[];
 for(const base of [...bank.records,...bank.allocationDrafts]){
  // Initial provider is text-only; do not include visual candidates.
  if(base.visuals||!/^practice-studio-[a-z0-9-]+\.json$/.test(base.bank))continue;
  if(!cache.has(base.bank))cache.set(base.bank,new Map(read(base.bank).map(q=>[q.id,q])));
  const question=cache.get(base.bank).get(base.id);if(!sourceMatches(base,question))continue;
  rows.push({base,question,mapping:mapping.get(base.id)||null});
 }
 if(!rows.length)throw Error('No source-linked candidates. Rebuild rubric bank first.');
 const files=['scripts/ai-backend/firebase-entry.mjs','scripts/ai-backend/store.mjs','scripts/ai-backend/review-store.mjs','scripts/ai-backend/manual-review.mjs','learning-vault-assets/marking-workflow-2027/core.mjs','scripts/ai-backend/http.mjs','scripts/ai-backend/provider.mjs','scripts/ai-marking-service.mjs','scripts/written-evidence-service.mjs','learning-vault-assets/ai-marking-2027/core.mjs','learning-vault-assets/ai-marking-2027/quota-core.mjs','learning-vault-assets/ai-marking-2027/moderation-core.mjs','learning-vault-assets/ai-marking-2027/mastery-core.mjs','learning-vault-assets/progress-2027/scopes.js','learning-vault-assets/progress-2027/core.js','access-policy.mjs'];
 for(const p of files){const target=path.join(f,p);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,p),target)}
 fs.writeFileSync(path.join(f,'private-catalogue.json'),JSON.stringify(rows));fs.writeFileSync(path.join(f,'package.json'),JSON.stringify({name:'learning-vault-ai-marking-backend',private:true,type:'module',main:'scripts/ai-backend/firebase-entry.mjs',engines:{node:'22'},dependencies:{'firebase-admin':'^13.0.0','firebase-functions':'^6.0.0'}},null,2));
 fs.writeFileSync(path.join(out,'firebase.json'),JSON.stringify({functions:[{source:'functions',codebase:'ai-marking',runtime:'nodejs22',ignore:['node_modules','.git','*.local','.env*','*.log']}]},null,2));
 console.log('AI backend package audit:',JSON.stringify({textCandidates:rows.length,mapped:rows.filter(x=>x.mapping).length,files:files.length,live:false,writes:false,providerConnected:false,emulatorTested:false}));
 if(!check)console.log('Prepared .ai-backend-build; no installation, Firebase deployment or API calls made.');
}finally{if(check)fs.rmSync(out,{recursive:true,force:true})}
