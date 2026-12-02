/* اختبار قواعد Firestore على الـ emulator (46 حالة).
   تشغيل (محتاج Java 11+ و firebase-tools@13 و @firebase/rules-unit-testing و firebase):
     firebase emulators:exec --only firestore --project demo-x "node tests/rules.test.mjs"
   مع firebase.json فيه emulators.firestore.port = 8765 و rules = firestore.rules. */
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
const env = await initializeTestEnvironment({ projectId: 'demo-x', firestore: { rules: readFileSync('firestore.rules','utf8'), host:'127.0.0.1', port:8765 } });
let pass=0, fail=0;
const t = async (name, p) => { try { await p; pass++; console.log('ok  ', name);} catch(e){ fail++; console.log('FAIL', name, String(e.message).slice(0,100)); } };
const A = env.authenticatedContext('alice').firestore(), B = env.authenticatedContext('bob').firestore(), anon = env.unauthenticatedContext().firestore();
const prof = (o={}) => ({ coins: 1000, xp: 0, wins: 0, games: 0, streak: 0, friendCode:'AAA111', lastWrite: serverTimestamp(), ...o });
await t('anon cannot read player', assertFails(getDoc(doc(anon,'players/alice'))));
await t('anon cannot write player', assertFails(setDoc(doc(anon,'players/alice'), prof())));
await t('alice creates own profile', assertSucceeds(setDoc(doc(A,'players/alice'), prof())));
await t('bob cannot create alice profile', assertFails(setDoc(doc(B,'players/alice'), prof())));
await t('bob reads alice profile', assertSucceeds(getDoc(doc(B,'players/alice'))));
await t('create with 2M coins denied', assertFails(setDoc(doc(A,'players/alice2'), prof({coins:2000000}))));
await t('update too soon (<5s) denied', assertFails(updateDoc(doc(A,'players/alice'), {coins:1100, lastWrite: serverTimestamp()})));
await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),'players/alice'), {coins:1000,xp:0,wins:0,games:0,streak:0,friendCode:'AAA111',lastWrite:new Date(Date.now()-60000)}); });
await t('normal update ok', assertSucceeds(updateDoc(doc(A,'players/alice'), {coins:1500, xp:50, games:1, lastWrite: serverTimestamp()})));
await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),'players/alice'), {coins:1500,xp:50,wins:0,games:1,streak:0,friendCode:'AAA111',lastWrite:new Date(Date.now()-60000)}); });
await t('coin jump 5M denied', assertFails(updateDoc(doc(A,'players/alice'), {coins:5000000, lastWrite: serverTimestamp()})));
await t('friendCode change denied', assertFails(updateDoc(doc(A,'players/alice'), {friendCode:'ZZZ999', lastWrite: serverTimestamp()})));
await t('stale lastWrite denied', assertFails(updateDoc(doc(A,'players/alice'), {coins:1600, lastWrite: new Date()})));
await t('daily gift first time ok', assertSucceeds(updateDoc(doc(A,'players/alice'), {coins:1600, lastDaily: serverTimestamp(), streak:1, lastWrite: serverTimestamp()})));
await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),'players/alice'), {coins:1600,xp:50,wins:0,games:1,streak:1,friendCode:'AAA111',lastDaily:new Date(Date.now()-3600000),lastWrite:new Date(Date.now()-60000)}); });
await t('daily gift again within 20h denied', assertFails(updateDoc(doc(A,'players/alice'), {coins:1700, lastDaily: serverTimestamp(), streak:2, lastWrite: serverTimestamp()})));
await t('bob cannot update alice', assertFails(updateDoc(doc(B,'players/alice'), {coins: 1100})));
await t('friend create denied without request', assertFails(setDoc(doc(B,'players/alice/friends/bob'), {x:1})));
await t('alice adds friend entry for self', assertSucceeds(setDoc(doc(A,'players/alice/friends/bob'), {x:1})));
await t('bob cannot read alice friends', assertFails(getDoc(doc(B,'players/alice/friends/bob'))));
await t('friend request alice->bob ok', assertSucceeds(setDoc(doc(A,'friendRequests/alice_bob'), {from:'alice',to:'bob'})));
await t('friend request wrong id denied', assertFails(setDoc(doc(A,'friendRequests/zzz'), {from:'alice',to:'bob'})));
await t('bob can accept (write own side + alice side)', assertSucceeds(setDoc(doc(B,'players/alice/friends/bob'), {x:1})));
await t('carol cannot read request', assertFails(getDoc(doc(env.authenticatedContext('carol').firestore(),'friendRequests/alice_bob'))));
await t('nearby write own with 5-char hash', assertSucceeds(setDoc(doc(A,'nearby/alice'), {geohash:'sv8wr'})));
await t('nearby bad hash denied', assertFails(setDoc(doc(A,'nearby/alice'), {geohash:'sv8wrxyz'})));
await t('bob cannot write alice nearby', assertFails(setDoc(doc(B,'nearby/alice'), {geohash:'sv8wr'})));
await t('room create by host', assertSucceeds(setDoc(doc(A,'rooms/ABC'), {hostId:'alice',maxPlayers:4,players:[{uid:'alice'}],status:'lobby',code:'ABC'})));
await t('room create spoof host denied', assertFails(setDoc(doc(B,'rooms/XYZ'), {hostId:'alice',maxPlayers:4,players:[],status:'lobby',code:'XYZ'})));
await t('room 5 players denied', assertFails(setDoc(doc(A,'rooms/R5'), {hostId:'alice',maxPlayers:5,players:[],status:'lobby',code:'R5'})));
await t('guest joins (update)', assertSucceeds(updateDoc(doc(B,'rooms/ABC'), {players:[{uid:'alice'},{uid:'bob'}]})));
await t('guest 5 players denied', assertFails(updateDoc(doc(B,'rooms/ABC'), {players:[1,2,3,4,5]})));
await t('guest cannot delete room', assertFails(deleteDoc(doc(B,'rooms/ABC'))));
await t('host writes state', assertSucceeds(setDoc(doc(A,'rooms/ABC/state/s'), {v:1})));
await t('guest cannot write state', assertFails(setDoc(doc(B,'rooms/ABC/state/s'), {v:2})));
await t('guest reads state', assertSucceeds(getDoc(doc(B,'rooms/ABC/state/s'))));
for (const ty of ['roll','declineBuy','chooseAuction','auctionBid','declineBuild','closeCard','manage'])
  await t('guest action '+ty, assertSucceeds(addDoc(collection(B,'rooms/ABC/actions'), {type:ty,seat:1,uid:'bob',ts:serverTimestamp()})));
await t('action bad type denied', assertFails(addDoc(collection(B,'rooms/ABC/actions'), {type:'hack',seat:1,uid:'bob'})));
await t('action spoof uid denied', assertFails(addDoc(collection(B,'rooms/ABC/actions'), {type:'roll',seat:1,uid:'alice'})));
await t('guest cannot read actions', assertFails(getDoc(doc(B,'rooms/ABC/actions/x'))));
await t('host deletes action path read ok', assertSucceeds(getDoc(doc(A,'rooms/ABC/actions/x'))));
await t('friendCodes create own', assertSucceeds(setDoc(doc(A,'friendCodes/AAA111'), {uid:'alice'})));
await t('friendCodes spoof denied', assertFails(setDoc(doc(B,'friendCodes/BBB222'), {uid:'alice'})));
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup(); process.exit(fail?1:0);
