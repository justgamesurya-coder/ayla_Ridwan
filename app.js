/**
 * ============================================================================
 * APP.JS — LOGIKA UNDANGAN DIGITAL KAYLA & RIDWAN (GITHUB + APPS SCRIPT)
 * ============================================================================
 */

const CONFIG = {
  // 1. TEMPELKAN URL WEB APP GOOGLE APPS SCRIPT ANDA DI SINI SETELAH DEPLOY:
  // Contoh: "https://script.google.com/macros/s/AKfycbx.../exec"
  // Selama masih kosong "", form tetap bisa dites dan tersimpan sementara di browser (localStorage).
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbycIU6aaA5WLI2fSsYgLRceXI5E5lDrr9vMXyFcY2eqILNPT7yG1a_5cH5FDbyq5sOZ/exec",

  // 2. TANGGAL ACARA: Sabtu, 12 Desember 2026 pukul 09.00 WIB (bulan 11 = Desember)
  EVENT_DATE: new Date(2026, 11, 12, 9, 0, 0).getTime(),

  // 3. OPSIONAL: REKENING / E-WALLET AMPLOP DIGITAL (Kosongkan [] jika belum ingin ditampilkan)
  // Contoh pengisian:
  // { bank: "BANK BCA", number: "1234 5678 90", raw: "1234567890", holder: "a.n Kayla Zahrotusita" }
  BANK_ACCOUNTS: [
    { bank: "BANK BCA", number: "1671 9241 05", raw: "1671924105", holder: "a.n Muhamad Ridwan" },
    { bank: "BANK BNI", number: "2095 0244 15", raw: "2095024415", holder: "a.n Kayla Zahrotusita" }
  ]
};

const LOCAL_STORAGE_KEY = "undangan_kayla_ridwan_rsvp_cache";

let isMusicPlaying = false;
let wishesData = [];

document.addEventListener("DOMContentLoaded", () => {
  initGuestNameFromUrl();
  initCountdown();
  renderBankAccounts();
  initRevealAnimations();
  initCoverEnvelope();
  initGalleryLightbox();
  initRsvpForm();
  initAdminMode();
  loadWishesFromDatabase();
});

/* ============================================================================
   1. BACA NAMA TAMU DARI URL (?to=Nama+Tamu)
   ============================================================================ */
function initGuestNameFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  const guestParam = urlParams.get("to") || urlParams.get("u") || urlParams.get("nama");

  const coverGuestEl = document.getElementById("coverGuestName");
  const inputNameEl = document.getElementById("inputName");

  if (guestParam) {
    const cleanName = decodeURIComponent(guestParam).replace(/\+/g, " ").trim();
    if (cleanName) {
      if (coverGuestEl) coverGuestEl.textContent = cleanName;
      if (inputNameEl) inputNameEl.value = cleanName;
    }
  }
}

/* ============================================================================
   2. SAMPUL UNDANGAN INTERAKTIF
   ============================================================================ */
function triggerHeroReveal() {
  document.querySelectorAll(".hero-section .reveal-item").forEach((el) => {
    el.classList.add("is-visible");
  });
}

function initCoverEnvelope() {
  const coverOverlay = document.getElementById("coverOverlay");
  const btnOpen = document.getElementById("btnOpenInvitation");
  const btnMusicToggle = document.getElementById("btnMusicToggle");
  const bgMusic = document.getElementById("bgMusic");

  if (btnOpen) {
    btnOpen.addEventListener("click", () => {
      if (coverOverlay) coverOverlay.classList.add("opened");
      document.body.classList.remove("cover-locked");
      playAudio();
      requestAnimationFrame(() => {
        setTimeout(triggerHeroReveal, 180);
      });
    });
  } else {
    triggerHeroReveal();
  }

  if (btnMusicToggle) {
    btnMusicToggle.addEventListener("click", () => {
      if (isMusicPlaying) {
        pauseAudio();
      } else {
        playAudio();
      }
    });
  }

  function playAudio() {
    if (!bgMusic) return;
    const p = bgMusic.play();
    if (p !== undefined) {
      p.then(() => {
        isMusicPlaying = true;
        if (btnMusicToggle) btnMusicToggle.classList.add("playing");
      }).catch(() => {
        // Autoplay ditunggu hingga interaksi user
      });
    }
  }

  function pauseAudio() {
    if (!bgMusic) return;
    bgMusic.pause();
    isMusicPlaying = false;
    if (btnMusicToggle) btnMusicToggle.classList.remove("playing");
  }
}

