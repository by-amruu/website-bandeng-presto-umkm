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

async function resolveMediaUrl(db, item, fallback) {
  if (item?.imageRef) {
    try {
      const snap = await getDoc(doc(db, "site_content", item.imageRef));
      if (snap.exists() && snap.data()?.dataUrl) {
        return snap.data().dataUrl;
      }
    } catch (err) {
      console.warn("Gagal memuat gambar:", item.imageRef, err);
    }
  }
  return item?.imageUrl || fallback;
}

function createSpecItem(label, value) {
  const div = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value || "-";
  div.append(dt, dd);
  return div;
}

async function renderProducts(db, products, waNumber) {
  const grid = document.querySelector(".products-grid");
  if (!grid || !Array.isArray(products)) return;

  const resolvedImages = await Promise.all(
    products.map((p, i) =>
      resolveMediaUrl(db, p, i === 1 ? "assets/foto-1.jpeg" : "assets/foto-2.jpeg")
    )
  );

  grid.innerHTML = "";
  products.forEach((prod, i) => {
    const article = document.createElement("article");
    article.className = "product-card";

    const imgWrap = document.createElement("div");
    imgWrap.className = "product-image-wrap";

    const img = document.createElement("img");
    img.src = resolvedImages[i];
    img.alt = prod.name || "Produk Bandeng Presto H. Tatang";
    img.loading = "lazy";
    img.width = 800;
    img.height = 600;
    imgWrap.appendChild(img);

    if (prod.status === "habis" || prod.status === "preorder") {
      const badge = document.createElement("span");
      badge.className = `product-badge product-badge--${prod.status}`;
      badge.textContent = prod.status === "habis" ? "Stok Habis" : "Pre-Order";
      imgWrap.appendChild(badge);
    }

    const body = document.createElement("div");
    body.className = "product-body";

    const h3 = document.createElement("h3");
    h3.textContent = prod.name || "";
    body.appendChild(h3);

    if (prod.price) {
      const priceEl = document.createElement("p");
      priceEl.className = "product-price";
      priceEl.textContent = prod.price;
      body.appendChild(priceEl);
    }

    const desc = document.createElement("p");
    desc.className = "product-desc";
    desc.textContent = prod.desc || "";
    body.appendChild(desc);

    const specs = document.createElement("dl");
    specs.className = "product-specs";
    specs.append(
      createSpecItem("Netto", prod.netto),
      createSpecItem("Kemasan", prod.kemasan),
      createSpecItem("Masa Simpan", prod.masaSimpan),
      createSpecItem("Komposisi", prod.komposisi)
    );
    body.appendChild(specs);

    const btn = document.createElement("a");
    btn.className = "btn btn-primary btn-full";
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.textContent = prod.buttonText || `Pesan ${prod.name || "Produk"}`;
    const waMsg = prod.waText || `Halo H. Tatang, saya ingin pesan ${prod.name || "produk ini"}.`;
    btn.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(waMsg)}`;
    body.appendChild(btn);

    article.append(imgWrap, body);
    grid.appendChild(article);
  });
}

async function applySiteData(db, data) {
  if (!data) return;

  // Hero
  if (data.hero) {
    setText('[data-cms="hero.kicker"]', data.hero.kicker);
    setText('[data-cms="hero.title"]', data.hero.title);
    setText('[data-cms="hero.desc"]', data.hero.desc);
    setText('[data-cms="hero.caption"]', data.hero.caption);

    const heroImg = document.querySelector(".hero-media img");
    if (heroImg && (data.hero.imageRef || data.hero.imageUrl)) {
      heroImg.src = await resolveMediaUrl(db, data.hero, heroImg.src);
    }
  }

  // Facts
  if (Array.isArray(data.facts)) {
    const factsGrid = document.querySelector(".facts-grid");
    if (factsGrid) {
      factsGrid.innerHTML = "";
      data.facts.forEach((fact) => {
        const item = document.createElement("div");
        item.className = "fact-item";
        const val = document.createElement("span");
        val.className = "fact-value";
        val.textContent = fact?.value || "";
        const lbl = document.createElement("span");
        lbl.className = "fact-label";
        lbl.textContent = fact?.label || "";
        item.append(val, lbl);
        factsGrid.appendChild(item);
      });
    }
  }

  // Products section header & list
  if (data.productsSection) {
    setText('[data-cms="productsSection.title"]', data.productsSection.title);
    setText('[data-cms="productsSection.subtitle"]', data.productsSection.subtitle);
  }

  const waNumber = data.contact?.waNumber || "6281388915750";
  if (Array.isArray(data.products)) {
    await renderProducts(db, data.products, waNumber);
  }

  // About
  if (data.about) {
    setText('[data-cms="about.title"]', data.about.title);
    setText('[data-cms="about.desc"]', data.about.desc);
    if (Array.isArray(data.about.values)) {
      const valueList = document.querySelector(".value-list");
      if (valueList) {
        valueList.innerHTML = "";
        data.about.values.forEach((val) => {
          const li = document.createElement("li");
          const strong = document.createElement("strong");
          strong.textContent = `${val?.title || ""} `;
          const span = document.createElement("span");
          span.textContent = val?.desc || "";
          li.append(strong, span);
          valueList.appendChild(li);
        });
      }
    }
  }

  // Location
  if (data.location) {
    setText('[data-cms="location.title"]', data.location.title);
    setText('[data-cms="location.intro"]', data.location.intro);
    if (Array.isArray(data.location.kiosks)) {
      const kioskList = document.querySelector(".kiosk-list");
      if (kioskList) {
        kioskList.innerHTML = "";
        data.location.kiosks.forEach((kiosk) => {
          const li = document.createElement("li");
          li.textContent = kiosk || "";
          kioskList.appendChild(li);
        });
      }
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
      setAttr(
        '.site-nav a.btn-primary',
        "href",
        `https://wa.me/${data.contact.waNumber}?text=${encodeURIComponent("Halo Bandeng Presto H. Tatang, saya ingin memesan.")}`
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
      await applySiteData(db, snap.data());
    }
  } catch (err) {
    console.warn("Menggunakan konten statis default (Firestore tidak terjangkau):", err);
  }
}

initSiteSync();
