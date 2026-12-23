import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  initializeAuth,
  inMemoryPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";
import { DEFAULT_SITE_DATA } from "./site-data.js";
import { openImageCropper } from "./image-cropper.js";

const DOC_COLLECTION = "site_content";
const DOC_ID = "main";
const FALLBACK_HERO_IMG = "assets/WhatsApp%20Image%202026-11-19%20at%2015.50.18.jpeg";
const FALLBACK_PROD_IMG = "assets/foto-2.jpeg";
const LOGIN_GUARD_KEY = "ht75_login_guard";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

const SECTION_TITLES = {
  overview: "Ringkasan",
  products: "Kelola Produk",
  hero: "Beranda & Fakta",
  about: "Tentang Usaha",
  location: "Lokasi Kios",
  contact: "Kontak & Footer"
};

// State
let auth = null;
let db = null;
let siteState = structuredClone(DEFAULT_SITE_DATA);
const mediaCache = new Map();
let hasUnsavedChanges = false;
let pendingHeroDataUrl = null;

// Product Modal State
let editingProductIndex = -1;
let pendingProductDataUrl = null;

// DOM Refs
const configWarning = document.getElementById("config-warning");
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginBtn = document.getElementById("login-btn");
const togglePasswordBtn = document.getElementById("toggle-password-btn");
const logoutBtn = document.getElementById("logout-btn");
const adminUserEmail = document.getElementById("admin-user-email");

const sidebar = document.getElementById("admin-sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sectionTitleEl = document.getElementById("section-title");
const unsavedBadge = document.getElementById("unsaved-badge");
const reloadBtn = document.getElementById("reload-btn");
const globalSaveBtn = document.getElementById("global-save-btn");

const navItems = Array.from(document.querySelectorAll(".nav-item[data-section]"));
const panels = Array.from(document.querySelectorAll(".admin-panel[data-panel]"));

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "success" ? "toast--success" : type === "error" ? "toast--error" : ""}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}

function setUnsaved(flag) {
  hasUnsavedChanges = flag;
  unsavedBadge.classList.toggle("hidden", !flag);
}

function normalizeWaNumber(input) {
  const digits = String(input || "").replace(/\D/g, "");
  if (!digits) return "6281388915750";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return "62" + digits;
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value ?? "";
}

function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

// Media Helpers (Firestore site_content/media_*)
async function resolveImageSrc(item, fallback) {
  if (item?.imageRef) {
    if (mediaCache.has(item.imageRef)) {
      return mediaCache.get(item.imageRef);
    }
    try {
      const snap = await getDoc(doc(db, DOC_COLLECTION, item.imageRef));
      if (snap.exists() && snap.data()?.dataUrl) {
        mediaCache.set(item.imageRef, snap.data().dataUrl);
        return snap.data().dataUrl;
      }
    } catch (err) {
      console.warn("Gagal memuat media:", item.imageRef, err);
    }
  }
  return item?.imageUrl || fallback;
}

async function uploadMediaDoc(dataUrl) {
  const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await setDoc(doc(db, DOC_COLLECTION, id), {
    dataUrl,
    updatedAt: serverTimestamp()
  });
  mediaCache.set(id, dataUrl);
  return id;
}

async function deleteMediaDoc(mediaId) {
  if (!mediaId || !String(mediaId).startsWith("media_")) return;
  try {
    await deleteDoc(doc(db, DOC_COLLECTION, mediaId));
    mediaCache.delete(mediaId);
  } catch (err) {
    console.warn("Gagal menghapus media lama:", mediaId, err);
  }
}

// Navigation
function switchSection(sectionKey) {
  navItems.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.section === sectionKey));
  panels.forEach((panel) => panel.classList.toggle("hidden", panel.dataset.panel !== sectionKey));
  sectionTitleEl.textContent = SECTION_TITLES[sectionKey] || "Admin";
  globalSaveBtn.classList.toggle("hidden", sectionKey === "overview");

  sidebar.classList.remove("is-open");
  sidebarBackdrop.classList.add("hidden");
}

navItems.forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.goto));
});

sidebarToggle?.addEventListener("click", () => {
  sidebar.classList.toggle("is-open");
  sidebarBackdrop.classList.toggle("hidden");
});

sidebarBackdrop?.addEventListener("click", () => {
  sidebar.classList.remove("is-open");
  sidebarBackdrop.classList.add("hidden");
});

