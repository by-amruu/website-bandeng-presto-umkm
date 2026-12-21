import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

function setText(selector, value) {
  if (!value) return;
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
}

function setAttr(selector, attr, value) {
  if (!value) return;
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function applySiteData(data) {
  if (!data) return;

  // Hero
  if (data.hero) {
    setText('[data-cms="hero.kicker"]', data.hero.kicker);
    setText('[data-cms="hero.title"]', data.hero.title);
    setText('[data-cms="hero.desc"]', data.hero.desc);
    setText('[data-cms="hero.caption"]', data.hero.caption);
  }

  // Facts
  if (Array.isArray(data.facts)) {
    data.facts.forEach((fact, i) => {
      setText(`[data-cms="facts.${i}.value"]`, fact?.value);
      setText(`[data-cms="facts.${i}.label"]`, fact?.label);
    });
  }

  // Products section header
  if (data.productsSection) {
    setText('[data-cms="productsSection.title"]', data.productsSection.title);
    setText('[data-cms="productsSection.subtitle"]', data.productsSection.subtitle);
  }

  const waNumber = data.contact?.waNumber || "6281388915750";

  // Products
  if (Array.isArray(data.products)) {
    data.products.forEach((prod, i) => {
      setText(`[data-cms="products.${i}.name"]`, prod?.name);
      setText(`[data-cms="products.${i}.desc"]`, prod?.desc);
      setText(`[data-cms="products.${i}.netto"]`, prod?.netto);
      setText(`[data-cms="products.${i}.kemasan"]`, prod?.kemasan);
      setText(`[data-cms="products.${i}.masaSimpan"]`, prod?.masaSimpan);
      setText(`[data-cms="products.${i}.komposisi"]`, prod?.komposisi);
      setText(`[data-cms="products.${i}.buttonText"]`, prod?.buttonText);
      if (prod?.waText) {
        setAttr(
          `[data-cms="products.${i}.buttonText"]`,
          "href",
          `https://wa.me/${waNumber}?text=${encodeURIComponent(prod.waText)}`
        );
      }
    });
  }

  // About
  if (data.about) {
    setText('[data-cms="about.title"]', data.about.title);
    setText('[data-cms="about.desc"]', data.about.desc);
    if (Array.isArray(data.about.values)) {
      data.about.values.forEach((val, i) => {
        setText(`[data-cms="about.values.${i}.title"]`, val?.title);
        setText(`[data-cms="about.values.${i}.desc"]`, val?.desc);
      });
    }
  }

  // Location
  if (data.location) {
    setText('[data-cms="location.title"]', data.location.title);
    setText('[data-cms="location.intro"]', data.location.intro);
    if (Array.isArray(data.location.kiosks)) {
      data.location.kiosks.forEach((kiosk, i) => {
        setText(`[data-cms="location.kiosks.${i}"]`, kiosk);
      });
    }
    setText('[data-cms="location.production"]', data.location.production);
    setAttr('[data-cms="location.mapsUrl"]', "href", data.location.mapsUrl);
  }

  // Contact
  if (data.contact) {
    setText('[data-cms="contact.title"]', data.contact.title);
    setText('[data-cms="contact.desc"]', data.contact.desc);
    setText('[data-cms="contact.waDisplay"]', data.contact.waDisplay);
    if (data.contact.waNumber) {
      setAttr(
        '[data-cms="contact.waDisplay"]',
        "href",
        `https://wa.me/${data.contact.waNumber}?text=${encodeURIComponent("Halo Bandeng Presto H. Tatang, saya ingin tanya harga dan stok.")}`
      );
      setAttr(
        '[data-cms="hero.waBtn"]',
        "href",
        `https://wa.me/${data.contact.waNumber}?text=${encodeURIComponent("Halo Bandeng Presto H. Tatang, saya ingin bertanya dan memesan.")}`
      );
      setAttr('[data-cms="footer.waLink"]', "href", `https://wa.me/${data.contact.waNumber}`);
    }
    if (data.contact.email) {
      setText('[data-cms="contact.email"]', data.contact.email);
      setAttr('[data-cms="contact.email"]', "href", `mailto:${data.contact.email}`);
    }
    setText('[data-cms="contact.instagramHandle"]', data.contact.instagramHandle);
    setAttr('[data-cms="contact.instagramHandle"]', "href", data.contact.instagramUrl);
    setText('[data-cms="contact.tiktokHandle"]', data.contact.tiktokHandle);
    setAttr('[data-cms="contact.tiktokHandle"]', "href", data.contact.tiktokUrl);
    setText('[data-cms="contact.facebookName"]', data.contact.facebookName);
  }

  // Footer
  if (data.footer) {
    setText('[data-cms="footer.brand"]', data.footer.brand);
    setText('[data-cms="footer.meta"]', data.footer.meta);
  }
}

async function initSiteSync() {
  if (!isFirebaseConfigured()) return;

  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, "site_content", "main"));
    if (snap.exists()) {
      applySiteData(snap.data());
    }
  } catch (err) {
    console.warn("Menggunakan konten statis default (Firestore tidak terjangkau):", err);
  }
}

initSiteSync();
