const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.getElementById("nav-menu");
const pageScroll = document.getElementById("page-scroll");
const dotItems = Array.from(document.querySelectorAll(".dot-nav-item"));
const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
const sectionIds = ["beranda", "produk", "tentang", "lokasi", "kontak"];

if (navToggle && navMenu) {
  const closeMenu = () => {
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  };

  navToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });
}

// Clean any existing #hash from URL
if (window.location.hash) {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

function scrollToSection(targetId) {
  if (!pageScroll) return;

  if (!targetId || targetId === "beranda") {
    pageScroll.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  const target = document.getElementById(targetId);
  if (target) {
    const top =
      target.getBoundingClientRect().top -
      pageScroll.getBoundingClientRect().top +
      pageScroll.scrollTop -
      16;
    pageScroll.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }
}

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const href = anchor.getAttribute("href");
    if (!href) return;

    event.preventDefault();
    const targetId = href === "#" ? "beranda" : href.slice(1);
    scrollToSection(targetId);
  });
});

dotItems.forEach((dot) => {
  dot.addEventListener("click", () => {
    scrollToSection(dot.dataset.target);
  });
});

function updateActiveIndicators() {
  if (!pageScroll) return;

  let activeId = "beranda";
  const nearBottom =
    pageScroll.scrollTop + pageScroll.clientHeight >= pageScroll.scrollHeight - 24;

  if (nearBottom) {
    activeId = "kontak";
  } else {
    const containerTop = pageScroll.getBoundingClientRect().top;
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top - containerTop <= 140) {
        activeId = id;
      }
    }
  }

  dotItems.forEach((dot) => {
    const isActive = dot.dataset.target === activeId;
    dot.classList.toggle("is-active", isActive);
    if (isActive) {
      dot.setAttribute("aria-current", "true");
    } else {
      dot.removeAttribute("aria-current");
    }
  });

  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${activeId}`;
    link.classList.toggle("is-active", isActive);
  });
}

if (pageScroll) {
  let ticking = false;
  pageScroll.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateActiveIndicators();
        ticking = false;
      });
      ticking = true;
    }
  });
  updateActiveIndicators();
}
