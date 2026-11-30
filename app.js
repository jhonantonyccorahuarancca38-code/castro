import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getDatabase,
  ref,
  set,
  remove,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

document.addEventListener("DOMContentLoaded", () => {
  const OWNER_PASS = "castro2026";
  const STORAGE_PRODUCTS_KEY = "vac_productos_v1";
  const STORAGE_FIREBASE_KEY = "vac_firebase_config_v1";
  const STORAGE_AUTH_KEY = "vac_owner_auth_v1";

  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: "",
    authDomain: "castro-9c029.firebaseapp.com",
    projectId: "castro-9c029",
    storageBucket: "castro-9c029.firebasestorage.app",
    messagingSenderId: "",
    appId: "",
    databaseURL: "",
    mode: "firestore"
  };

  const WHATSAPP_NUMBERS = {
    primero: "51982120561",
    segundo: "51931064785"
  };

  const DENSITY_BY_GLASS = {
    "Vidrio Crudo 4 mm (~10 kg/m²)": 10,
    "Vidrio Crudo 6 mm (~15 kg/m²)": 15,
    "Vidrio Crudo 8 mm (~20 kg/m²)": 20,
    "Vidrio Templado 8 mm (~20 kg/m²)": 20,
    "Vidrio Templado 10 mm (~25 kg/m²)": 25,
    "Vidrio Templado 12 mm (~30 kg/m²)": 30,
    "Vidrio Laminado 6+6 mm (~30 kg/m²)": 30,
    "Espejo 4 mm (~10 kg/m²)": 10,
    "Sin cristal / Estructura aluminio": 0
  };

  const state = {
    isOwner: sessionStorage.getItem(STORAGE_AUTH_KEY) === "1",
    products: [],
    quoteList: [],
    firebaseConfig: loadFirebaseConfig(),
    dbInstance: null,
    rtdbInstance: null,
    unsubscribeCloud: null,
    cloudConnected: false,
    confirmDeleteAll: false,
    uploadedImageBase64: ""
  };

  const el = {
    catalogGrid: document.getElementById("catalogGrid") || document.getElementById("productosGrid"),
    catalogCount: document.getElementById("catalogCount"),
    categoryFilter: document.getElementById("categoryFilter"),
    searchInput: document.getElementById("searchInput"),

    ownerBtn: document.getElementById("ownerBtn") || document.getElementById("adminBtn"),
    logoutOwnerBtn: document.getElementById("logoutOwnerBtn"),
    ownerPanel: document.getElementById("ownerPanel") || document.getElementById("adminPanel"),

    loginModal: document.getElementById("loginModal") || document.getElementById("ownerLoginModal"),
    loginForm: document.getElementById("loginForm") || document.getElementById("ownerLoginForm"),
    loginPassInput: document.getElementById("loginPassInput") || document.getElementById("ownerPasswordInput"),
    loginError: document.getElementById("loginError") || document.getElementById("ownerLoginError"),
    closeLoginModalBtn: document.getElementById("closeLoginModalBtn"),

    productForm: document.getElementById("productForm"),
    productIdInput: document.getElementById("productIdInput"),
    productBadgeInput: document.getElementById("productBadgeInput"),
    productNameInput: document.getElementById("productNameInput"),
    productCategoryInput: document.getElementById("productCategoryInput"),
    productDescInput: document.getElementById("productDescInput"),
    productGlassWeightInput: document.getElementById("productGlassWeightInput"),
    productImageUrlInput: document.getElementById("productImageUrlInput"),
    productImageFileInput: document.getElementById("productImageFileInput"),
    productImagePreview: document.getElementById("productImagePreview"),
    saveProductBtn: document.getElementById("saveProductBtn"),
    clearFormBtn: document.getElementById("clearFormBtn"),
    deleteAllBtn: document.getElementById("deleteAllBtn"),
    deleteAllConfirmBox: document.getElementById("deleteAllConfirmBox"),
    confirmDeleteAllBtn: document.getElementById("confirmDeleteAllBtn"),
    cancelDeleteAllBtn: document.getElementById("cancelDeleteAllBtn"),

    fbConfigForm: document.getElementById("fbConfigForm"),
    fbApiKeyInput: document.getElementById("fbApiKeyInput"),
    fbProjectIdInput: document.getElementById("fbProjectIdInput"),
    fbAppIdInput: document.getElementById("fbAppIdInput"),
    fbDatabaseUrlInput: document.getElementById("fbDatabaseUrlInput"),
    fbModeSelect: document.getElementById("fbModeSelect"),
    fbStatusBadge: document.getElementById("fbStatusBadge"),

    calcForm: document.getElementById("calcForm") || document.getElementById("calculatorForm"),
    calcProductSelect: document.getElementById("calcProductSelect"),
    calcUnitSelect: document.getElementById("calcUnitSelect"),
    calcWidthInput: document.getElementById("calcWidthInput"),
    calcHeightInput: document.getElementById("calcHeightInput"),
    calcQtyInput: document.getElementById("calcQtyInput"),
    calcGlassSelect: document.getElementById("calcGlassSelect"),
    calcAluminumSelect: document.getElementById("calcAluminumSelect"),
    calcNotesInput: document.getElementById("calcNotesInput"),
    calcSummaryText: document.getElementById("calcSummaryText"),
    addCalcToQuoteBtn: document.getElementById("addCalcToQuoteBtn"),

    quoteListContainer: document.getElementById("quoteListContainer") || document.getElementById("cotizacionLista"),
    quoteCountBadge: document.getElementById("quoteCountBadge") || document.getElementById("cotizacionCount"),
    clearQuoteBtn: document.getElementById("clearQuoteBtn"),
    sendWa1Btn: document.getElementById("sendWa1Btn"),
    sendWa2Btn: document.getElementById("sendWa2Btn"),
    toastBox: document.getElementById("toastBox")
  };

  function showToast(message, isError = false) {
    if (!el.toastBox) return;
    el.toastBox.textContent = message;
    el.toastBox.className = isError
      ? "fixed bottom-5 right-5 z-50 rounded-xl border border-red-500/50 bg-red-950/95 px-4 py-3 text-sm text-red-100 shadow-xl"
      : "fixed bottom-5 right-5 z-50 rounded-xl border border-teal-400/40 bg-slate-900/95 px-4 py-3 text-sm text-teal-100 shadow-xl";
    el.toastBox.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toastBox.classList.add("hidden");
    }, 3200);
  }

  function escapeHtml(str = "") {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function loadFirebaseConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_FIREBASE_KEY);
      if (!raw) return { ...DEFAULT_FIREBASE_CONFIG };
      return { ...DEFAULT_FIREBASE_CONFIG, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_FIREBASE_CONFIG };
    }
  }

  function saveFirebaseConfigToStorage(cfg) {
    state.firebaseConfig = { ...DEFAULT_FIREBASE_CONFIG, ...cfg };
    localStorage.setItem(STORAGE_FIREBASE_KEY, JSON.stringify(state.firebaseConfig));
  }

  function loadProductsFromLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveProductsToLocal(items) {
    state.products = Array.isArray(items) ? items : [];
    localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(state.products));
  }

  function updateFirebaseStatusUI(text, connected) {
    state.cloudConnected = Boolean(connected);
    if (el.fbStatusBadge) {
      el.fbStatusBadge.textContent = text;
      el.fbStatusBadge.className = connected
        ? "inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300"
        : "inline-flex items-center gap-2 rounded-full border border-slate-600/60 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-300";
    }
  }

  function populateFirebaseForm() {
    const cfg = state.firebaseConfig;
    if (el.fbApiKeyInput) el.fbApiKeyInput.value = cfg.apiKey || "";
    if (el.fbProjectIdInput) el.fbProjectIdInput.value = cfg.projectId || "";
    if (el.fbAppIdInput) el.fbAppIdInput.value = cfg.appId || "";
    if (el.fbDatabaseUrlInput) el.fbDatabaseUrlInput.value = cfg.databaseURL || "";
    if (el.fbModeSelect) el.fbModeSelect.value = cfg.mode || "firestore";
  }

  function connectFirebase() {
    if (typeof state.unsubscribeCloud === "function") {
      state.unsubscribeCloud();
      state.unsubscribeCloud = null;
    }

    const cfg = state.firebaseConfig;
    if (!cfg.projectId || !cfg.apiKey) {
      updateFirebaseStatusUI("Respaldo local (vac_productos_v1) • Configura API Key y App ID", false);
      return;
    }

    try {
      const appName = "vidrios-castro-app";
      const existing = getApps().find((a) => a.name === appName);
      const app = existing || initializeApp({
        apiKey: cfg.apiKey.trim(),
        authDomain: cfg.authDomain || `${cfg.projectId.trim()}.firebaseapp.com`,
        projectId: cfg.projectId.trim(),
        storageBucket: cfg.storageBucket || `${cfg.projectId.trim()}.firebasestorage.app`,
        messagingSenderId: cfg.messagingSenderId || "",
        appId: (cfg.appId || "").trim(),
        ...(cfg.databaseURL ? { databaseURL: cfg.databaseURL.trim() } : {})
      }, appName);

      if (cfg.mode === "rtdb") {
        if (!cfg.databaseURL) {
          updateFirebaseStatusUI("Realtime DB sin databaseURL • Usando respaldo local", false);
          return;
        }
        const rtdb = getDatabase(app);
        state.rtdbInstance = rtdb;
        state.dbInstance = null;
        const dbRef = ref(rtdb, "vac_productos");

        const offFn = onValue(dbRef, (snapshot) => {
          const val = snapshot.val();
          const list = val
            ? Object.entries(val).map(([id, item]) => ({ ...item, id }))
            : [];
          saveProductsToLocal(list);
          renderAll();
          updateFirebaseStatusUI(`Conectado • Realtime DB (${cfg.projectId})`, true);
        }, (err) => {
          console.error("Realtime DB error:", err);
          updateFirebaseStatusUI("Error en Realtime DB • Usando respaldo local", false);
        });

        state.unsubscribeCloud = () => offFn();
      } else {
        const db = getFirestore(app);
        state.dbInstance = db;
        state.rtdbInstance = null;
        const colRef = collection(db, "vac_productos");

        state.unsubscribeCloud = onSnapshot(colRef, (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          saveProductsToLocal(list);
          renderAll();
          updateFirebaseStatusUI(`Conectado • Firestore (${cfg.projectId})`, true);
        }, (err) => {
          console.error("Firestore error:", err);
          updateFirebaseStatusUI("Sin permiso o conexión en Firestore • Usando local", false);
        });
      }
    } catch (err) {
      console.error("Firebase init error:", err);
      updateFirebaseStatusUI("Error al inicializar Firebase • Usando local", false);
    }
  }

  async function persistProductToCloud(product) {
    const updated = state.products.some((p) => p.id === product.id)
      ? state.products.map((p) => (p.id === product.id ? product : p))
      : [...state.products, product];
    saveProductsToLocal(updated);
    renderAll();

    if (state.firebaseConfig.mode === "rtdb" && state.rtdbInstance) {
      await set(ref(state.rtdbInstance, `vac_productos/${product.id}`), product);
    } else if (state.dbInstance) {
      await setDoc(doc(state.dbInstance, "vac_productos", product.id), product);
    }
  }

  async function removeProductFromCloud(productId) {
    saveProductsToLocal(state.products.filter((p) => p.id !== productId));
    renderAll();

    if (state.firebaseConfig.mode === "rtdb" && state.rtdbInstance) {
      await remove(ref(state.rtdbInstance, `vac_productos/${productId}`));
    } else if (state.dbInstance) {
      await deleteDoc(doc(state.dbInstance, "vac_productos", productId));
    }
  }

  async function clearAllProductsInCloud() {
    const ids = state.products.map((p) => p.id);
    saveProductsToLocal([]);
    renderAll();

    if (state.firebaseConfig.mode === "rtdb" && state.rtdbInstance) {
      await set(ref(state.rtdbInstance, "vac_productos"), null);
    } else if (state.dbInstance && ids.length > 0) {
      const batch = writeBatch(state.dbInstance);
      ids.forEach((id) => batch.delete(doc(state.dbInstance, "vac_productos", id)));
      await batch.commit();
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 800;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function setOwnerSession(active) {
    state.isOwner = Boolean(active);
    if (state.isOwner) {
      sessionStorage.setItem(STORAGE_AUTH_KEY, "1");
    } else {
      sessionStorage.removeItem(STORAGE_AUTH_KEY);
      state.confirmDeleteAll = false;
      if (el.deleteAllConfirmBox) el.deleteAllConfirmBox.classList.add("hidden");
      resetProductForm();
    }
    updateOwnerUI();
    renderCatalog();
  }

  function updateOwnerUI() {
    if (el.ownerPanel) {
      el.ownerPanel.classList.toggle("hidden", !state.isOwner);
    }
    if (el.logoutOwnerBtn) {
      el.logoutOwnerBtn.classList.toggle("hidden", !state.isOwner);
    }
    if (el.ownerBtn) {
      el.ownerBtn.textContent = state.isOwner ? "Panel Dueño Activo" : "Modo Dueño / Admin";
    }
  }

  function openLoginModal() {
    if (state.isOwner) {
      el.ownerPanel?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (el.loginError) el.loginError.classList.add("hidden");
    if (el.loginPassInput) el.loginPassInput.value = "";
    if (el.loginModal) {
      el.loginModal.classList.remove("hidden");
      el.loginPassInput?.focus();
    }
  }

  function closeLoginModal() {
    if (el.loginModal) el.loginModal.classList.add("hidden");
    if (el.loginError) el.loginError.classList.add("hidden");
  }

  function resetProductForm() {
    if (el.productForm) el.productForm.reset();
    if (el.productIdInput) el.productIdInput.value = "";
    state.uploadedImageBase64 = "";
    if (el.productImagePreview) {
      el.productImagePreview.src = "";
      el.productImagePreview.classList.add("hidden");
    }
    if (el.saveProductBtn) {
      el.saveProductBtn.textContent = "Guardar en Catálogo";
    }
  }

  function startEditProduct(id) {
    const prod = state.products.find((p) => p.id === id);
    if (!prod) return;

    if (!state.isOwner) {
      openLoginModal();
      return;
    }

    if (el.productIdInput) el.productIdInput.value = prod.id;
    if (el.productBadgeInput) el.productBadgeInput.value = prod.badge || "";
    if (el.productNameInput) el.productNameInput.value = prod.name || "";
    if (el.productCategoryInput) el.productCategoryInput.value = prod.category || "Vidrios";
    if (el.productDescInput) el.productDescInput.value = prod.description || "";
    if (el.productGlassWeightInput) el.productGlassWeightInput.value = prod.glassType || "Vidrio Crudo 6 mm (~15 kg/m²)";

    const isDataUrl = typeof prod.image === "string" && prod.image.startsWith("data:image");
    state.uploadedImageBase64 = isDataUrl ? prod.image : "";
    if (el.productImageUrlInput) el.productImageUrlInput.value = isDataUrl ? "" : (prod.image || "");

    if (el.productImagePreview) {
      if (prod.image) {
        el.productImagePreview.src = prod.image;
        el.productImagePreview.classList.remove("hidden");
      } else {
        el.productImagePreview.src = "";
        el.productImagePreview.classList.add("hidden");
      }
    }

    if (el.saveProductBtn) {
      el.saveProductBtn.textContent = "Actualizar Producto";
    }

    el.ownerPanel?.classList.remove("hidden");
    el.ownerPanel?.scrollIntoView({ behavior: "smooth" });
  }

  function getFilteredProducts() {
    const selectedCat = (el.categoryFilter?.value || "Todos").toLowerCase();
    const term = (el.searchInput?.value || "").trim().toLowerCase();

    return state.products.filter((item) => {
      const catMatch =
        selectedCat === "todos" ||
        (item.category || "").toLowerCase() === selectedCat;
      const textMatch =
        !term ||
        (item.name || "").toLowerCase().includes(term) ||
        (item.badge || "").toLowerCase().includes(term) ||
        (item.description || "").toLowerCase().includes(term) ||
        (item.category || "").toLowerCase().includes(term);
      return catMatch && textMatch;
    });
  }

  function renderCatalog() {
    if (!el.catalogGrid) return;

    const filtered = getFilteredProducts();
    if (el.catalogCount) {
      el.catalogCount.textContent = `${filtered.length} ${filtered.length === 1 ? "ítem" : "ítems"}`;
    }

    if (filtered.length === 0) {
      el.catalogGrid.innerHTML = `
        <div class="col-span-full rounded-2xl border border-slate-700/70 bg-slate-900/70 p-8 text-center">
          <p class="text-base font-semibold text-slate-200">Aún no hay productos registrados en el catálogo.</p>
          <p class="mt-1 text-sm text-slate-400">Ingresa como dueño con la clave para agregar vidrios, aluminios u obras en general.</p>
        </div>
      `;
      return;
    }

    el.catalogGrid.innerHTML = filtered.map((item, idx) => {
      const safeId = escapeHtml(item.id);
      const safeName = escapeHtml(item.name || "Producto sin nombre");
      const safeCategory = escapeHtml(item.category || "General");
      const safeBadge = escapeHtml(item.badge || safeCategory);
      const safeDesc = escapeHtml(item.description || "");
      const safeImg = escapeHtml(item.image || "");
      const fallbackLabel = escapeHtml(item.badge || item.category || "CRISTAL Y ALUMINIO");

      const mediaHtml = safeImg
        ? `
          <div class="relative h-44 w-full overflow-hidden rounded-xl bg-slate-950/80 border border-slate-800">
            <img
              src="${safeImg}"
              alt="${safeName}"
              data-fallback-label="${fallbackLabel}"
              class="vac-card-img h-full w-full object-cover"
            />
          </div>
        `
        : `
          <div class="flex h-44 w-full flex-col items-center justify-center rounded-xl border border-dashed border-teal-500/30 bg-slate-950/70 px-4 text-center">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-teal-400">${fallbackLabel}</span>
            <span class="mt-1 text-xs text-slate-400">Especificación técnica a medida</span>
          </div>
        `;

      const ownerActionsHtml = state.isOwner
        ? `
          <div class="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              data-action="edit"
              data-id="${safeId}"
              class="flex-1 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              Editar
            </button>
            <button
              type="button"
              data-action="delete"
              data-id="${safeId}"
              class="flex-1 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              Eliminar
            </button>
          </div>
        `
        : "";

      return `
        <article class="flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-slate-900/75 p-4 backdrop-blur transition hover:border-teal-400/50">
          <div>
            <div class="mb-3 flex items-center justify-between gap-2">
              <span class="rounded-full border border-teal-400/30 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300">${safeBadge}</span>
              <span class="text-xs text-slate-400">${safeCategory}</span>
            </div>
            ${mediaHtml}
            <h3 class="mt-3 text-base font-bold text-white">${safeName}</h3>
            ${safeDesc ? `<p class="mt-1 text-sm text-slate-300">${safeDesc}</p>` : ""}
          </div>

          <div class="mt-4">
            <button
              type="button"
              data-action="quote"
              data-index="${idx}"
              data-id="${safeId}"
              class="w-full rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
            >
              Solicitar Cotización
            </button>
            ${ownerActionsHtml}
          </div>
        </article>
      `;
    }).join("");

    el.catalogGrid.querySelectorAll("img.vac-card-img").forEach((imgEl) => {
      imgEl.addEventListener("error", () => {
        const label = imgEl.dataset.fallbackLabel || "CRISTAL Y ALUMINIO";
        const parent = imgEl.parentElement;
        if (!parent) return;
        parent.innerHTML = `
          <div class="flex h-full w-full flex-col items-center justify-center px-3 text-center">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-teal-400">${escapeHtml(label)}</span>
            <span class="mt-1 text-xs text-slate-400">Vista técnica disponible al cotizar</span>
          </div>
        `;
      }, { once: true });
    });
  }

  function renderCalculatorProductOptions() {
    if (!el.calcProductSelect) return;
    const currentVal = el.calcProductSelect.value;

    const optionsHtml = [
      `<option value="Cotización a Medida General">Cotización a Medida General</option>`,
      ...state.products.map((p) => {
        const val = escapeHtml(p.name || "Producto");
        return `<option value="${val}">${val}</option>`;
      })
    ].join("");

    el.calcProductSelect.innerHTML = optionsHtml;
    if (currentVal && Array.from(el.calcProductSelect.options).some((o) => o.value === currentVal)) {
      el.calcProductSelect.value = currentVal;
    }
  }

  function computeCalculatorValues() {
    const unit = el.calcUnitSelect?.value === "cm" ? "cm" : "m";
    const rawW = parseFloat(el.calcWidthInput?.value || "0");
    const rawH = parseFloat(el.calcHeightInput?.value || "0");
    const rawQty = parseInt(el.calcQtyInput?.value || "1", 10);

    const widthM = unit === "cm" ? (Number.isFinite(rawW) && rawW > 0 ? rawW / 100 : 0) : (Number.isFinite(rawW) && rawW > 0 ? rawW : 0);
    const heightM = unit === "cm" ? (Number.isFinite(rawH) && rawH > 0 ? rawH / 100 : 0) : (Number.isFinite(rawH) && rawH > 0 ? rawH : 0);
    const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;

    const areaUnit = widthM * heightM;
    const totalArea = areaUnit * qty;

    const glassChoice = el.calcGlassSelect?.value || "Vidrio Crudo 6 mm (~15 kg/m²)";
    const density = DENSITY_BY_GLASS[glassChoice] ?? 15;
    const approxWeightKg = totalArea * density;

    const productName = el.calcProductSelect?.value || "Cotización a Medida General";
    const aluminumChoice = el.calcAluminumSelect?.value || "Sin perfil especificado";
    const notes = (el.calcNotesInput?.value || "").trim();

    return {
      unit,
      rawW: Number.isFinite(rawW) && rawW > 0 ? rawW : 0,
      rawH: Number.isFinite(rawH) && rawH > 0 ? rawH : 0,
      widthM,
      heightM,
      qty,
      totalArea,
      glassChoice,
      approxWeightKg,
      productName,
      aluminumChoice,
      notes
    };
  }

  function updateCalculatorSummary() {
    const calc = computeCalculatorValues();
    if (!el.calcSummaryText) return;

    const dimsText = calc.unit === "cm"
      ? `${calc.rawW} cm x ${calc.rawH} cm (${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m)`
      : `${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m`;

    const lines = [
      `Producto / Servicio: ${calc.productName}`,
      `Medidas: ${dimsText} | Cantidad: ${calc.qty}`,
      `Área total: ${calc.totalArea.toFixed(2)} m²`,
      `Peso aproximado del cristal: ${calc.approxWeightKg.toFixed(1)} kg (${calc.glassChoice})`,
      `Perfil / Aluminio: ${calc.aluminumChoice}`
    ];

    if (calc.notes) {
      lines.push(`Detalles: ${calc.notes}`);
    }

    el.calcSummaryText.textContent = lines.join(" • ");
  }

  function addQuoteItem(item) {
    state.quoteList.push({
      id: `cot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...item
    });
    renderQuoteList();
    showToast("Agregado a tu Lista de Cotización.");
  }

  function renderQuoteList() {
    if (el.quoteCountBadge) {
      el.quoteCountBadge.textContent = String(state.quoteList.length);
    }

    if (!el.quoteListContainer) return;

    if (state.quoteList.length === 0) {
      el.quoteListContainer.innerHTML = `
        <p class="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
          Tu lista de cotización está vacía. Selecciona un producto o usa la calculadora para agregar medidas.
        </p>
      `;
      return;
    }

    el.quoteListContainer.innerHTML = state.quoteList.map((entry, idx) => `
      <div class="flex items-start justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/80 p-3 text-sm">
        <div>
          <p class="font-semibold text-white">${escapeHtml(entry.title)}</p>
          <p class="mt-0.5 text-xs text-slate-300">${escapeHtml(entry.detail)}</p>
        </div>
        <button
          type="button"
          data-quote-remove="${idx}"
          class="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-red-400/50 hover:text-red-300"
        >
          Quitar
        </button>
      </div>
    `).join("");
  }

  function buildWhatsAppMessage() {
    const lines = [
      "Hola VIDRIOS Y ALUMINIOS CASTRO, deseo solicitar una cotización:",
      ""
    ];

    if (state.quoteList.length > 0) {
      state.quoteList.forEach((entry, i) => {
        lines.push(`${i + 1}. ${entry.title} - ${entry.detail}`);
      });
    } else {
      const calc = computeCalculatorValues();
      const dimsText = calc.unit === "cm"
        ? `${calc.rawW} cm x ${calc.rawH} cm (${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m)`
        : `${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m`;

      lines.push(`Producto: ${calc.productName}`);
      lines.push(`Medidas: ${dimsText} (Cantidad: ${calc.qty})`);
      lines.push(`Área total: ${calc.totalArea.toFixed(2)} m²`);
      lines.push(`Peso aprox. cristal: ${calc.approxWeightKg.toFixed(1)} kg (${calc.glassChoice})`);
      lines.push(`Perfil / Aluminio: ${calc.aluminumChoice}`);
      if (calc.notes) {
        lines.push(`Detalles: ${calc.notes}`);
      }
    }

    return encodeURIComponent(lines.join("\n"));
  }

  function openWhatsApp(phone) {
    const msg = buildWhatsAppMessage();
    const url = `https://wa.me/${phone}?text=${msg}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function renderAll() {
    renderCatalog();
    renderCalculatorProductOptions();
    updateCalculatorSummary();
    renderQuoteList();
  }

  el.ownerBtn?.addEventListener("click", openLoginModal);
  el.closeLoginModalBtn?.addEventListener("click", closeLoginModal);

  el.loginModal?.addEventListener("click", (e) => {
    if (e.target === el.loginModal) closeLoginModal();
  });

  el.loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = (el.loginPassInput?.value || "").trim();
    if (entered === OWNER_PASS) {
      closeLoginModal();
      setOwnerSession(true);
      showToast("Acceso de dueño habilitado.");
      el.ownerPanel?.scrollIntoView({ behavior: "smooth" });
    } else {
      if (el.loginError) {
        el.loginError.textContent = "Contraseña incorrecta. Verifica e inténtalo de nuevo.";
        el.loginError.classList.remove("hidden");
      }
      el.loginPassInput?.focus();
    }
  });

  el.logoutOwnerBtn?.addEventListener("click", () => {
    setOwnerSession(false);
    showToast("Sesión de dueño cerrada.");
  });

  el.productImageUrlInput?.addEventListener("input", () => {
    const url = (el.productImageUrlInput.value || "").trim();
    if (url) {
      state.uploadedImageBase64 = "";
      if (el.productImagePreview) {
        el.productImagePreview.src = url;
        el.productImagePreview.classList.remove("hidden");
      }
    } else if (!state.uploadedImageBase64 && el.productImagePreview) {
      el.productImagePreview.src = "";
      el.productImagePreview.classList.add("hidden");
    }
  });

  el.productImageFileInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      state.uploadedImageBase64 = compressed;
      if (el.productImageUrlInput) el.productImageUrlInput.value = "";
      if (el.productImagePreview) {
        el.productImagePreview.src = compressed;
        el.productImagePreview.classList.remove("hidden");
      }
      showToast("Imagen optimizada lista para guardar.");
    } catch {
      showToast("No se pudo procesar la imagen seleccionada.", true);
    }
  });

  el.productForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.isOwner) {
      openLoginModal();
      return;
    }

    const name = (el.productNameInput?.value || "").trim();
    if (!name) {
      showToast("Ingresa el nombre del producto o servicio.", true);
      el.productNameInput?.focus();
      return;
    }

    const existingId = (el.productIdInput?.value || "").trim();
    const id = existingId || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const urlVal = (el.productImageUrlInput?.value || "").trim();
    const imageVal = state.uploadedImageBase64 || urlVal || "";

    const productData = {
      id,
      badge: (el.productBadgeInput?.value || "").trim(),
      name,
      category: (el.productCategoryInput?.value || "Vidrios").trim(),
      description: (el.productDescInput?.value || "").trim(),
      glassType: (el.productGlassWeightInput?.value || "Vidrio Crudo 6 mm (~15 kg/m²)").trim(),
      image: imageVal,
      updatedAt: Date.now()
    };

    try {
      await persistProductToCloud(productData);
      resetProductForm();
      showToast(existingId ? "Producto actualizado." : "Producto agregado al catálogo.");
    } catch (err) {
      console.error("Save product error:", err);
      showToast("Guardado en local; revisa la conexión con Firebase.", true);
    }
  });

  el.clearFormBtn?.addEventListener("click", () => {
    resetProductForm();
    showToast("Formulario limpiado.");
  });

  el.deleteAllBtn?.addEventListener("click", () => {
    if (!state.isOwner) {
      openLoginModal();
      return;
    }
    if (state.products.length === 0) {
      showToast("El catálogo ya está vacío.");
      return;
    }
    state.confirmDeleteAll = true;
    el.deleteAllConfirmBox?.classList.remove("hidden");
  });

  el.cancelDeleteAllBtn?.addEventListener("click", () => {
    state.confirmDeleteAll = false;
    el.deleteAllConfirmBox?.classList.add("hidden");
  });

  el.confirmDeleteAllBtn?.addEventListener("click", async () => {
    if (!state.isOwner) return;
    try {
      await clearAllProductsInCloud();
      state.confirmDeleteAll = false;
      el.deleteAllConfirmBox?.classList.add("hidden");
      resetProductForm();
      showToast("Se eliminaron todos los productos del catálogo.");
    } catch (err) {
      console.error("Delete all error:", err);
      showToast("Error al borrar en nube; revisa permisos de Firebase.", true);
    }
  });

  el.catalogGrid?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === "edit") {
      startEditProduct(id);
      return;
    }

    if (action === "delete") {
      if (!state.isOwner) {
        openLoginModal();
        return;
      }
      try {
        await removeProductFromCloud(id);
        if (el.productIdInput?.value === id) {
          resetProductForm();
        }
        showToast("Producto eliminado.");
      } catch (err) {
        console.error("Delete product error:", err);
        showToast("Error al eliminar en nube.", true);
      }
      return;
    }

    if (action === "quote") {
      const prod = state.products.find((p) => p.id === id);
      if (!prod) return;

      if (el.calcProductSelect && Array.from(el.calcProductSelect.options).some((o) => o.value === prod.name)) {
        el.calcProductSelect.value = prod.name;
      }
      if (el.calcGlassSelect && prod.glassType && Array.from(el.calcGlassSelect.options).some((o) => o.value === prod.glassType)) {
        el.calcGlassSelect.value = prod.glassType;
      }

      addQuoteItem({
        title: prod.name,
        detail: [prod.category, prod.badge, prod.glassType].filter(Boolean).join(" • ")
      });
      updateCalculatorSummary();
    }
  });

  el.categoryFilter?.addEventListener("change", renderCatalog);
  el.searchInput?.addEventListener("input", renderCatalog);

  el.fbConfigForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.isOwner) {
      openLoginModal();
      return;
    }

    const nextCfg = {
      ...state.firebaseConfig,
      apiKey: (el.fbApiKeyInput?.value || "").trim(),
      projectId: (el.fbProjectIdInput?.value || "castro-9c029").trim() || "castro-9c029",
      authDomain: `${((el.fbProjectIdInput?.value || "castro-9c029").trim() || "castro-9c029")}.firebaseapp.com`,
      storageBucket: `${((el.fbProjectIdInput?.value || "castro-9c029").trim() || "castro-9c029")}.firebasestorage.app`,
      appId: (el.fbAppIdInput?.value || "").trim(),
      databaseURL: (el.fbDatabaseUrlInput?.value || "").trim(),
      mode: el.fbModeSelect?.value === "rtdb" ? "rtdb" : "firestore"
    };

    saveFirebaseConfigToStorage(nextCfg);
    connectFirebase();
    showToast("Configuración de Firebase guardada y probando conexión.");
  });

  [
    el.calcProductSelect,
    el.calcUnitSelect,
    el.calcWidthInput,
    el.calcHeightInput,
    el.calcQtyInput,
    el.calcGlassSelect,
    el.calcAluminumSelect,
    el.calcNotesInput
  ].forEach((input) => {
    input?.addEventListener("input", updateCalculatorSummary);
    input?.addEventListener("change", updateCalculatorSummary);
  });

  el.addCalcToQuoteBtn?.addEventListener("click", () => {
    const calc = computeCalculatorValues();
    const dimsText = calc.unit === "cm"
      ? `${calc.rawW} cm x ${calc.rawH} cm (${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m)`
      : `${calc.widthM.toFixed(2)} m x ${calc.heightM.toFixed(2)} m`;

    const detailParts = [
      `Medidas: ${dimsText}`,
      `Cant: ${calc.qty}`,
      `Área: ${calc.totalArea.toFixed(2)} m²`,
      `Peso aprox: ${calc.approxWeightKg.toFixed(1)} kg`,
      calc.glassChoice,
      calc.aluminumChoice,
      calc.notes ? `Nota: ${calc.notes}` : ""
    ].filter(Boolean);

    addQuoteItem({
      title: calc.productName,
      detail: detailParts.join(" • ")
    });
  });

  el.calcForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    updateCalculatorSummary();
    openWhatsApp(WHATSAPP_NUMBERS.primero);
  });

  el.quoteListContainer?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-quote-remove]");
    if (!btn) return;
    const idx = parseInt(btn.dataset.quoteRemove, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < state.quoteList.length) {
      state.quoteList.splice(idx, 1);
      renderQuoteList();
    }
  });

  el.clearQuoteBtn?.addEventListener("click", () => {
    state.quoteList = [];
    renderQuoteList();
    showToast("Lista de cotización vaciada.");
  });

  el.sendWa1Btn?.addEventListener("click", () => openWhatsApp(WHATSAPP_NUMBERS.primero));
  el.sendWa2Btn?.addEventListener("click", () => openWhatsApp(WHATSAPP_NUMBERS.segundo));

  updateOwnerUI();
  populateFirebaseForm();
  saveProductsToLocal(loadProductsFromLocal());
  renderAll();
  connectFirebase();
});