// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB8zr2o4Drgp5gFnB_JTy7CU4mIByHpGfM",
  authDomain: "bandeng-presto.firebaseapp.com",
  projectId: "bandeng-presto",
  storageBucket: "bandeng-presto.firebasestorage.app",
  messagingSenderId: "796137583280",
  appId: "1:796137583280:web:9e9054bba9d054f0254175",
  measurementId: "G-K90R8TPHHK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);