
import { db } from "./firebase.js";
import {
  collection, doc, onSnapshot, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* AR ELECTRONICS STOREFRONT */
const SHOP_WHATSAPP = "923453052048";
const $ = id => document.getElementById(id);
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");

let products = [];
let firebaseProducts = [];
let catalogProducts = [];
let packages = [];
let settings = {};
let cart = load("arCart");
let wishlist = load("arWishlist");
let selectedCategory = "All";
let toastTimer;
let catalogPromise;

function load(key) {
  try {
    const d = JSON.parse(localStorage.getItem(key));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem("arCart", JSON.stringify(cart));
  localStorage.setItem("arWishlist", JSON.stringify(wishlist));
}

function icons() {
  if (window.lucide) window.lucide.createIcons();
}

function message(msg) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPanel(id) {
  $(id)?.classList.add("show");
}

function hidePanel(id) {
  $(id)?.classList.remove("show");
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

/* FIREBASE PRODUCT FORMAT */
function normalizeProduct(d) {
  const p = d.data();

  return {
    id: d.id,
    name: p.name || "",
    cat: p.category || p.cat || "Other Electronics",
    price: Number(p.price || 0),
    installmentPrice: Number(p.installmentPrice || 0),
    installmentMonths: Number(p.installmentMonths || 0),
    advancePayment: Number(p.advancePayment || 0),
    noAdvance: Boolean(p.noAdvance),
    description: p.description || "",
    tag: p.tag || "FEATURED",
    img: p.imageUrl || p.img || "",
    active: p.active !== false,
    isCatalog: false
  };
}

/* CATALOG.JSON FORMAT */
function normalizeCatalogProduct(p) {
  const monthly = Number(p.monthlyInstallment || 0);
  const months = Number(p.installmentMonths || 0);
  const advance = Number(p.advancePayment || 0);

  return {
    id: p.id,
    name: p.name || "",
    cat: p.category || "Other Electronics",
    price: advance + (monthly * months),
    installmentPrice: monthly,
    installmentMonths: months,
    advancePayment: advance,
    noAdvance: Boolean(p.noAdvance),
    availability: p.availability || "Confirm availability",
    description: p.description || "",
    tag: p.tag || "INSTALLMENT",
    img: p.imageUrl || "",
    active: true,
    isCatalog: true
  };
}

/* LOAD CATALOGUE ONLY ONCE */
async function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch("./catalog.json", { cache: "no-store" })
      .then(response => {
        if (!response.ok) {
          throw new Error("catalog.json could not be loaded");
        }
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data.products)) {
          throw new Error("Catalogue products are missing");
        }

        return data.products.map(normalizeCatalogProduct);
      })
      .catch(error => {
        console.error("Catalogue error:", error);
        return [];
      });
  }

  return catalogPromise;
}

/* COMBINE FIREBASE + CATALOGUE */
function updateProducts() {
  const all = [...firebaseProducts, ...catalogProducts];
  const unique = new Map();

  all.forEach(p => {
    if (p.active !== false) unique.set(p.id, p);
  });

  products = Array.from(unique.values());

  cart = cart.map(item => {
    const fresh = products.find(p => p.id === item.id);
    return fresh ? { ...fresh, qty: item.qty } : item;
  }).filter(item => products.some(p => p.id === item.id));

  wishlist = wishlist.filter(id => products.some(p => p.id === id));

  saveCart();
  renderProducts();
  renderCart();
  renderWishlist();
}

function setStatus(text, ok = false) {
  const el = $("connectionStatus");
  if (el) {
    el.textContent = text;
    el.classList.toggle("online", ok);
  }
}

