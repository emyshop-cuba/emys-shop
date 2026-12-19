// ============================================================
// Emys Shop - app.js
// Carga productos desde js/products.json (el que edita Pages CMS)
// ============================================================

const WHATSAPP_NUMBER = "5355551234"; // ← Pon aquí tu número real (53 + número, sin + ni espacios)

let PRODUCTS = [];
let cart = JSON.parse(localStorage.getItem("cart") || "[]");
let currentFilter = "all";
let currentSearch = "";

// --- Referencias DOM ---
const productGrid = document.getElementById("product-grid");
const cartCountEl = document.getElementById("cart-count");
const cartDrawer = document.getElementById("cart-drawer");
const cartOverlay = document.getElementById("cart-overlay");
const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const closeCartBtn = document.getElementById("close-cart");
const checkoutBtn = document.getElementById("checkout-btn");
const cartBtn = document.getElementById("cart-btn");
const searchInput = document.getElementById("search-input");
const categoryFiltersEl = document.getElementById("category-filters");
const quickViewModal = document.getElementById("quick-view-modal");
const modalOverlay = document.getElementById("modal-overlay");
const closeModalBtn = document.getElementById("close-modal");
const modalBody = document.getElementById("modal-body");
const toastEl = document.getElementById("toast");

// --- Emojis por categoría ---
const CATEGORY_EMOJI = {
  "Ropas": "👗",
  "Calzados": "👟",
  "Juguetes": "🧸",
  "Kits de Maquillajes": "💄",
  "Útiles Escolares": "📚",
  "Útiles Del Hogar": "🏠",
  "Alimentos": "🍎",
  "Equipos Electrodomésticos": "🔌"
};

// --- Formato CUP ---
function formatCUP(price) {
  const formatted = Number(price).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  return `$${formatted} CUP`;
}

// --- Utilidades ---
function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartUI();
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function lockScroll() {
  document.body.style.overflow = "hidden";
}

function unlockScroll() {
  document.body.style.overflow = "";
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// --- Renderizado ---
function renderProducts(products) {
  if (!products || products.length === 0) {
    productGrid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--color-text-light); padding: 3rem 0; font-weight: 500;">No se encontraron productos 🔍</p>`;
    return;
  }

  productGrid.innerHTML = products.map(product => {
    const emoji = CATEGORY_EMOJI[product.category] || "🛍️";
    const isSoldOut = product.soldOut === true;

    return `
      <article class="product-card ${isSoldOut ? 'product-card--sold-out' : ''}">
        <div class="product-card__image-container">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" class="product-card__image" loading="lazy"
               onerror="this.onerror=null; this.src='img/placeholder.jpg';">
          ${isSoldOut ? '<span class="product-card__sold-out-badge">AGOTADO</span>' : ''}
          <button class="product-card__quick-view-btn" onclick="openQuickView(${product.id})">Vista rápida</button>
        </div>
        <div class="product-card__body">
          <span class="product-card__category">${emoji} ${product.category}</span>
          <h3 class="product-card__title">${escapeHtml(product.name)}</h3>
          <p class="product-card__price">${formatCUP(product.price)}</p>
          ${isSoldOut
            ? `<button class="product-card__add-btn" disabled>Agotado</button>`
            : `<button class="product-card__add-btn" onclick="addToCart(${product.id}, this)">Agregar al carrito</button>`
          }
        </div>
      </article>
    `;
  }).join("");
}

function getFilteredProducts() {
  return PRODUCTS.filter(product => {
    const matchesFilter = currentFilter === "all" || product.category === currentFilter;
    const matchesSearch = product.name.toLowerCase().includes(currentSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });
}

function renderCategoryFilters() {
  const categories = ["all", ...new Set(PRODUCTS.map(p => p.category))];
  categoryFiltersEl.innerHTML = categories.map(cat => {
    const label = cat === "all" ? "✨ Todos" : `${CATEGORY_EMOJI[cat] || "🛍️"} ${cat}`;
    return `<button class="category-filter-btn ${cat === currentFilter ? 'active' : ''}" data-category="${cat}">${label}</button>`;
  }).join("");

  categoryFiltersEl.querySelectorAll(".category-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.category;
      renderCategoryFilters();
      renderProducts(getFilteredProducts());
    });
  });
}

searchInput.addEventListener("input", (e) => {
  currentSearch = e.target.value;
  renderProducts(getFilteredProducts());
});

// --- Carrito ---
window.addToCart = function(id, buttonEl) {
  const product = PRODUCTS.find(p => Number(p.id) === Number(id));
  if (!product || product.soldOut === true) return;

  const existingItem = cart.find(item => item.id === product.id);
  if (existingItem) {
    existingItem.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }
  saveCart();
  showToast(`💗 ${product.name} agregado`);

  // Feedback visual en el botón: "✓ Añadido" durante 1.5s
  if (buttonEl) {
    const originalText = buttonEl.dataset.originalText || buttonEl.textContent;
    buttonEl.dataset.originalText = originalText;
    buttonEl.textContent = "✓ Añadido";
    buttonEl.classList.add("is-added");
    buttonEl.disabled = true;

    clearTimeout(buttonEl._addedTimer);
    buttonEl._addedTimer = setTimeout(() => {
      buttonEl.textContent = originalText;
      buttonEl.classList.remove("is-added");
      buttonEl.disabled = false;
    }, 1500);
  }
};

