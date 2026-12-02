import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG, ONLINE_ENABLED } from './config';

export const isOnlineConfigured = () => ONLINE_ENABLED && !!FIREBASE_CONFIG.apiKey && !!FIREBASE_CONFIG.projectId;

const app = isOnlineConfigured() ? (getApps()[0] ?? initializeApp(FIREBASE_CONFIG)) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