/* FIREBASE CONNECTION */
async function subscribeStore() {
  catalogProducts = await loadCatalog();
  updateProducts();

  setStatus(
    catalogProducts.length
      ? "Catalogue loaded"
      : "Catalogue unavailable — check catalog.json",
    catalogProducts.length > 0
  );

  onSnapshot(collection(db, "products"), snap => {
    firebaseProducts = snap.docs
      .map(normalizeProduct)
      .filter(p => p.active !== false);

    updateProducts();

    setStatus("Store connected", true);
  }, err => {
    console.error("Products:", err);
    setStatus("Firebase connection error — catalogue still available",
      catalogProducts.length > 0);
  });

  onSnapshot(collection(db, "packages"), snap => {
    packages = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));
    renderPackages();
  }, err => console.error("Packages:", err));

  onSnapshot(doc(db, "settings", "store"), snap => {
    settings = snap.exists() ? snap.data() : {};
  }, err => console.error("Settings:", err));
}

/* PRODUCT DISPLAY */
function renderProducts() {
  const queryText = $("search")?.value.trim().toLowerCase() || "";
  const category = $("filter")?.value || "All";
  const sort = $("sort")?.value || "featured";

  let list = products.filter(p =>
    (selectedCategory === "All" || p.cat === selectedCategory) &&
    (category === "All" || p.cat === category) &&
    (
      p.name.toLowerCase().includes(queryText) ||
      p.cat.toLowerCase().includes(queryText) ||
      p.description.toLowerCase().includes(queryText)
    )
  );

  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);

  if ($("resultCount")) {
    $("resultCount").textContent = list.length + " PRODUCTS";
  }

  if ($("noResults")) {
    $("noResults").hidden = list.length !== 0;
  }

  if (!$("products")) return;

  $("products").innerHTML = list.map(p => `
    <article class="product">
      <div class="product-photo">
        <span class="product-tag">${safe(p.tag)}</span>

        <button class="product-wish ${wishlist.includes(p.id) ? "active" : ""}"
          onclick="toggleWish('${safe(p.id)}')" aria-label="Wishlist">
          <i data-lucide="heart"></i>
        </button>

        <img
          src="${safe(p.img || "https://placehold.co/500x400/f0f3f6/10243c?text=AR+Electronics")}"
          alt="${safe(p.name)}"
          loading="lazy"
          onerror="this.onerror=null;this.src='https://placehold.co/500x400/f0f3f6/10243c?text=AR+Electronics'">
      </div>

      <div class="product-info">
        <small>${safe(p.cat)}</small>
        <h3>${safe(p.name)}</h3>

        <div class="product-price">
          <b>${money(p.installmentPrice || p.price)} / month</b>
        </div>

        ${p.installmentMonths ? `
          <div class="installment-details">
            <p>
              <span>Advance</span>
              <b>${p.noAdvance ? "No Advance" : money(p.advancePayment)}</b>
            </p>
            <p>
              <span>Duration</span>
              <b>${p.installmentMonths} Months</b>
            </p>
            <p>
              <span>Total Plan</span>
              <b>${money(p.price)}</b>
            </p>
            ${p.availability ? `
              <p>
                <span>Availability</span>
                <b>${safe(p.availability)}</b>
              </p>
            ` : ""}
          </div>
        ` : ""}

        <button class="add" onclick="addCart('${safe(p.id)}')">
          <i data-lucide="shopping-bag"></i> ADD TO CART
        </button>
      </div>
    </article>
  `).join("");

  icons();
}

