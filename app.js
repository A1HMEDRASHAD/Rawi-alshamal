/* =========================================================
   RAWI AL-SHAMAL — Public Storefront & Portfolio Engine
   Lucide Vector Icons + Smart Confirmation & Departure Guard
   Auto-Linkify + Client Media Cache + Dynamic SEO/Schema
   Firebase v10 Modular + Lemon Squeezy Overlay Checkout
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
const SITE_ORIGIN = "https://rawi-ye.com";
const MEDIA_STORAGE_PREFIX = "rawi_img_cache_v2_";
const DATA_CACHE_KEY = "rawi_site_snapshot_v2";

const DEFAULT_SETTINGS = {
  heroBadge: "كاتب وروائي • مطور تطبيقات ويب",
  bio: "المنصة الرسمية للكاتب والمطور راوي الشمال؛ حيث تجتمع الأعمال الأدبية الرقمية، المشاريع البرمجية، المنشورات، ومبادرات رعاية المحتوى الأدبي والتقني.",
  footerCopy: "© جميع الحقوق محفوظة لراوي الشمال",
  supportTitle: "رعاية المحتوى الأدبي والتقني",
  supportNote: "مساهمتك الطوعية تدعم استمرارية الكتابة الأدبية وتطوير الأدوات والمشاريع التقنية المفتوحة.",
  supportCheckoutUrl: "",
  legalText: [
    "1. طبيعة المنتجات: جميع الكتب المعروضة في المتجر هي منتجات رقمية (ملفات PDF) تُسلَّم إلكترونياً وفوراً بعد إتمام الطلب، ولا تتطلب شحناً مادياً.",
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

// أيقونات Lucide الاحترافية لكل قناة تواصل
const CONTACT_META = {
  email:     { label: "البريد الإلكتروني", icon: "mail", prefix: "mailto:" },
  whatsapp:  { label: "واتساب", icon: "message-circle", prefix: "https://wa.me/" },
  telegram:  { label: "تيليجرام", icon: "send", prefix: "https://t.me/" },
  signal:    { label: "سيجنال", icon: "shield", prefix: "" },
  x:         { label: "إكس (X)", icon: "at-sign", prefix: "" },
  facebook:  { label: "فيسبوك", icon: "facebook", prefix: "" },
  instagram: { label: "إنستغرام", icon: "instagram", prefix: "" },
  threads:   { label: "ثريدز", icon: "hash", prefix: "" },
  tiktok:    { label: "تيك توك", icon: "music-2", prefix: "" },
  youtube:   { label: "يوتيوب", icon: "youtube", prefix: "" },
  snapchat:  { label: "سناب شات", icon: "ghost", prefix: "" },
  github:    { label: "جيت هاب", icon: "github", prefix: "" },
  linkedin:  { label: "لينكدإن", icon: "linkedin", prefix: "" },
  goodreads: { label: "جودريدز", icon: "book-marked", prefix: "" }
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

// ---------- 3. العناصر الثابتة في الواجهة ----------
const appRoot = document.getElementById("appRoot");
const toastStack = document.getElementById("toastStack");
const footerCopy = document.getElementById("footerCopy");
const menuBackdrop = document.getElementById("menuSheetBackdrop");
const menuBody = document.getElementById("menuSheetBody");

const confirmBackdrop = document.getElementById("actionConfirmBackdrop");
const confirmBoxTitle = document.getElementById("confirmBoxTitle");
const confirmBoxIconWrap = document.getElementById("confirmBoxIconWrap");
const confirmBoxDesc = document.getElementById("confirmBoxDesc");
const confirmDomainPill = document.getElementById("confirmDomainPill");
const confirmBoxProceedBtn = document.getElementById("confirmBoxProceedBtn");

const dlBackdrop = document.getElementById("downloadModalBackdrop");
const dlModalTitle = document.getElementById("dlModalTitle");
const dlPercentText = document.getElementById("dlPercentText");
const dlStatusText = document.getElementById("dlStatusText");
const dlProgressFill = document.getElementById("dlProgressFill");
const dlFallbackActions = document.getElementById("dlFallbackActions");

let pendingConfirmCallback = null;

// ---------- 4. أدوات الأمان وتعقيم الروابط والنصوص ----------
function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderLucideIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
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

// تعقيم شامل للروابط لمنع أي بروتوكولات خبيثة مثل javascript: أو data:
function safeUrl(raw, prefix = "") {
  if (!raw) return "";
  let v = String(raw).trim();
  if (!v) return "";
  if (/^(javascript|data|vbscript):/i.test(v)) return "";

  if (!/^(https?:\/\/|mailto:|tel:)/i.test(v)) {
    if (prefix === "https://wa.me/") {
      v = prefix + v.replace(/[^\d]/g, "");
    } else if (prefix === "https://t.me/") {
      v = prefix + v.replace(/^@/, "");
    } else if (prefix === "mailto:") {
      v = prefix + v;
    } else {
      v = "https://" + v;
    }
  }

  try {
    const parsed = new URL(v);
    if (!["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol)) return "";
    return parsed.href;
  } catch {
    return "";
  }
}

function extractDomainDisplay(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol === "mailto:") return u.pathname;
    if (u.protocol === "tel:") return u.pathname;
    return u.hostname + (u.pathname && u.pathname !== "/" ? u.pathname.slice(0, 32) : "");
  } catch {
    return urlStr;
  }
}

function isLemonUrl(url = "") {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "lemonsqueezy.com" || host.endsWith(".lemonsqueezy.com");
  } catch {
    return false;
  }
}

// التعرف التلقائي على الروابط داخل النصوص والمنشورات وأوصاف الكتب وتحويلها لروابط قابلة للنقر مع تحذير المغادرة
function linkifyText(rawText = "") {
  const safeText = esc(rawText);
  const urlRegex = /((?:https?:\/\/|www\.)[^\s<>"'،؛]+)/gi;
  return safeText.replace(urlRegex, (match) => {
    let clean = match;
    let trailing = "";
    while (/[.,;:!?)\]]$/.test(clean)) {
      trailing = clean.slice(-1) + trailing;
      clean = clean.slice(0, -1);
    }
    const href = safeUrl(clean);
    if (!href) return match;
    const display = clean.length > 48 ? clean.slice(0, 45) + "..." : clean;
    return `<a href="${esc(href)}" class="inline-ext-link" data-ext-link="${esc(href)}" rel="noopener noreferrer">${display}<i data-lucide="external-link"></i></a>${trailing}`;
  });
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

// ---------- 5. نافذة التأكيد الذكية وتحذير مغادرة الموقع ----------
function openActionConfirm({
  title = "تأكيد الإجراء",
  description = "",
  domain = "",
  proceedLabel = "متابعة وتأكيد",
  icon = "shield-check",
  warning = false,
  onProceed
}) {
  confirmBoxTitle.textContent = title;
  confirmBoxDesc.textContent = description;
  confirmBoxProceedBtn.textContent = proceedLabel;

  confirmBoxIconWrap.className = `confirm-icon-wrap ${warning ? "is-warning" : ""}`;
  confirmBoxIconWrap.innerHTML = `<i data-lucide="${esc(icon)}"></i>`;

  if (domain) {
    confirmDomainPill.textContent = domain;
    confirmDomainPill.classList.remove("hidden");
  } else {
    confirmDomainPill.classList.add("hidden");
  }

  pendingConfirmCallback = onProceed;
  confirmBackdrop.classList.remove("hidden");
  renderLucideIcons();
}

function closeActionConfirm() {
  confirmBackdrop.classList.add("hidden");
  pendingConfirmCallback = null;
}

function confirmExternalNavigation(rawUrl, customContext = "") {
  const href = safeUrl(rawUrl);
  if (!href) {
    showToast("هذا الرابط غير صالح أو غير آمن", "error");
    return;
  }

  // البريد والهاتف يحتاجان تأكيداً لطيفاً أيضاً
  const isMailOrTel = href.startsWith("mailto:") || href.startsWith("tel:");
  const domainLabel = extractDomainDisplay(href);

  openActionConfirm({
    title: isMailOrTel ? "فتح تطبيق التواصل" : "تنبيه: مغادرة منصة راوي الشمال",
    description: customContext || (isMailOrTel
      ? "سيتم فتح تطبيق التواصل الافتراضي في جهازك للاتصال عبر:"
      : "أنت على وشك الانتقال إلى رابط خارجي خارج نطاق موقع راوي الشمال. تأكد من رغبتك في المتابعة إلى العنوان التالي:"),
    domain: domainLabel,
    proceedLabel: isMailOrTel ? "فتح الآن" : "متابعة للرابط الخارجي",
    icon: isMailOrTel ? "send" : "external-link",
    warning: !isMailOrTel,
    onProceed: () => {
      if (isMailOrTel) {
        window.location.href = href;
      } else {
        window.open(href, "_blank", "noopener,noreferrer");
      }
    }
  });
}

function confirmCheckoutAction(rawUrl, titleLabel = "المتابعة لبوابة الدفع") {
  const href = safeUrl(rawUrl);
  if (!href) {
    showToast("رابط بوابة الدفع غير متاح حالياً", "error");
    return;
  }

  const isLemon = isLemonUrl(href);
  openActionConfirm({
    title: titleLabel,
    description: isLemon
      ? "ستُفتح الآن نافذة الدفع العالمية المشفّرة (Lemon Squeezy) فوق الموقع لإتمام الطلب بأمان عبر Apple Pay أو البطاقة البنكية أو PayPal."
      : "سيتم نقلك الآن إلى بوابة الدفع الآمنة لإتمام الطلب.",
    domain: extractDomainDisplay(href),
    proceedLabel: "متابعة للدفع الآمن",
    icon: "credit-card",
    warning: false,
    onProceed: () => {
      if (isLemon && window.LemonSqueezy && window.LemonSqueezy.Url && typeof window.LemonSqueezy.Url.Open === "function") {
        window.LemonSqueezy.Url.Open(href);
      } else {
        window.open(href, "_blank", "noopener,noreferrer");
      }
    }
  });
}

// ---------- 6. التبويبات الأفقية المتوافقة مع اللمس والماوس والأسهم ----------
function renderHorizontalTabs(tabs, activeVal, dataAttr) {
  return `
    <div class="tabs-scroller-wrap">
      <button type="button" class="tab-arrow prev hidden-arrow" aria-label="تمرير لليمين" title="لليمين">
        <i data-lucide="chevron-right"></i>
      </button>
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
      <button type="button" class="tab-arrow next hidden-arrow" aria-label="تمرير لليسار" title="لليسار">
        <i data-lucide="chevron-left"></i>
      </button>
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
    setTimeout(syncArrows, 140);
    window.addEventListener("resize", syncArrows, { passive: true });

    prevBtn?.addEventListener("click", () => track.scrollBy({ left: 190, behavior: "smooth" }));
    nextBtn?.addEventListener("click", () => track.scrollBy({ left: -190, behavior: "smooth" }));

    track.addEventListener("wheel", (e) => {
      if (track.scrollWidth <= track.clientWidth + 2) return;
      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        e.preventDefault();
        track.scrollBy({ left: -e.deltaY, behavior: "auto" });
      }
    }, { passive: false });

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

    track.addEventListener("click", (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    }, true);

    const activeTab = track.querySelector(".pill-tab.active");
    if (activeTab) {
      activeTab.scrollIntoView({ behavior: "instant", inline: "nearest", block: "nearest" });
    }
  });
}

// ---------- 7. التخزين المؤقت الذكي للصور في المتصفح (سرعة فائقة وتوفير بيانات) ----------
function readMediaFromSession(mediaId) {
  try {
    return sessionStorage.getItem(MEDIA_STORAGE_PREFIX + mediaId) || "";
  } catch {
    return "";
  }
}

function writeMediaToSession(mediaId, dataUrl) {
  try {
    sessionStorage.setItem(MEDIA_STORAGE_PREFIX + mediaId, dataUrl);
  } catch {
    // في حال امتلاء ذاكرة الجلسة نتجاهل التخزين المؤقت دون تعطيل العرض
  }
}

async function resolveMediaUrl(mediaId, fallbackUrl = "") {
  if (mediaId) {
    if (state.mediaCache.has(mediaId)) return state.mediaCache.get(mediaId);
    const cachedSession = readMediaFromSession(mediaId);
    if (cachedSession) {
      state.mediaCache.set(mediaId, cachedSession);
      return cachedSession;
    }
    try {
      const snap = await getDoc(doc(db, "media", mediaId));
      if (snap.exists() && snap.data().dataUrl) {
        const url = snap.data().dataUrl;
        state.mediaCache.set(mediaId, url);
        writeMediaToSession(mediaId, url);
        return url;
      }
    } catch {
      // العودة للبديل بصمت
    }
  }
  return safeUrl(fallbackUrl) || "";
}

function imgTag(mediaId, fallbackUrl, alt = "", cls = "") {
  const placeholder =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 400'%3E%3Crect width='300' height='400' fill='%23eaf0f9'/%3E%3C/svg%3E";
  const cached = mediaId ? (state.mediaCache.get(mediaId) || readMediaFromSession(mediaId)) : "";
  if (mediaId && cached && !state.mediaCache.has(mediaId)) state.mediaCache.set(mediaId, cached);
  const initialSrc = cached || safeUrl(fallbackUrl) || placeholder;
  const dataAttr = mediaId ? `data-media-id="${esc(mediaId)}"` : "";
  return `<img src="${esc(initialSrc)}" ${dataAttr} data-fallback="${esc(safeUrl(fallbackUrl) || "")}" alt="${esc(alt)}" class="${esc(cls)}" loading="lazy" decoding="async" />`;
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

// ---------- 8. تحديث وسوم SEO و Canonical و Schema.org الديناميكية ----------
function updatePageMeta({ title, description, type = "website", schema = null }) {
  const fullTitle = title ? `${title} | راوي الشمال` : "راوي الشمال | RAWI AL-SHAMAL";
  const desc = description || state.settings.bio;
  const currentUrl = window.location.href;
  document.title = fullTitle;

  const setAttr = (id, attr, val) => {
    const el = document.getElementById(id);
    if (el) el.setAttribute(attr, val);
  };

  setAttr("metaDesc", "content", desc);
  setAttr("canonicalUrl", "href", currentUrl);
  setAttr("ogTitle", "content", fullTitle);
  setAttr("ogDesc", "content", desc);
  setAttr("ogType", "content", type);
  setAttr("ogUrl", "content", currentUrl);
  setAttr("twTitle", "content", fullTitle);
  setAttr("twDesc", "content", desc);

  const schemaEl = document.getElementById("dynamicSchema");
  if (schemaEl) {
    const defaultSchema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "راوي الشمال | RAWI AL-SHAMAL",
      url: SITE_ORIGIN,
      inLanguage: "ar",
      description: state.settings.bio,
      author: {
        "@type": "Person",
        name: "راوي الشمال",
        alternateName: "RAWI AL-SHAMAL",
        url: SITE_ORIGIN
      }
    };
    schemaEl.textContent = JSON.stringify(schema || defaultSchema, null, 2);
  }
}

// ---------- 9. التحميل التكتيكي الأنيق بشريط نسبة مئوية للكتب المجانية ----------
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

    const directUrl = safeUrl(toDirectDriveUrl(fileSnap.data().driveUrl));
    if (!directUrl) {
      dlBackdrop.classList.add("hidden");
      showToast("رابط الملف غير صالح", "error");
      return;
    }

    await new Promise((r) => setTimeout(r, 340));
    setDownloadProgress(56, "تم تأمين المسار، جاري تهيئة الملف لمتصفحك...");

    await new Promise((r) => setTimeout(r, 380));
    setDownloadProgress(92, "جاري بدء التنزيل في الخلفية...");

    await new Promise((r) => setTimeout(r, 240));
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
        <i data-lucide="download"></i>
        <span>اضغط هنا إذا لم يبدأ التنزيل تلقائياً</span>
      </a>
      <button type="button" class="btn btn-full" id="dlDoneCloseBtn">إغلاق النافذة</button>
    `;
    renderLucideIcons();
    document.getElementById("dlDoneCloseBtn")?.addEventListener("click", () => {
      dlBackdrop.classList.add("hidden");
    });
  } catch (err) {
    console.error("Free download error:", err);
    dlBackdrop.classList.add("hidden");
    showToast("تعذر الوصول لملف الكتاب حالياً", "error");
  }
}

// ---------- 10. جلب بيانات الموقع (مع تسريع العرض الأولي من الكاش) ----------
function applyLoadedData(payload) {
  state.settings = {
    ...DEFAULT_SETTINGS,
    ...(payload.settings || {}),
    sections: { ...DEFAULT_SETTINGS.sections, ...(payload.settings?.sections || {}) },
    contacts: { ...(payload.settings?.contacts || {}) },
    writingProgress: Array.isArray(payload.settings?.writingProgress) ? payload.settings.writingProgress : []
  };
  state.books = payload.books || [];
  state.projects = payload.projects || [];
  state.posts = payload.posts || [];
  state.partners = payload.partners || [];
  state.entities = payload.entities || [];
  state.crowdfunds = payload.crowdfunds || [];
  state.ads = payload.ads || [];
  state.wall = payload.wall || [];

  if (footerCopy) {
    footerCopy.textContent = state.settings.footerCopy || DEFAULT_SETTINGS.footerCopy;
  }
  state.ready = true;
}

async function fetchAllData() {
  // عرض فوري للبيانات المحفوظة مسبقاً لتصفح لحظي بدون انتظار الشبكة
  try {
    const cachedRaw = sessionStorage.getItem(DATA_CACHE_KEY);
    if (cachedRaw) {
      applyLoadedData(JSON.parse(cachedRaw));
      renderCurrentRoute();
    }
  } catch {
    // تجاهل أخطاء الكاش
  }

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

    const toMillis = (ts) => (ts?.toMillis ? ts.toMillis() : (typeof ts === "number" ? ts : 0));
    const mapDocs = (snap, filterFn) =>
      snap.docs
        .map((d) => {
          const data = d.data();
          return { id: d.id, ...data, createdAtMs: toMillis(data.createdAt) };
        })
        .filter(filterFn)
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

    const freshPayload = {
      settings: settingsSnap.exists() ? settingsSnap.data() : DEFAULT_SETTINGS,
      books: mapDocs(booksSnap, (x) => x.visible !== false),
      projects: projectsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((x) => x.visible !== false)
        .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999)),
      posts: mapDocs(postsSnap, (x) => x.visible !== false),
      partners: mapDocs(partnersSnap, (x) => x.visible !== false),
      entities: mapDocs(entitiesSnap, (x) => x.visible !== false),
      crowdfunds: mapDocs(crowdfundsSnap, (x) => x.active !== false),
      ads: mapDocs(adsSnap, (x) => x.active !== false),
      wall: mapDocs(wallSnap, () => true)
    };

    applyLoadedData(freshPayload);

    try {
      sessionStorage.setItem(DATA_CACHE_KEY, JSON.stringify(freshPayload));
    } catch {
      // تجاهل امتلاء الكاش
    }

    renderCurrentRoute();
  } catch (err) {
    console.error("Firestore fetch error:", err);
    if (!state.ready) {
      appRoot.innerHTML = `
        <section class="glass-panel empty-state">
          <h2>تعذر الاتصال بقاعدة البيانات</h2>
          <p>تحقق من الاتصال بالإنترنت وقواعد الأمان في Firebase ثم أعد المحاولة.</p>
          <button type="button" class="btn btn-primary" onclick="location.reload()">
            <i data-lucide="refresh-cw"></i>
            <span>إعادة المحاولة</span>
          </button>
        </section>
      `;
      renderLucideIcons();
    }
  }
}

// ---------- 11. نظام التوجيه الذكي (Smart URL Router) ----------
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

// ---------- 12. قوالب البطاقات (الشبكة الثنائية للكتب + الأعمال + المنشورات) ----------
function renderBookActionButton(book, full = false) {
  const isFree = Number(book.price || 0) <= 0;
  const sizeCls = full ? "btn-full" : "btn-sm btn-full";

  if (book.checkoutUrl) {
    const href = safeUrl(book.checkoutUrl);
    if (href) {
      return `
        <button
          type="button"
          class="btn ${sizeCls} ${isFree ? "btn-success" : "btn-primary"}"
          data-checkout-url="${esc(href)}"
          data-checkout-title="${esc(isFree ? `الحصول مجاناً على: ${book.title}` : `شراء كتاب: ${book.title}`)}"
          data-stop-prop="1"
        >
          <i data-lucide="${isFree ? "download" : "shopping-bag"}"></i>
          <span>${isFree ? "احصل عليه مجاناً" : "شراء الآن"}</span>
        </button>
      `;
    }
  }

  if (isFree) {
    return `
      <button type="button" class="btn ${sizeCls} btn-success" data-free-dl="${esc(book.id)}" data-stop-prop="1">
        <i data-lucide="download"></i>
        <span>تحميل مجاني</span>
      </button>
    `;
  }

  return `<span class="badge badge-warning"><i data-lucide="clock"></i> يتوفر قريباً</span>`;
}

function renderBookCard(book) {
  const entity = book.externalEntityId
    ? state.entities.find((e) => e.id === book.externalEntityId)
    : null;
  const isFree = Number(book.price || 0) <= 0;
  const hasDiscount = !isFree && Number(book.oldPrice || 0) > Number(book.price || 0);

  return `
    <article class="glass-card interactive" data-open-book="${esc(book.id)}">
      <div class="book-cover-frame">
        ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
      </div>

      <div class="badge-row">
        ${entity
          ? `<span class="badge badge-purple">${esc(entity.name)}</span>`
          : `<span class="badge badge-accent">راوي الشمال</span>`
        }
        ${book.promoLabel ? `<span class="badge badge-warning">${esc(book.promoLabel)}</span>` : ""}
      </div>

      <h3 class="card-title">${esc(book.title)}</h3>
      ${book.subtitle ? `<p class="card-excerpt">${esc(book.subtitle)}</p>` : ""}

      <div class="price-row">
        ${isFree
          ? `<span class="price-free">مجاني</span>`
          : `<span class="price-now">${formatPrice(book.price)}</span>${hasDiscount ? `<span class="price-old">${formatPrice(book.oldPrice)}</span>` : ""}`
        }
      </div>

      <div class="book-card-actions">
        ${renderBookActionButton(book, false)}
        <button type="button" class="btn btn-sm btn-full" data-open-book="${esc(book.id)}">
          <i data-lucide="eye"></i>
          <span>التفاصيل</span>
        </button>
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
  const projectHref = safeUrl(p.url);

  return `
    <article class="glass-card interactive" data-open-project="${esc(p.id)}">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge ${badgeCls}">${esc(catLabel)}</span>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-excerpt">${esc(p.summary || p.description || "")}</p>
      <div class="card-foot">
        ${projectHref
          ? `<button type="button" class="btn btn-sm btn-primary" data-ext-link="${esc(projectHref)}" data-stop-prop="1"><i data-lucide="external-link"></i><span>${esc(p.ctaText || "زيارة العمل")}</span></button>`
          : `<span></span>`
        }
        <span class="badge">صفحة العمل <i data-lucide="arrow-left"></i></span>
      </div>
    </article>
  `;
}

function renderPostCard(post) {
  const ownerBadge =
    post.ownership === "external"
      ? `<span class="badge badge-warning"><i data-lucide="bookmark"></i> مختارات خارجية</span>`
      : `<span class="badge badge-success"><i data-lucide="feather"></i> إنتاج راوي الشمال</span>`;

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
        <span class="badge"><i data-lucide="calendar"></i> ${formatDate(post.createdAtMs || post.createdAt)}</span>
        <span class="badge badge-accent">قراءة <i data-lucide="arrow-left"></i></span>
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
      const href = safeUrl(item.value, meta.prefix);
      if (!href) return;
      pills.push(`
        <button type="button" class="contact-pill" data-ext-link="${esc(href)}">
          <i data-lucide="${esc(meta.icon)}"></i>
          <span>${esc(meta.label)}</span>
        </button>
      `);
    }
  });

  if (contacts.custom?.enabled && contacts.custom?.value) {
    const href = safeUrl(contacts.custom.value);
    if (href) {
      pills.push(`
        <button type="button" class="contact-pill" data-ext-link="${esc(href)}">
          <i data-lucide="link-2"></i>
          <span>${esc(contacts.custom.label || "رابط إضافي")}</span>
        </button>
      `);
    }
  }

  return pills.join("");
}

// ---------- 13. الصفحات الرئيسية والفرعية ----------

// 13.1 الصفحة الرئيسية
function renderHomeView() {
  const sec = state.settings.sections;
  updatePageMeta({ title: "", description: state.settings.bio });

  const featuredBooks = state.books.slice(0, 4);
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
        ${sec.store ? `<button type="button" class="btn btn-primary" data-nav="store"><i data-lucide="book-open"></i><span>استكشاف المتجر والكتب</span></button>` : ""}
        ${sec.support ? `<button type="button" class="btn btn-support" data-nav="support"><i data-lucide="heart"></i><span>دعم راوي الشمال</span></button>` : ""}
        ${sec.projects ? `<button type="button" class="btn" data-nav="projects"><i data-lucide="layers"></i><span>معرض الأعمال والمواقع</span></button>` : ""}
      </div>
    </section>

    <!-- بوابة الكشف التدريجي (ميزة داخل ميزة) -->
    <section class="bento-hub" aria-label="أقسام المنصة">
      ${sec.store ? `
        <button type="button" class="hub-tile" data-nav="store">
          <div class="hub-icon"><i data-lucide="book-open"></i></div>
          <strong>المتجر الرقمي</strong>
          <span>${state.books.length} كتاب وإصدار</span>
        </button>` : ""}
      ${sec.projects ? `
        <button type="button" class="hub-tile" data-nav="projects">
          <div class="hub-icon"><i data-lucide="layout-grid"></i></div>
          <strong>المواقع والأعمال</strong>
          <span>${state.projects.length} مشروع ومنصة</span>
        </button>` : ""}
      ${sec.crowdfund ? `
        <button type="button" class="hub-tile" data-nav="crowdfund">
          <div class="hub-icon"><i data-lucide="sparkles"></i></div>
          <strong>مشاريع تحتاج رعاية</strong>
          <span>${state.crowdfunds.length} مبادرة قادمة</span>
        </button>` : ""}
      ${sec.posts ? `
        <button type="button" class="hub-tile" data-nav="posts">
          <div class="hub-icon"><i data-lucide="file-text"></i></div>
          <strong>المنشورات والتضمين</strong>
          <span>${state.posts.length} مقال ومشاركة</span>
        </button>` : ""}
      ${sec.externalEntities && state.entities.length > 0 ? `
        <button type="button" class="hub-tile" data-nav="entities">
          <div class="hub-icon"><i data-lucide="users"></i></div>
          <strong>نشر الجهات الخارجية</strong>
          <span>${state.entities.length} جهة ومؤلف ضيف</span>
        </button>` : ""}
      ${sec.partners && state.partners.length > 0 ? `
        <button type="button" class="hub-tile" data-nav="partners">
          <div class="hub-icon"><i data-lucide="award"></i></div>
          <strong>شركاء النجاح</strong>
          <span>${state.partners.length} شريك ومؤسسة</span>
        </button>` : ""}
    </section>

    <!-- الإعلانات والتنويهات الداخلية -->
    ${activeAds.length > 0 ? activeAds.slice(0, 2).map((ad) => {
      const adHref = safeUrl(ad.url);
      return `
        <section class="ad-banner ${!(ad.imageMediaId || ad.imageUrl) ? "no-img" : ""}">
          ${(ad.imageMediaId || ad.imageUrl) ? imgTag(ad.imageMediaId, ad.imageUrl, ad.title, "ad-thumb") : ""}
          <div>
            <span class="badge badge-warning" style="margin-bottom:8px;"><i data-lucide="megaphone"></i> تنويه وإعلان</span>
            <h3 class="card-title" style="margin-bottom:6px;">${esc(ad.title)}</h3>
            <p class="section-sub" style="margin-bottom:12px;">${linkifyText(ad.text || "")}</p>
            ${adHref ? `<button type="button" class="btn btn-sm btn-primary" data-ext-link="${esc(adHref)}"><i data-lucide="external-link"></i><span>${esc(ad.ctaText || "عرض التفاصيل")}</span></button>` : ""}
          </div>
        </section>
      `;
    }).join("") : ""}

    <!-- أحدث إصدارات المتجر (شبكة ثنائية تعرض الغلاف كاملاً) -->
    ${sec.store && featuredBooks.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title"><i data-lucide="book-open"></i> أحدث الإصدارات الرقمية</h2>
            <p class="section-sub">كتب بصيغة PDF متاحة للشراء الفوري أو التحميل المجاني</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="store"><span>كل الكتب</span><i data-lucide="arrow-left"></i></button>
        </div>
        <div class="books-grid">${featuredBooks.map(renderBookCard).join("")}</div>
      </section>
    ` : ""}

    <!-- مؤشر تقدم الأعمال والكتابة القادمة -->
    ${sec.writingProgress && state.settings.writingProgress.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title"><i data-lucide="pen-tool"></i> قيد الإنجاز والأعمال القادمة</h2>
            <p class="section-sub">تابع نسبة التقدم الحية في الروايات والمشاريع الحالية</p>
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
            <h2 class="section-title"><i data-lucide="award"></i> شركاء النجاح</h2>
            <p class="section-sub">دور النشر والمنصات التي نعتز بالتعاون معها</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="partners"><span>الكل</span><i data-lucide="arrow-left"></i></button>
        </div>
        <div class="partner-strip">
          ${state.partners.slice(0, 6).map((pt) => `
            <article class="glass-card interactive partner-card" data-open-partner="${esc(pt.id)}">
              ${(pt.logoMediaId || pt.logoUrl)
                ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo")
                : `<div class="partner-logo"><i data-lucide="award"></i></div>`
              }
              <h3 class="card-title" style="font-size:0.93rem;">${esc(pt.name)}</h3>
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
            <h2 class="section-title"><i data-lucide="message-square-heart"></i> كلمات الداعمين</h2>
            <p class="section-sub">رسائل امتنان من رعاة المحتوى الأدبي والتقني</p>
          </div>
          ${sec.support ? `<button type="button" class="btn btn-sm btn-support" data-nav="support"><i data-lucide="heart"></i><span>أضف دعمك</span></button>` : ""}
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
            <h2 class="section-title"><i data-lucide="share-2"></i> التواصل والحسابات الرسمية</h2>
            <p class="section-sub">تواصل معي مباشرة عبر القنوات الموثقة</p>
          </div>
        </div>
        <div class="contact-grid">${contactsHtml}</div>
      </section>
    ` : ""}
  `;
}

// 13.2 صفحة المتجر الرقمي (شبكة ثنائية للكتب)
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
          <h1 class="section-title"><i data-lucide="book-open"></i> المتجر الرقمي</h1>
          <p class="section-sub">اختر أي كتاب لعرض صفحته المستقلة ومواصفاته الكاملة</p>
        </div>
        ${renderHorizontalTabs(tabs, filter, "data-store-filter")}
      </div>
      ${filtered.length > 0
        ? `<div class="books-grid">${filtered.map(renderBookCard).join("")}</div>`
        : `<div class="empty-state">لا توجد كتب في هذا التصنيف حالياً.</div>`
      }
    </section>
  `;
}

// 13.3 صفحة الكتاب المستقلة (الغلاف يميناً والمعلومات الأساسية بجانبه، والوصف والتفاصيل أسفلهما)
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
      <button type="button" class="btn btn-sm" data-nav="store"><i data-lucide="arrow-right"></i><span>العودة للمتجر</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ رابط الكتاب</span></button>
    </div>

    <section class="glass-panel">
      <!-- الجزء العلوي: الغلاف في الزاوية اليمنى وبجانبه المعلومات الأساسية -->
      <div class="book-detail-top">
        <div class="book-cover-frame">
          ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
        </div>

        <div class="book-detail-info">
          <div class="badge-row">
            ${book.category ? `<span class="badge badge-accent">${esc(book.category)}</span>` : ""}
            <span class="badge"><i data-lucide="file-check-2"></i> نسخة PDF رقمية</span>
            ${book.promoLabel ? `<span class="badge badge-warning">${esc(book.promoLabel)}</span>` : ""}
          </div>

          <h1 class="hero-title-ar" style="font-size:clamp(1.38rem,3.6vw,2.05rem);margin:0;">${esc(book.title)}</h1>
          ${book.subtitle ? `<p class="section-sub" style="font-size:0.94rem;margin:0;">${esc(book.subtitle)}</p>` : ""}

          ${entity ? `
            <div class="entity-chip" data-open-entity="${esc(entity.id)}">
              ${(entity.logoMediaId || entity.logoUrl) ? imgTag(entity.logoMediaId, entity.logoUrl, entity.name) : `<i data-lucide="building-2"></i>`}
              <span>الناشر: <strong>${esc(entity.name)}</strong></span>
            </div>
          ` : `<span class="badge badge-success"><i data-lucide="feather"></i> تأليف: راوي الشمال</span>`}

          <div class="price-row" style="margin:4px 0;">
            ${isFree
              ? `<span class="price-free" style="font-size:1.35rem;">مجاني (0.00$)</span>`
              : `<span class="price-now" style="font-size:1.48rem;">${formatPrice(book.price)}</span>${hasDiscount ? `<span class="price-old" style="font-size:0.95rem;">${formatPrice(book.oldPrice)}</span>` : ""}`
            }
          </div>

          <div style="max-width:300px;">
            ${renderBookActionButton(book, true)}
          </div>
        </div>
      </div>

      <!-- الجزء السفلي: بطاقة المواصفات المرتبة والوصف الكامل -->
      <div class="book-detail-bottom">
        <div class="book-specs-grid">
          <div class="spec-box"><span>الصيغة</span><strong>PDF رقمي</strong></div>
          ${book.pages ? `<div class="spec-box"><span>عدد الصفحات</span><strong>${esc(book.pages)} صفحة</strong></div>` : ""}
          ${book.language ? `<div class="spec-box"><span>اللغة</span><strong>${esc(book.language)}</strong></div>` : ""}
          ${book.publishDate ? `<div class="spec-box"><span>الإصدار</span><strong>${esc(book.publishDate)}</strong></div>` : ""}
          <div class="spec-box"><span>التسليم</span><strong>إلكتروني فوري</strong></div>
        </div>

        ${book.couponHint ? `
          <div class="notice-box" style="background:rgba(217,119,6,0.08);border-color:rgba(217,119,6,0.25);">
            <strong>كود خصم متاح:</strong> ${esc(book.couponHint)}
          </div>
        ` : ""}

        <div>
          <h2 class="section-title" style="font-size:1.08rem;margin-bottom:8px;"><i data-lucide="align-right"></i> عن هذا الكتاب</h2>
          <div class="rich-text">${linkifyText(book.description || "لا يوجد وصف إضافي.")}</div>
        </div>

        <div class="notice-box">
          <strong>تفاصيل التسليم الإلكتروني وحفظ الحقوق:</strong>
          <ul>
            <li>نسخة رقمية بصيغة PDF عالية الجودة تُسلَّم إلكترونياً وفوراً بعد إتمام الطلب دون شحن مادي.</li>
            <li>تُعالج المدفوعات بأمان كامل عبر Apple Pay وVisa وMastercard وPayPal.</li>
          </ul>
        </div>
      </div>
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الكتاب للمشاركة");
  });
}

// 13.4 صفحة الأعمال والمواقع (3 تصنيفات واضحة)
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
          <h1 class="section-title"><i data-lucide="layout-grid"></i> المواقع والأعمال البرمجية</h1>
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

// 13.5 صفحة العمل/الموقع المستقلة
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

  const projectHref = safeUrl(p.url);
  updatePageMeta({
    title: p.title,
    description: p.summary || p.description?.slice(0, 150),
    schema: {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: p.title,
      description: p.summary || p.description || "",
      url: projectHref || window.location.href,
      creator: { "@type": "Person", name: "راوي الشمال" }
    }
  });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="projects"><i data-lucide="arrow-right"></i><span>العودة للأعمال</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ رابط العمل</span></button>
    </div>

    <section class="glass-panel detail-body">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame" style="max-height:420px;">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge badge-accent">${esc(PROJECT_CATEGORIES[p.category] || "عمل تقني")}</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.5rem,4vw,2.1rem);margin:0;">${esc(p.title)}</h1>
      ${p.summary ? `<p class="section-sub" style="font-size:1rem;">${esc(p.summary)}</p>` : ""}
      ${p.tags ? `<div class="badge-row">${String(p.tags).split(",").map((t) => `<span class="badge">${esc(t.trim())}</span>`).join("")}</div>` : ""}
      <div class="rich-text">${linkifyText(p.description || "")}</div>
      ${projectHref ? `
        <div style="padding-top:6px;">
          <button type="button" class="btn btn-primary" data-ext-link="${esc(projectHref)}">
            <i data-lucide="external-link"></i>
            <span>${esc(p.ctaText || "فتح المنصة / زيارة العمل")}</span>
          </button>
        </div>
      ` : ""}
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط العمل");
  });
}

// 13.6 صفحة المنشورات والتضمين (مقالات + فيسبوك + يوتيوب)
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
          <h1 class="section-title"><i data-lucide="file-text"></i> المنشورات والمشاركات</h1>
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

// 13.7 صفحة المنشور المستقلة (مع التعرف التلقائي على الروابط وتحذير المغادرة)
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
    type: "article",
    schema: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.excerpt || post.content?.slice(0, 150) || "",
      inLanguage: "ar",
      author: { "@type": "Person", name: "راوي الشمال" },
      mainEntityOfPage: window.location.href
    }
  });

  const partner = post.partnerId ? state.partners.find((pt) => pt.id === post.partnerId) : null;
  const safeEmbed = safeUrl(post.embedUrl);

  let embedHtml = "";
  if (post.type === "youtube" && safeEmbed) {
    const ytId = extractYouTubeId(safeEmbed);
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
  } else if (post.type === "facebook" && safeEmbed) {
    const encoded = encodeURIComponent(safeEmbed);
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
      <button type="button" class="btn btn-sm" style="width:fit-content;" data-ext-link="${esc(safeEmbed)}">
        <i data-lucide="external-link"></i>
        <span>فتح المنشور الأصلي على فيسبوك</span>
      </button>
    `;
  }

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="posts"><i data-lucide="arrow-right"></i><span>العودة للمنشورات</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ رابط المنشور</span></button>
    </div>

    <article class="glass-panel detail-body">
      <div class="badge-row">
        ${post.ownership === "external"
          ? `<span class="badge badge-warning"><i data-lucide="bookmark"></i> محتوى خارجي مختار (الحقوق محفوظة لصاحبه)</span>`
          : `<span class="badge badge-success"><i data-lucide="feather"></i> إنتاج خاص براوي الشمال</span>`
        }
        ${(post.createdAtMs || post.createdAt) ? `<span class="badge"><i data-lucide="calendar"></i> ${formatDate(post.createdAtMs || post.createdAt)}</span>` : ""}
      </div>

      <h1 class="hero-title-ar" style="font-size:clamp(1.45rem,4vw,2.05rem);margin:0;">${esc(post.title)}</h1>

      ${partner ? `
        <div class="entity-chip" data-open-partner="${esc(partner.id)}">
          ${(partner.logoMediaId || partner.logoUrl) ? imgTag(partner.logoMediaId, partner.logoUrl, partner.name) : `<i data-lucide="award"></i>`}
          <span>مرتبط بشريك النجاح: <strong>${esc(partner.name)}</strong></span>
        </div>
      ` : ""}

      ${(post.imageMediaId || post.imageUrl) ? `<div class="media-frame" style="max-height:460px;">${imgTag(post.imageMediaId, post.imageUrl, post.title)}</div>` : ""}
      ${embedHtml}
      ${post.content ? `<div class="rich-text">${linkifyText(post.content)}</div>` : ""}
    </article>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط المنشور");
  });
}

// 13.8 صفحة الدعم والرعاية المستقلة
function renderSupportView(targetProject = null) {
  const isProject = !!targetProject;
  const pageTitle = isProject ? `رعاية مشروع: ${targetProject.title}` : state.settings.supportTitle;
  const checkoutLink = safeUrl(isProject ? targetProject.checkoutUrl : state.settings.supportCheckoutUrl);

  updatePageMeta({
    title: pageTitle,
    description: isProject ? targetProject.summary : state.settings.supportNote
  });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="${isProject ? "crowdfund" : "home"}"><i data-lucide="arrow-right"></i><span>رجوع</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ رابط الصفحة</span></button>
    </div>

    <section class="glass-panel detail-body">
      <span class="badge badge-accent"><i data-lucide="shield-check"></i> رعاية تقديرية لمرة واحدة • Visa / Mastercard / Apple Pay / PayPal</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.55rem,4vw,2.2rem);margin:0;">${esc(pageTitle)}</h1>
      ${isProject && (targetProject.imageMediaId || targetProject.imageUrl)
        ? `<div class="media-frame" style="max-height:360px;">${imgTag(targetProject.imageMediaId, targetProject.imageUrl, targetProject.title)}</div>`
        : ""
      }
      <div class="rich-text">${linkifyText(isProject ? (targetProject.description || targetProject.summary || "") : state.settings.supportNote)}</div>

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
        <button
          type="button"
          class="btn btn-support btn-full"
          style="padding:14px 22px;font-size:1.02rem;"
          data-checkout-url="${esc(checkoutLink)}"
          data-checkout-title="${esc(pageTitle)}"
        >
          <i data-lucide="heart"></i>
          <span>المتابعة لاختيار مبلغ الرعاية وإتمام المساهمة</span>
        </button>
      ` : `
        <div class="notice-box" style="text-align:center;">
          رابط بوابة الرعاية قيد التجهيز حالياً؛ يمكنك ترك رسالة تشجيعية في الأسفل وسنكون شاكرين لك.
        </div>
      `}
    </section>

    <section class="glass-panel detail-body">
      <h2 class="section-title"><i data-lucide="message-square-heart"></i> اترك كلمة تشجيعية لجدار الداعمين</h2>
      <p class="section-sub">اختر الظهور باسمك الحقيقي، أو بلقب مستعار، أو كـ "فاعل خير" (تُنشر بعد المراجعة).</p>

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

      <button type="button" class="btn btn-primary" id="submitSupporterNoteBtn">
        <i data-lucide="send"></i>
        <span>إرسال الرسالة للمراجعة</span>
      </button>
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

  document.getElementById("submitSupporterNoteBtn")?.addEventListener("click", () => {
    const message = msgInput.value.trim();
    if (message.length < 3) {
      showToast("يرجى كتابة رسالة قصيرة أولاً (3 أحرف على الأقل)", "error");
      return;
    }
    const mode = modeSelect.value;
    const enteredName = nameInput.value.trim();
    const donorName = mode === "anonymous" || !enteredName ? "فاعل خير" : enteredName;

    openActionConfirm({
      title: "تأكيد إرسال الرسالة",
      description: `هل تريد إرسال رسالتك باسم (${donorName}) لعرضها في جدار الداعمين بعد المراجعة؟`,
      proceedLabel: "نعم، أرسل الرسالة",
      icon: "send",
      onProceed: async () => {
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
          showToast("تم إرسال رسالتك بنجاح! ستظهر على الجدار بعد اعتمادها", "success");
        } catch (err) {
          console.error("Support note error:", err);
          showToast("تعذر إرسال الرسالة حالياً، حاول مرة أخرى", "error");
        }
      }
    });
  });
}

// 13.9 قائمة المشاريع التي تحتاج رعاية
function renderCrowdfundListView() {
  updatePageMeta({
    title: "مشاريع تحتاج رعاية",
    description: "مبادرات وأفكار مشاريع قادمة يمكنك المساهمة في إطلاقها."
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title"><i data-lucide="sparkles"></i> مشاريع ومبادرات تحتاج رعاية</h1>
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
                  <span class="btn btn-sm btn-support">تفاصيل الرعاية <i data-lucide="arrow-left"></i></span>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state">لا توجد مشاريع مطروحة للرعاية حالياً.</div>`}
    </section>
  `;
}

// 13.10 الجهات الخارجية والمؤلفون الضيوف
function renderEntitiesListView() {
  updatePageMeta({
    title: "نشر الجهات الخارجية",
    description: "دور النشر والمؤلفون الضيوف الذين ينشرون أعمالهم عبر منصة راوي الشمال."
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title"><i data-lucide="users"></i> الجهات الخارجية والمؤلفون الضيوف</h1>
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
                  : `<div class="partner-logo"><i data-lucide="building-2"></i></div>`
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
  const entityHref = safeUrl(e.url);
  updatePageMeta({ title: e.name, description: e.bio || "" });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="entities"><i data-lucide="arrow-right"></i><span>جميع الجهات</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ الرابط</span></button>
    </div>

    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(e.logoMediaId || e.logoUrl) ? imgTag(e.logoMediaId, e.logoUrl, e.name, "partner-logo") : `<div class="partner-logo"><i data-lucide="building-2"></i></div>`}
      <h1 class="hero-title-ar" style="font-size:1.85rem;margin:0;">${esc(e.name)}</h1>
      ${e.type ? `<span class="badge badge-purple">${esc(e.type)}</span>` : ""}
      <div class="rich-text" style="max-width:650px;">${linkifyText(e.bio || "")}</div>
      ${entityHref ? `<button type="button" class="btn btn-primary" data-ext-link="${esc(entityHref)}"><i data-lucide="external-link"></i><span>الموقع الرسمي للجهة</span></button>` : ""}
    </section>

    <section class="glass-panel">
      <h2 class="section-title" style="margin-bottom:14px;"><i data-lucide="book-open"></i> إصدارات ${esc(e.name)}</h2>
      ${books.length > 0
        ? `<div class="books-grid">${books.map(renderBookCard).join("")}</div>`
        : `<div class="empty-state">لا توجد إصدارات مرتبطة بهذه الجهة بعد.</div>`
      }
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الجهة");
  });
}

// 13.11 شركاء النجاح
function renderPartnersListView() {
  updatePageMeta({ title: "شركاء النجاح", description: "شركاء النجاح والجهات المتعاونة مع راوي الشمال." });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title"><i data-lucide="award"></i> شركاء النجاح</h1>
          <p class="section-sub">اضغط على أي شريك لعرض صفحته والمنشورات المرتبطة به</p>
        </div>
      </div>
      ${state.partners.length > 0 ? `
        <div class="grid-3">
          ${state.partners.map((pt) => `
            <article class="glass-card interactive partner-card" data-open-partner="${esc(pt.id)}">
              ${(pt.logoMediaId || pt.logoUrl)
                ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo")
                : `<div class="partner-logo"><i data-lucide="award"></i></div>`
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
  const partnerHref = safeUrl(pt.url);
  updatePageMeta({ title: pt.name, description: pt.description || "" });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="partners"><i data-lucide="arrow-right"></i><span>جميع شركاء النجاح</span></button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn"><i data-lucide="share-2"></i><span>نسخ الرابط</span></button>
    </div>

    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(pt.logoMediaId || pt.logoUrl) ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo") : `<div class="partner-logo"><i data-lucide="award"></i></div>`}
      <h1 class="hero-title-ar" style="font-size:1.85rem;margin:0;">${esc(pt.name)}</h1>
      ${pt.role ? `<span class="badge badge-accent">${esc(pt.role)}</span>` : ""}
      <div class="rich-text" style="max-width:650px;">${linkifyText(pt.description || "")}</div>
      ${partnerHref ? `<button type="button" class="btn btn-primary" data-ext-link="${esc(partnerHref)}"><i data-lucide="external-link"></i><span>زيارة موقع الشريك</span></button>` : ""}
    </section>

    ${posts.length > 0 ? `
      <section class="glass-panel">
        <h2 class="section-title" style="margin-bottom:14px;"><i data-lucide="file-text"></i> منشورات مرتبطة بـ ${esc(pt.name)}</h2>
        <div class="grid-2">${posts.map(renderPostCard).join("")}</div>
      </section>
    ` : ""}
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => {
    copyText(window.location.href, "تم نسخ رابط الشريك");
  });
}

// 13.12 صفحة الشروط وسياسة المنتجات الرقمية
function renderLegalView() {
  updatePageMeta({ title: "الشروط والمنتجات الرقمية" });
  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="home"><i data-lucide="arrow-right"></i><span>الرئيسية</span></button>
    </div>
    <section class="glass-panel detail-body">
      <h1 class="section-title"><i data-lucide="shield-check"></i> شروط الاستخدام وسياسة المنتجات الرقمية</h1>
      <div class="rich-text">${linkifyText(state.settings.legalText || DEFAULT_SETTINGS.legalText)}</div>
    </section>
  `;
}

// ---------- 14. درج الاستكشاف السريع (المزيد) ----------
function openMenuSheet() {
  menuBackdrop.classList.remove("hidden");
  const sec = state.settings.sections;
  menuBody.innerHTML = `
    <div class="menu-list">
      ${sec.support ? `<button type="button" class="menu-row" data-menu-nav="support"><span class="menu-row-title"><i data-lucide="heart"></i> دعم راوي الشمال</span><i data-lucide="chevron-left"></i></button>` : ""}
      ${sec.crowdfund ? `<button type="button" class="menu-row" data-menu-nav="crowdfund"><span class="menu-row-title"><i data-lucide="sparkles"></i> مشاريع تحتاج رعاية</span><i data-lucide="chevron-left"></i></button>` : ""}
      ${sec.externalEntities ? `<button type="button" class="menu-row" data-menu-nav="entities"><span class="menu-row-title"><i data-lucide="users"></i> الجهات الخارجية والمؤلفون الضيوف</span><i data-lucide="chevron-left"></i></button>` : ""}
      ${sec.partners ? `<button type="button" class="menu-row" data-menu-nav="partners"><span class="menu-row-title"><i data-lucide="award"></i> شركاء النجاح</span><i data-lucide="chevron-left"></i></button>` : ""}
      <button type="button" class="menu-row" data-menu-nav="legal"><span class="menu-row-title"><i data-lucide="shield-check"></i> الشروط وسياسة المنتجات الرقمية</span><i data-lucide="chevron-left"></i></button>
    </div>
  `;
  renderLucideIcons();

  menuBody.querySelectorAll("[data-menu-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      menuBackdrop.classList.add("hidden");
      navigateTo({ page: btn.getAttribute("data-menu-nav") });
    });
  });
}

// ---------- 15. تصيير المسار الحالي وتفعيل الأيقونات والتبويبات ----------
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

  renderLucideIcons();
  bindHorizontalTabs(appRoot);
  hydrateMedia(appRoot);

  if (typeof window.createLemonSqueezy === "function") {
    window.createLemonSqueezy();
  }
}

// ---------- 16. تفويض الأحداث العام (التأكيدات + الروابط الخارجية + التنقل) ----------
document.addEventListener("click", (e) => {
  // 1) اعتراض أي رابط خارجي لإظهار تحذير المغادرة أولاً
  const extBtn = e.target.closest("[data-ext-link]");
  if (extBtn) {
    e.preventDefault();
    e.stopPropagation();
    confirmExternalNavigation(extBtn.getAttribute("data-ext-link"));
    return;
  }

  // 2) تأكيد فتح نافذة الدفع (شراء كتاب أو رعاية)
  const checkoutBtn = e.target.closest("[data-checkout-url]");
  if (checkoutBtn) {
    e.preventDefault();
    e.stopPropagation();
    confirmCheckoutAction(
      checkoutBtn.getAttribute("data-checkout-url"),
      checkoutBtn.getAttribute("data-checkout-title") || "المتابعة لبوابة الدفع"
    );
    return;
  }

  // 3) تأكيد تحميل الكتاب المجاني المباشر
  const freeDlBtn = e.target.closest("[data-free-dl]");
  if (freeDlBtn) {
    e.preventDefault();
    e.stopPropagation();
    const book = state.books.find((b) => b.id === freeDlBtn.getAttribute("data-free-dl"));
    if (book) {
      openActionConfirm({
        title: "تأكيد تنزيل الكتاب",
        description: `هل ترغب في بدء تنزيل النسخة الرقمية المجانية (PDF) من كتاب "${book.title}" الآن؟`,
        proceedLabel: "بدء التنزيل الآن",
        icon: "download",
        onProceed: () => initiateFreeBookDownload(book)
      });
    }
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

// أحداث نافذة التأكيد والنوافذ المنبثقة
document.getElementById("brandHomeLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  navigateTo({});
});

document.getElementById("openMenuBtn")?.addEventListener("click", openMenuSheet);
document.getElementById("closeDownloadModal")?.addEventListener("click", () => dlBackdrop.classList.add("hidden"));
document.getElementById("closeActionConfirm")?.addEventListener("click", closeActionConfirm);
document.getElementById("confirmBoxCancelBtn")?.addEventListener("click", closeActionConfirm);

confirmBoxProceedBtn?.addEventListener("click", async () => {
  const fn = pendingConfirmCallback;
  closeActionConfirm();
  if (typeof fn === "function") await fn();
});

[menuBackdrop, dlBackdrop, confirmBackdrop].forEach((bd) => {
  bd?.addEventListener("click", (e) => {
    if (e.target === bd) {
      if (bd === confirmBackdrop) closeActionConfirm();
      else bd.classList.add("hidden");
    }
  });
});

window.addEventListener("popstate", renderCurrentRoute);

// ---------- 17. تشغيل التطبيق وتهيئة الأيقونات ----------
renderLucideIcons();
fetchAllData();
