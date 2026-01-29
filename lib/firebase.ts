import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyCioGctUFlFtjqwQaumdKIXEA2PnduLVhU",
    authDomain: "tatva-ecosystem.firebaseapp.com",
    projectId: "tatva-ecosystem",
    storageBucket: "tatva-ecosystem.firebasestorage.app",
    messagingSenderId: "378963615626",
    appId: "1:378963615626:web:0755abb0da62cf0654f273"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { app, db, auth, provider };