window.removeFromCart = function(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
};

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  cartCountEl.textContent = totalItems;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p style="text-align: center; color: var(--color-text-light); padding: 2.5rem 0; font-weight: 500;">Tu carrito está vacío 🛒</p>`;
  } else {
    cartItemsEl.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item__info">
          <div class="cart-item__name">${escapeHtml(item.name)} <span style="color: var(--color-text-light); font-weight: 500;">×${item.qty}</span></div>
          <div class="cart-item__price">${formatCUP(item.price * item.qty)}</div>
        </div>
        <button class="cart-item__remove-btn" onclick="removeFromCart(${item.id})" aria-label="Eliminar ${escapeHtml(item.name)}">✕</button>
      </div>
    `).join("");
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  cartTotalEl.textContent = formatCUP(total);
}

// --- Drawer ---
function openCart() {
  cartDrawer.setAttribute("aria-hidden", "false");
  lockScroll();
}

function closeCart() {
  cartDrawer.setAttribute("aria-hidden", "true");
  unlockScroll();
}

cartBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// --- Checkout WhatsApp ---
checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("Tu carrito está vacío 🛒");
    return;
  }

  let message = "🛒 *Nuevo Pedido - Emys Shop*%0A%0A";
  message += "*Productos:*%0A";
  cart.forEach((item, index) => {
    message += `${index + 1}. ${item.name} ×${item.qty} — ${formatCUP(item.price * item.qty)}%0A`;
  });
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  message += `%0A*Total: ${formatCUP(total)}*%0A%0A`;
  message += "📍 Ubicación: La Habana, Guanabacoa%0A%0A";
  message += "Por favor, confírmame disponibilidad y forma de entrega. ¡Gracias! 💗";

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
  window.open(url, "_blank");
});

// --- Vista rápida ---
window.openQuickView = function(id) {
  const product = PRODUCTS.find(p => Number(p.id) === Number(id));
  if (!product) return;

  const emoji = CATEGORY_EMOJI[product.category] || "🛍️";

  modalBody.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; align-items: start;">
      <img src="${product.image}" alt="${escapeHtml(product.name)}" style="width: 100%; border-radius: var(--radius-md); display: block; aspect-ratio: 1/1; object-fit: cover;">
      <div>
        <span class="product-card__category">${emoji} ${product.category}</span>
        <h2 style="margin: 0.5rem 0; font-size: 1.5rem; font-weight: 800;">${escapeHtml(product.name)}</h2>
        <p class="product-card__price" style="font-size: 1.6rem; margin-bottom: 1rem;">${formatCUP(product.price)}</p>
        <p style="color: var(--color-text-light); margin-bottom: 1.25rem; line-height: 1.6;">${escapeHtml(product.description)}</p>
        ${product.soldOut === true
          ? `<button class="btn btn--primary" disabled style="width: 100%; opacity: .6; cursor: not-allowed;">Agotado</button>`
          : `<button class="btn btn--primary" onclick="addToCart(${product.id}, this); setTimeout(closeQuickView, 700);" style="width: 100%;">Agregar al carrito</button>`
        }
      </div>
    </div>
  `;

  quickViewModal.setAttribute("aria-hidden", "false");
  lockScroll();
};

window.closeQuickView = function() {
  quickViewModal.setAttribute("aria-hidden", "true");
  unlockScroll();
};

closeModalBtn.addEventListener("click", closeQuickView);
modalOverlay.addEventListener("click", closeQuickView);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (quickViewModal.getAttribute("aria-hidden") === "false") closeQuickView();
    if (cartDrawer.getAttribute("aria-hidden") === "false") closeCart();
  }
});

// --- Carga de productos desde JSON ---
async function loadProducts() {
  try {
    const res = await fetch(`js/products.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("js/products.json debe ser una lista [ ... ]");

    PRODUCTS = data.map(p => ({
      id: Number(p.id),
      name: String(p.name ?? ""),
      price: Number(p.price) || 0,
      image: String(p.image ?? ""),
      category: String(p.category ?? "Ropas"),
      description: String(p.description ?? ""),
      soldOut: p.soldOut === true || p.soldOut === "true"
    }));

    renderCategoryFilters();
    renderProducts(getFilteredProducts());
    updateCartUI();
  } catch (err) {
    console.error("Error cargando productos:", err);
    productGrid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--color-text-light); padding: 3rem 0; font-weight: 500;">No se pudieron cargar los productos 😢<br><small>Revisa que js/products.json exista y sea una lista JSON válida.</small></p>`;
  }
}

loadProducts();