// Confirm Dialog
function showConfirm(title, message) {
  const modal = document.getElementById("confirm-modal");
  const titleEl = document.getElementById("confirm-title");
  const msgEl = document.getElementById("confirm-message");
  const cancelBtn = document.getElementById("confirm-cancel-btn");
  const okBtn = document.getElementById("confirm-ok-btn");

  titleEl.textContent = title;
  msgEl.textContent = message;
  modal.classList.remove("hidden");

  return new Promise((resolve) => {
    function done(result) {
      modal.classList.add("hidden");
      cancelBtn.removeEventListener("click", onCancel);
      okBtn.removeEventListener("click", onOk);
      resolve(result);
    }
    const onCancel = () => done(false);
    const onOk = () => done(true);
    cancelBtn.addEventListener("click", onCancel);
    okBtn.addEventListener("click", onOk);
  });
}

// Merge Firestore data with defaults
function mergeSiteData(raw) {
  const d = raw || {};
  return {
    hero: { ...DEFAULT_SITE_DATA.hero, ...(d.hero || {}) },
    facts: Array.isArray(d.facts) && d.facts.length ? d.facts.map((f) => ({ ...f })) : structuredClone(DEFAULT_SITE_DATA.facts),
    productsSection: { ...DEFAULT_SITE_DATA.productsSection, ...(d.productsSection || {}) },
    products: Array.isArray(d.products) ? d.products.map((p, idx) => ({
      id: p.id || `prod-${idx + 1}`,
      name: p.name || "",
      desc: p.desc || "",
      price: p.price || "",
      status: p.status || "tersedia",
      netto: p.netto || "",
      kemasan: p.kemasan || "",
      masaSimpan: p.masaSimpan || "",
      komposisi: p.komposisi || "",
      waText: p.waText || "",
      buttonText: p.buttonText || "Pesan Produk",
      imageUrl: p.imageUrl || FALLBACK_PROD_IMG,
      imageRef: p.imageRef || ""
    })) : structuredClone(DEFAULT_SITE_DATA.products),
    about: {
      title: d.about?.title || DEFAULT_SITE_DATA.about.title,
      desc: d.about?.desc || DEFAULT_SITE_DATA.about.desc,
      values: Array.isArray(d.about?.values) && d.about.values.length
        ? d.about.values.map((v) => ({ ...v }))
        : structuredClone(DEFAULT_SITE_DATA.about.values)
    },
    location: {
      title: d.location?.title || DEFAULT_SITE_DATA.location.title,
      intro: d.location?.intro || DEFAULT_SITE_DATA.location.intro,
      kiosks: Array.isArray(d.location?.kiosks) && d.location.kiosks.length
        ? [...d.location.kiosks]
        : [...DEFAULT_SITE_DATA.location.kiosks],
      production: d.location?.production || DEFAULT_SITE_DATA.location.production,
      mapsUrl: d.location?.mapsUrl || DEFAULT_SITE_DATA.location.mapsUrl
    },
    contact: { ...DEFAULT_SITE_DATA.contact, ...(d.contact || {}) },
    footer: { ...DEFAULT_SITE_DATA.footer, ...(d.footer || {}) }
  };
}

// Render Overview Stats
function renderOverview() {
  const products = siteState.products || [];
  const availableCount = products.filter((p) => (p.status || "tersedia") !== "habis").length;
  document.getElementById("stat-total-products").textContent = String(products.length);
  document.getElementById("stat-available-products").textContent = String(availableCount);
  document.getElementById("stat-total-kiosks").textContent = String((siteState.location?.kiosks || []).length);
  document.getElementById("stat-wa-display").textContent = siteState.contact?.waDisplay || "-";
}