/* ============================================================================
   3. SCROLL REVEAL ANIMATION (SEMUA TEKS, GAMBAR & ELEMEN)
   ============================================================================ */
function initRevealAnimations() {
  document.documentElement.classList.add("sr-ready");

  // Hero elements diberi efek stagger saat sampul dibuka
  const heroItems = document.querySelectorAll(
    ".hero-section .siger-emblem-hero, .hero-section .hero-kicker, .hero-section .hero-frame, .hero-section .hero-couple, .hero-section .hero-date, .hero-section .divider-ornament"
  );
  heroItems.forEach((el, idx) => {
    el.classList.add("reveal-item");
    if (el.classList.contains("hero-frame") || el.classList.contains("siger-emblem-hero")) {
      el.classList.add("reveal-zoom");
    }
    el.style.setProperty("--reveal-delay", `${idx * 85}ms`);
  });

  // Semua elemen teks, gambar, kartu & tombol di tiap bagian dianimasikan saat di-scroll
  const itemSelectors = [
    ".section-title",
    ".section-desc",
    ".prayer-lead",
    ".prayer-line",
    ".prayer-verse",
    ".prayer-ref",
    ".couple-photo-wrapper",
    ".couple-name",
    ".couple-nickname",
    ".couple-parents",
    ".couple-ampersand",
    ".countdown-item",
    ".btn-secondary",
    ".btn-maps",
    ".event-title",
    ".event-detail",
    ".event-location",
    ".gallery-crest",
    ".manggar-ornament",
    ".gallery-grid-kesuma .gallery-item",
    ".rsvp-heritage-emblem",
    ".stat-pill",
    ".form-group",
    ".btn-submit",
    ".wishes-header",
    ".wishes-list",
    ".gift-card",
    ".gift-label",
    ".gift-value",
    ".gift-sub",
    ".btn-copy",
    ".site-footer > p",
    ".footer-sign",
    ".site-footer > div"
  ].join(", ");

  const allTargets = [];

  document.querySelectorAll(".reveal-block").forEach((block) => {
    allTargets.push(block);
    const innerItems = block.querySelectorAll(itemSelectors);
    innerItems.forEach((el, idx) => {
      el.classList.add("reveal-item");
      if (
        el.classList.contains("couple-photo-wrapper") ||
        el.classList.contains("gallery-item") ||
        el.classList.contains("rsvp-heritage-emblem") ||
        el.classList.contains("manggar-ornament") ||
        el.classList.contains("countdown-item")
      ) {
        el.classList.add("reveal-zoom");
      }
      const staggerStep = el.classList.contains("gallery-item") ? 75 : 60;
      el.style.setProperty("--reveal-delay", `${(idx % 7) * staggerStep}ms`);
      allTargets.push(el);
    });
  });

  if (!("IntersectionObserver" in window)) {
    allTargets.forEach((t) => t.classList.add("is-visible"));
    triggerHeroReveal();
    return;
  }

  const revealEl = (el, observer) => {
    el.classList.add("is-visible");
    if (observer) observer.unobserve(el);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        revealEl(entry.target, observer);
      }
    });
  }, {
    threshold: 0.04,
    rootMargin: "0px 0px -12px 0px"
  });

  allTargets.forEach((el) => observer.observe(el));

  // Fallback sweep pada scroll cepat agar elemen di layar tidak pernah tertinggal tersembunyi
  function sweepVisible() {
    if (document.body.classList.contains("cover-locked")) return;
    const cutoff = window.innerHeight * 0.96;
    allTargets.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= cutoff && rect.bottom >= 0) {
        revealEl(el, observer);
      }
    });
  }

  window.addEventListener("scroll", sweepVisible, { passive: true });
}

/* ============================================================================
   4. HITUNG MUNDUR (COUNTDOWN KE 12 DESEMBER 2026)
   ============================================================================ */
