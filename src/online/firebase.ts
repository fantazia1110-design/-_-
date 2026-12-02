import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG, ONLINE_ENABLED } from './config';

export const isOnlineConfigured = () => ONLINE_ENABLED && !!FIREBASE_CONFIG.apiKey && !!FIREBASE_CONFIG.projectId;

const app = isOnlineConfigured() ? (getApps()[0] ?? initializeApp(FIREBASE_CONFIG)) : null;
export const auth = app ? getAuth(app) : null;
/* شبكات الموبايل (واي فاي/داتا) أحيانًا بتقطع قنوات الـ WebChannel: نكتشف ونحوّل لـ long polling تلقائيًا */
export const db = app ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }) : null;