// Render Products Grid (Full CRUD)
async function renderProductsList() {
  const container = document.getElementById("products-list");
  const query = getVal("product-search").toLowerCase();
  const list = siteState.products || [];

  const filtered = list
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !query || item.name.toLowerCase().includes(query) || item.desc.toLowerCase().includes(query));

  container.innerHTML = "";

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = query ? "Tidak ada produk yang cocok dengan pencarian." : "Belum ada produk. Klik '+ Tambah Produk Baru' untuk memulai.";
    container.appendChild(empty);
    return;
  }

  for (const { item, index } of filtered) {
    const card = document.createElement("article");
    card.className = "product-admin-card";

    const thumb = document.createElement("div");
    thumb.className = "product-admin-thumb";

    const img = document.createElement("img");
    img.alt = item.name || "Foto produk";
    img.src = FALLBACK_PROD_IMG;
    resolveImageSrc(item, FALLBACK_PROD_IMG).then((src) => { img.src = src; });

    const badge = document.createElement("span");
    const status = item.status || "tersedia";
    badge.className = `status-badge status-${status}`;
    badge.textContent = status === "habis" ? "Stok Habis" : status === "preorder" ? "Pre-Order" : "Tersedia";

    thumb.append(img, badge);

    const body = document.createElement("div");
    body.className = "product-admin-body";

    const h3 = document.createElement("h3");
    h3.textContent = item.name || "Produk Tanpa Nama";
    body.appendChild(h3);

    if (item.price) {
      const priceEl = document.createElement("div");
      priceEl.className = "product-admin-price";
      priceEl.textContent = item.price;
      body.appendChild(priceEl);
    }

    const desc = document.createElement("p");
    desc.className = "product-admin-desc";
    desc.textContent = item.desc || "-";
    body.appendChild(desc);

    const specs = document.createElement("div");
    specs.className = "product-admin-specs";
    specs.textContent = [item.netto, item.kemasan, item.masaSimpan].filter(Boolean).join(" · ") || "Spesifikasi belum diisi";
    body.appendChild(specs);

    const actions = document.createElement("div");
    actions.className = "product-admin-actions";

    const orderBtns = document.createElement("div");
    orderBtns.className = "order-btns";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn btn-outline btn-sm";
    upBtn.textContent = "↑";
    upBtn.title = "Geser ke atas";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", () => moveProduct(index, -1));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn btn-outline btn-sm";
    downBtn.textContent = "↓";
    downBtn.title = "Geser ke bawah";
    downBtn.disabled = index === list.length - 1;
    downBtn.addEventListener("click", () => moveProduct(index, 1));

    orderBtns.append(upBtn, downBtn);

    const actionBtns = document.createElement("div");
    actionBtns.className = "action-btns";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openProductModal(index));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Hapus";
    delBtn.addEventListener("click", () => deleteProduct(index));

    actionBtns.append(editBtn, delBtn);
    actions.append(orderBtns, actionBtns);
    body.appendChild(actions);

    card.append(thumb, body);
    container.appendChild(card);
  }
}

async function moveProduct(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= siteState.products.length) return;
  const arr = siteState.products;
  [arr[index], arr[target]] = [arr[target], arr[index]];
  await saveAllToFirestore("Urutan produk diperbarui.");
  renderProductsList();
}

async function deleteProduct(index) {
  const prod = siteState.products[index];
  if (!prod) return;
  const ok = await showConfirm("Hapus Produk", `Yakin ingin menghapus "${prod.name}" dari daftar produk?`);
  if (!ok) return;

  if (prod.imageRef) {
    await deleteMediaDoc(prod.imageRef);
  }
  siteState.products.splice(index, 1);
  await saveAllToFirestore("Produk berhasil dihapus.");
  renderProductsList();
  renderOverview();
}

// Product Modal (Add / Edit)
const productModal = document.getElementById("product-modal");
const productModalTitle = document.getElementById("product-modal-title");
const productModalForm = document.getElementById("product-modal-form");
const prodImagePreview = document.getElementById("prod-image-preview");
const prodImageInput = document.getElementById("prod-image-input");
const prodDropzone = document.getElementById("prod-dropzone");
const prodImageInfo = document.getElementById("prod-image-info");

