/* إعدادات Firebase (مفاتيح الويب علنية بطبيعتها؛ الحماية من firestore.rules).
   مشروع: bank-elhaz-a19e7 — خطة Spark المجانية. */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDhKHDSIPp8U5sSzYpISuFT9Jwr7Ko4EVw',
  authDomain: 'bank-elhaz-a19e7.firebaseapp.com',
  projectId: 'bank-elhaz-a19e7',
  storageBucket: 'bank-elhaz-a19e7.firebasestorage.app',
  messagingSenderId: '944612634904',
  appId: '1:944612634904:web:0ec91e48e3c924e6a76e6d',
};

/** مزودات الدخول المفعّلة فعليًا في لوحة Firebase. فيسبوك يبقى false لحد ما يتفعّل من لوحة Meta. */
export const PROVIDERS = { google: true, facebook: false } as const;

export const ONLINE_ENABLED = true;