function initCountdown() {
  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const minutesEl = document.getElementById("minutes");
  const secondsEl = document.getElementById("seconds");

  function update() {
    const diff = CONFIG.EVENT_DATE - Date.now();
    if (diff <= 0) {
      if (daysEl) daysEl.textContent = "00";
      if (hoursEl) hoursEl.textContent = "00";
      if (minutesEl) minutesEl.textContent = "00";
      if (secondsEl) secondsEl.textContent = "00";
      return;
    }

    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    if (daysEl) daysEl.textContent = String(d).padStart(2, "0");
    if (hoursEl) hoursEl.textContent = String(h).padStart(2, "0");
    if (minutesEl) minutesEl.textContent = String(m).padStart(2, "0");
    if (secondsEl) secondsEl.textContent = String(s).padStart(2, "0");
  }

  update();
  setInterval(update, 1000);
}

/* ============================================================================
   5. RENDER AMPLOP DIGITAL (DARI CONFIG)
   ============================================================================ */
function renderBankAccounts() {
  const container = document.getElementById("bankAccountsContainer");
  if (!container || !Array.isArray(CONFIG.BANK_ACCOUNTS) || CONFIG.BANK_ACCOUNTS.length === 0) {
    return;
  }

  container.innerHTML = CONFIG.BANK_ACCOUNTS.map((acc) => `
    <div class="gift-card">
      <div class="gift-label">${escapeHtml(acc.bank)}</div>
      <div class="gift-value">${escapeHtml(acc.number)}</div>
      <p class="gift-sub">${escapeHtml(acc.holder)}</p>
      <button type="button" class="btn-copy" onclick="copyText('${escapeHtml(acc.raw || acc.number)}', 'Nomor rekening ${escapeHtml(acc.bank)} berhasil disalin!')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"></path></svg>
        Salin Nomor Rekening
      </button>
    </div>
  `).join("");
}

/* ============================================================================
   6. INTEGRASI DATABASE GOOGLE APPS SCRIPT & SPREADSHEET
   ============================================================================ */