async function openProductModal(index = -1) {
  editingProductIndex = index;
  pendingProductDataUrl = null;
  const isEdit = index >= 0;
  const prod = isEdit ? siteState.products[index] : {
    id: `prod-${Date.now()}`,
    name: "",
    desc: "",
    price: "",
    status: "tersedia",
    netto: "500 gr",
    kemasan: "Vakum",
    masaSimpan: "7 Hari",
    komposisi: "",
    buttonText: "Pesan Sekarang",
    waText: "",
    imageUrl: FALLBACK_PROD_IMG,
    imageRef: ""
  };

  productModalTitle.textContent = isEdit ? "Edit Produk" : "Tambah Produk Baru";
  setVal("prod-name", prod.name);
  setVal("prod-price", prod.price);
  setVal("prod-status", prod.status || "tersedia");
  setVal("prod-desc", prod.desc);
  setVal("prod-netto", prod.netto);
  setVal("prod-kemasan", prod.kemasan);
  setVal("prod-masaSimpan", prod.masaSimpan);
  setVal("prod-komposisi", prod.komposisi);
  setVal("prod-buttonText", prod.buttonText);
  setVal("prod-waText", prod.waText);
  prodImageInfo.textContent = "Disarankan rasio 4:3 agar tampilan di website rapi.";

  prodImagePreview.src = await resolveImageSrc(prod, FALLBACK_PROD_IMG);
  productModal.classList.remove("hidden");
}

function closeProductModal() {
  productModal.classList.add("hidden");
  pendingProductDataUrl = null;
  prodImageInput.value = "";
}

async function handleProductFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Pilih file gambar (JPG, PNG, atau WebP).", "error");
    return;
  }
  try {
    const result = await openImageCropper(file, {
      aspectRatio: 4 / 3,
      title: "Potong Foto Produk"
    });
    if (result) {
      pendingProductDataUrl = result.dataUrl;
      prodImagePreview.src = result.dataUrl;
      prodImageInfo.textContent = `Siap disimpan (${result.width}×${result.height} px, ${result.sizeKB} KB)`;
    }
  } catch (err) {
    showToast(err.message || "Gagal memproses gambar.", "error");
  }
}

document.getElementById("add-product-btn").addEventListener("click", () => openProductModal(-1));
document.getElementById("product-modal-close").addEventListener("click", closeProductModal);
document.getElementById("product-modal-cancel").addEventListener("click", closeProductModal);
document.getElementById("product-search").addEventListener("input", renderProductsList);

document.getElementById("prod-upload-btn").addEventListener("click", () => prodImageInput.click());
prodDropzone.addEventListener("click", () => prodImageInput.click());
prodDropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  prodDropzone.classList.add("is-dragover");
});
prodDropzone.addEventListener("dragleave", () => prodDropzone.classList.remove("is-dragover"));
prodDropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  prodDropzone.classList.remove("is-dragover");
  const file = e.dataTransfer?.files?.[0];
  if (file) handleProductFile(file);
});

prodImageInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) handleProductFile(file);
  prodImageInput.value = "";
});

document.getElementById("prod-crop-btn").addEventListener("click", async () => {
  try {
    const result = await openImageCropper(prodImagePreview.src, {
      aspectRatio: 4 / 3,
      title: "Potong Foto Produk"
    });
    if (result) {
      pendingProductDataUrl = result.dataUrl;
      prodImagePreview.src = result.dataUrl;
      prodImageInfo.textContent = `Siap disimpan (${result.width}×${result.height} px, ${result.sizeKB} KB)`;
    }
  } catch (err) {
    showToast("Gagal memotong gambar ini. Coba pilih ulang file foto.", "error");
  }
});

productModalForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById("product-modal-save");
  saveBtn.disabled = true;
  saveBtn.textContent = "Menyimpan...";

  try {
    const name = getVal("prod-name");
    const isEdit = editingProductIndex >= 0;
    const existing = isEdit ? siteState.products[editingProductIndex] : null;

    let imageRef = existing?.imageRef || "";
    const imageUrl = existing?.imageUrl || FALLBACK_PROD_IMG;

    if (pendingProductDataUrl) {
      const newRef = await uploadMediaDoc(pendingProductDataUrl);
      if (imageRef) await deleteMediaDoc(imageRef);
      imageRef = newRef;
    }

    const updatedProduct = {
      id: existing?.id || `prod-${Date.now()}`,
      name,
      price: getVal("prod-price"),
      status: getVal("prod-status") || "tersedia",
      desc: getVal("prod-desc"),
      netto: getVal("prod-netto"),
      kemasan: getVal("prod-kemasan"),
      masaSimpan: getVal("prod-masaSimpan"),
      komposisi: getVal("prod-komposisi"),
      buttonText: getVal("prod-buttonText") || `Pesan ${name}`,
      waText: getVal("prod-waText") || `Halo H. Tatang, saya ingin pesan ${name}.`,
      imageUrl,
      imageRef
    };

    if (isEdit) {
      siteState.products[editingProductIndex] = updatedProduct;
    } else {
      siteState.products.push(updatedProduct);
    }

    await saveAllToFirestore(isEdit ? "Produk berhasil diperbarui." : "Produk baru berhasil ditambahkan.");
    closeProductModal();
    renderProductsList();
    renderOverview();
  } catch (err) {
    console.error(err);
    showToast("Gagal menyimpan produk. Coba lagi.", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Simpan Produk";
  }
});