/* PACKAGES */
function renderPackages() {
  const el = $("storePackages");
  if (!el) return;

  if (!packages.length) {
    el.innerHTML = "";
    return;
  }

  el.innerHTML = `
    <section class="section">
      <div class="section-title">
        <div>
          <span class="eyebrow">SPECIAL OFFERS</span>
          <h2>Our Packages</h2>
        </div>
      </div>

      <div class="package-grid">
        ${packages.map(p => `
          <article class="package-card">
            <h3>${safe(p.name)}</h3>
            <p>${safe(p.items || "")}</p>
            <p>${safe(p.description || "")}</p>
            <strong>${money(p.price)}</strong>
            <button class="add" onclick="orderPackage('${safe(p.id)}')">
              ORDER ON WHATSAPP
            </button>
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

/* CATEGORY, SEARCH AND FILTERS */
function selectCategory(category) {
  selectedCategory = category;
  if ($("filter")) $("filter").value = "All";
  renderProducts();
  $("shop")?.scrollIntoView({ behavior: "smooth" });
}

document.querySelectorAll("[data-cat]").forEach(btn => {
  btn.addEventListener("click", () => selectCategory(btn.dataset.cat));
});

$("search")?.addEventListener("input", renderProducts);

$("filter")?.addEventListener("change", () => {
  selectedCategory = "All";
  renderProducts();
});

$("sort")?.addEventListener("change", renderProducts);

/* CART */
function addCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  const item = cart.find(x => x.id === id);

  if (item) item.qty++;
  else cart.push({ ...p, qty: 1 });

  saveCart();
  renderCart();
  message("Added to cart!");
}

function quantity(id, amount) {
  const item = cart.find(x => x.id === id);
  if (!item) return;

  item.qty += amount;
  cart = cart.filter(x => x.qty > 0);

  saveCart();
  renderCart();
}

function removeCart(id) {
  cart = cart.filter(x => x.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((s, p) => s + p.qty, 0);
  const total = cart.reduce((s, p) => s + p.price * p.qty, 0);

  if ($("cartCount")) $("cartCount").textContent = count;
  if ($("cartTotal")) $("cartTotal").textContent = money(total);

  if ($("cartItems")) {
    $("cartItems").innerHTML = cart.length
      ? cart.map(p => `
        <div class="cart-row">
          <img src="${safe(p.img)}" alt="">
          <div class="cart-row-info">
            <b>${safe(p.name)}</b>
            <small>${p.installmentPrice ? money(p.installmentPrice) + " / month" : money(p.price)}</small>
            ${p.installmentMonths ? `<small>${p.noAdvance ? "No Advance" : "Advance: " + money(p.advancePayment)} · ${p.installmentMonths} Months</small>` : ""}
            <div class="qty">
              <button onclick="quantity('${safe(p.id)}',-1)">−</button>
              ${p.qty}
              <button onclick="quantity('${safe(p.id)}',1)">+</button>
            </div>
          </div>
          <button class="remove" onclick="removeCart('${safe(p.id)}')">✕</button>
        </div>
      `).join("")
      : "<p>Your cart is empty.</p>";
  }

  if ($("goCheckout")) $("goCheckout").disabled = cart.length === 0;
}

/* WISHLIST */
function toggleWish(id) {
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter(x => x !== id);
    message("Removed from wishlist");
  } else {
    wishlist.push(id);
    message("Added to wishlist!");
  }

  saveCart();
  renderProducts();
  renderWishlist();
}

function renderWishlist() {
  if (!$("wishItems")) return;

  $("wishItems").innerHTML = wishlist.length
    ? wishlist.map(id => {
      const p = products.find(x => x.id === id);
      if (!p) return "";

      return `
        <div class="cart-row">
          <img src="${safe(p.img)}" alt="">
          <div class="cart-row-info">
            <b>${safe(p.name)}</b>
            <small>${p.installmentPrice ? money(p.installmentPrice) + " / month" : money(p.price)}</small>
            <button class="add" onclick="addCart('${safe(p.id)}')">ADD TO CART</button>
          </div>
          <button class="remove" onclick="toggleWish('${safe(p.id)}')">✕</button>
        </div>
      `;
    }).join("")
    : "<p>Your wishlist is empty.</p>";
}

/* CHECKOUT */
$("goCheckout")?.addEventListener("click", () => {
  if (!cart.length) return;

  const total = cart.reduce((s, p) => s + p.price * p.qty, 0);
  $("orderTotal").textContent = money(total);

  hidePanel("cartPanel");
  showPanel("checkoutPanel");
});

