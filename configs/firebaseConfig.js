// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import { getDatabase } from 'firebase/database';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD-aYspXhC_pCWs_99Cbbm9EuaWISIH0rc",
  authDomain: "arduiknows.firebaseapp.com",
  databaseURL: "https://arduiknows-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "arduiknows",
  storageBucket: "arduiknows.firebasestorage.app",
  messagingSenderId: "737387474624",
  appId: "1:737387474624:web:ac12c6f0c2e4a4e548c725"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);