// Inline CRUD Lists (Facts, About Values, Kiosks)
function renderFactsList() {
  const container = document.getElementById("facts-list");
  container.innerHTML = "";
  siteState.facts.forEach((fact, idx) => {
    const row = document.createElement("div");
    row.className = "crud-row";
    row.innerHTML = `
      <div class="crud-row-fields">
        <div class="field">
          <label>Judul / Angka</label>
          <input type="text" data-fact-value="${idx}" value="" placeholder="Contoh: Sejak 1975" />
        </div>
        <div class="field">
          <label>Keterangan Singkat</label>
          <input type="text" data-fact-label="${idx}" value="" placeholder="Contoh: Resep Turun-Temurun" />
        </div>
      </div>
      <div class="crud-row-actions">
        <button type="button" class="btn btn-danger btn-sm" data-del-fact="${idx}">Hapus</button>
      </div>
    `;
    row.querySelector(`[data-fact-value="${idx}"]`).value = fact.value || "";
    row.querySelector(`[data-fact-label="${idx}"]`).value = fact.label || "";
    row.querySelector(`[data-fact-value="${idx}"]`).addEventListener("input", (e) => {
      siteState.facts[idx].value = e.target.value;
      setUnsaved(true);
    });
    row.querySelector(`[data-fact-label="${idx}"]`).addEventListener("input", (e) => {
      siteState.facts[idx].label = e.target.value;
      setUnsaved(true);
    });
    row.querySelector(`[data-del-fact="${idx}"]`).addEventListener("click", () => {
      siteState.facts.splice(idx, 1);
      setUnsaved(true);
      renderFactsList();
    });
    container.appendChild(row);
  });
}

document.getElementById("add-fact-btn").addEventListener("click", () => {
  siteState.facts.push({ value: "", label: "" });
  setUnsaved(true);
  renderFactsList();
});

function renderValuesList() {
  const container = document.getElementById("values-list");
  container.innerHTML = "";
  siteState.about.values.forEach((val, idx) => {
    const row = document.createElement("div");
    row.className = "crud-row";
    row.innerHTML = `
      <div class="crud-row-fields">
        <div class="field">
          <label>Judul Poin</label>
          <input type="text" data-val-title="${idx}" placeholder="Contoh: Bahan Alami:" />
        </div>
        <div class="field">
          <label>Penjelasan</label>
          <input type="text" data-val-desc="${idx}" placeholder="Penjelasan singkat keunggulan..." />
        </div>
      </div>
      <div class="crud-row-actions">
        <button type="button" class="btn btn-danger btn-sm" data-del-val="${idx}">Hapus</button>
      </div>
    `;
    row.querySelector(`[data-val-title="${idx}"]`).value = val.title || "";
    row.querySelector(`[data-val-desc="${idx}"]`).value = val.desc || "";
    row.querySelector(`[data-val-title="${idx}"]`).addEventListener("input", (e) => {
      siteState.about.values[idx].title = e.target.value;
      setUnsaved(true);
    });
    row.querySelector(`[data-val-desc="${idx}"]`).addEventListener("input", (e) => {
      siteState.about.values[idx].desc = e.target.value;
      setUnsaved(true);
    });
    row.querySelector(`[data-del-val="${idx}"]`).addEventListener("click", () => {
      siteState.about.values.splice(idx, 1);
      setUnsaved(true);
      renderValuesList();
    });
    container.appendChild(row);
  });
}

document.getElementById("add-value-btn").addEventListener("click", () => {
  siteState.about.values.push({ title: "", desc: "" });
  setUnsaved(true);
  renderValuesList();
});