$("orderForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!cart.length) return;

  const data = new FormData(event.target);
  const customer = Object.fromEntries(data.entries());

  const total = cart.reduce((s, p) => s + p.price * p.qty, 0);
  const orderId = "AR" + Date.now().toString().slice(-8);

  const orderItems = cart.map(p => ({
    productId: p.id,
    name: p.name,
    price: p.price,
    monthlyInstallment: p.installmentPrice || 0,
    advancePayment: p.advancePayment || 0,
    installmentMonths: p.installmentMonths || 0,
    qty: p.qty
  }));

  const order = {
    orderId,
    customer,
    items: orderItems,
    total,
    status: "WhatsApp checkout initiated",
    createdAt: serverTimestamp()
  };

  try {
    await addDoc(collection(db, "orders"), order);
  } catch (err) {
    console.error("Order record could not be saved:", err);
    message("Order log could not be saved. WhatsApp will still open.");
  }

  const lines = [
    "*NEW ORDER - AR ELECTRONICS*",
    "Order ID: " + orderId,
    "",
    "*CUSTOMER DETAILS*",
    "Name: " + customer.name,
    "Phone: " + customer.phone,
    "Email: " + (customer.email || "Not provided"),
    "City: " + customer.city,
    "Address: " + customer.address,
    "Payment: " + customer.payment,
    "",
    "*ORDER ITEMS*",
    ...cart.map(p => {
      if (p.installmentPrice) {
        return [
          p.name + " x " + p.qty,
          "Monthly: " + money(p.installmentPrice),
          "Advance: " + (p.noAdvance ? "No Advance" : money(p.advancePayment)),
          "Duration: " + p.installmentMonths + " months",
          "Plan total: " + money(p.price * p.qty)
        ].join("\n");
      }

      return p.name + " x " + p.qty + " = " + money(p.price * p.qty);
    }),
    "",
    "*TOTAL PLAN VALUE: " + money(total) + "*",
    "Please confirm current availability and installment details."
  ];

  const popup = window.open(
    "https://wa.me/" + SHOP_WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")),
    "_blank"
  );

  if (!popup) {
    message("Allow popups to open WhatsApp.");
    return;
  }

  hidePanel("checkoutPanel");
  cart = [];
  saveCart();
  renderCart();
  event.target.reset();

  message("WhatsApp opened. Press Send to place the order!");
});

/* GLOBAL BUTTON FUNCTIONS */
window.addCart = addCart;
window.quantity = quantity;
window.removeCart = removeCart;
window.toggleWish = toggleWish;

window.orderPackage = id => {
  const p = packages.find(x => x.id === id);
  if (!p) return;

  const msg = `Hello AR Electronics, I want to order this package:
${p.name}
Items: ${p.items || ""}
Price: ${money(p.price)}`;

  window.open(
    "https://wa.me/" + SHOP_WHATSAPP + "?text=" + encodeURIComponent(msg),
    "_blank"
  );
};

/* PANELS AND NAVIGATION */
$("cartOpen")?.addEventListener("click", () => {
  renderCart();
  showPanel("cartPanel");
});

$("wishOpen")?.addEventListener("click", () => {
  renderWishlist();
  showPanel("wishPanel");
});

document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => hidePanel(btn.dataset.close));
});

document.querySelectorAll(".overlay").forEach(panel => {
  panel.addEventListener("click", e => {
    if (e.target === panel) hidePanel(panel.id);
  });
});

$("menuBtn")?.addEventListener("click", () => {
  $("nav")?.classList.toggle("open");
});

$("nav")?.querySelectorAll("a").forEach(a => {
  a.addEventListener("click", () => $("nav")?.classList.remove("open"));
});

if ($("contactWhatsApp")) {
  $("contactWhatsApp").href =
    "https://wa.me/" + SHOP_WHATSAPP +
    "?text=" + encodeURIComponent("Hello AR Electronics! I need product information.");
}

/* START STORE */
subscribeStore().catch(error => {
  console.error("Store startup error:", error);
  setStatus("Store startup error");
});

icons();
