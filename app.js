/* =========================================================
   RAWI AL-SHAMAL — Public Storefront & Portfolio Engine
   Daylight Liquid Glass + Yemeni Motifs + Lemon Squeezy
   Firebase v10 Modular + Smart URL Router + SEO/Schema
   ========================================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ---------- 1. تهيئة Firebase ----------
const firebaseConfig = {
  apiKey: "AIzaSyDecglWid7fweEIaIt1Ohcx0nMhahmn-N4",
  authDomain: "rawialshamal01.firebaseapp.com",
  projectId: "rawialshamal01",
  storageBucket: "rawialshamal01.firebasestorage.app",
  messagingSenderId: "328497269266",
  appId: "1:328497269266:web:33fa134c046a703eada6cb",
  measurementId: "G-0FH8B6WPWG"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ---------- 2. الثوابت والإعدادات الافتراضية ----------
const DEFAULT_SETTINGS = {
  heroBadge: "كاتب وروائي • مطور تطبيقات ويب",
  bio: "المنصة الرسمية للكاتب والمطور راوي الشمال؛ حيث تجتمع الأعمال الأدبية الرقمية، المشاريع البرمجية، المنشورات، ومبادرات رعاية المحتوى الأدبي والتقني.",
  footerCopy: "© جميع الحقوق محفوظة لراوي الشمال",
  supportTitle: "رعاية المحتوى الأدبي والتقني",
  supportNote: "مساهمتك الطوعية تدعم استمرارية الكتابة الأدبية وتطوير الأدوات والمشاريع التقنية المفتوحة.",
  supportCheckoutUrl: "",
  legalText: [
    "1. طبيعة المنتجات: جميع الكتب المعروضة في المتجر هي منتجات رقمية (ملفات PDF) تُسلَّم إلكترونياً فور إتمام الطلب، ولا تتطلب شحناً مادياً.",
    "2. معالجة المدفوعات: تتم معالجة المبيعات والمساهمات عبر بوابة دفع عالمية آمنة ومشفّرة تدعم البطاقات البنكية العالمية (Visa / Mastercard) وApple Pay وPayPal.",
    "3. سياسة المساهمات والرعاية: جميع المساهمات المقدمة عبر صفحة (دعم راوي الشمال) أو (مشاريع تحتاج رعاية) هي إكراميات طوعية تُدفع لمرة واحدة فقط بالمبلغ الذي يختاره الداعم بحرية، وليست اشتراكاً شهرياً متكرراً، ولا يترتب عليها تسليم سلعة مادية.",
    "4. حقوق الملكية والنشر: جميع الحقوق الأدبية والتقنية محفوظة لراوي الشمال ولأصحاب الأعمال المنشورة بالتعاون مع الجهات الخارجية."
  ].join("\n\n"),
  sections: {
    store: true,
    projects: true,
    posts: true,
    externalEntities: true,
    partners: true,
    crowdfund: true,
    ads: true,
    writingProgress: true,
    supportersWall: true,
    support: true,
    contacts: true
  },
  writingProgress: [],
  contacts: {}
};

const CONTACT_META = {
  email:     { label: "البريد الإلكتروني", icon: "✉️", prefix: "mailto:" },
  whatsapp:  { label: "واتساب", icon: "💬", prefix: "https://wa.me/" },
  telegram:  { label: "تيليجرام", icon: "✈️", prefix: "https://t.me/" },
  signal:    { label: "سيجنال", icon: "🔒", prefix: "" },
  x:         { label: "إكس (X)", icon: "𝕏", prefix: "" },
  facebook:  { label: "فيسبوك", icon: "📘", prefix: "" },
  instagram: { label: "إنستغرام", icon: "📸", prefix: "" },
  threads:   { label: "ثريدز", icon: "🧵", prefix: "" },
  tiktok:    { label: "تيك توك", icon: "🎵", prefix: "" },
  youtube:   { label: "يوتيوب", icon: "▶️", prefix: "" },
  snapchat:  { label: "سناب شات", icon: "👻", prefix: "" },
  github:    { label: "جيت هاب", icon: "💻", prefix: "" },
  linkedin:  { label: "لينكدإن", icon: "💼", prefix: "" },
  goodreads: { label: "جودريدز", icon: "📚", prefix: "" }
};

const PROJECT_CATEGORIES = {
  managed: "مشاريع تحت إدارتي",
  shared: "مشاريع بإشرافي / مشتركة",
  client: "أعمال برمجية لعملاء"
};

const POST_TYPES = {
  article: "مقال / منشور",
  facebook: "منشور فيسبوك",
  youtube: "فيديو يوتيوب"
};

const state = {
  settings: structuredClone(DEFAULT_SETTINGS),
  books: [],
  projects: [],
  posts: [],
  partners: [],
  entities: [],
  crowdfunds: [],
  ads: [],
  wall: [],
  mediaCache: new Map(),
  activeStoreFilter: "all",
  activeProjectTab: "all",
  activePostTab: "all",
  ready: false
};

// ---------- 3. العناصر الثابتة ----------
const appRoot = document.getElementById("appRoot");
const toastStack = document.getElementById("toastStack");
const footerCopy = document.getElementById("footerCopy");
const menuBackdrop = document.getElementById("menuSheetBackdrop");
const menuBody = document.getElementById("menuSheetBody");
const dlBackdrop = document.getElementById("downloadModalBackdrop");
const dlModalTitle = document.getElementById("dlModalTitle");
const dlPercentText = document.getElementById("dlPercentText");
const dlStatusText = document.getElementById("dlStatusText");
const dlProgressFill = document.getElementById("dlProgressFill");
const dlFallbackActions = document.getElementById("dlFallbackActions");

// ---------- 4. أدوات مساعدة عامة ----------
function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg, type = "info") {
  const el = document.createElement("div");
  el.className = `toast ${type === "success" ? "toast-success" : type === "error" ? "toast-error" : ""}`;
  el.textContent = msg;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(-8px)";
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function formatPrice(price) {
  const n = Number(price || 0);
  return n <= 0 ? "مجاني" : `$${n.toFixed(2)}`;
}

function formatDate(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(d);
}

function normalizeUrl(val, prefix = "") {
  if (!val) return "#";
  const v = String(val).trim();
  if (/^https?:\/\//i.test(v) || /^mailto:/i.test(v)) return v;
  if (prefix === "https://wa.me/") return prefix + v.replace(/[^\d]/g, "");
  if (prefix === "https://t.me/") return prefix + v.replace(/^@/, "");
  if (prefix) return prefix + v;
  return "https://" + v;
}

function isLemonUrl(url = "") {
  return /lemonsqueezy\.com/i.test(String(url));
}

function extractDriveId(url = "") {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/
  ];
  for (const rx of patterns) {
    const m = String(url).match(rx);
    if (m && m[1]) return m[1];
  }
  return null;
}

function toDirectDriveUrl(url = "") {
  const id = extractDriveId(url);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}

function extractYouTubeId(url = "") {
  const rx = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/;
  const m = String(url).match(rx);
  return m ? m[1] : null;
}

function copyText(text, label = "تم النسخ بنجاح") {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(label, "success"))
      .catch(() => fallbackCopy(text, label));
  } else {
    fallbackCopy(text, label);
  }
}

function fallbackCopy(text, label) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    showToast(label, "success");
  } catch {
    showToast("تعذر النسخ التلقائي", "error");
  }
  ta.remove();
}

// ---------- 5. التبويبات الأفقية المتوافقة مع اللمس والماوس والأسهم ----------
function renderHorizontalTabs(tabs, activeVal, dataAttr) {
  return `
    <div class="tabs-scroller-wrap">
      <button type="button" class="tab-arrow prev hidden-arrow" aria-label="تمرير لليمين" title="لليمين">›</button>
      <div class="pill-tabs" role="tablist">
        ${tabs.map((t) => `
          <button
            type="button"
            role="tab"
            aria-selected="${activeVal === t.val ? "true" : "false"}"
            class="pill-tab ${activeVal === t.val ? "active" : ""}"
            ${dataAttr}="${esc(t.val)}"
          >${esc(t.label)}</button>
        `).join("")}
      </div>
      <button type="button" class="tab-arrow next hidden-arrow" aria-label="تمرير لليسار" title="لليسار">‹</button>
    </div>
  `;
}

function bindHorizontalTabs(root = document) {
  root.querySelectorAll(".tabs-scroller-wrap").forEach((wrap) => {
    const track = wrap.querySelector(".pill-tabs");
    const prevBtn = wrap.querySelector(".tab-arrow.prev");
    const nextBtn = wrap.querySelector(".tab-arrow.next");
    if (!track) return;

    const syncArrows = () => {
      const hasOverflow = track.scrollWidth > track.clientWidth + 4;
      prevBtn?.classList.toggle("hidden-arrow", !hasOverflow);
      nextBtn?.classList.toggle("hidden-arrow", !hasOverflow);
    };

    syncArrows();
    setTimeout(syncArrows, 120);
    window.addEventListener("resize", syncArrows, { passive: true });

    // التمرير بالأسهم للكمبيوتر (متوافق مع RTL في جميع المتصفحات)
    prevBtn?.addEventListener("click", () => {
      track.scrollBy({ left: 190, behavior: "smooth" });
    });
    nextBtn?.addEventListener("click", () => {
      track.scrollBy({ left: -190, behavior: "smooth" });
    });

    // التمرير بعجلة الماوس أفقياً
    track.addEventListener("wheel", (e) => {
      if (track.scrollWidth <= track.clientWidth + 2) return;
      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        e.preventDefault();
        track.scrollBy({ left: -e.deltaY, behavior: "auto" });
      }
    }, { passive: false });

    // السحب بزر الماوس (Click & Drag)
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let dragged = false;

    track.addEventListener("mousedown", (e) => {
      isDown = true;
      dragged = false;
      startX = e.clientX;
      startScroll = track.scrollLeft;
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) {
        dragged = true;
        track.classList.add("is-dragging");
        track.scrollLeft = startScroll - dx;
      }
    });

    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      setTimeout(() => track.classList.remove("is-dragging"), 40);
    });

    // منع تفعيل نقرة الزر إذا كان المستخدم يسحب التبويبات بالماوس
    track.addEventListener("click", (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    }, true);

    // تمرير التبويب النشط ليكون ظاهراً بوضوح
    const activeTab = track.querySelector(".pill-tab.active");
    if (activeTab) {
      activeTab.scrollIntoView({ behavior: "instant", inline: "nearest", block: "nearest" });
    }
  });
}

// ---------- 6. جلب الصور المضغوطة (WebP) من Firestore Media ----------
async function resolveMediaUrl(mediaId, fallbackUrl = "") {
  if (mediaId) {
    if (state.mediaCache.has(mediaId)) return state.mediaCache.get(mediaId);
    try {
      const snap = await getDoc(doc(db, "media", mediaId));
      if (snap.exists() && snap.data().dataUrl) {
        const url = snap.data().dataUrl;
        state.mediaCache.set(mediaId, url);
        return url;
      }
    } catch {
      // العودة للبديل بصمت
    }
  }
  return fallbackUrl || "";
}

function imgTag(mediaId, fallbackUrl, alt = "", cls = "") {
  const placeholder =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23e2e8f0'/%3E%3C/svg%3E";
  const initialSrc =
    mediaId && state.mediaCache.has(mediaId)
      ? state.mediaCache.get(mediaId)
      : (fallbackUrl || placeholder);
  const dataAttr = mediaId ? `data-media-id="${esc(mediaId)}"` : "";
  return `<img src="${esc(initialSrc)}" ${dataAttr} data-fallback="${esc(fallbackUrl || "")}" alt="${esc(alt)}" class="${esc(cls)}" loading="lazy" />`;
}

async function hydrateMedia(container = document) {
  const imgs = container.querySelectorAll("img[data-media-id]");
  const tasks = [];
  imgs.forEach((img) => {
    const mid = img.getAttribute("data-media-id");
    const fb = img.getAttribute("data-fallback") || "";
    if (!mid) return;
    tasks.push(
      resolveMediaUrl(mid, fb).then((url) => {
        if (url && img.src !== url) img.src = url;
      })
    );
  });
  await Promise.allSettled(tasks);
}

// ---------- 7. تحديث وسوم SEO و Schema.org الديناميكية (ليوتيوب والمنصات) ----------
function updatePageMeta({ title, description, type = "website", schema = null }) {
  const fullTitle = title ? `${title} | راوي الشمال` : "راوي الشمال | RAWI AL-SHAMAL";
  document.title = fullTitle;

  const setAttr = (id, attr, val) => {
    const el = document.getElementById(id);
    if (el) el.setAttribute(attr, val);
  };

  setAttr("metaDesc", "content", description || state.settings.bio);
  setAttr("ogTitle", "content", fullTitle);
  setAttr("ogDesc", "content", description || state.settings.bio);
  setAttr("ogType", "content", type);
  setAttr("ogUrl", "content", window.location.href);

  const schemaEl = document.getElementById("dynamicSchema");
  if (schemaEl) {
    const defaultSchema = {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "راوي الشمال",
      alternateName: "RAWI AL-SHAMAL",
      url: window.location.origin,
      description: state.settings.bio
    };
    schemaEl.textContent = JSON.stringify(schema || defaultSchema, null, 2);
  }
}

// ---------- 8. التحميل التكتيكي الأنيق بشريط التقدم للكتب المجانية المباشرة ----------
function setDownloadProgress(pct, status) {
  dlPercentText.textContent = `${pct}%`;
  dlProgressFill.style.width = `${pct}%`;
  dlStatusText.textContent = status;
}

async function initiateFreeBookDownload(book) {
  try {
    dlBackdrop.classList.remove("hidden");
    dlModalTitle.textContent = `تنزيل: ${book.title}`;
    dlFallbackActions.innerHTML = "";
    setDownloadProgress(15, "جاري التحقق من رابط النسخة الرقمية...");

    const fileSnap = await getDoc(doc(db, "book_files", book.id));
    if (!fileSnap.exists() || !fileSnap.data().driveUrl) {
      dlBackdrop.classList.add("hidden");
      showToast("رابط التنزيل المباشر غير متوفر حالياً", "error");
      return;
    }

    const rawUrl = fileSnap.data().driveUrl;
    const directUrl = toDirectDriveUrl(rawUrl);

    await new Promise((r) => setTimeout(r, 360));
    setDownloadProgress(55, "تم تأمين المسار، جاري تهيئة الملف لمتصفحك...");

    await new Promise((r) => setTimeout(r, 400));
    setDownloadProgress(92, "جاري بدء التنزيل في الخلفية...");

    await new Promise((r) => setTimeout(r, 260));
    setDownloadProgress(100, "بدأ التنزيل في الخلفية! يمكنك متابعة التقدم من شريط التنزيلات في جهازك.");

    const a = document.createElement("a");
    a.href = directUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();

    dlFallbackActions.innerHTML = `
      <a href="${esc(directUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">
        اضغط هنا إذا لم يبدأ التنزيل تلقائياً
      </a>
      <button type="button" class="btn btn-full" id="dlDoneCloseBtn">إغلاق النافذة</button>
    `;
    document.getElementById("dlDoneCloseBtn")?.addEventListener("click", () => {
      dlBackdrop.classList.add("hidden");
    });
  } catch (err) {
    console.error("Free download error:", err);
    dlBackdrop.classList.add("hidden");
    showToast("تعذر الوصول لملف الكتاب حالياً", "error");
  }
}

// ---------- 9. جلب جميع بيانات الموقع من Firestore ----------
async function fetchAllData() {
  try {
    const [
      settingsSnap,
      booksSnap,
      projectsSnap,
      postsSnap,
      partnersSnap,
      entitiesSnap,
      crowdfundsSnap,
      adsSnap,
      wallSnap
    ] = await Promise.all([
      getDoc(doc(db, "settings", "site")),
      getDocs(collection(db, "books")),
      getDocs(collection(db, "projects")),
      getDocs(collection(db, "posts")),
      getDocs(collection(db, "partners")),
      getDocs(collection(db, "external_entities")),
      getDocs(collection(db, "crowdfund_projects")),
      getDocs(collection(db, "ads")),
      getDocs(collection(db, "supporters_wall"))
    ]);

    if (settingsSnap.exists()) {
      const s = settingsSnap.data();
      state.settings = {
        ...DEFAULT_SETTINGS,
        ...s,
        sections: { ...DEFAULT_SETTINGS.sections, ...(s.sections || {}) },
        contacts: { ...(s.contacts || {}) },
        writingProgress: Array.isArray(s.writingProgress) ? s.writingProgress : []
      };
    }

    const sortByTime = (arr) =>
      arr.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

    state.books = sortByTime(
      booksSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.visible !== false)
    );

    state.projects = projectsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((x) => x.visible !== false)
      .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999));

    state.posts = sortByTime(
      postsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.visible !== false)
    );

    state.partners = sortByTime(
      partnersSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.visible !== false)
    );

    state.entities = sortByTime(
      entitiesSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.visible !== false)
    );

    state.crowdfunds = sortByTime(
      crowdfundsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.active !== false)
    );

    state.ads = sortByTime(
      adsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.active !== false)
    );

    state.wall = sortByTime(wallSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

    if (footerCopy) {
      footerCopy.textContent = state.settings.footerCopy || DEFAULT_SETTINGS.footerCopy;
    }

    state.ready = true;
  } catch (err) {
    console.error("Firestore fetch error:", err);
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>تعذر الاتصال بقاعدة البيانات</h2>
        <p>تأكد من نشر قواعد الأمان في Firebase والاتصال بالإنترنت ثم أعد المحاولة.</p>
        <button type="button" class="btn btn-primary" onclick="location.reload()">إعادة المحاولة</button>
      </section>
    `;
  }
}

// ---------- 10. نظام التوجيه الذكي (Smart URL Router) ----------
function parseRoute() {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get("book"))      return { view: "book", id: sp.get("book") };
  if (sp.get("project"))   return { view: "project", id: sp.get("project") };
  if (sp.get("post"))      return { view: "post", id: sp.get("post") };
  if (sp.get("crowdfund")) return { view: "crowdfundDetail", id: sp.get("crowdfund") };
  if (sp.get("entity"))    return { view: "entity", id: sp.get("entity") };
  if (sp.get("partner"))   return { view: "partner", id: sp.get("partner") };
  return { view: sp.get("page") || "home", id: null };
}

function navigateTo(params = {}, replace = false) {
  const url = new URL(window.location.href);
  url.search = "";
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") url.searchParams.set(k, v);
  });
  if (replace) history.replaceState({}, "", url);
  else history.pushState({}, "", url);
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderCurrentRoute();
}

function updateDockActive(view) {
  document.querySelectorAll(".dock-btn[data-nav]").forEach((btn) => {
    const nav = btn.getAttribute("data-nav");
    const isMatch =
      nav === view ||
      (nav === "store" && (view === "book" || view === "entity")) ||
      (nav === "projects" && (view === "project" || view === "crowdfund" || view === "crowdfundDetail")) ||
      (nav === "posts" && (view === "post" || view === "partner"));
    btn.classList.toggle("active", isMatch);
  });
}

// ---------- 11. قوالب البطاقات المشتركة ----------
function renderBookActionButton(book, full = false) {
  const isFree = Number(book.price || 0) <= 0;
  const sizeCls = full ? "btn-full" : "btn-sm";

  if (book.checkoutUrl) {
    const href = normalizeUrl(book.checkoutUrl);
    const isLemon = isLemonUrl(href);
    return `
      <a
        href="${esc(href)}"
        class="btn ${sizeCls} ${isFree ? "btn-success" : "btn-primary"} ${isLemon ? "lemonsqueezy-button" : ""}"
        ${isLemon ? "" : 'target="_blank" rel="noopener noreferrer"'}
        data-stop-prop="1"
      >
        ${isFree ? "⬇ احصل عليه مجاناً" : "شراء الكتاب الآن"}
      </a>
    `;
  }

  if (isFree) {
    return `
      <button type="button" class="btn ${sizeCls} btn-success" data-free-dl="${esc(book.id)}">
        ⬇ تحميل مجاني (PDF)
      </button>
    `;
  }

  return `<span class="badge badge-warning">يتوفر قريباً</span>`;
}

function renderBookCard(book) {
  const entity = book.externalEntityId
    ? state.entities.find((e) => e.id === book.externalEntityId)
    : null;
  const isFree = Number(book.price || 0) <= 0;
  const hasDiscount = !isFree && Number(book.oldPrice || 0) > Number(book.price || 0);

  return `
    <article class="glass-card interactive" data-open-book="${esc(book.id)}">
      <div class="media-frame book-cover">
        ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
      </div>
      <div class="badge-row">
        ${entity
          ? `<span class="badge badge-purple">نشر جهة: ${esc(entity.name)}</span>`
          : `<span class="badge badge-accent">إصدار راوي الشمال</span>`
        }
        ${book.promoLabel ? `<span class="badge badge-warning">${esc(book.promoLabel)}</span>` : ""}
      </div>
      <h3 class="card-title">${esc(book.title)}</h3>
      <p class="card-excerpt">${esc(book.subtitle || book.description || "")}</p>
      <div class="price-row">
        ${isFree
          ? `<span class="price-free">مجاني</span>`
          : `<span class="price-now">${formatPrice(book.price)}</span>${hasDiscount ? `<span class="price-old">${formatPrice(book.oldPrice)}</span>` : ""}`
        }
      </div>
      <div class="card-foot">
        ${renderBookActionButton(book, false)}
        <span class="badge">التفاصيل ←</span>
      </div>
    </article>
  `;
}

function renderProjectCard(p) {
  const catLabel = PROJECT_CATEGORIES[p.category] || "عمل تقني";
  const badgeCls =
    p.category === "managed"
      ? "badge-accent"
      : p.category === "shared"
        ? "badge-purple"
        : "badge-warning";

  return `
    <article class="glass-card interactive" data-open-project="${esc(p.id)}">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge ${badgeCls}">${esc(catLabel)}</span>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-excerpt">${esc(p.summary || p.description || "")}</p>
      <div class="card-foot">
        ${p.url
          ? `<a href="${esc(normalizeUrl(p.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" data-stop-prop="1">${esc(p.ctaText || "زيارة العمل")} ↗</a>`
          : `<span></span>`
        }
        <span class="badge">صفحة العمل ←</span>
      </div>
    </article>
  `;
}

function renderPostCard(post) {
  const ownerBadge =
    post.ownership === "external"
      ? `<span class="badge badge-warning">مختارات (محتوى خارجي)</span>`
      : `<span class="badge badge-success">إنتاج راوي الشمال</span>`;

  return `
    <article class="glass-card interactive" data-open-post="${esc(post.id)}">
      ${(post.imageMediaId || post.imageUrl) ? `<div class="media-frame">${imgTag(post.imageMediaId, post.imageUrl, post.title)}</div>` : ""}
      <div class="badge-row">
        <span class="badge">${esc(POST_TYPES[post.type] || "منشور")}</span>
        ${ownerBadge}
      </div>
      <h3 class="card-title">${esc(post.title)}</h3>
      <p class="card-excerpt">${esc(post.excerpt || post.content || "")}</p>
      <div class="card-foot">
        <span class="badge">${formatDate(post.createdAt)}</span>
        <span class="badge badge-accent">فتح الصفحة ←</span>
      </div>
    </article>
  `;
}

function renderActiveContacts() {
  const contacts = state.settings.contacts || {};
  const pills = [];

  Object.entries(CONTACT_META).forEach(([key, meta]) => {
    const item = contacts[key];
    if (item && item.enabled && item.value) {
      const href = normalizeUrl(item.value, meta.prefix);
      pills.push(`
        <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="contact-pill">
          <span>${meta.icon}</span>
          <span>${esc(meta.label)}</span>
        </a>
      `);
    }
  });

  if (contacts.custom?.enabled && contacts.custom?.value) {
    pills.push(`
      <a href="${esc(normalizeUrl(contacts.custom.value))}" target="_blank" rel="noopener noreferrer" class="contact-pill">
        <span>🔗</span>
        <span>${esc(contacts.custom.label || "رابط إضافي")}</span>
      </a>
    `);
  }

  return pills.join("");
}

// ---------- 12. الصفحات الرئيسية والفرعية ----------

// 12.1 الصفحة الرئيسية (بأسلوب الكشف التدريجي النظيف)
function renderHomeView() {
  const sec = state.settings.sections;
  updatePageMeta({ title: "", description: state.settings.bio });

  const featuredBooks = state.books.slice(0, 3);
  const activeAds = sec.ads ? state.ads : [];
  const contactsHtml = sec.contacts ? renderActiveContacts() : "";

  appRoot.innerHTML = `
    <!-- بطاقة الهوية الرئيسية -->
    <section class="glass-panel hero-panel">
      <div class="hero-badge">
        <span class="pulse-dot"></span>
        <span>${esc(state.settings.heroBadge)}</span>
      </div>
      <h1 class="hero-title-ar">راوي الشمال</h1>
      <p class="hero-bio">${esc(state.settings.bio)}</p>
      <div class="hero-actions">
        ${sec.store ? `<button type="button" class="btn btn-primary" data-nav="store">استكشاف المتجر والكتب</button>` : ""}
        ${sec.support ? `<button type="button" class="btn btn-support" data-nav="support">♥ دعم راوي الشمال</button>` : ""}
        ${sec.projects ? `<button type="button" class="btn" data-nav="projects">معرض الأعمال والمواقع</button>` : ""}
      </div>
    </section>

    <!-- بوابة الكشف التدريجي (ميزة داخل ميزة بمساحات نظيفة) -->
    <section class="bento-hub" aria-label="أقسام المنصة">
      ${sec.store ? `
        <button type="button" class="hub-tile" data-nav="store">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></div>
          <strong>المتجر الرقمي</strong>
          <span>${state.books.length} كتاب وإصدار</span>
        </button>` : ""}
      ${sec.projects ? `
        <button type="button" class="hub-tile" data-nav="projects">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/></svg></div>
          <strong>المواقع والأعمال</strong>
          <span>${state.projects.length} مشروع ومنصة</span>
        </button>` : ""}
      ${sec.crowdfund ? `
        <button type="button" class="hub-tile" data-nav="crowdfund">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
          <strong>مشاريع تحتاج رعاية</strong>
          <span>${state.crowdfunds.length} مبادرة قادمة</span>
        </button>` : ""}
      ${sec.posts ? `
        <button type="button" class="hub-tile" data-nav="posts">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg></div>
          <strong>المنشورات والتضمين</strong>
          <span>${state.posts.length} مقال ومشاركة</span>
        </button>` : ""}
      ${sec.externalEntities && state.entities.length > 0 ? `
        <button type="button" class="hub-tile" data-nav="entities">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg></div>
          <strong>نشر الجهات الخارجية</strong>
          <span>${state.entities.length} جهة ومؤلف ضيف</span>
        </button>` : ""}
      ${sec.partners && state.partners.length > 0 ? `
        <button type="button" class="hub-tile" data-nav="partners">
          <div class="hub-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
          <strong>شركاء النجاح</strong>
          <span>${state.partners.length} شريك ومؤسسة</span>
        </button>` : ""}
    </section>

    <!-- الإعلانات والتنويهات الداخلية -->
    ${activeAds.length > 0 ? activeAds.slice(0, 2).map((ad) => `
      <section class="ad-banner ${!(ad.imageMediaId || ad.imageUrl) ? "no-img" : ""}">
        ${(ad.imageMediaId || ad.imageUrl) ? imgTag(ad.imageMediaId, ad.imageUrl, ad.title, "ad-thumb") : ""}
        <div>
          <span class="badge badge-warning" style="margin-bottom:8px;">تنويه وإعلان</span>
          <h3 class="card-title" style="margin-bottom:6px;">${esc(ad.title)}</h3>
          <p class="section-sub" style="margin-bottom:12px;">${esc(ad.text)}</p>
          ${ad.url ? `<a href="${esc(normalizeUrl(ad.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">${esc(ad.ctaText || "عرض التفاصيل")} ↗</a>` : ""}
        </div>
      </section>
    `).join("") : ""}

    <!-- أحدث إصدارات المتجر -->
    ${sec.store && featuredBooks.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">أحدث الإصدارات الرقمية</h2>
            <p class="section-sub">كتب بصيغة PDF متاحة للشراء الفوري أو التحميل المجاني</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="store">كل الكتب ←</button>
        </div>
        <div class="grid-3">${featuredBooks.map(renderBookCard).join("")}</div>
      </section>
    ` : ""}

    <!-- مؤشر تقدم الأعمال والكتابة القادمة -->
    ${sec.writingProgress && state.settings.writingProgress.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">قيد الإنجاز والأعمال القادمة</h2>
            <p class="section-sub">نسبة التقدم الحية في الروايات والمشاريع الحالية</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${state.settings.writingProgress.map((w) => {
            const pct = Math.min(100, Math.max(0, Number(w.percent || 0)));
            return `
              <div class="writing-item">
                <div class="writing-top">
                  <span>${esc(w.title)}</span>
                  <span class="badge badge-accent">${pct}%</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                ${w.status ? `<span class="section-sub">${esc(w.status)}</span>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>
    ` : ""}

    <!-- شركاء النجاح -->
    ${sec.partners && state.partners.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">شركاء النجاح</h2>
            <p class="section-sub">دور النشر والمنصات التي نعتز بالتعاون معها</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="partners">الكل ←</button>
        </div>
        <div class="partner-strip">
          ${state.partners.slice(0, 6).map((pt) => `
            <article class="glass-card interactive partner-card" data-open-partner="${esc(pt.id)}">
              ${(pt.logoMediaId || pt.logoUrl)
                ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo")
                : `<div class="partner-logo" style="display:grid;place-items:center;font-weight:700;">★</div>`
              }
              <h3 class="card-title" style="font-size:0.95rem;">${esc(pt.name)}</h3>
              ${pt.role ? `<span class="badge">${esc(pt.role)}</span>` : ""}
            </article>
          `).join("")}
        </div>
      </section>
    ` : ""}

    <!-- جدار رسائل الداعمين المعتمدة -->
    ${sec.supportersWall && state.wall.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">كلمات الداعمين</h2>
            <p class="section-sub">رسائل امتنان من رعاة المحتوى الأدبي والتقني</p>
          </div>
          ${sec.support ? `<button type="button" class="btn btn-sm btn-support" data-nav="support">أضف دعمك ♥</button>` : ""}
        </div>
        <div class="wall-grid">
          ${state.wall.slice(0, 6).map((w) => `
            <div class="wall-card">
              <p class="wall-quote">«${esc(w.message)}»</p>
              <span class="wall-author">— ${esc(w.donorName || "فاعل خير")}</span>
              ${w.targetTitle ? `<span class="badge">${esc(w.targetTitle)}</span>` : ""}
            </div>
          `).join("")}
        </div>
      </section>
    ` : ""}

    <!-- قنوات التواصل والحسابات الرسمية -->
    ${contactsHtml ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">التواصل والحسابات الرسمية</h2>
            <p class="section-sub">تواصل معي مباشرة عبر القنوات الموثقة</p>
          </div>
        </div>
        <div class="contact-grid">${contactsHtml}</div>
      </section>
    ` : ""}
  `;
}

// 12.2 صفحة المتجر الرقمي
function renderStoreView() {
  updatePageMeta({
    title: "المتجر الرقمي",
    description: "كتب وإصدارات راوي الشمال الرقمية والجهات الضيفة بصيغة PDF."
  });

  const filter = state.activeStoreFilter;
  const filtered = state.books.filter((b) => {
    if (filter === "mine") return !b.externalEntityId;
    if (filter === "external") return !!b.externalEntityId;
    if (filter === "free") return Number(b.price || 0) <= 0;
    return true;
  });

  const tabs = [
    { val: "all", label: "الكل" },
    { val: "mine", label: "إصداراتي" },
    ...(state.settings.sections.externalEntities ? [{ val: "external", label: "جهات خارجية" }] : []),
    { val: "free", label: "مجاني" }
  ];

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المتجر الرقمي</h1>
          <p class="section-sub">اضغط على أي كتاب لفتح صفحته المستقلة وبياناته التفصيلية</p>
        </div>
        ${renderHorizontalTabs(tabs, filter, "data-store-filter")}
      </div>
      ${filtered.length > 0
        ? `<div class="grid-3">${filtered.map(renderBookCard).join("")}</div>`
        : `<div class="empty-state">لا توجد كتب في هذا التصنيف حالياً.</div>`
      }
    </section>
  `;
}

// 12.3 صفحة الكتاب المستقلة (مهيأة كمنتج رقمي ليوتيوب والمنصات)
function renderBookDetailView(bookId) {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>الكتاب غير موجود</h2>
        <button type="button" class="btn btn-primary" data-nav="store">العودة للمتجر</button>
      </section>
    `;
    return;
  }

  const entity = book.externalEntityId
    ? state.entities.find((e) => e.id === book.externalEntityId)
    : null;
  const isFree = Number(book.price || 0) <= 0;
  const hasDiscount = !isFree && Number(book.oldPrice || 0) > Number(book.price || 0);

  updatePageMeta({
    title: book.title,
    description: book.subtitle || book.description?.slice(0, 155),
    type: "product",
    schema: {
      "@context": "https://schema.org",
      "@type": ["Product", "Book"],
      name: book.title,
      description: book.description || book.subtitle || "",
      bookFormat: "https://schema.org/EBook",
      inLanguage: book.language || "ar",
      numberOfPages: book.pages || undefined,
      author: { "@type": "Person", name: entity ? entity.name : "راوي الشمال" },
      offers: {
        "@type": "Offer",
        priceCurrency: "USD",
        price: Number(book.price || 0).toFixed(2),
        availability: "https://schema.org/InStock",
        url: window.location.href
      }
    }
  });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="store">→ العودة للمتجر</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط المنتج للمشاركة 🔗</button>
    </div>

    <section class="glass-panel detail-layout">
      <div>
        <div class="media-frame book-cover" style="max-height:420px;">
          ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
        </div>
      </div>

      <div class="detail-body">
        <div class="badge-row">
          ${book.category ? `<span class="badge badge-accent">${esc(book.category)}</span>` : ""}
          <span class="badge">منتج رقمي (PDF)</span>
          ${book.pages ? `<span class="badge">${esc(book.pages)} صفحة</span>` : ""}
          ${book.language ? `<span class="badge">${esc(book.language)}</span>` : ""}
          ${book.publishDate ? `<span class="badge">الإصدار: ${esc(book.publishDate)}</span>` : ""}
          ${book.promoLabel ? `<span class="badge badge-warning">${esc(book.promoLabel)}</span>` : ""}
        </div>

        <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.2rem);margin:0;">${esc(book.title)}</h1>
        ${book.subtitle ? `<p class="section-sub" style="font-size:1rem;">${esc(book.subtitle)}</p>` : ""}

        ${entity ? `
          <div class="entity-chip" data-open-entity="${esc(entity.id)}">
            ${(entity.logoMediaId || entity.logoUrl) ? imgTag(entity.logoMediaId, entity.logoUrl, entity.name) : ""}
            <span>نُشر بالتعاون مع: <strong>${esc(entity.name)}</strong></span>
          </div>
        ` : ""}

        <div class="price-row" style="margin:4px 0;">
          ${isFree
            ? `<span class="price-free" style="font-size:1.42rem;">مجاني (0.00$)</span>`
            : `<span class="price-now" style="font-size:1.58rem;">${formatPrice(book.price)}</span>${hasDiscount ? `<span class="price-old" style="font-size:1rem;">${formatPrice(book.oldPrice)}</span>` : ""}`
          }
        </div>

        <div style="max-width:340px;">
          ${renderBookActionButton(book, true)}
        </div>

        ${book.couponHint ? `
          <div class="notice-box" style="background:rgba(217,119,6,0.08);border-color:rgba(217,119,6,0.25);">
            <strong>كود خصم متاح:</strong> ${esc(book.couponHint)}
          </div>
        ` : ""}

        <div class="notice-box">
          <strong>تفاصيل التسليم الإلكتروني وحفظ الحقوق:</strong>
          <ul>
            <li>نسخة رقمية بصيغة PDF عالية الجودة تُسلَّم إلكترونياً وفوراً بعد إتمام الطلب.</li>
            <li>الدفع مؤمّن بالكامل عبر نافذة مشفّرة تدعم Visa وMastercard وApple Pay وPayPal.</li>
          </ul>
        </div>

        <div>
          <h3 style="margin:0 0 8px;">عن هذا الكتاب</h3>
          <div class="rich-text">${esc(book.description || "لا يوجد وصف إضافي.")}</div>
        </div>
      </div>
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الكتاب للمشاركة");
  });
}

// 12.4 صفحة الأعمال والمواقع (3 تصنيفات واضحة)
function renderProjectsView() {
  updatePageMeta({
    title: "المواقع والأعمال التقنية",
    description: "مشاريع تحت إدارة راوي الشمال، ومشاريع مشتركة، وأعمال برمجية مطورة للعملاء."
  });

  const tab = state.activeProjectTab;
  const list = tab === "all" ? state.projects : state.projects.filter((p) => p.category === tab);

  const tabs = [
    { val: "all", label: "الكل" },
    { val: "managed", label: "تحت إدارتي" },
    { val: "shared", label: "بإشرافي / مشتركة" },
    { val: "client", label: "أعمال لعملاء" }
  ];

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المواقع والأعمال البرمجية</h1>
          <p class="section-sub">فصل واضح بين مشاريعي الخاصة والمشتركة وأعمال العملاء</p>
        </div>
        ${renderHorizontalTabs(tabs, tab, "data-proj-tab")}
      </div>
      ${list.length > 0
        ? `<div class="grid-2">${list.map(renderProjectCard).join("")}</div>`
        : `<div class="empty-state">لا توجد أعمال مضافة في هذا التصنيف حالياً.</div>`
      }
    </section>
  `;
}

// 12.5 صفحة العمل/الموقع المستقلة
function renderProjectDetailView(projectId) {
  const p = state.projects.find((x) => x.id === projectId);
  if (!p) {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>العمل غير موجود</h2>
        <button type="button" class="btn btn-primary" data-nav="projects">العودة للأعمال</button>
      </section>
    `;
    return;
  }

  updatePageMeta({ title: p.title, description: p.summary || p.description?.slice(0, 150) });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="projects">→ العودة للأعمال</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط العمل 🔗</button>
    </div>

    <section class="glass-panel detail-body">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame" style="max-height:420px;">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge badge-accent">${esc(PROJECT_CATEGORIES[p.category] || "عمل تقني")}</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.2rem);margin:0;">${esc(p.title)}</h1>
      ${p.summary ? `<p class="section-sub" style="font-size:1rem;">${esc(p.summary)}</p>` : ""}
      ${p.tags ? `<div class="badge-row">${String(p.tags).split(",").map((t) => `<span class="badge">${esc(t.trim())}</span>`).join("")}</div>` : ""}
      <div class="rich-text">${esc(p.description || "")}</div>
      ${p.url ? `
        <div style="padding-top:8px;">
          <a href="${esc(normalizeUrl(p.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
            ${esc(p.ctaText || "فتح المنصة / زيارة العمل")} ↗
          </a>
        </div>
      ` : ""}
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط العمل");
  });
}

// 12.6 صفحة المنشورات والتضمين (مقالات + فيسبوك + يوتيوب)
function renderPostsView() {
  updatePageMeta({
    title: "المنشورات والمشاركات",
    description: "مقالات ومنشورات راوي الشمال وتضمينات فيسبوك ويوتيوب."
  });

  const tab = state.activePostTab;
  const list = state.posts.filter((p) => {
    if (tab === "mine") return p.ownership !== "external";
    if (tab === "external") return p.ownership === "external";
    if (tab === "youtube" || tab === "facebook" || tab === "article") return p.type === tab;
    return true;
  });

  const tabs = [
    { val: "all", label: "الكل" },
    { val: "mine", label: "إنتاجي الخاص" },
    { val: "external", label: "مختارات خارجية" },
    { val: "youtube", label: "يوتيوب" },
    { val: "facebook", label: "فيسبوك" },
    { val: "article", label: "مقالات" }
  ];

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المنشورات والمشاركات</h1>
          <p class="section-sub">مقالات الموقع، منشورات فيسبوك المضمنة، ومختارات يوتيوب مع فصل واضح للملكية</p>
        </div>
        ${renderHorizontalTabs(tabs, tab, "data-post-tab")}
      </div>
      ${list.length > 0
        ? `<div class="grid-2">${list.map(renderPostCard).join("")}</div>`
        : `<div class="empty-state">لا توجد منشورات في هذا التصنيف حالياً.</div>`
      }
    </section>
  `;
}

// 12.7 صفحة المنشور المستقلة
function renderPostDetailView(postId) {
  const post = state.posts.find((x) => x.id === postId);
  if (!post) {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>المنشور غير موجود</h2>
        <button type="button" class="btn btn-primary" data-nav="posts">العودة للمنشورات</button>
      </section>
    `;
    return;
  }

  updatePageMeta({
    title: post.title,
    description: post.excerpt || post.content?.slice(0, 150),
    type: "article"
  });

  const partner = post.partnerId ? state.partners.find((pt) => pt.id === post.partnerId) : null;

  let embedHtml = "";
  if (post.type === "youtube" && post.embedUrl) {
    const ytId = extractYouTubeId(post.embedUrl);
    if (ytId) {
      embedHtml = `
        <div class="embed-frame youtube-box">
          <iframe
            src="https://www.youtube.com/embed/${esc(ytId)}"
            title="${esc(post.title)}"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      `;
    }
  } else if (post.type === "facebook" && post.embedUrl) {
    const encoded = encodeURIComponent(post.embedUrl.trim());
    embedHtml = `
      <div class="embed-frame fb-box">
        <iframe
          src="https://www.facebook.com/plugins/post.php?href=${encoded}&show_text=true&width=500"
          width="100%"
          height="560"
          style="border:none;overflow:hidden"
          scrolling="yes"
          frameborder="0"
          allowfullscreen="true"
        ></iframe>
      </div>
      <a href="${esc(normalizeUrl(post.embedUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="width:fit-content;">
        فتح المنشور الأصلي على فيسبوك ↗
      </a>
    `;
  }

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="posts">→ العودة للمنشورات</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط المنشور 🔗</button>
    </div>

    <article class="glass-panel detail-body">
      <div class="badge-row">
        ${post.ownership === "external"
          ? `<span class="badge badge-warning">محتوى خارجي مختار (الحقوق محفوظة لصاحبه)</span>`
          : `<span class="badge badge-success">إنتاج خاص براوي الشمال</span>`
        }
        ${post.createdAt ? `<span class="badge">${formatDate(post.createdAt)}</span>` : ""}
      </div>

      <h1 class="hero-title-ar" style="font-size:clamp(1.5rem,4vw,2.1rem);margin:0;">${esc(post.title)}</h1>

      ${partner ? `
        <div class="entity-chip" data-open-partner="${esc(partner.id)}">
          ${(partner.logoMediaId || partner.logoUrl) ? imgTag(partner.logoMediaId, partner.logoUrl, partner.name) : ""}
          <span>منشور مرتبط بشريك النجاح: <strong>${esc(partner.name)}</strong></span>
        </div>
      ` : ""}

      ${(post.imageMediaId || post.imageUrl) ? `<div class="media-frame" style="max-height:460px;">${imgTag(post.imageMediaId, post.imageUrl, post.title)}</div>` : ""}
      ${embedHtml}
      ${post.content ? `<div class="rich-text">${esc(post.content)}</div>` : ""}
    </article>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط المنشور");
  });
}

// 12.8 صفحة الدعم والرعاية المستقلة (قابلة للمشاركة المباشرة)
function renderSupportView(targetProject = null) {
  const isProject = !!targetProject;
  const pageTitle = isProject ? `رعاية مشروع: ${targetProject.title}` : state.settings.supportTitle;
  const checkoutLink = isProject ? targetProject.checkoutUrl : state.settings.supportCheckoutUrl;

  updatePageMeta({
    title: pageTitle,
    description: isProject ? targetProject.summary : state.settings.supportNote
  });

  const isLemon = checkoutLink && isLemonUrl(checkoutLink);

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="${isProject ? "crowdfund" : "home"}">→ رجوع</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط الصفحة للمشاركة 🔗</button>
    </div>

    <section class="glass-panel detail-body">
      <span class="badge badge-accent">رعاية تقديرية لمرة واحدة • Visa / Mastercard / Apple Pay / PayPal</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.3rem);margin:0;">${esc(pageTitle)}</h1>
      ${isProject && (targetProject.imageMediaId || targetProject.imageUrl)
        ? `<div class="media-frame" style="max-height:360px;">${imgTag(targetProject.imageMediaId, targetProject.imageUrl, targetProject.title)}</div>`
        : ""
      }
      <div class="rich-text">${esc(isProject ? (targetProject.description || targetProject.summary || "") : state.settings.supportNote)}</div>

      ${isProject ? (() => {
        const goal = Math.max(1, Number(targetProject.goalAmount || 100));
        const raised = Number(targetProject.raisedAmount || 0);
        const pct = Math.min(100, Math.round((raised / goal) * 100));
        return `
          <div class="writing-item">
            <div class="writing-top">
              <span>إجمالي الرعاية المحققة: <strong>$${raised.toFixed(2)}</strong> من هدف <strong>$${goal.toFixed(2)}</strong></span>
              <span class="badge badge-success">${pct}%</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <span class="section-sub">عدد المساهمين: ${Number(targetProject.supportersCount || 0)}</span>
          </div>
        `;
      })() : ""}

      <div class="notice-box">
        <strong>تنبيهات وتأكيدات مهمة قبل إتمام المساهمة:</strong>
        <ul>
          <li>هذه العملية هي <strong>إكرامية رعاية طوعية لمرة واحدة فقط</strong> بالمبلغ الذي تحدده أنت بحرية، وليست اشتراكاً شهرياً ولن يُخصم أي مبلغ مستقبلاً.</li>
          <li>المساهمة مخصصة لدعم المحتوى الأدبي والمشاريع التقنية المفتوحة، ولا يترتب عليها شحن منتج مادي.</li>
          <li>تُعالج العملية عبر بوابة عالمية مشفّرة بالكامل وتقبل البطاقات البنكية العالمية وApple Pay وPayPal من جميع الدول.</li>
        </ul>
      </div>

      ${checkoutLink ? `
        <a
          href="${esc(normalizeUrl(checkoutLink))}"
          class="btn btn-support btn-full ${isLemon ? "lemonsqueezy-button" : ""}"
          ${isLemon ? "" : 'target="_blank" rel="noopener noreferrer"'}
          style="padding:15px 24px;font-size:1.04rem;"
        >
          ♥ المتابعة لاختيار مبلغ الرعاية وإتمام المساهمة
        </a>
      ` : `
        <div class="notice-box" style="text-align:center;">
          رابط بوابة الرعاية قيد التجهيز حالياً؛ يمكنك ترك رسالة تشجيعية في الأسفل وسنكون شاكرين لك.
        </div>
      `}
    </section>

    <!-- نموذج ترك كلمة تشجيعية لجدار الداعمين -->
    <section class="glass-panel detail-body">
      <h2 class="section-title">اترك كلمة تشجيعية لجدار الداعمين</h2>
      <p class="section-sub">اختر الظهور باسمك الحقيقي، أو بلقب مستعار، أو كـ "فاعل خير" (تظهر بعد المراجعة).</p>

      <div class="field-group">
        <label class="field-label" for="donorDisplayMode">طريقة ظهور الاسم</label>
        <select id="donorDisplayMode" class="glass-select">
          <option value="anonymous">فاعل خير (دعم صامت بدون ذكر اسم)</option>
          <option value="real">باسمي الحقيقي</option>
          <option value="alias">باسم مستعار / لقب</option>
        </select>
        <input type="text" id="donorNameInput" class="glass-input hidden" placeholder="اكتب اسمك أو لقبك هنا..." maxlength="60" />
      </div>

      <div class="field-group">
        <label class="field-label" for="donorMessageInput">رسالتك لراوي الشمال</label>
        <textarea id="donorMessageInput" class="glass-textarea" placeholder="اكتب كلمة تشجيعية أو ملاحظة..." maxlength="360"></textarea>
      </div>

      <button type="button" class="btn btn-primary" id="submitSupporterNoteBtn">إرسال الرسالة للمراجعة</button>
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الصفحة للمشاركة");
  });

  const modeSelect = document.getElementById("donorDisplayMode");
  const nameInput = document.getElementById("donorNameInput");
  const msgInput = document.getElementById("donorMessageInput");

  modeSelect?.addEventListener("change", () => {
    nameInput.classList.toggle("hidden", modeSelect.value === "anonymous");
  });

  document.getElementById("submitSupporterNoteBtn")?.addEventListener("click", async () => {
    const message = msgInput.value.trim();
    if (message.length < 3) {
      showToast("يرجى كتابة رسالة قصيرة أولاً (3 أحرف على الأقل)", "error");
      return;
    }
    const mode = modeSelect.value;
    const enteredName = nameInput.value.trim();
    const donorName = mode === "anonymous" || !enteredName ? "فاعل خير" : enteredName;

    try {
      await addDoc(collection(db, "supports"), {
        donorName,
        displayMode: mode,
        message,
        targetType: isProject ? "crowdfund" : "general",
        targetId: isProject ? targetProject.id : null,
        targetTitle: isProject ? targetProject.title : "دعم راوي الشمال",
        approved: false,
        createdAt: serverTimestamp()
      });
      msgInput.value = "";
      showToast("تم إرسال رسالتك بنجاح! ستظهر على الجدار بعد مراجعتها ♥", "success");
    } catch (err) {
      console.error("Support note error:", err);
      showToast("تعذر إرسال الرسالة حالياً، حاول مرة أخرى", "error");
    }
  });
}

// 12.9 قائمة المشاريع التي تحتاج رعاية
function renderCrowdfundListView() {
  updatePageMeta({
    title: "مشاريع تحتاج رعاية",
    description: "مبادرات وأفكار مشاريع قادمة يمكنك المساهمة في إطلاقها."
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">مشاريع ومبادرات تحتاج رعاية</h1>
          <p class="section-sub">أفكار أدبية وتقنية قيد التحضير يمكنك المساهمة في إنجازها</p>
        </div>
      </div>
      ${state.crowdfunds.length > 0 ? `
        <div class="grid-2">
          ${state.crowdfunds.map((c) => {
            const goal = Math.max(1, Number(c.goalAmount || 100));
            const raised = Number(c.raisedAmount || 0);
            const pct = Math.min(100, Math.round((raised / goal) * 100));
            return `
              <article class="glass-card interactive" data-open-crowdfund="${esc(c.id)}">
                ${(c.imageMediaId || c.imageUrl) ? `<div class="media-frame">${imgTag(c.imageMediaId, c.imageUrl, c.title)}</div>` : ""}
                <span class="badge badge-purple">مبادرة قادمة</span>
                <h3 class="card-title">${esc(c.title)}</h3>
                <p class="card-excerpt">${esc(c.summary || c.description || "")}</p>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                <div class="card-foot">
                  <span class="badge badge-success">${pct}% ($${raised.toFixed(0)} / $${goal.toFixed(0)})</span>
                  <span class="btn btn-sm btn-support">تفاصيل الرعاية ←</span>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state">لا توجد مشاريع مطروحة للرعاية حالياً.</div>`}
    </section>
  `;
}

// 12.10 الجهات الخارجية والمؤلفون الضيوف
function renderEntitiesListView() {
  updatePageMeta({
    title: "نشر الجهات الخارجية",
    description: "دور النشر والمؤلفون الضيوف الذين ينشرون أعمالهم عبر منصة راوي الشمال."
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">الجهات الخارجية والمؤلفون الضيوف</h1>
          <p class="section-sub">اضغط على أي جهة لعرض ملفها الشخصي وإصداراتها الرقمية</p>
        </div>
      </div>
      ${state.entities.length > 0 ? `
        <div class="grid-3">
          ${state.entities.map((e) => {
            const count = state.books.filter((b) => b.externalEntityId === e.id).length;
            return `
              <article class="glass-card interactive partner-card" data-open-entity="${esc(e.id)}">
                ${(e.logoMediaId || e.logoUrl)
                  ? imgTag(e.logoMediaId, e.logoUrl, e.name, "partner-logo")
                  : `<div class="partner-logo" style="display:grid;place-items:center;">📚</div>`
                }
                <h3 class="card-title">${esc(e.name)}</h3>
                ${e.type ? `<span class="badge badge-purple">${esc(e.type)}</span>` : ""}
                <p class="card-excerpt">${esc(e.bio || "")}</p>
                <span class="badge badge-accent">${count} إصدار متاح</span>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state">لا توجد جهات خارجية مضافة حالياً.</div>`}
    </section>
  `;
}

function renderEntityDetailView(entityId) {
  const e = state.entities.find((x) => x.id === entityId);
  if (!e) {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>الجهة غير موجودة</h2>
        <button type="button" class="btn btn-primary" data-nav="entities">العودة</button>
      </section>
    `;
    return;
  }

  const books = state.books.filter((b) => b.externalEntityId === e.id);
  updatePageMeta({ title: e.name, description: e.bio || "" });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="entities">→ جميع الجهات</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط الجهة 🔗</button>
    </div>

    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(e.logoMediaId || e.logoUrl) ? imgTag(e.logoMediaId, e.logoUrl, e.name, "partner-logo") : ""}
      <h1 class="hero-title-ar" style="font-size:1.9rem;margin:0;">${esc(e.name)}</h1>
      ${e.type ? `<span class="badge badge-purple">${esc(e.type)}</span>` : ""}
      <p class="hero-bio" style="margin:0;">${esc(e.bio || "")}</p>
      ${e.url ? `<a href="${esc(normalizeUrl(e.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">الموقع الرسمي للجهة ↗</a>` : ""}
    </section>

    <section class="glass-panel">
      <h2 class="section-title" style="margin-bottom:14px;">إصدارات ${esc(e.name)}</h2>
      ${books.length > 0
        ? `<div class="grid-3">${books.map(renderBookCard).join("")}</div>`
        : `<div class="empty-state">لا توجد إصدارات مرتبطة بهذه الجهة بعد.</div>`
      }
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الجهة");
  });
}

// 12.11 شركاء النجاح
function renderPartnersListView() {
  updatePageMeta({ title: "شركاء النجاح", description: "شركاء النجاح والجهات المتعاونة مع راوي الشمال." });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">شركاء النجاح</h1>
          <p class="section-sub">اضغط على أي شريك لعرض صفحته والمنشورات المرتبطة به</p>
        </div>
      </div>
      ${state.partners.length > 0 ? `
        <div class="grid-3">
          ${state.partners.map((pt) => `
            <article class="glass-card interactive partner-card" data-open-partner="${esc(pt.id)}">
              ${(pt.logoMediaId || pt.logoUrl)
                ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo")
                : `<div class="partner-logo" style="display:grid;place-items:center;">★</div>`
              }
              <h3 class="card-title">${esc(pt.name)}</h3>
              ${pt.role ? `<span class="badge badge-accent">${esc(pt.role)}</span>` : ""}
              <p class="card-excerpt">${esc(pt.description || "")}</p>
            </article>
          `).join("")}
        </div>
      ` : `<div class="empty-state">لا يوجد شركاء مضافون حالياً.</div>`}
    </section>
  `;
}

function renderPartnerDetailView(partnerId) {
  const pt = state.partners.find((x) => x.id === partnerId);
  if (!pt) {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>الشريك غير موجود</h2>
        <button type="button" class="btn btn-primary" data-nav="partners">العودة</button>
      </section>
    `;
    return;
  }

  const posts = state.posts.filter((p) => p.partnerId === pt.id);
  updatePageMeta({ title: pt.name, description: pt.description || "" });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="partners">→ جميع شركاء النجاح</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ الرابط 🔗</button>
    </div>

    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(pt.logoMediaId || pt.logoUrl) ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo") : ""}
      <h1 class="hero-title-ar" style="font-size:1.9rem;margin:0;">${esc(pt.name)}</h1>
      ${pt.role ? `<span class="badge badge-accent">${esc(pt.role)}</span>` : ""}
      <p class="hero-bio" style="margin:0;">${esc(pt.description || "")}</p>
      ${pt.url ? `<a href="${esc(normalizeUrl(pt.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">زيارة موقع الشريك ↗</a>` : ""}
    </section>

    ${posts.length > 0 ? `
      <section class="glass-panel">
        <h2 class="section-title" style="margin-bottom:14px;">منشورات مرتبطة بـ ${esc(pt.name)}</h2>
        <div class="grid-2">${posts.map(renderPostCard).join("")}</div>
      </section>
    ` : ""}
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الشريك");
  });
}

// 12.12 صفحة الشروط وسياسة المنتجات الرقمية
function renderLegalView() {
  updatePageMeta({ title: "الشروط والمنتجات الرقمية" });
  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="home">→ الرئيسية</button>
    </div>
    <section class="glass-panel detail-body">
      <h1 class="section-title">شروط الاستخدام وسياسة المنتجات الرقمية</h1>
      <div class="rich-text">${esc(state.settings.legalText || DEFAULT_SETTINGS.legalText)}</div>
    </section>
  `;
}

// ---------- 13. درج الاستكشاف السريع (المزيد) ----------
function openMenuSheet() {
  menuBackdrop.classList.remove("hidden");
  const sec = state.settings.sections;
  menuBody.innerHTML = `
    <div class="menu-list">
      ${sec.support ? `<button type="button" class="menu-row" data-menu-nav="support"><span>♥ دعم راوي الشمال</span><span>←</span></button>` : ""}
      ${sec.crowdfund ? `<button type="button" class="menu-row" data-menu-nav="crowdfund"><span>مشاريع تحتاج رعاية</span><span>←</span></button>` : ""}
      ${sec.externalEntities ? `<button type="button" class="menu-row" data-menu-nav="entities"><span>الجهات الخارجية والمؤلفون الضيوف</span><span>←</span></button>` : ""}
      ${sec.partners ? `<button type="button" class="menu-row" data-menu-nav="partners"><span>شركاء النجاح</span><span>←</span></button>` : ""}
      <button type="button" class="menu-row" data-menu-nav="legal"><span>الشروط وسياسة المنتجات الرقمية</span><span>←</span></button>
    </div>
  `;

  menuBody.querySelectorAll("[data-menu-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      menuBackdrop.classList.add("hidden");
      navigateTo({ page: btn.getAttribute("data-menu-nav") });
    });
  });
}

// ---------- 14. تصيير المسار الحالي وتفعيل الإضافات ----------
function renderCurrentRoute() {
  if (!state.ready) return;
  const route = parseRoute();
  updateDockActive(route.view);

  switch (route.view) {
    case "store":           renderStoreView(); break;
    case "book":            renderBookDetailView(route.id); break;
    case "projects":        renderProjectsView(); break;
    case "project":         renderProjectDetailView(route.id); break;
    case "posts":           renderPostsView(); break;
    case "post":            renderPostDetailView(route.id); break;
    case "support":         renderSupportView(null); break;
    case "crowdfund":       renderCrowdfundListView(); break;
    case "crowdfundDetail": {
      const target = state.crowdfunds.find((c) => c.id === route.id);
      if (target) renderSupportView(target);
      else renderCrowdfundListView();
      break;
    }
    case "entities":        renderEntitiesListView(); break;
    case "entity":          renderEntityDetailView(route.id); break;
    case "partners":        renderPartnersListView(); break;
    case "partner":         renderPartnerDetailView(route.id); break;
    case "legal":           renderLegalView(); break;
    default:                renderHomeView(); break;
  }

  bindHorizontalTabs(appRoot);
  hydrateMedia(appRoot);

  // تفعيل نافذة Lemon Squeezy المدمجة على الروابط الجديدة
  if (typeof window.createLemonSqueezy === "function") {
    window.createLemonSqueezy();
  }
}

// ---------- 15. تفويض الأحداث العام ----------
document.addEventListener("click", (e) => {
  const freeDlBtn = e.target.closest("[data-free-dl]");
  if (freeDlBtn) {
    e.stopPropagation();
    const book = state.books.find((b) => b.id === freeDlBtn.getAttribute("data-free-dl"));
    if (book) initiateFreeBookDownload(book);
    return;
  }

  if (e.target.closest("[data-stop-prop='1']")) return;

  const navEl = e.target.closest("[data-nav]");
  if (navEl) {
    e.preventDefault();
    const target = navEl.getAttribute("data-nav");
    navigateTo(target === "home" ? {} : { page: target });
    return;
  }

  const openBook = e.target.closest("[data-open-book]");
  if (openBook) return navigateTo({ book: openBook.getAttribute("data-open-book") });

  const openProj = e.target.closest("[data-open-project]");
  if (openProj) return navigateTo({ project: openProj.getAttribute("data-open-project") });

  const openPost = e.target.closest("[data-open-post]");
  if (openPost) return navigateTo({ post: openPost.getAttribute("data-open-post") });

  const openCrowd = e.target.closest("[data-open-crowdfund]");
  if (openCrowd) return navigateTo({ crowdfund: openCrowd.getAttribute("data-open-crowdfund") });

  const openEntity = e.target.closest("[data-open-entity]");
  if (openEntity) return navigateTo({ entity: openEntity.getAttribute("data-open-entity") });

  const openPartner = e.target.closest("[data-open-partner]");
  if (openPartner) return navigateTo({ partner: openPartner.getAttribute("data-open-partner") });

  const storeTab = e.target.closest("[data-store-filter]");
  if (storeTab) {
    state.activeStoreFilter = storeTab.getAttribute("data-store-filter");
    renderCurrentRoute();
    return;
  }

  const projTab = e.target.closest("[data-proj-tab]");
  if (projTab) {
    state.activeProjectTab = projTab.getAttribute("data-proj-tab");
    renderCurrentRoute();
    return;
  }

  const postTab = e.target.closest("[data-post-tab]");
  if (postTab) {
    state.activePostTab = postTab.getAttribute("data-post-tab");
    renderCurrentRoute();
    return;
  }

  const closeSheet = e.target.closest("[data-close-sheet]");
  if (closeSheet) {
    document.getElementById(closeSheet.getAttribute("data-close-sheet"))?.classList.add("hidden");
  }
});

document.getElementById("brandHomeLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  navigateTo({});
});

document.getElementById("openMenuBtn")?.addEventListener("click", openMenuSheet);
document.getElementById("closeDownloadModal")?.addEventListener("click", () => {
  dlBackdrop.classList.add("hidden");
});

[menuBackdrop, dlBackdrop].forEach((bd) => {
  bd?.addEventListener("click", (e) => {
    if (e.target === bd) bd.classList.add("hidden");
  });
});

window.addEventListener("popstate", renderCurrentRoute);

// ---------- 16. تشغيل التطبيق ----------
fetchAllData().then(() => {
  renderCurrentRoute();
});