async function loadWishesFromDatabase() {
  const loadingEl = document.getElementById("loadingWishes");

  if (!CONFIG.APPS_SCRIPT_URL) {
    // Fallback mode demo lokal sebelum Apps Script URL di-paste
    if (loadingEl) loadingEl.style.display = "none";
    wishesData = readLocalCache();
    updateWishesUI(wishesData);
    return;
  }

  try {
    if (loadingEl) loadingEl.style.display = "block";
    const res = await fetch(`${CONFIG.APPS_SCRIPT_URL}?action=wishes&t=${Date.now()}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    const json = await res.json();
    if (loadingEl) loadingEl.style.display = "none";

    if (json.status === "success" && Array.isArray(json.data)) {
      wishesData = json.data;
      updateWishesUI(wishesData, json.stats);
    } else {
      updateWishesUI([]);
    }
  } catch (err) {
    console.warn("Gagal memuat data dari Google Apps Script:", err);
    if (loadingEl) loadingEl.style.display = "none";
    wishesData = readLocalCache();
    updateWishesUI(wishesData);
  }
}

function readLocalCache() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalCache(items) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch (e) {}
}

function updateWishesUI(list, serverStats = null) {
  const container = document.getElementById("wishesContainer");
  const countEl = document.getElementById("totalWishesCount");
  const statHadir = document.getElementById("statHadir");
  const statRagu = document.getElementById("statRagu");
  const statTidak = document.getElementById("statTidak");

  let hadir = 0, ragu = 0, tidak = 0;
  if (serverStats) {
    hadir = serverStats.hadirCount || 0;
    ragu = serverStats.raguCount || 0;
    tidak = serverStats.tidakCount || 0;
  } else {
    list.forEach((item) => {
      if (item.attendance === "Hadir") hadir++;
      else if (item.attendance === "Tidak Hadir") tidak++;
      else ragu++;
    });
  }

  if (statHadir) statHadir.textContent = hadir;
  if (statRagu) statRagu.textContent = ragu;
  if (statTidak) statTidak.textContent = tidak;
  if (countEl) countEl.textContent = list.length;

  if (!container) return;

  if (!list || list.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; color: var(--text-muted); padding: 24px 16px; border: 1px dashed var(--border-champagne); border-radius: var(--radius-md); background: rgba(255, 255, 255, 0.72);">
        <div style="color: var(--champagne-bright); font-weight: 700; font-size: 0.92rem;">Belum ada ucapan &amp; doa restu</div>
        <div style="font-size: 0.78rem; margin-top: 4px;">Jadilah yang pertama memberikan ucapan &amp; konfirmasi kehadiran di atas.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map((item) => {
    const initial = (item.name || "T").trim().charAt(0).toUpperCase();
    const statusRaw = String(item.attendance || "").trim().toLowerCase();
    let badgeClass = "badge-hadir";
    let badgeText = "Hadir";
    if (statusRaw === "tidak hadir" || statusRaw === "berhalangan") {
      badgeClass = "badge-tidak";
      badgeText = "Tidak Hadir";
    } else if (statusRaw === "masih ragu") {
      badgeClass = "badge-ragu";
      badgeText = "Masih Ragu";
    }

    return `
      <div class="wish-item">
        <div class="wish-header">
          <div class="wish-user">
            <div class="wish-avatar">${escapeHtml(initial)}</div>
            <div>
              <div class="wish-name">${escapeHtml(item.name)}</div>
              <div class="wish-time">${escapeHtml(item.timestamp || "Baru saja")}</div>
            </div>
          </div>
          <span class="wish-badge ${badgeClass}">${badgeText}</span>
        </div>
        <p class="wish-message">${escapeHtml(item.message)}</p>
      </div>
    `;
  }).join("");
}

function initRsvpForm() {
  const form = document.getElementById("rsvpForm");
  const btnSubmit = document.getElementById("btnSubmitRsvp");
  const btnSubmitText = document.getElementById("btnSubmitText");
  const btnRefresh = document.getElementById("btnRefreshWishes");

  if (btnRefresh) {
    btnRefresh.addEventListener("click", () => {
      showToast("Memperbarui daftar ucapan...");
      loadWishesFromDatabase();
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("inputName").value.trim();
    const attendance = document.getElementById("selectAttendance").value;
    const guestCount = parseInt(document.getElementById("selectGuestCount").value, 10) || 1;
    const message = document.getElementById("inputMessage").value.trim();

    if (!name || !message) {
      showToast("Harap lengkapi nama dan ucapan Anda.");
      return;
    }

    btnSubmit.disabled = true;
    btnSubmitText.textContent = "Mengirimkan doa restu...";

    const payload = {
      action: "rsvp",
      name,
      attendance,
      guestCount,
      message,
      timestamp: new Date().toISOString()
    };

    try {
      if (CONFIG.APPS_SCRIPT_URL) {
        // Menggunakan text/plain agar kompatibel no-cors tanpa preflight error
        await fetch(CONFIG.APPS_SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
      }

      const newItem = {
        name,
        attendance,
        guestCount,
        message,
        timestamp: "Baru saja"
      };

      wishesData.unshift(newItem);
      saveLocalCache(wishesData);
      updateWishesUI(wishesData);

      document.getElementById("inputMessage").value = "";
      showToast(CONFIG.APPS_SCRIPT_URL
        ? "Terima kasih! Ucapan Anda berhasil tersimpan."
        : "Ucapan tersimpan di pratinjau lokal."
      );
    } catch (err) {
      console.error("Error kirim RSVP:", err);
      showToast("Ucapan tercatat. Silakan coba muat ulang sebentar lagi.");
    } finally {
      btnSubmit.disabled = false;
      btnSubmitText.textContent = "Kirim Ucapan & Konfirmasi";
    }
  });
}

/* ============================================================================
   7. LIGHTBOX INTERAKTIF (GALERI FOTO)
   ============================================================================ */
function initGalleryLightbox() {
  const modal = document.getElementById("lightboxModal");
  const modalImg = document.getElementById("lightboxImg");
  const captionEl = document.getElementById("lightboxCaption");
  const counterEl = document.getElementById("lightboxCounter");
  const prevBtn = document.getElementById("lightboxPrev");
  const nextBtn = document.getElementById("lightboxNext");
  const closeBtn = document.getElementById("lightboxClose");
  const thumbsContainer = document.getElementById("lightboxThumbs");
  const stageEl = document.getElementById("lightboxStage");

  if (!modal || !modalImg) return;

  const photos = [
    { src: "1%20(1).jpeg", caption: "Langkah Bersama di Bawah Teduhnya Kota" },
    { src: "1%20(2).jpeg", caption: "Tatap Penuh Arti di Setiap Detik" },
    { src: "1%20(3).jpeg", caption: "Senyum Bahagia Menyambut Hari Baru" },
    { src: "1%20(4).jpeg", caption: "Berjalan Seiring Menuju Masa Depan" },
    { src: "gallery_kayla_street.jpg", caption: "Kayla Zahrotusita (Kekey)" },
    { src: "gallery_ridwan_street.jpg", caption: "Muhamad Ridwan" },
    { src: "gallery_bouquet_heels.jpg", caption: "Untaian Bunga & Janji Suci" }
  ];

  let currentIndex = 0;

  if (thumbsContainer) {
    thumbsContainer.innerHTML = "";
    photos.forEach((p, idx) => {
      const th = document.createElement("div");
      th.className = "lightbox-thumb";
      th.innerHTML = `<img src="${p.src}" alt="Thumb ${idx + 1}">`;
      th.addEventListener("click", (e) => {
        e.stopPropagation();
        goToPhoto(idx);
      });
      thumbsContainer.appendChild(th);
    });
  }

  function renderPhoto() {
    const p = photos[currentIndex];
    modalImg.src = p.src;
    modalImg.alt = p.caption;
    if (captionEl) captionEl.textContent = p.caption;
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${photos.length}`;

    if (thumbsContainer) {
      thumbsContainer.querySelectorAll(".lightbox-thumb").forEach((el, idx) => {
        el.classList.toggle("active", idx === currentIndex);
        if (idx === currentIndex) {
          el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
    }
  }

  function goToPhoto(idx) {
    currentIndex = (idx + photos.length) % photos.length;
    renderPhoto();
  }

  function openAt(idx) {
    currentIndex = idx >= 0 && idx < photos.length ? idx : 0;
    renderPhoto();
    modal.classList.add("show");
    document.addEventListener("keydown", onKeyDown);
  }

  function close() {
    modal.classList.remove("show");
    document.removeEventListener("keydown", onKeyDown);
  }

  function onKeyDown(e) {
    if (!modal.classList.contains("show")) return;
    if (e.key === "ArrowRight") goToPhoto(currentIndex + 1);
    else if (e.key === "ArrowLeft") goToPhoto(currentIndex - 1);
    else if (e.key === "Escape") close();
  }

  document.querySelectorAll(".gallery-item").forEach((item) => {
    item.addEventListener("click", () => {
      openAt(parseInt(item.dataset.index, 10) || 0);
    });
  });

  if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); goToPhoto(currentIndex + 1); });
  if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); goToPhoto(currentIndex - 1); });
  if (closeBtn) closeBtn.addEventListener("click", (e) => { e.stopPropagation(); close(); });
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target === stageEl) close(); });

  let touchStartX = 0;
  if (stageEl) {
    stageEl.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    stageEl.addEventListener("touchend", (e) => {
      const diff = (e.changedTouches[0]?.clientX || touchStartX) - touchStartX;
      if (Math.abs(diff) > 40) goToPhoto(diff < 0 ? currentIndex + 1 : currentIndex - 1);
    });
  }
}

/* ============================================================================
   8. PORTAL ADMIN (?admin=1)
   ============================================================================ */
function initAdminMode() {
  const params = new URLSearchParams(window.location.search);
  const isAdmin = params.get("admin") === "1" || params.get("admin") === "true" || params.get("kelola") === "1";
  if (!isAdmin) return;

  const badge = document.createElement("a");
  badge.href = "generator.html";
  badge.textContent = "🔑 Buka Generator Link Tamu";
  badge.style.cssText = `
    position: fixed;
    bottom: 22px;
    left: 20px;
    z-index: 1000;
    background: linear-gradient(135deg, #8e6321, #c89d4e);
    color: #fffcf5;
    font-weight: 700;
    font-size: 0.8rem;
    padding: 10px 16px;
    border-radius: 9999px;
    text-decoration: none;
    box-shadow: 0 8px 24px rgba(68, 45, 22, 0.25);
  `;
  document.body.appendChild(badge);
}

/* ============================================================================
   9. UTILITIES
   ============================================================================ */
function copyText(text, successMsg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
  showToast(successMsg || "Berhasil disalin!");
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) {}
  ta.remove();
}

function showToast(msg) {
  const toast = document.getElementById("toastBox");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 3500);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