function renderKiosksList() {
  const container = document.getElementById("kiosks-list");
  container.innerHTML = "";
  siteState.location.kiosks.forEach((kiosk, idx) => {
    const row = document.createElement("div");
    row.className = "crud-row";
    row.innerHTML = `
      <div class="crud-row-fields">
        <div class="field">
          <label>Kios ${idx + 1}</label>
          <input type="text" data-kiosk="${idx}" placeholder="Contoh: Kios Blok A No. 38, Pasar Tumenggungan" />
        </div>
      </div>
      <div class="crud-row-actions">
        <button type="button" class="btn btn-danger btn-sm" data-del-kiosk="${idx}">Hapus</button>
      </div>
    `;
    row.querySelector(`[data-kiosk="${idx}"]`).value = kiosk || "";
    row.querySelector(`[data-kiosk="${idx}"]`).addEventListener("input", (e) => {
      siteState.location.kiosks[idx] = e.target.value;
      setUnsaved(true);
      renderOverview();
    });
    row.querySelector(`[data-del-kiosk="${idx}"]`).addEventListener("click", () => {
      siteState.location.kiosks.splice(idx, 1);
      setUnsaved(true);
      renderKiosksList();
      renderOverview();
    });
    container.appendChild(row);
  });
}

document.getElementById("add-kiosk-btn").addEventListener("click", () => {
  siteState.location.kiosks.push("");
  setUnsaved(true);
  renderKiosksList();
  renderOverview();
});

// Hero Image Upload & Crop
const heroImagePreview = document.getElementById("hero-image-preview");
const heroImageInput = document.getElementById("hero-image-input");

document.getElementById("hero-upload-btn").addEventListener("click", () => heroImageInput.click());
heroImageInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  heroImageInput.value = "";
  if (!file) return;
  try {
    const result = await openImageCropper(file, { aspectRatio: 4 / 3, title: "Potong Foto Beranda" });
    if (result) {
      pendingHeroDataUrl = result.dataUrl;
      heroImagePreview.src = result.dataUrl;
      setUnsaved(true);
    }
  } catch (err) {
    showToast(err.message || "Gagal memuat foto beranda.", "error");
  }
});

document.getElementById("hero-crop-btn").addEventListener("click", async () => {
  try {
    const result = await openImageCropper(heroImagePreview.src, { aspectRatio: 4 / 3, title: "Potong Foto Beranda" });
    if (result) {
      pendingHeroDataUrl = result.dataUrl;
      heroImagePreview.src = result.dataUrl;
      setUnsaved(true);
    }
  } catch (err) {
    showToast("Gagal memotong foto beranda.", "error");
  }
});

// Populate all static form inputs
async function populateAllForms() {
  setVal("products-title", siteState.productsSection.title);
  setVal("products-subtitle", siteState.productsSection.subtitle);

  setVal("hero-kicker", siteState.hero.kicker);
  setVal("hero-title", siteState.hero.title);
  setVal("hero-desc", siteState.hero.desc);
  setVal("hero-caption", siteState.hero.caption);
  heroImagePreview.src = await resolveImageSrc(siteState.hero, FALLBACK_HERO_IMG);

  setVal("about-title", siteState.about.title);
  setVal("about-desc", siteState.about.desc);

  setVal("loc-title", siteState.location.title);
  setVal("loc-intro", siteState.location.intro);
  setVal("loc-production", siteState.location.production);
  setVal("loc-mapsUrl", siteState.location.mapsUrl);
  document.getElementById("test-maps-link").href = siteState.location.mapsUrl || "#";

  setVal("contact-title", siteState.contact.title);
  setVal("contact-desc", siteState.contact.desc);
  setVal("contact-waDisplay", siteState.contact.waDisplay);
  setVal("contact-email", siteState.contact.email);
  setVal("contact-facebookName", siteState.contact.facebookName);
  setVal("contact-instagramHandle", siteState.contact.instagramHandle);
  setVal("contact-instagramUrl", siteState.contact.instagramUrl);
  setVal("contact-tiktokHandle", siteState.contact.tiktokHandle);
  setVal("contact-tiktokUrl", siteState.contact.tiktokUrl);

  setVal("footer-brand", siteState.footer.brand);
  setVal("footer-meta", siteState.footer.meta);

  updateWaPreview();
  renderOverview();
  renderProductsList();
  renderFactsList();
  renderValuesList();
  renderKiosksList();
  setUnsaved(false);
}

function updateWaPreview() {
  const display = getVal("contact-waDisplay");
  const normalized = normalizeWaNumber(display);
  document.getElementById("wa-preview-code").textContent = normalized;
  document.getElementById("test-wa-link").href = `https://wa.me/${normalized}`;
}

