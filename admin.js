import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";
import { DEFAULT_SITE_DATA } from "./site-data.js";

const DOC_COLLECTION = "site_content";
const DOC_ID = "main";

const configWarning = document.getElementById("config-warning");
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginBtn = document.getElementById("login-btn");
const logoutBtn = document.getElementById("logout-btn");
const adminUserEmail = document.getElementById("admin-user-email");
const cmsForm = document.getElementById("cms-form");
const saveBtn = document.getElementById("save-btn");
const reloadBtn = document.getElementById("reload-btn");
const statusBanner = document.getElementById("status-banner");

let auth = null;
let db = null;

function showStatus(message, isError = false) {
  statusBanner.textContent = message;
  statusBanner.className = `alert ${isError ? "alert-error" : "alert-success"}`;
  statusBanner.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value ?? "";
}

function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

function populateForm(data) {
  const d = {
    ...DEFAULT_SITE_DATA,
    ...data,
    hero: { ...DEFAULT_SITE_DATA.hero, ...(data?.hero || {}) },
    productsSection: { ...DEFAULT_SITE_DATA.productsSection, ...(data?.productsSection || {}) },
    about: { ...DEFAULT_SITE_DATA.about, ...(data?.about || {}) },
    location: { ...DEFAULT_SITE_DATA.location, ...(data?.location || {}) },
    contact: { ...DEFAULT_SITE_DATA.contact, ...(data?.contact || {}) },
    footer: { ...DEFAULT_SITE_DATA.footer, ...(data?.footer || {}) }
  };

  setVal("hero-kicker", d.hero.kicker);
  setVal("hero-title", d.hero.title);
  setVal("hero-desc", d.hero.desc);
  setVal("hero-caption", d.hero.caption);

  for (let i = 0; i < 4; i++) {
    const fact = d.facts?.[i] || DEFAULT_SITE_DATA.facts[i];
    setVal(`fact-${i}-value`, fact.value);
    setVal(`fact-${i}-label`, fact.label);
  }

  setVal("products-title", d.productsSection.title);
  setVal("products-subtitle", d.productsSection.subtitle);

  for (let i = 0; i < 2; i++) {
    const prod = d.products?.[i] || DEFAULT_SITE_DATA.products[i];
    setVal(`prod-${i}-name`, prod.name);
    setVal(`prod-${i}-desc`, prod.desc);
    setVal(`prod-${i}-netto`, prod.netto);
    setVal(`prod-${i}-kemasan`, prod.kemasan);
    setVal(`prod-${i}-masaSimpan`, prod.masaSimpan);
    setVal(`prod-${i}-komposisi`, prod.komposisi);
    setVal(`prod-${i}-buttonText`, prod.buttonText);
    setVal(`prod-${i}-waText`, prod.waText);
  }

  setVal("about-title", d.about.title);
  setVal("about-desc", d.about.desc);
  for (let i = 0; i < 3; i++) {
    const val = d.about.values?.[i] || DEFAULT_SITE_DATA.about.values[i];
    setVal(`about-val-${i}-title`, val.title);
    setVal(`about-val-${i}-desc`, val.desc);
  }

  setVal("loc-title", d.location.title);
  setVal("loc-intro", d.location.intro);
  for (let i = 0; i < 3; i++) {
    setVal(`loc-kiosk-${i}`, d.location.kiosks?.[i] ?? DEFAULT_SITE_DATA.location.kiosks[i]);
  }
  setVal("loc-production", d.location.production);
  setVal("loc-mapsUrl", d.location.mapsUrl);

  setVal("contact-title", d.contact.title);
  setVal("contact-desc", d.contact.desc);
  setVal("contact-waNumber", d.contact.waNumber);
  setVal("contact-waDisplay", d.contact.waDisplay);
  setVal("contact-email", d.contact.email);
  setVal("contact-facebookName", d.contact.facebookName);
  setVal("contact-instagramHandle", d.contact.instagramHandle);
  setVal("contact-instagramUrl", d.contact.instagramUrl);
  setVal("contact-tiktokHandle", d.contact.tiktokHandle);
  setVal("contact-tiktokUrl", d.contact.tiktokUrl);

  setVal("footer-brand", d.footer.brand);
  setVal("footer-meta", d.footer.meta);
}

