// Konfigurasi Firebase untuk Bandeng Presto H. Tatang
export const firebaseConfig = {
  apiKey: "AIzaSyB8zr2o4Drgp5gFnB_JTy7CU4mIByHpGfM",
  authDomain: "bandeng-presto.firebaseapp.com",
  projectId: "bandeng-presto",
  storageBucket: "bandeng-presto.firebasestorage.app",
  messagingSenderId: "796137583280",
  appId: "1:796137583280:web:9e9054bba9d054f0254175",
  measurementId: "G-K90R8TPHHK"
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig &&
      firebaseConfig.apiKey &&
      !firebaseConfig.apiKey.includes("YOUR_") &&
      firebaseConfig.projectId
  );
}