document.getElementById("contact-waDisplay").addEventListener("input", updateWaPreview);
document.getElementById("loc-mapsUrl").addEventListener("input", (e) => {
  document.getElementById("test-maps-link").href = e.target.value.trim() || "#";
});

// Track unsaved changes on form inputs
document.querySelectorAll(".workspace-main input, .workspace-main textarea, .workspace-main select").forEach((el) => {
  if (el.id === "product-search") return;
  el.addEventListener("input", () => setUnsaved(true));
});

function collectFormsIntoState() {
  siteState.productsSection = {
    title: getVal("products-title"),
    subtitle: getVal("products-subtitle")
  };
  siteState.hero = {
    ...siteState.hero,
    kicker: getVal("hero-kicker"),
    title: getVal("hero-title"),
    desc: getVal("hero-desc"),
    caption: getVal("hero-caption")
  };
  siteState.about = {
    ...siteState.about,
    title: getVal("about-title"),
    desc: getVal("about-desc")
  };
  siteState.location = {
    ...siteState.location,
    title: getVal("loc-title"),
    intro: getVal("loc-intro"),
    production: getVal("loc-production"),
    mapsUrl: getVal("loc-mapsUrl")
  };
  const waDisplay = getVal("contact-waDisplay");
  siteState.contact = {
    title: getVal("contact-title"),
    desc: getVal("contact-desc"),
    waDisplay,
    waNumber: normalizeWaNumber(waDisplay),
    email: getVal("contact-email"),
    facebookName: getVal("contact-facebookName"),
    instagramHandle: getVal("contact-instagramHandle"),
    instagramUrl: getVal("contact-instagramUrl"),
    tiktokHandle: getVal("contact-tiktokHandle"),
    tiktokUrl: getVal("contact-tiktokUrl")
  };
  siteState.footer = {
    brand: getVal("footer-brand"),
    meta: getVal("footer-meta")
  };
}

async function saveAllToFirestore(successMsg = "Semua perubahan berhasil disimpan!") {
  collectFormsIntoState();

  if (pendingHeroDataUrl) {
    const newRef = await uploadMediaDoc(pendingHeroDataUrl);
    if (siteState.hero.imageRef) await deleteMediaDoc(siteState.hero.imageRef);
    siteState.hero.imageRef = newRef;
    pendingHeroDataUrl = null;
  }

  const payload = {
    ...siteState,
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, DOC_COLLECTION, DOC_ID), payload, { merge: true });
  setUnsaved(false);
  renderOverview();
  showToast(successMsg, "success");
}

async function loadDataFromFirestore() {
  try {
    const snap = await getDoc(doc(db, DOC_COLLECTION, DOC_ID));
    siteState = mergeSiteData(snap.exists() ? snap.data() : DEFAULT_SITE_DATA);
  } catch (err) {
    console.error("Gagal memuat data:", err);
    siteState = mergeSiteData(DEFAULT_SITE_DATA);
    showToast("Gagal memuat data dari server. Menampilkan data default.", "error");
  }
  await populateAllForms();
}

// Auth & Security Helpers
let lockoutTimerId = null;
let idleTimerId = null;