function collectFormData() {
  return {
    hero: {
      kicker: getVal("hero-kicker"),
      title: getVal("hero-title"),
      desc: getVal("hero-desc"),
      caption: getVal("hero-caption")
    },
    facts: [0, 1, 2, 3].map((i) => ({
      value: getVal(`fact-${i}-value`),
      label: getVal(`fact-${i}-label`)
    })),
    productsSection: {
      title: getVal("products-title"),
      subtitle: getVal("products-subtitle")
    },
    products: [0, 1].map((i) => ({
      name: getVal(`prod-${i}-name`),
      desc: getVal(`prod-${i}-desc`),
      netto: getVal(`prod-${i}-netto`),
      kemasan: getVal(`prod-${i}-kemasan`),
      masaSimpan: getVal(`prod-${i}-masaSimpan`),
      komposisi: getVal(`prod-${i}-komposisi`),
      buttonText: getVal(`prod-${i}-buttonText`),
      waText: getVal(`prod-${i}-waText`)
    })),
    about: {
      title: getVal("about-title"),
      desc: getVal("about-desc"),
      values: [0, 1, 2].map((i) => ({
        title: getVal(`about-val-${i}-title`),
        desc: getVal(`about-val-${i}-desc`)
      }))
    },
    location: {
      title: getVal("loc-title"),
      intro: getVal("loc-intro"),
      kiosks: [0, 1, 2].map((i) => getVal(`loc-kiosk-${i}`)),
      production: getVal("loc-production"),
      mapsUrl: getVal("loc-mapsUrl")
    },
    contact: {
      title: getVal("contact-title"),
      desc: getVal("contact-desc"),
      waNumber: getVal("contact-waNumber"),
      waDisplay: getVal("contact-waDisplay"),
      email: getVal("contact-email"),
      facebookName: getVal("contact-facebookName"),
      instagramHandle: getVal("contact-instagramHandle"),
      instagramUrl: getVal("contact-instagramUrl"),
      tiktokHandle: getVal("contact-tiktokHandle"),
      tiktokUrl: getVal("contact-tiktokUrl")
    },
    footer: {
      brand: getVal("footer-brand"),
      meta: getVal("footer-meta")
    }
  };
}

async function loadDataFromFirestore() {
  try {
    const snap = await getDoc(doc(db, DOC_COLLECTION, DOC_ID));
    if (snap.exists()) {
      populateForm(snap.data());
    } else {
      populateForm(DEFAULT_SITE_DATA);
    }
  } catch (err) {
    console.error("Gagal memuat data:", err);
    populateForm(DEFAULT_SITE_DATA);
    showStatus("Gagal memuat data dari Firestore. Menampilkan data default.", true);
  }
}

if (!isFirebaseConfigured()) {
  configWarning.classList.remove("hidden");
  loginBtn.disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      loginView.classList.add("hidden");
      dashboardView.classList.remove("hidden");
      adminUserEmail.textContent = user.email || "";
      await loadDataFromFirestore();
    } else {
      dashboardView.classList.add("hidden");
      loginView.classList.remove("hidden");
      adminUserEmail.textContent = "";
    }
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    loginBtn.disabled = true;
    loginBtn.textContent = "Memproses...";

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      await signInWithEmailAndPassword(auth, email, password);
      loginForm.reset();
    } catch (err) {
      let msg = "Login gagal. Periksa email dan password Anda.";
      if (err.code === "auth/too-many-requests") {
        msg = "Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.";
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        msg = "Email atau password salah.";
      }
      loginError.textContent = msg;
      loginError.classList.remove("hidden");
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Masuk";
    }
  });

  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
  });

  reloadBtn.addEventListener("click", async () => {
    reloadBtn.disabled = true;
    await loadDataFromFirestore();
    showStatus("Data berhasil dimuat ulang dari server.");
    reloadBtn.disabled = false;
  });

  cmsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    saveBtn.disabled = true;
    saveBtn.textContent = "Menyimpan...";

    try {
      const payload = collectFormData();
      payload.updatedAt = serverTimestamp();
      await setDoc(doc(db, DOC_COLLECTION, DOC_ID), payload, { merge: true });
      showStatus("Semua perubahan berhasil disimpan! Website utama otomatis diperbarui.");
    } catch (err) {
      console.error("Gagal menyimpan:", err);
      showStatus("Gagal menyimpan perubahan. Pastikan Anda login dengan akun admin yang sah.", true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Simpan Semua Perubahan";
    }
  });
}
