/* =========================================================
   RAWI AL-SHAMAL — Public Storefront & Portfolio Engine
   Firebase v10 Modular + PayPal Live Checkout + Smart Router
   ========================================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ---------- تهيئة Firebase ----------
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
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// ---------- الحالة العامة للتطبيق ----------
const DEFAULT_SETTINGS = {
  heroBadge: "كاتب وروائي • مطور تطبيقات ويب",
  bio: "المنصة الرسمية للكاتب والمطور راوي الشمال؛ حيث تجتمع الأعمال الأدبية الرقمية، المشاريع البرمجية، المنشورات، ومبادرات رعاية المحتوى.",
  footerCopy: "© جميع الحقوق محفوظة لراوي الشمال",
  supportTitle: "رعاية المحتوى الأدبي والتقني",
  supportNote: "مساهمتك الطوعية تدعم استمرارية الكتابة الأدبية وتطوير الأدوات والمشاريع التقنية المفتوحة.",
  legalText: `1. طبيعة المنتجات: جميع الكتب المعروضة في هذا المتجر هي منتجات رقمية (ملفات PDF) تُسلَّم إلكترونياً فور إتمام الطلب، ولا تتطلب شحناً مادياً.\n2. حفظ حق المشتري: يُشترط تسجيل الدخول عبر Google وإدخال الاسم الحقيقي عند شراء الكتب المدفوعة لضمان توثيق طلبك وتعويضك برابط بديل في حال حدوث أي خلل تقني أثناء التحميل.\n3. سياسة المساهمات والرعاية: جميع المساهمات المقدمة عبر صفحة (دعم راوي الشمال) أو (رعاية المشاريع) هي إكراميات طوعية تُدفع لمرة واحدة فقط وليست اشتراكاً شهرياً متكرراً، ولا يترتب عليها تسليم سلعة مادية.\n4. حقوق الملكية: جميع الحقوق الأدبية والتقنية محفوظة لأصحابها ولراوي الشمال.`,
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

const state = {
  user: null,
  settings: structuredClone(DEFAULT_SETTINGS),
  books: [],
  projects: [],
  posts: [],
  partners: [],
  entities: [],
  crowdfunds: [],
  ads: [],
  wall: [],
  userGrants: new Set(),
  userOrders: [],
  cart: JSON.parse(localStorage.getItem("rawi_cart_v1") || "[]"),
  appliedCoupon: null,
  mediaCache: new Map(),
  activeProjectTab: "all",
  activePostTab: "all",
  activeStoreFilter: "all",
  theme: localStorage.getItem("rawi_theme_v1") || "dark",
  ready: false
};

// ---------- عناصر الواجهة الثابتة ----------
const appRoot = document.getElementById("appRoot");
const cartBadge = document.getElementById("cartBadge");
const toastStack = document.getElementById("toastStack");
const footerCopy = document.getElementById("footerCopy");

// ---------- أدوات مساعدة عامة ----------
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
    setTimeout(() => el.remove(), 280);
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
  return new Intl.DateTimeFormat("ar-SA", { year: "numeric", month: "short", day: "numeric" }).format(d);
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

function extractDriveId(url = "") {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/
  ];
  for (const rx of patterns) {
    const m = url.match(rx);
    if (m && m[1]) return m[1];
  }
  return null;
}

function toDirectDriveUrl(url = "") {
  const id = extractDriveId(url);
  if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
  return url;
}

function extractYouTubeId(url = "") {
  const rx = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/;
  const m = String(url).match(rx);
  return m ? m[1] : null;
}

function copyText(text, label = "تم النسخ") {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast(label, "success")).catch(() => showToast("تعذر النسخ التلقائي", "error"));
  }
}

function applyTheme(theme) {
  state.theme = theme;
  localStorage.setItem("rawi_theme_v1", theme);
  document.documentElement.setAttribute("data-theme", theme);
  const metaTheme = document.getElementById("metaThemeColor");
  if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#090c14" : "#eef2f9");
}

// ---------- جلب الصور المضغوطة من Firestore Media مع التخزين المؤقت ----------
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
      // تجاهل الأخطاء الصامتة والعودة للبديل
    }
  }
  return fallbackUrl || "";
}

function imgTag(mediaId, fallbackUrl, alt = "", cls = "") {
  const placeholder = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23161e31'/%3E%3C/svg%3E";
  const initialSrc = mediaId && state.mediaCache.has(mediaId)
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

// ---------- تحديث وسوم SEO و Schema.org الديناميكية (ليوتيوب والمنصات) ----------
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

// ---------- إدارة السلة ----------
function saveCart() {
  localStorage.setItem("rawi_cart_v1", JSON.stringify(state.cart));
  updateCartBadge();
}

function updateCartBadge() {
  const count = state.cart.length;
  cartBadge.textContent = String(count);
  cartBadge.classList.toggle("hidden", count === 0);
}

function addToCart(bookId) {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) return;
  if (Number(book.price || 0) <= 0) {
    initiateBookDownload(book);
    return;
  }
  if (state.userGrants.has(bookId)) {
    showToast("أنت تملك هذا الكتاب مسبقاً، يمكنك تحميله مباشرة!", "success");
    initiateBookDownload(book);
    return;
  }
  if (state.cart.includes(bookId)) {
    showToast("الكتاب موجود بالفعل في السلة");
    openCartSheet();
    return;
  }
  state.cart.push(bookId);
  saveCart();
  showToast(`أُضيف "${book.title}" إلى السلة`, "success");
}

function removeFromCart(bookId) {
  state.cart = state.cart.filter((id) => id !== bookId);
  saveCart();
  renderCartSheet();
}

function getCartTotals() {
  const items = state.cart
    .map((id) => state.books.find((b) => b.id === id))
    .filter((b) => b && Number(b.price || 0) > 0);
  const subtotal = items.reduce((sum, b) => sum + Number(b.price || 0), 0);
  let discount = 0;
  if (state.appliedCoupon && subtotal > 0) {
    if (state.appliedCoupon.type === "percent") {
      discount = subtotal * (Number(state.appliedCoupon.value || 0) / 100);
    } else {
      discount = Number(state.appliedCoupon.value || 0);
    }
    discount = Math.min(subtotal, Math.max(0, discount));
  }
  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));
  return { items, subtotal, discount, total };
}

// ---------- المصادقة عبر Google وجلب صلاحيات المشتري ----------
async function signInGoogle() {
  try {
    await signInWithPopup(auth, googleProvider);
    showToast("تم تسجيل الدخول بنجاح", "success");
  } catch (err) {
    console.error(err);
    showToast("تعذر إتمام تسجيل الدخول بحساب Google", "error");
  }
}

async function signOutGoogle() {
  try {
    await signOut(auth);
    state.userGrants.clear();
    state.userOrders = [];
    showToast("تم تسجيل الخروج");
    renderCurrentRoute();
  } catch {
    showToast("تعذر تسجيل الخروج", "error");
  }
}

async function loadUserPurchases(user) {
  state.userGrants.clear();
  state.userOrders = [];
  if (!user) return;
  try {
    const [grantsSnap, ordersSnap] = await Promise.all([
      getDocs(query(collection(db, "user_grants"), where("uid", "==", user.uid))),
      getDocs(query(collection(db, "orders"), where("uid", "==", user.uid)))
    ]);
    grantsSnap.forEach((d) => {
      const data = d.data();
      if (data.bookId) state.userGrants.add(data.bookId);
    });
    ordersSnap.forEach((d) => {
      state.userOrders.push({ id: d.id, ...d.data() });
    });
    state.userOrders.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    console.error("Purchases load error:", err);
  }
}

// ---------- التحميل التكتيكي الأنيق بشريط نسبة مئوية ----------
const dlBackdrop = document.getElementById("downloadModalBackdrop");
const dlModalTitle = document.getElementById("dlModalTitle");
const dlPercentText = document.getElementById("dlPercentText");
const dlStatusText = document.getElementById("dlStatusText");
const dlProgressFill = document.getElementById("dlProgressFill");
const dlFallbackActions = document.getElementById("dlFallbackActions");

function setDownloadProgress(pct, status) {
  dlPercentText.textContent = `${pct}%`;
  dlProgressFill.style.width = `${pct}%`;
  dlStatusText.textContent = status;
}

function triggerBrowserDownload(directUrl, filename) {
  const a = document.createElement("a");
  a.href = directUrl;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  if (filename) a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function runTacticalDownload({ title, rawUrl, fileName }) {
  dlBackdrop.classList.remove("hidden");
  dlModalTitle.textContent = `تنزيل: ${title}`;
  dlFallbackActions.innerHTML = "";
  setDownloadProgress(14, "جاري التحقق من صلاحية الوصول الآمن...");

  const directUrl = toDirectDriveUrl(rawUrl);

  await new Promise((r) => setTimeout(r, 420));
  setDownloadProgress(48, "جاري تهيئة رابط الملف المشفّر وتأمين المسار...");

  await new Promise((r) => setTimeout(r, 480));
  setDownloadProgress(82, "جاري إرسال أمر التنزيل إلى متصفحك...");

  await new Promise((r) => setTimeout(r, 420));
  setDownloadProgress(100, "بدأ التحميل في الخلفية! يمكنك متابعة التنزيل من شريط الإشعارات في جهازك.");

  triggerBrowserDownload(directUrl, fileName || `${title}.pdf`);

  dlFallbackActions.innerHTML = `
    <a href="${esc(directUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">
      اضغط هنا إذا لم يبدأ التنزيل تلقائياً
    </a>
    <button type="button" class="btn btn-full" id="dlDoneCloseBtn">إغلاق النافذة</button>
  `;
  document.getElementById("dlDoneCloseBtn")?.addEventListener("click", () => dlBackdrop.classList.add("hidden"));
}

async function initiateBookDownload(book) {
  const isFree = Number(book.price || 0) <= 0;
  if (!isFree && !state.user) {
    showToast("يرجى تسجيل الدخول بحساب Google للوصول لمشترياتك", "error");
    return;
  }
  if (isFree && book.requireLoginForFree && !state.user) {
    showToast("هذا الكتاب المجاني يتطلب تسجيل الدخول عبر Google أولاً");
    await signInGoogle();
    if (!auth.currentUser) return;
  }

  try {
    dlBackdrop.classList.remove("hidden");
    dlModalTitle.textContent = `تنزيل: ${book.title}`;
    dlFallbackActions.innerHTML = "";
    setDownloadProgress(10, "جاري الاتصال بخادم الكتب المحمي...");

    const fileSnap = await getDoc(doc(db, "book_files", book.id));
    if (!fileSnap.exists() || !fileSnap.data().driveUrl) {
      dlBackdrop.classList.add("hidden");
      showToast("رابط ملف الكتاب غير متوفر حالياً، تواصل مع الإدارة", "error");
      return;
    }

    const { driveUrl, fileName } = fileSnap.data();
    await runTacticalDownload({ title: book.title, rawUrl: driveUrl, fileName });
  } catch (err) {
    dlBackdrop.classList.add("hidden");
    console.error(err);
    showToast("لا تملك صلاحية تحميل هذا الكتاب بعد. أتمم الشراء أو استخدم رابط التعويض.", "error");
  }
}

// ---------- جلب جميع بيانات الموقع من Firestore ----------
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
      .sort((a, b) => Number(a.order || 999) - Number(b.order || 999));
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

    if (footerCopy) footerCopy.textContent = state.settings.footerCopy || DEFAULT_SETTINGS.footerCopy;
    state.ready = true;
  } catch (err) {
    console.error("Data fetch error:", err);
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>تعذر الاتصال بقاعدة البيانات</h2>
        <p>تأكد من نشر قواعد الأمان في Firebase ثم أعد تحميل الصفحة.</p>
        <button class="btn btn-primary" onclick="location.reload()">إعادة المحاولة</button>
      </section>
    `;
  }
}

// ---------- نظام التوجيه الذكي (URL Routing) ----------
function parseRoute() {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get("book"))      return { view: "book", id: sp.get("book") };
  if (sp.get("project"))   return { view: "project", id: sp.get("project") };
  if (sp.get("post"))      return { view: "post", id: sp.get("post") };
  if (sp.get("crowdfund")) return { view: "crowdfundDetail", id: sp.get("crowdfund") };
  if (sp.get("entity"))    return { view: "entity", id: sp.get("entity") };
  if (sp.get("partner"))   return { view: "partner", id: sp.get("partner") };
  if (sp.get("recover"))   return { view: "recover", id: sp.get("recover") };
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

// ---------- قوالب البطاقات المشتركة ----------
function renderBookCard(book) {
  const entity = book.externalEntityId ? state.entities.find((e) => e.id === book.externalEntityId) : null;
  const owned = state.userGrants.has(book.id);
  const isFree = Number(book.price || 0) <= 0;
  return `
    <article class="glass-card interactive" data-open-book="${esc(book.id)}">
      <div class="media-frame book-cover">
        ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
      </div>
      ${entity ? `<span class="badge badge-purple">نشر جهة: ${esc(entity.name)}</span>` : `<span class="badge badge-accent">إصدار راوي الشمال</span>`}
      <h3 class="card-title">${esc(book.title)}</h3>
      <p class="card-excerpt">${esc(book.subtitle || book.description || "")}</p>
      <div class="price-row">
        ${owned
          ? `<span class="badge badge-success">مملوك في حسابك ✓</span>`
          : isFree
            ? `<span class="price-free">مجاني</span>`
            : `<span class="price-now">${formatPrice(book.price)}</span>${book.oldPrice ? `<span class="price-old">${formatPrice(book.oldPrice)}</span>` : ""}`
        }
      </div>
      <div class="card-foot">
        <button type="button" class="btn btn-sm ${owned || isFree ? "btn-success" : "btn-primary"}" data-book-action="${esc(book.id)}">
          ${owned ? "تنزيل الكتاب" : isFree ? "تحميل مجاني" : "أضف للسلة"}
        </button>
        <span class="badge">التفاصيل ←</span>
      </div>
    </article>
  `;
}

function renderProjectCard(p) {
  const catLabel = PROJECT_CATEGORIES[p.category] || "مشروع تقني";
  const badgeCls = p.category === "managed" ? "badge-accent" : p.category === "shared" ? "badge-purple" : "badge-warning";
  return `
    <article class="glass-card interactive" data-open-project="${esc(p.id)}">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge ${badgeCls}">${esc(catLabel)}</span>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-excerpt">${esc(p.summary || p.description || "")}</p>
      <div class="card-foot">
        ${p.url ? `<a href="${esc(normalizeUrl(p.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" data-stop-prop="1">${esc(p.ctaText || "زيارة العمل")} ↗</a>` : `<span></span>`}
        <span class="badge">صفحة العمل ←</span>
      </div>
    </article>
  `;
}

function renderPostCard(post) {
  const typeLabels = { article: "مقال / منشور", facebook: "منشور فيسبوك", youtube: "فيديو يوتيوب" };
  const ownerBadge = post.ownership === "external"
    ? `<span class="badge badge-warning">مختارات (محتوى خارجي)</span>`
    : `<span class="badge badge-success">إنتاج راوي الشمال</span>`;
  return `
    <article class="glass-card interactive" data-open-post="${esc(post.id)}">
      ${(post.imageMediaId || post.imageUrl) ? `<div class="media-frame">${imgTag(post.imageMediaId, post.imageUrl, post.title)}</div>` : ""}
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <span class="badge">${typeLabels[post.type] || "منشور"}</span>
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

// ---------- 1. الصفحة الرئيسية (كشف تدريجي ونظيف) ----------
function renderHomeView() {
  const sec = state.settings.sections;
  updatePageMeta({ title: "", description: state.settings.bio });

  const featuredBooks = state.books.slice(0, 3);
  const activeAd = sec.ads && state.ads.length > 0 ? state.ads[0] : null;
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

    <!-- بوابة الاستكشاف التدريجي (ميزة داخل ميزة بدون ازدحام) -->
    <section class="bento-hub" aria-label="الأقسام السريعة">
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

    <!-- الإعلان الداخلي المميز (إن وجد) -->
    ${activeAd ? `
      <section class="ad-banner ${!(activeAd.imageMediaId || activeAd.imageUrl) ? "no-img" : ""}">
        ${(activeAd.imageMediaId || activeAd.imageUrl) ? imgTag(activeAd.imageMediaId, activeAd.imageUrl, activeAd.title, "ad-thumb") : ""}
        <div>
          <span class="badge badge-warning" style="margin-bottom:8px;">تنويه وإعلان</span>
          <h3 class="card-title" style="margin-bottom:6px;">${esc(activeAd.title)}</h3>
          <p class="section-sub" style="margin-bottom:12px;">${esc(activeAd.text)}</p>
          ${activeAd.url ? `<a href="${esc(normalizeUrl(activeAd.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">${esc(activeAd.ctaText || "التفاصيل")} ↗</a>` : ""}
        </div>
      </section>
    ` : ""}

    <!-- أحدث إصدارات المتجر -->
    ${sec.store && featuredBooks.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">أحدث الإصدارات الرقمية</h2>
            <p class="section-sub">كتب بصيغة PDF متاحة للشراء الفوري أو التحميل المجاني</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="store">عرض كل الكتب ←</button>
        </div>
        <div class="grid-3">
          ${featuredBooks.map(renderBookCard).join("")}
        </div>
      </section>
    ` : ""}

    <!-- مؤشر تقدم الأعمال والكتابة القادمة -->
    ${sec.writingProgress && state.settings.writingProgress.length > 0 ? `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">قيد الإنجاز والأعمال القادمة</h2>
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
            <h2 class="section-title">شركاء النجاح</h2>
            <p class="section-sub">دور النشر والمنصات التي نعتز بالتعاون معها</p>
          </div>
          <button type="button" class="btn btn-sm" data-nav="partners">الكل ←</button>
        </div>
        <div class="partner-strip">
          ${state.partners.slice(0, 6).map((pt) => `
            <article class="glass-card interactive partner-card" data-open-partner="${esc(pt.id)}">
              ${(pt.logoMediaId || pt.logoUrl) ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo") : `<div class="partner-logo" style="display:grid;place-items:center;font-weight:700;">★</div>`}
              <h3 class="card-title" style="font-size:0.96rem;">${esc(pt.name)}</h3>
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

// ---------- 2. صفحة المتجر الرقمي ----------
function renderStoreView() {
  updatePageMeta({ title: "المتجر الرقمي", description: "كتب وإصدارات راوي الشمال الرقمية والجهات الضيفة بصيغة PDF." });
  const filter = state.activeStoreFilter;
  const filtered = state.books.filter((b) => {
    if (filter === "mine") return !b.externalEntityId;
    if (filter === "external") return !!b.externalEntityId;
    if (filter === "free") return Number(b.price || 0) <= 0;
    return true;
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المتجر الرقمي</h1>
          <p class="section-sub">اختر أي كتاب لعرض صفحته المستقلة وبياناته الكاملة</p>
        </div>
        <div class="pill-tabs">
          <button class="pill-tab ${filter === "all" ? "active" : ""}" data-store-filter="all">الكل</button>
          <button class="pill-tab ${filter === "mine" ? "active" : ""}" data-store-filter="mine">كتبي</button>
          ${state.settings.sections.externalEntities ? `<button class="pill-tab ${filter === "external" ? "active" : ""}" data-store-filter="external">جهات خارجية</button>` : ""}
          <button class="pill-tab ${filter === "free" ? "active" : ""}" data-store-filter="free">مجاني</button>
        </div>
      </div>
      ${filtered.length > 0
        ? `<div class="grid-3">${filtered.map(renderBookCard).join("")}</div>`
        : `<div class="empty-state">لا توجد كتب في هذا التصنيف حالياً.</div>`
      }
    </section>
  `;
}

// ---------- 3. صفحة الكتاب المستقلة (مهيأة ليوتيوب و Schema.org) ----------
function renderBookDetailView(bookId) {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) {
    appRoot.innerHTML = `<section class="glass-panel empty-state"><h2>الكتاب غير موجود</h2><button class="btn btn-primary" data-nav="store">العودة للمتجر</button></section>`;
    return;
  }

  const entity = book.externalEntityId ? state.entities.find((e) => e.id === book.externalEntityId) : null;
  const owned = state.userGrants.has(book.id);
  const isFree = Number(book.price || 0) <= 0;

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
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط الكتاب للمشاركة 🔗</button>
    </div>

    <section class="glass-panel detail-layout">
      <div>
        <div class="media-frame book-cover" style="max-height:420px;">
          ${imgTag(book.coverMediaId, book.coverUrl, book.title)}
        </div>
      </div>

      <div class="detail-body">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${book.category ? `<span class="badge badge-accent">${esc(book.category)}</span>` : ""}
          <span class="badge">منتج رقمي (PDF)</span>
          ${book.pages ? `<span class="badge">${esc(book.pages)} صفحة</span>` : ""}
          ${book.language ? `<span class="badge">${esc(book.language)}</span>` : ""}
          ${book.publishDate ? `<span class="badge">الإصدار: ${esc(book.publishDate)}</span>` : ""}
        </div>

        <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.2rem);margin:0;">${esc(book.title)}</h1>
        ${book.subtitle ? `<p class="section-sub" style="font-size:1rem;">${esc(book.subtitle)}</p>` : ""}

        ${entity ? `
          <div class="entity-chip" data-open-entity="${esc(entity.id)}">
            ${(entity.logoMediaId || entity.logoUrl) ? imgTag(entity.logoMediaId, entity.logoUrl, entity.name) : ""}
            <span>نُشر بالتعاون مع: <strong>${esc(entity.name)}</strong></span>
          </div>
        ` : ""}

        <div class="price-row" style="margin:6px 0;">
          ${owned
            ? `<span class="badge badge-success" style="font-size:0.95rem;padding:7px 14px;">هذا الكتاب متاح في مكتبتك ✓</span>`
            : isFree
              ? `<span class="price-free" style="font-size:1.4rem;">مجاني (0.00$)</span>`
              : `<span class="price-now" style="font-size:1.55rem;">${formatPrice(book.price)}</span>${book.oldPrice ? `<span class="price-old" style="font-size:1rem;">${formatPrice(book.oldPrice)}</span>` : ""}`
          }
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          ${owned || isFree
            ? `<button type="button" class="btn btn-success" id="directBookDlBtn">⬇ تنزيل الكتاب الآن (PDF)</button>`
            : `
              <button type="button" class="btn btn-primary" id="buyNowBookBtn">شراء فوري عبر السلة</button>
              <button type="button" class="btn" id="addOnlyCartBtn">إضافة إلى السلة</button>
            `
          }
        </div>

        <div class="notice-box">
          <strong>تفاصيل التسليم وحفظ الحقوق:</strong>
          <ul>
            <li>تسليم إلكتروني فوري بصيغة PDF عالية الجودة بعد تأكيد الطلب مباشرة.</li>
            <li>عند الشراء يُوثّق الكتاب على بريدك في Google لتتمكن من استعادته بسهولة إذا احتجت لذلك.</li>
          </ul>
        </div>

        <div>
          <h3 style="margin:0 0 8px;">عن هذا الكتاب</h3>
          <div class="rich-text">${esc(book.description || "لا يوجد وصف إضافي.")}</div>
        </div>
      </div>
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => copyText(window.location.href, "تم نسخ رابط الكتاب"));
  document.getElementById("directBookDlBtn")?.addEventListener("click", () => initiateBookDownload(book));
  document.getElementById("addOnlyCartBtn")?.addEventListener("click", () => addToCart(book.id));
  document.getElementById("buyNowBookBtn")?.addEventListener("click", () => {
    if (!state.cart.includes(book.id)) {
      state.cart.push(book.id);
      saveCart();
    }
    openCartSheet();
  });
}

// ---------- 4. صفحة الأعمال والمواقع (3 تصنيفات واضحة) ----------
function renderProjectsView() {
  updatePageMeta({ title: "المواقع والأعمال التقنية", description: "مشاريع تحت إدارة راوي الشمال، ومشاريع مشتركة، وأعمال برمجية مطورة للعملاء." });
  const tab = state.activeProjectTab;
  const list = tab === "all" ? state.projects : state.projects.filter((p) => p.category === tab);

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المواقع والأعمال البرمجية</h1>
          <p class="section-sub">فصل واضح بين مشاريعي الخاصة والمشتركة وأعمال العملاء</p>
        </div>
        <div class="pill-tabs">
          <button class="pill-tab ${tab === "all" ? "active" : ""}" data-proj-tab="all">الكل</button>
          <button class="pill-tab ${tab === "managed" ? "active" : ""}" data-proj-tab="managed">تحت إدارتي</button>
          <button class="pill-tab ${tab === "shared" ? "active" : ""}" data-proj-tab="shared">بإشرافي / مشتركة</button>
          <button class="pill-tab ${tab === "client" ? "active" : ""}" data-proj-tab="client">أعمال لعملاء</button>
        </div>
      </div>
      ${list.length > 0
        ? `<div class="grid-2">${list.map(renderProjectCard).join("")}</div>`
        : `<div class="empty-state">لا توجد أعمال مضافة في هذا التصنيف بعد.</div>`
      }
    </section>
  `;
}

// ---------- 5. صفحة تفاصيل العمل/الموقع المستقلة ----------
function renderProjectDetailView(projectId) {
  const p = state.projects.find((x) => x.id === projectId);
  if (!p) {
    appRoot.innerHTML = `<section class="glass-panel empty-state"><h2>العمل غير موجود</h2><button class="btn btn-primary" data-nav="projects">العودة للأعمال</button></section>`;
    return;
  }
  updatePageMeta({ title: p.title, description: p.summary || p.description?.slice(0, 150) });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="projects">→ العودة للأعمال</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ الرابط 🔗</button>
    </div>
    <section class="glass-panel detail-body">
      ${(p.imageMediaId || p.imageUrl) ? `<div class="media-frame" style="max-height:420px;">${imgTag(p.imageMediaId, p.imageUrl, p.title)}</div>` : ""}
      <span class="badge badge-accent">${esc(PROJECT_CATEGORIES[p.category] || "عمل تقني")}</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.2rem);margin:0;">${esc(p.title)}</h1>
      ${p.summary ? `<p class="section-sub" style="font-size:1rem;">${esc(p.summary)}</p>` : ""}
      ${p.tags ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">${String(p.tags).split(",").map((t) => `<span class="badge">${esc(t.trim())}</span>`).join("")}</div>` : ""}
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
  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => copyText(window.location.href, "تم نسخ رابط العمل"));
}

// ---------- 6. صفحة المنشورات والتضمين (مقالات + فيسبوك + يوتيوب) ----------
function renderPostsView() {
  updatePageMeta({ title: "المنشورات والمشاركات", description: "مقالات ومنشورات راوي الشمال وتضمينات فيسبوك ويوتيوب." });
  const tab = state.activePostTab;
  const list = state.posts.filter((p) => {
    if (tab === "mine") return p.ownership !== "external";
    if (tab === "external") return p.ownership === "external";
    if (tab === "youtube" || tab === "facebook" || tab === "article") return p.type === tab;
    return true;
  });

  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">المنشورات والمشاركات</h1>
          <p class="section-sub">مقالات الموقع، منشورات فيسبوك المضمنة، ومختارات يوتيوب مع فصل واضح للملكية</p>
        </div>
        <div class="pill-tabs">
          <button class="pill-tab ${tab === "all" ? "active" : ""}" data-post-tab="all">الكل</button>
          <button class="pill-tab ${tab === "mine" ? "active" : ""}" data-post-tab="mine">إنتاجي</button>
          <button class="pill-tab ${tab === "external" ? "active" : ""}" data-post-tab="external">مختارات خارجية</button>
          <button class="pill-tab ${tab === "youtube" ? "active" : ""}" data-post-tab="youtube">يوتيوب</button>
          <button class="pill-tab ${tab === "facebook" ? "active" : ""}" data-post-tab="facebook">فيسبوك</button>
        </div>
      </div>
      ${list.length > 0
        ? `<div class="grid-2">${list.map(renderPostCard).join("")}</div>`
        : `<div class="empty-state">لا توجد منشورات في هذا التبويب حالياً.</div>`
      }
    </section>
  `;
}

// ---------- 7. صفحة المنشور المستقلة ----------
function renderPostDetailView(postId) {
  const post = state.posts.find((x) => x.id === postId);
  if (!post) {
    appRoot.innerHTML = `<section class="glass-panel empty-state"><h2>المنشور غير موجود</h2><button class="btn btn-primary" data-nav="posts">العودة للمنشورات</button></section>`;
    return;
  }
  updatePageMeta({ title: post.title, description: post.excerpt || post.content?.slice(0, 150), type: "article" });
  const partner = post.partnerId ? state.partners.find((pt) => pt.id === post.partnerId) : null;

  let embedHtml = "";
  if (post.type === "youtube" && post.embedUrl) {
    const ytId = extractYouTubeId(post.embedUrl);
    if (ytId) {
      embedHtml = `
        <div class="embed-frame youtube-box">
          <iframe src="https://www.youtube.com/embed/${esc(ytId)}" title="${esc(post.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>
      `;
    }
  } else if (post.type === "facebook" && post.embedUrl) {
    const encoded = encodeURIComponent(post.embedUrl.trim());
    embedHtml = `
      <div class="embed-frame fb-box">
        <iframe src="https://www.facebook.com/plugins/post.php?href=${encoded}&show_text=true&width=500" width="100%" height="560" style="border:none;overflow:hidden" scrolling="yes" frameborder="0" allowfullscreen="true"></iframe>
      </div>
      <a href="${esc(post.embedUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">فتح المنشور الأصلي على فيسبوك ↗</a>
    `;
  }

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="posts">→ العودة للمنشورات</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط المنشور 🔗</button>
    </div>
    <article class="glass-panel detail-body">
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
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
  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => copyText(window.location.href, "تم نسخ رابط المنشور"));
}

// ---------- 8. صفحة الدعم والرعاية المستقلة (متوافقة مع سياسات PayPal) ----------
function renderSupportView(targetProject = null) {
  const isProject = !!targetProject;
  const pageTitle = isProject ? `رعاية مشروع: ${targetProject.title}` : state.settings.supportTitle;
  updatePageMeta({ title: pageTitle, description: isProject ? targetProject.summary : state.settings.supportNote });

  appRoot.innerHTML = `
    <div class="back-bar">
      <button type="button" class="btn btn-sm" data-nav="${isProject ? "crowdfund" : "home"}">→ رجوع</button>
      <button type="button" class="btn btn-sm" id="shareCurrentUrlBtn">نسخ رابط صفحة الدعم 🔗</button>
    </div>

    <section class="glass-panel detail-body">
      <span class="badge badge-accent">مساهمة تقديرية لمرة واحدة • دفع آمن عبر PayPal والبطاقات البنكية</span>
      <h1 class="hero-title-ar" style="font-size:clamp(1.6rem,4vw,2.3rem);margin:0;">${esc(pageTitle)}</h1>
      <p class="hero-bio" style="margin:0;">${esc(isProject ? (targetProject.description || targetProject.summary) : state.settings.supportNote)}</p>

      ${isProject ? (() => {
        const goal = Math.max(1, Number(targetProject.goalAmount || 100));
        const raised = Number(targetProject.raisedAmount || 0);
        const pct = Math.min(100, Math.round((raised / goal) * 100));
        return `
          <div class="writing-item">
            <div class="writing-top">
              <span>إجمالي الرعاية حتى الآن: <strong>$${raised.toFixed(2)}</strong> من هدف <strong>$${goal.toFixed(2)}</strong></span>
              <span class="badge badge-success">${pct}%</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <span class="section-sub">عدد المساهمين: ${Number(targetProject.supportersCount || 0)}</span>
          </div>
        `;
      })() : ""}

      <div class="field-group">
        <label class="field-label">1. اختر مبلغ الإكرامية / الرعاية (بالدولار الأمريكي USD)</label>
        <div class="support-tiers" id="supportTiers">
          <button type="button" class="tier-btn" data-tier="3">$3</button>
          <button type="button" class="tier-btn active" data-tier="10">$10</button>
          <button type="button" class="tier-btn" data-tier="25">$25</button>
          <button type="button" class="tier-btn" data-tier="50">$50</button>
        </div>
        <input type="number" id="customSupportAmount" class="glass-input" min="1" step="0.5" value="10" placeholder="أو اكتب أي مبلغ يناسبك بالدولار..." />
      </div>

      <div class="field-group">
        <label class="field-label">2. كيف تفضل ظهور اسمك؟ (اختياري تماماً)</label>
        <select id="donorDisplayMode" class="glass-select">
          <option value="anonymous">فاعل خير (دعم صامت بدون ذكر اسم)</option>
          <option value="real">باسمي الحقيقي</option>
          <option value="alias">باسم مستعار / لقب</option>
        </select>
        <input type="text" id="donorNameInput" class="glass-input hidden" placeholder="اكتب اسمك أو لقبك هنا..." maxlength="60" />
      </div>

      <div class="field-group">
        <label class="field-label">3. رسالة قصيرة لراوي الشمال (اختياري — قد تُعرض في جدار الشكر بعد المراجعة)</label>
        <textarea id="donorMessageInput" class="glass-textarea" placeholder="اكتب كلمة تشجيعية أو ملاحظة..." maxlength="300"></textarea>
      </div>

      <div class="notice-box">
        <strong>تنبيهات وتأكيدات مهمة قبل الدفع:</strong>
        <ul>
          <li>هذه العملية هي <strong>إكرامية رعاية طوعية لمرة واحدة فقط</strong> وليست اشتراكاً شهرياً ولن يتم خصم أي مبلغ مستقبلاً.</li>
          <li>المساهمة مخصصة لدعم المحتوى الأدبي والتقني ولا يترتب عليها شحن منتج مادي.</li>
          <li>يمكنك الدفع بحساب PayPal أو مباشرة ببطاقتك البنكية (Visa / Mastercard) بأمان وتشفير كامل من بوابة PayPal.</li>
          <li>المبلغ الذي تدفعه يبقى سرياً تماماً ولن يظهر للعامة على الموقع أبداً.</li>
        </ul>
      </div>

      <div class="paypal-wrap">
        <div id="paypalSupportContainer"></div>
      </div>
    </section>
  `;

  document.getElementById("shareCurrentUrlBtn")?.addEventListener("click", () => copyText(window.location.href, "تم نسخ رابط صفحة الدعم"));

  const amountInput = document.getElementById("customSupportAmount");
  const modeSelect = document.getElementById("donorDisplayMode");
  const nameInput = document.getElementById("donorNameInput");
  const msgInput = document.getElementById("donorMessageInput");

  document.querySelectorAll("#supportTiers .tier-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#supportTiers .tier-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      amountInput.value = btn.getAttribute("data-tier");
    });
  });

  amountInput.addEventListener("input", () => {
    document.querySelectorAll("#supportTiers .tier-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tier") === amountInput.value);
    });
  });

  modeSelect.addEventListener("change", () => {
    nameInput.classList.toggle("hidden", modeSelect.value === "anonymous");
  });

  mountPayPalSupportButtons({
    containerId: "#paypalSupportContainer",
    getAmount: () => {
      const v = Number(amountInput.value);
      return Number.isFinite(v) && v >= 1 ? v.toFixed(2) : null;
    },
    getMeta: () => {
      const mode = modeSelect.value;
      const enteredName = nameInput.value.trim();
      const donorName = mode === "anonymous" || !enteredName ? "فاعل خير" : enteredName;
      return {
        donorName,
        displayMode: mode,
        message: msgInput.value.trim(),
        targetType: isProject ? "crowdfund" : "general",
        targetId: isProject ? targetProject.id : null,
        targetTitle: isProject ? targetProject.title : "دعم راوي الشمال"
      };
    }
  });
}

function mountPayPalSupportButtons({ containerId, getAmount, getMeta }) {
  const host = document.querySelector(containerId);
  if (!host) return;
  if (!window.paypal) {
    host.innerHTML = `<p style="text-align:center;color:#475569;margin:8px 0;">جاري تحميل بوابة PayPal الآمنة... إذا تأخر التحميل أعد تحديث الصفحة.</p>`;
    return;
  }
  host.innerHTML = "";
  window.paypal.Buttons({
    style: { layout: "vertical", shape: "pill", label: "pay", height: 46 },
    createOrder: (data, actions) => {
      const amount = getAmount();
      if (!amount) {
        showToast("يرجى إدخال مبلغ صحيح (1 دولار على الأقل)", "error");
        return actions.reject();
      }
      const meta = getMeta();
      return actions.order.create({
        intent: "CAPTURE",
        application_context: { shipping_preference: "NO_SHIPPING", brand_name: "RAWI AL-SHAMAL" },
        purchase_units: [{
          description: `Content Sponsorship / Author Tip - ${meta.targetTitle}`.slice(0, 120),
          amount: { currency_code: "USD", value: amount }
        }]
      });
    },
    onApprove: async (data, actions) => {
      try {
        const details = await actions.order.capture();
        const meta = getMeta();
        const paid = Number(getAmount());
        await addDoc(collection(db, "supports"), {
          donorName: meta.donorName,
          displayMode: meta.displayMode,
          message: meta.message,
          amount: paid,
          targetType: meta.targetType,
          targetId: meta.targetId,
          targetTitle: meta.targetTitle,
          paypalOrderId: details.id || data.orderID,
          approved: false,
          createdAt: serverTimestamp()
        });
        if (meta.targetType === "crowdfund" && meta.targetId) {
          await updateDoc(doc(db, "crowdfund_projects", meta.targetId), {
            raisedAmount: increment(paid),
            supportersCount: increment(1)
          });
          await fetchAllData();
        }
        showToast("شكراً جزيلاً على دعمك الكريم! وصلت مساهمتك بنجاح ♥", "success");
        navigateTo({ page: "home" });
      } catch (err) {
        console.error(err);
        showToast("تم الدفع لكن حدث خطأ أثناء تسجيل الرسالة، شكراً لدعمك!", "error");
      }
    },
    onError: (err) => {
      console.error("PayPal Support Error:", err);
      showToast("حدث خطأ في بوابة الدفع، حاول مرة أخرى", "error");
    }
  }).render(containerId);
}

// ---------- 9. المشاريع التي تحتاج رعاية ----------
function renderCrowdfundListView() {
  updatePageMeta({ title: "مشاريع تحتاج رعاية", description: "مبادرات وأفكار مشاريع قادمة يمكنك المساهمة في إنجازها." });
  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">مشاريع ومبادرات تحتاج رعاية</h1>
          <p class="section-sub">أفكار أدبية وتقنية قيد التحضير يمكنك المساهمة في إطلاقها</p>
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
                  <span class="btn btn-sm btn-support">رعاية المشروع ←</span>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state">لا توجد مشاريع مطروحة للرعاية حالياً.</div>`}
    </section>
  `;
}

// ---------- 10. الجهات الخارجية وشركاء النجاح ----------
function renderEntitiesListView() {
  updatePageMeta({ title: "نشر الجهات الخارجية", description: "دور النشر والمؤلفون الضيوف الذين ينشرون أعمالهم عبر منصة راوي الشمال." });
  appRoot.innerHTML = `
    <section class="glass-panel">
      <div class="section-head">
        <div>
          <h1 class="section-title">الجهات الخارجية والمؤلفون الضيوف</h1>
          <p class="section-sub">اختر أي جهة لعرض ملفها ومنتجاتها الرقمية</p>
        </div>
      </div>
      ${state.entities.length > 0 ? `
        <div class="grid-3">
          ${state.entities.map((e) => {
            const count = state.books.filter((b) => b.externalEntityId === e.id).length;
            return `
              <article class="glass-card interactive partner-card" data-open-entity="${esc(e.id)}">
                ${(e.logoMediaId || e.logoUrl) ? imgTag(e.logoMediaId, e.logoUrl, e.name, "partner-logo") : `<div class="partner-logo" style="display:grid;place-items:center;">📚</div>`}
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
    appRoot.innerHTML = `<section class="glass-panel empty-state"><h2>الجهة غير موجودة</h2><button class="btn btn-primary" data-nav="entities">العودة</button></section>`;
    return;
  }
  const books = state.books.filter((b) => b.externalEntityId === e.id);
  updatePageMeta({ title: e.name, description: e.bio || "" });
  appRoot.innerHTML = `
    <div class="back-bar"><button type="button" class="btn btn-sm" data-nav="entities">→ جميع الجهات</button></div>
    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(e.logoMediaId || e.logoUrl) ? imgTag(e.logoMediaId, e.logoUrl, e.name, "partner-logo") : ""}
      <h1 class="hero-title-ar" style="font-size:1.9rem;margin:0;">${esc(e.name)}</h1>
      ${e.type ? `<span class="badge badge-purple">${esc(e.type)}</span>` : ""}
      <p class="hero-bio" style="margin:0;">${esc(e.bio || "")}</p>
      ${e.url ? `<a href="${esc(normalizeUrl(e.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">الموقع الرسمي للجهة ↗</a>` : ""}
    </section>
    <section class="glass-panel">
      <h2 class="section-title" style="margin-bottom:14px;">إصدارات ${esc(e.name)}</h2>
      ${books.length > 0 ? `<div class="grid-3">${books.map(renderBookCard).join("")}</div>` : `<div class="empty-state">لا توجد إصدارات مرتبطة بعد.</div>`}
    </section>
  `;
}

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
              ${(pt.logoMediaId || pt.logoUrl) ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo") : `<div class="partner-logo" style="display:grid;place-items:center;">★</div>`}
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
    appRoot.innerHTML = `<section class="glass-panel empty-state"><h2>الشريك غير موجود</h2><button class="btn btn-primary" data-nav="partners">العودة</button></section>`;
    return;
  }
  const posts = state.posts.filter((p) => p.partnerId === pt.id);
  updatePageMeta({ title: pt.name, description: pt.description || "" });
  appRoot.innerHTML = `
    <div class="back-bar"><button type="button" class="btn btn-sm" data-nav="partners">→ جميع شركاء النجاح</button></div>
    <section class="glass-panel detail-body" style="align-items:center;text-align:center;">
      ${(pt.logoMediaId || pt.logoUrl) ? imgTag(pt.logoMediaId, pt.logoUrl, pt.name, "partner-logo") : ""}
      <h1 class="hero-title-ar" style="font-size:1.9rem;margin:0;">${esc(pt.name)}</h1>
      ${pt.role ? `<span class="badge badge-accent">${esc(pt.role)}</span>` : ""}
      <p class="hero-bio" style="margin:0;">${esc(pt.description || "")}</p>
      ${pt.url ? `<a href="${esc(normalizeUrl(pt.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">زيارة موقع الشريك ↗</a>` : ""}
    </section>
    ${posts.length > 0 ? `
      <section class="glass-panel">
        <h2 class="section-title" style="margin-bottom:14px;">منشورات عن ${esc(pt.name)}</h2>
        <div class="grid-2">${posts.map(renderPostCard).join("")}</div>
      </section>
    ` : ""}
  `;
}

// ---------- 11. صفحة حسابي واستعادة المشتريات + رابط التعويض السريع ----------
function renderAccountView() {
  updatePageMeta({ title: "مشترياتي واستعادة التحميل", description: "استعرض كتبك المملوكة أو استخدم رمز التعويض السريع." });
  const ownedBooks = state.books.filter((b) => state.userGrants.has(b.id));

  appRoot.innerHTML = `
    <section class="glass-panel detail-body">
      <div class="section-head" style="margin:0;">
        <div>
          <h1 class="section-title">حسابي ومشترياتي</h1>
          <p class="section-sub">توثيق عبر Google لحفظ كتبك واستعادة التحميل في أي وقت</p>
        </div>
        ${state.user
          ? `<button type="button" class="btn btn-sm" id="accLogoutBtn">تسجيل الخروج</button>`
          : `<button type="button" class="btn btn-primary" id="accLoginBtn">تسجيل الدخول عبر Google</button>`
        }
      </div>

      ${state.user ? `
        <div class="notice-box">
          مسجل الدخول باسم: <strong>${esc(state.user.displayName || "")}</strong> — البريد الموثق: <strong>${esc(state.user.email)}</strong>
        </div>
        <div>
          <h3 style="margin:0 0 10px;">كتبي المملوكة (${ownedBooks.length})</h3>
          ${ownedBooks.length > 0
            ? `<div class="grid-3">${ownedBooks.map(renderBookCard).join("")}</div>`
            : `<p class="section-sub">لا توجد كتب مدفوعة مرتبطة بهذا الحساب بعد.</p>`
          }
        </div>
        ${state.userOrders.length > 0 ? `
          <div>
            <h3 style="margin:0 0 10px;">سجل إيصالات الشراء</h3>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${state.userOrders.map((o) => `
                <div class="cart-item">
                  <div>
                    <strong>إيصال: ${esc(o.receiptCode || o.id.slice(0, 8))}</strong>
                    <div class="section-sub">${(o.items || []).map((i) => esc(i.title)).join("، ")} • ${formatDate(o.createdAt)}</div>
                  </div>
                  <span class="badge badge-success">$${Number(o.total || 0).toFixed(2)}</span>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      ` : `
        <div class="empty-state">
          <p>سجل الدخول بحساب Google الذي اشتريت به لتظهر جميع كتبك المملوكة فوراً.</p>
        </div>
      `}
    </section>

    <section class="glass-panel detail-body">
      <h2 class="section-title">استخدام رمز التعويض السريع</h2>
      <p class="section-sub">إذا أرسلت لك الإدارة رمز تعويض خاص بعد التحقق من طلبك، أدخله هنا لتنزيل كتابك فوراً.</p>
      <div class="coupon-row">
        <input type="text" id="recoveryCodeInput" class="glass-input" placeholder="أدخل رمز التعويض..." />
        <button type="button" class="btn btn-primary" id="useRecoveryCodeBtn">تحقق وتنزيل</button>
      </div>
    </section>
  `;

  document.getElementById("accLoginBtn")?.addEventListener("click", signInGoogle);
  document.getElementById("accLogoutBtn")?.addEventListener("click", signOutGoogle);
  document.getElementById("useRecoveryCodeBtn")?.addEventListener("click", () => {
    const code = document.getElementById("recoveryCodeInput").value.trim();
    if (!code) return showToast("يرجى إدخال الرمز أولاً", "error");
    navigateTo({ recover: code });
  });
}

async function renderRecoverTokenView(tokenId) {
  updatePageMeta({ title: "رابط التعويض السريع" });
  appRoot.innerHTML = `<section class="glass-panel empty-state"><div class="glass-spinner" style="margin:0 auto 12px;"></div><p>جاري التحقق من صلاحية رابط التعويض...</p></section>`;

  try {
    const ref = doc(db, "recovery_tokens", tokenId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("not-found");
    const t = snap.data();

    appRoot.innerHTML = `
      <section class="glass-panel detail-body" style="text-align:center;align-items:center;">
        <span class="badge badge-success">رابط تعويض موثق وصالح ✓</span>
        <h1 class="section-title">${esc(t.bookTitle || "تحميل الكتاب")}</h1>
        ${t.recipientName ? `<p class="section-sub">مخصص للعميل: <strong>${esc(t.recipientName)}</strong></p>` : ""}
        <p class="section-sub">المحاولات المتبقية: ${Math.max(0, Number(t.maxDownloads || 3) - Number(t.downloadsCount || 0))}</p>
        <button type="button" class="btn btn-success" id="executeRecoveryDlBtn">⬇ بدء التحميل الآن (PDF)</button>
      </section>
    `;

    document.getElementById("executeRecoveryDlBtn")?.addEventListener("click", async () => {
      try {
        await updateDoc(ref, { downloadsCount: increment(1), lastUsedAt: serverTimestamp() });
        await runTacticalDownload({ title: t.bookTitle || "الكتاب", rawUrl: t.driveUrl, fileName: `${t.bookTitle || "book"}.pdf` });
      } catch {
        showToast("انتهت صلاحية هذا الرابط أو تم استنفاد محاولات التحميل", "error");
      }
    });
  } catch {
    appRoot.innerHTML = `
      <section class="glass-panel empty-state">
        <h2>رابط التعويض غير صالح أو منتهي الصلاحية</h2>
        <p>تواصل مع إدارة راوي الشمال ببريدك الإلكتروني الموثق لتوليد رابط جديد.</p>
        <button type="button" class="btn btn-primary" data-nav="home">العودة للرئيسية</button>
      </section>
    `;
  }
}

// ---------- 12. صفحة الشروط والمنتجات الرقمية ----------
function renderLegalView() {
  updatePageMeta({ title: "الشروط والمنتجات الرقمية" });
  appRoot.innerHTML = `
    <div class="back-bar"><button type="button" class="btn btn-sm" data-nav="home">→ الرئيسية</button></div>
    <section class="glass-panel detail-body">
      <h1 class="section-title">شروط الاستخدام وسياسة المنتجات الرقمية</h1>
      <div class="rich-text">${esc(state.settings.legalText || DEFAULT_SETTINGS.legalText)}</div>
    </section>
  `;
}

// ---------- درج سلة المشتريات + تسجيل Google + نموذج البيانات الحقيقية + PayPal ----------
const cartBackdrop = document.getElementById("cartSheetBackdrop");
const cartBody = document.getElementById("cartSheetBody");

function openCartSheet() {
  cartBackdrop.classList.remove("hidden");
  renderCartSheet();
}

function renderCartSheet() {
  const { items, subtotal, discount, total } = getCartTotals();
  if (items.length === 0) {
    cartBody.innerHTML = `
      <div class="empty-state">
        <p>سلة المشتريات فارغة حالياً.</p>
        <button type="button" class="btn btn-primary" id="cartGoStoreBtn">تصفح المتجر الرقمي</button>
      </div>
    `;
    document.getElementById("cartGoStoreBtn")?.addEventListener("click", () => {
      cartBackdrop.classList.add("hidden");
      navigateTo({ page: "store" });
    });
    return;
  }

  cartBody.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${items.map((b) => `
        <div class="cart-item">
          <div>
            <strong>${esc(b.title)}</strong>
            <div class="section-sub">${formatPrice(b.price)}</div>
          </div>
          <button type="button" class="btn btn-sm" data-remove-cart="${esc(b.id)}">حذف</button>
        </div>
      `).join("")}
    </div>

    <!-- كود الخصم -->
    <div class="field-group">
      <label class="field-label">لديك كود خصم؟</label>
      <div class="coupon-row">
        <input type="text" id="couponInput" class="glass-input" placeholder="أدخل كود الخصم..." value="${esc(state.appliedCoupon?.code || "")}" />
        <button type="button" class="btn btn-sm btn-primary" id="applyCouponBtn">تطبيق</button>
      </div>
      ${state.appliedCoupon ? `<span class="badge badge-success">تم تطبيق الكود (${esc(state.appliedCoupon.code)}) — خصم $${discount.toFixed(2)}</span>` : ""}
    </div>

    <!-- الملخص المالي -->
    <div class="cart-item" style="background:var(--glass-hover);">
      <span>الإجمالي النهائي المستحق</span>
      <strong style="font-size:1.2rem;color:var(--accent);">$${total.toFixed(2)}</strong>
    </div>

    ${!state.user ? `
      <div class="notice-box">
        <strong>خطوة إلزامية لحفظ حقك:</strong>
        <p style="margin:6px 0 0;">يجب تسجيل الدخول بحساب Google أولاً لربط الكتاب ببريدك الإلكتروني الموثق وضمان حقك في الاستعادة والتعويض مستقبلاً.</p>
      </div>
      <button type="button" class="btn btn-primary btn-full" id="cartGoogleSignInBtn">تسجيل الدخول عبر Google للمتابعة</button>
    ` : `
      <div class="notice-box">
        <strong>توثيق بيانات المشتري (لمصلحتك):</strong>
        <p style="margin:6px 0 0;">البريد الموثق: <strong>${esc(state.user.email)}</strong>. نطلب اسمك الحقيقي أدناه حتى نتمكن من التحقق من طلبك وتعويضك فوراً إذا واجهتك أي مشكلة في استلام المنتج.</p>
      </div>
      <div class="field-group">
        <label class="field-label">الاسم الحقيقي الكامل (إلزامي)</label>
        <input type="text" id="buyerRealName" class="glass-input" value="${esc(state.user.displayName || "")}" placeholder="اكتب اسمك الحقيقي..." required />
      </div>
      <div class="field-group">
        <label class="field-label">رقم تواصل أو واتساب (اختياري للدعم السريع)</label>
        <input type="tel" id="buyerPhone" class="glass-input" placeholder="مثال: +9665..." />
      </div>

      ${total <= 0 ? `
        <button type="button" class="btn btn-success btn-full" id="completeFreeCouponOrderBtn">إتمام الطلب مجاناً بالكوبون وتنزيل الكتب</button>
      ` : `
        <div class="paypal-wrap">
          <div id="paypalCartContainer"></div>
        </div>
      `}
    `}
  `;

  cartBody.querySelectorAll("[data-remove-cart]").forEach((btn) => {
    btn.addEventListener("click", () => removeFromCart(btn.getAttribute("data-remove-cart")));
  });

  document.getElementById("cartGoogleSignInBtn")?.addEventListener("click", async () => {
    await signInGoogle();
    renderCartSheet();
  });

  document.getElementById("applyCouponBtn")?.addEventListener("click", async () => {
    const code = document.getElementById("couponInput").value.trim().toUpperCase();
    if (!code) {
      state.appliedCoupon = null;
      renderCartSheet();
      return;
    }
    try {
      const snap = await getDoc(doc(db, "coupons", code));
      if (!snap.exists()) return showToast("كود الخصم غير صحيح", "error");
      const c = snap.data();
      if (!c.active) return showToast("هذا الكود غير مفعل حالياً", "error");
      if (c.maxUses && Number(c.usedCount || 0) >= Number(c.maxUses)) return showToast("تم استنفاد حد استخدام هذا الكود", "error");
      if (c.expiresAtMs && Date.now() > Number(c.expiresAtMs)) return showToast("انتهت صلاحية هذا الكود", "error");
      state.appliedCoupon = { code, ...c };
      showToast("تم تطبيق كود الخصم بنجاح!", "success");
      renderCartSheet();
    } catch {
      showToast("تعذر التحقق من الكود", "error");
    }
  });

  async function finalizeOrder(paypalOrderId = "COUPON_FREE") {
    const customerName = document.getElementById("buyerRealName")?.value.trim() || "";
    const customerPhone = document.getElementById("buyerPhone")?.value.trim() || "";
    if (customerName.length < 3) {
      showToast("يرجى كتابة اسمك الحقيقي الكامل لحفظ حقك", "error");
      return false;
    }

    const receiptCode = `RAWI-${Math.floor(100000 + Math.random() * 900000)}`;
    const orderDoc = await addDoc(collection(db, "orders"), {
      uid: state.user.uid,
      email: state.user.email,
      customerName,
      customerPhone,
      items: items.map((b) => ({ bookId: b.id, title: b.title, price: Number(b.price || 0) })),
      subtotal,
      discount,
      couponCode: state.appliedCoupon?.code || null,
      total,
      paypalOrderId,
      receiptCode,
      downloadsCount: 0,
      maxDownloads: 5,
      createdAt: serverTimestamp(),
      expiresAtMs: Date.now() + 48 * 60 * 60 * 1000
    });

    await Promise.all(
      items.map((b) =>
        setDoc(doc(db, "user_grants", `${state.user.uid}__${b.id}`), {
          uid: state.user.uid,
          email: state.user.email,
          bookId: b.id,
          bookTitle: b.title,
          orderId: orderDoc.id,
          createdAt: serverTimestamp()
        })
      )
    );

    if (state.appliedCoupon?.code) {
      updateDoc(doc(db, "coupons", state.appliedCoupon.code), { usedCount: increment(1) }).catch(() => {});
    }

    items.forEach((b) => state.userGrants.add(b.id));
    const boughtFirst = items[0];
    state.cart = [];
    state.appliedCoupon = null;
    saveCart();
    await loadUserPurchases(state.user);

    cartBackdrop.classList.add("hidden");
    showToast(`تم الشراء بنجاح! رقم إيصالك: ${receiptCode}`, "success");
    navigateTo({ page: "account" });
    if (boughtFirst) initiateBookDownload(boughtFirst);
    return true;
  }

  document.getElementById("completeFreeCouponOrderBtn")?.addEventListener("click", () => finalizeOrder("COUPON_100"));

  if (state.user && total > 0) {
    const host = document.getElementById("paypalCartContainer");
    if (!window.paypal) {
      host.innerHTML = `<p style="text-align:center;color:#475569;">جاري تحميل بوابة PayPal...</p>`;
      return;
    }
    window.paypal.Buttons({
      style: { layout: "vertical", shape: "pill", label: "checkout", height: 46 },
      createOrder: (data, actions) => {
        const customerName = document.getElementById("buyerRealName")?.value.trim() || "";
        if (customerName.length < 3) {
          showToast("اكتب اسمك الحقيقي الكامل قبل الضغط على زر الدفع", "error");
          return actions.reject();
        }
        return actions.order.create({
          intent: "CAPTURE",
          application_context: { shipping_preference: "NO_SHIPPING", brand_name: "RAWI AL-SHAMAL" },
          purchase_units: [{
            description: `Digital E-Books: ${items.map((i) => i.title).join(", ")}`.slice(0, 120),
            amount: { currency_code: "USD", value: total.toFixed(2) }
          }]
        });
      },
      onApprove: async (data, actions) => {
        try {
          const details = await actions.order.capture();
          await finalizeOrder(details.id || data.orderID);
        } catch (err) {
          console.error(err);
          showToast("حدث خطأ أثناء توثيق الطلب، تواصل مع الإدارة برقم المعاملة", "error");
        }
      },
      onError: () => showToast("تعذر إتمام الدفع عبر PayPal، حاول مرة أخرى", "error")
    }).render("#paypalCartContainer");
  }
}

// ---------- درج القائمة السريعة والاستكشاف ----------
const menuBackdrop = document.getElementById("menuSheetBackdrop");
const menuBody = document.getElementById("menuSheetBody");

function openMenuSheet() {
  menuBackdrop.classList.remove("hidden");
  const sec = state.settings.sections;
  menuBody.innerHTML = `
    <div class="cart-item">
      <div>
        <strong>${state.user ? esc(state.user.displayName || state.user.email) : "زائر"}</strong>
        <div class="section-sub">${state.user ? esc(state.user.email) : "سجل الدخول لحفظ مشترياتك"}</div>
      </div>
      ${state.user
        ? `<button type="button" class="btn btn-sm" id="menuLogoutBtn">خروج</button>`
        : `<button type="button" class="btn btn-sm btn-primary" id="menuLoginBtn">دخول Google</button>`
      }
    </div>

    <div class="menu-list">
      <button type="button" class="menu-row" id="toggleThemeMenuBtn">
        <span>المظهر الزجاجي</span>
        <span class="badge">${state.theme === "dark" ? "الوضع الليلي 🌙" : "الوضع النهاري ☀️"}</span>
      </button>
      <button type="button" class="menu-row" data-menu-nav="account"><span>مشترياتي واستعادة التحميل</span><span>←</span></button>
      ${sec.support ? `<button type="button" class="menu-row" data-menu-nav="support"><span>♥ دعم راوي الشمال</span><span>←</span></button>` : ""}
      ${sec.crowdfund ? `<button type="button" class="menu-row" data-menu-nav="crowdfund"><span>مشاريع تحتاج رعاية</span><span>←</span></button>` : ""}
      ${sec.externalEntities ? `<button type="button" class="menu-row" data-menu-nav="entities"><span>الجهات الخارجية والمؤلفون الضيوف</span><span>←</span></button>` : ""}
      ${sec.partners ? `<button type="button" class="menu-row" data-menu-nav="partners"><span>شركاء النجاح</span><span>←</span></button>` : ""}
      <button type="button" class="menu-row" data-menu-nav="legal"><span>الشروط وسياسة المنتجات الرقمية</span><span>←</span></button>
    </div>
  `;

  document.getElementById("toggleThemeMenuBtn")?.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
    openMenuSheet();
  });
  document.getElementById("menuLoginBtn")?.addEventListener("click", async () => {
    await signInGoogle();
    openMenuSheet();
  });
  document.getElementById("menuLogoutBtn")?.addEventListener("click", async () => {
    await signOutGoogle();
    menuBackdrop.classList.add("hidden");
  });
  menuBody.querySelectorAll("[data-menu-nav]").forEach((b) => {
    b.addEventListener("click", () => {
      menuBackdrop.classList.add("hidden");
      navigateTo({ page: b.getAttribute("data-menu-nav") });
    });
  });
}

// ---------- تصيير المسار الحالي وربط الأحداث ----------
async function renderCurrentRoute() {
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
    case "account":         renderAccountView(); break;
    case "recover":         await renderRecoverTokenView(route.id); break;
    case "legal":           renderLegalView(); break;
    default:                renderHomeView(); break;
  }

  hydrateMedia(appRoot);
}

// تفويض الأحداث العام داخل المحتوى
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-stop-prop='1']")) return;

  const bookAction = e.target.closest("[data-book-action]");
  if (bookAction) {
    e.stopPropagation();
    addToCart(bookAction.getAttribute("data-book-action"));
    return;
  }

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
    renderStoreView();
    hydrateMedia(appRoot);
    return;
  }

  const projTab = e.target.closest("[data-proj-tab]");
  if (projTab) {
    state.activeProjectTab = projTab.getAttribute("data-proj-tab");
    renderProjectsView();
    hydrateMedia(appRoot);
    return;
  }

  const postTab = e.target.closest("[data-post-tab]");
  if (postTab) {
    state.activePostTab = postTab.getAttribute("data-post-tab");
    renderPostsView();
    hydrateMedia(appRoot);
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
document.getElementById("openCartBtn")?.addEventListener("click", openCartSheet);
document.getElementById("openMenuBtn")?.addEventListener("click", openMenuSheet);
document.getElementById("closeDownloadModal")?.addEventListener("click", () => dlBackdrop.classList.add("hidden"));

[menuBackdrop, cartBackdrop, dlBackdrop].forEach((bd) => {
  bd?.addEventListener("click", (e) => {
    if (e.target === bd) bd.classList.add("hidden");
  });
});

window.addEventListener("popstate", renderCurrentRoute);

// ---------- تشغيل التطبيق ----------
applyTheme(state.theme);
updateCartBadge();

onAuthStateChanged(auth, async (user) => {
  state.user = user || null;
  await loadUserPurchases(state.user);
  if (state.ready) renderCurrentRoute();
});

fetchAllData().then(() => {
  renderCurrentRoute();
});