function getLoginGuard() {
  try {
    const raw = localStorage.getItem(LOGIN_GUARD_KEY);
    return raw ? JSON.parse(raw) : { count: 0, lockedUntil: 0 };
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
}

function saveLoginGuard(state) {
  try {
    localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

function resetLoginGuard() {
  if (lockoutTimerId) {
    clearInterval(lockoutTimerId);
    lockoutTimerId = null;
  }
  saveLoginGuard({ count: 0, lockedUntil: 0 });
}

function applyLockoutUI() {
  const guard = getLoginGuard();
  const remaining = guard.lockedUntil - Date.now();
  if (remaining <= 0) {
    if (guard.lockedUntil > 0) resetLoginGuard();
    loginBtn.disabled = false;
    loginBtn.textContent = "Masuk ke Dashboard";
    return false;
  }

  loginBtn.disabled = true;
  const updateText = () => {
    const sec = Math.max(0, Math.ceil((guard.lockedUntil - Date.now()) / 1000));
    if (sec <= 0) {
      resetLoginGuard();
      loginBtn.disabled = false;
      loginBtn.textContent = "Masuk ke Dashboard";
      loginError.classList.add("hidden");
      return;
    }
    loginBtn.textContent = `Tunggu ${sec} detik...`;
    loginError.textContent = `Terlalu banyak percobaan gagal. Coba lagi dalam ${sec} detik.`;
    loginError.classList.remove("hidden");
  };

  updateText();
  if (lockoutTimerId) clearInterval(lockoutTimerId);
  lockoutTimerId = setInterval(updateText, 1000);
  return true;
}

function recordFailedLogin() {
  const guard = getLoginGuard();
  const nextCount = (guard.count || 0) + 1;
  if (nextCount >= MAX_LOGIN_ATTEMPTS) {
    saveLoginGuard({ count: nextCount, lockedUntil: Date.now() + LOCKOUT_MS });
    applyLockoutUI();
  } else {
    saveLoginGuard({ count: nextCount, lockedUntil: 0 });
  }
}

function resetIdleTimer() {
  if (idleTimerId) clearTimeout(idleTimerId);
  idleTimerId = setTimeout(async () => {
    if (auth?.currentUser) {
      await signOut(auth);
      loginError.textContent = "Sesi berakhir otomatis karena tidak ada aktivitas selama 30 menit.";
      loginError.classList.remove("hidden");
    }
  }, IDLE_TIMEOUT_MS);
}

const IDLE_EVENTS = ["click", "keydown", "touchstart", "mousemove"];

function startIdleWatcher() {
  IDLE_EVENTS.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
  resetIdleTimer();
}

function stopIdleWatcher() {
  if (idleTimerId) {
    clearTimeout(idleTimerId);
    idleTimerId = null;
  }
  IDLE_EVENTS.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
}

// Auth & Boot
togglePasswordBtn?.addEventListener("click", () => {
  const pwInput = document.getElementById("login-password");
  const isHidden = pwInput.type === "password";
  pwInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Sembunyi" : "Lihat";
});

if (!isFirebaseConfigured()) {
  configWarning.classList.remove("hidden");
  loginBtn.disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, { persistence: inMemoryPersistence });
  db = getFirestore(app);
  applyLockoutUI();

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      loginView.classList.add("hidden");
      dashboardView.classList.remove("hidden");
      adminUserEmail.textContent = user.email || "";
      startIdleWatcher();
      await loadDataFromFirestore();
    } else {
      stopIdleWatcher();
      dashboardView.classList.add("hidden");
      loginView.classList.remove("hidden");
      adminUserEmail.textContent = "";
      applyLockoutUI();
    }
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (applyLockoutUI()) return;

    loginError.classList.add("hidden");
    loginBtn.disabled = true;
    loginBtn.textContent = "Memproses...";

    const email = getVal("login-email");
    const password = document.getElementById("login-password").value;

    try {
      await signInWithEmailAndPassword(auth, email, password);
      resetLoginGuard();
      loginForm.reset();
    } catch (err) {
      recordFailedLogin();
      if (!applyLockoutUI()) {
        let msg = "Login gagal. Periksa email dan password Anda.";
        if (err.code === "auth/too-many-requests") {
          msg = "Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.";
        } else if (
          err.code === "auth/invalid-credential" ||
          err.code === "auth/wrong-password" ||
          err.code === "auth/user-not-found"
        ) {
          msg = "Email atau password salah.";
        }
        loginError.textContent = msg;
        loginError.classList.remove("hidden");
        loginBtn.disabled = false;
        loginBtn.textContent = "Masuk ke Dashboard";
      }
    }
  });

  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
  });

  reloadBtn.addEventListener("click", async () => {
    reloadBtn.disabled = true;
    await loadDataFromFirestore();
    showToast("Data berhasil dimuat ulang dari server.", "success");
    reloadBtn.disabled = false;
  });

  globalSaveBtn.addEventListener("click", async () => {
    globalSaveBtn.disabled = true;
    globalSaveBtn.textContent = "Menyimpan...";
    try {
      await saveAllToFirestore();
    } catch (err) {
      console.error(err);
      showToast("Gagal menyimpan perubahan. Pastikan Anda login sebagai admin.", "error");
    } finally {
      globalSaveBtn.disabled = false;
      globalSaveBtn.textContent = "Simpan Perubahan";
    }
  });
}
