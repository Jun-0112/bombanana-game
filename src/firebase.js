import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// 这是你的 Firebase 项目配置（来自 Firebase 控制台）
const firebaseConfig = {
  apiKey: "AIzaSyDqDsTFmj6t5jm-h7toSygMSmir-Q1cLEY",
  authDomain: "bombanana-aff1f.firebaseapp.com",
  databaseURL: "https://bombanana-aff1f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "bombanana-aff1f",
  storageBucket: "bombanana-aff1f.firebasestorage.app",
  messagingSenderId: "713851583145",
  appId: "1:713851583145:web:12e0b9b2eb39c37b2147b8",
  measurementId: "G-7EK16308SL"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
