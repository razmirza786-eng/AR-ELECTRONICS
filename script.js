
import { db } from "./firebase.js";
import {
  collection, doc, getDocs, onSnapshot, addDoc, serverTimestamp,
  query, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* AR ELECTRONICS STOREFRONT — products/packages/settings load from Firestore */
const SHOP_WHATSAPP = "923453052048";
const $ = id => document.getElementById(id);
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");
let products = [];
let packages = [];
let settings = {};
let cart = load("arCart");
let wishlist = load("arWishlist");
let selectedCategory = "All";
let toastTimer;

function load(key) {
  try { const d = JSON.parse(localStorage.getItem(key)); return Array.isArray(d) ? d : []; }
  catch { return []; }
}
function saveCart() {
  localStorage.setItem("arCart", JSON.stringify(cart));
  localStorage.setItem("arWishlist", JSON.stringify(wishlist));
}
function icons() { if (window.lucide) window.lucide.createIcons(); }
function message(msg) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = msg; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function showPanel(id) { $(id)?.classList.add("show"); }
function hidePanel(id) { $(id)?.classList.remove("show"); }
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function normalizeProduct(d) {
  const p = d.data();
  return { id:d.id, name:p.name || "", cat:p.category || p.cat || "Other Electronics",
    monthlyInstallment:Number(p.monthlyInstallment ?? p.installmentPrice ?? 0),
    installmentMonths:Number(p.installmentMonths || p.months || 0),
    advancePayment:Number(p.advancePayment || p.advance || 0),
    noAdvance:p.noAdvance===true || ((p.advancePayment ?? p.advance) !== undefined && Number(p.advancePayment ?? p.advance)===0),
    availability:p.availability || (p.inStock===false ? "Out of stock" : "In stock"),
    sourceUrl:p.sourceUrl || "", description:p.description || "", tag:p.tag || "FEATURED",
    img:p.imageUrl || p.img || "", categories:Array.isArray(p.categories)?p.categories:[p.category || p.cat || "Other Electronics"], active:p.active !== false };
}
function setStatus(text, ok=false) {
  const el = $("connectionStatus");
  if (el) { el.textContent=text; el.classList.toggle("online",ok); }
}
function subscribeStore() {
  onSnapshot(collection(db,"products"), async snap => {
    if (snap.empty) {
      try { const response=await fetch("./catalog.json"); const catalog=await response.json(); products=(catalog.products||[]).map(p=>({...p,id:p.id,cat:p.category,categories:p.categories||[p.category],img:p.imageUrl||"",active:true})); }
      catch(error) { console.error("Catalog fallback:",error); products=[]; }
    } else {
      products = snap.docs.map(normalizeProduct).filter(p=>p.active !== false);
    }
    // Existing cart references are refreshed to current price/title.
    cart = cart.map(item => { const fresh=products.find(p=>p.id===item.id); return fresh ? {...fresh,qty:item.qty} : item; })
      .filter(item=>products.some(p=>p.id===item.id));
    wishlist = wishlist.filter(id=>products.some(p=>p.id===id));
    saveCart(); renderProducts(); renderCart(); renderWishlist();
    setStatus("Store connected",true);
  }, err => { console.error(err); setStatus("Store connection error — check Firestore rules"); });
  onSnapshot(collection(db,"packages"), snap => {
    packages = snap.docs.map(d=>({id:d.id,...d.data()})); renderPackages();
  }, err => console.error("Packages:",err));
  onSnapshot(doc(db,"settings","store"), snap => {
    settings = snap.exists()?snap.data():{};
    if(settings.whatsapp) { /* shop number is intentionally controlled in source */ }
  }, err => console.error("Settings:",err));
}
function renderProducts() {
  const queryText=$("search")?.value.trim().toLowerCase() || "";
  const category=$("filter")?.value || "All";
  const sort=$("sort")?.value || "featured";
  let list=products.filter(p=>
    ((selectedCategory==="All")||(p.categories||[p.cat]).includes(selectedCategory)) &&
    ((category==="All")||(p.categories||[p.cat]).includes(category)) &&
    (p.name.toLowerCase().includes(queryText)||p.cat.toLowerCase().includes(queryText)||p.description.toLowerCase().includes(queryText))
  );
  if(sort==="low") list.sort((a,b)=>a.monthlyInstallment-b.monthlyInstallment);
  if(sort==="high") list.sort((a,b)=>b.monthlyInstallment-a.monthlyInstallment);
  $("resultCount").textContent=list.length+" PRODUCTS";
  $("noResults").hidden=list.length!==0;
  $("products").innerHTML=list.map(p=>`
    <article class="product">
      <div class="product-photo">
        <span class="product-tag">${safe(p.tag)}</span>
        <button class="product-wish ${wishlist.includes(p.id)?"active":""}" onclick="toggleWish('${p.id}')" aria-label="Wishlist"><i data-lucide="heart"></i></button>
        <img src="${safe(p.img || "https://placehold.co/500x400/f0f3f6/10243c?text=AR+Electronics")}" alt="${safe(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='https://placehold.co/500x400/f0f3f6/10243c?text=AR+Electronics'">
      </div>
      <div class="product-info">
        <small>${safe(p.cat)}</small><h3>${safe(p.name)}</h3>
        <div class="product-price"><b>${p.monthlyInstallment ? money(p.monthlyInstallment)+" / month" : "Installment details coming soon"}</b></div>
        ${p.installmentMonths ? `<small class="plan-meta">${p.installmentMonths} Months</small>` : ""}
        <small class="plan-meta">${p.noAdvance ? "No Advance" : (p.advancePayment ? "Advance: "+money(p.advancePayment) : "Advance details not listed")}</small>
        <small class="stock-label ${p.availability.toLowerCase().includes('out')?'out':''}">${safe(p.availability)}</small>
        <button class="add" onclick="addCart('${p.id}')" ${p.availability.toLowerCase().includes('out')?'disabled':''}><i data-lucide="shopping-bag"></i> ENQUIRE / ORDER</button>
      </div>
    </article>`).join("");
  icons();
}
function renderPackages() {
  const el=$("storePackages"); if(!el) return;
  if(!packages.length) { el.innerHTML=""; return; }
  el.innerHTML=`<section class="section"><div class="section-title"><div><span class="eyebrow">SPECIAL OFFERS</span><h2>Our Packages</h2></div></div>
  <div class="package-grid">${packages.map(p=>`<article class="package-card"><h3>${safe(p.name)}</h3><p>${safe(p.items||"")}</p><p>${safe(p.description||"")}</p><strong>Ask for monthly plan</strong><button class="add" onclick="orderPackage('${p.id}')">ENQUIRE ON WHATSAPP</button></article>`).join("")}</div></section>`;
}
function selectCategory(category) {
  selectedCategory=category; $("filter").value="All"; renderProducts(); $("shop").scrollIntoView({behavior:"smooth"});
}
document.querySelectorAll("[data-cat]").forEach(btn=>btn.addEventListener("click",()=>selectCategory(btn.dataset.cat)));
$("search").addEventListener("input",renderProducts);
$("filter").addEventListener("change",()=>{selectedCategory="All";renderProducts();});
$("sort").addEventListener("change",renderProducts);

function addCart(id) {
  const p=products.find(x=>x.id===id); if(!p) return;
  const item=cart.find(x=>x.id===id);
  if(item) item.qty++; else cart.push({...p,qty:1});
  saveCart(); renderCart(); message("Added to cart!");
}
function quantity(id,amount) {
  const item=cart.find(x=>x.id===id); if(!item) return;
  item.qty+=amount; cart=cart.filter(x=>x.qty>0); saveCart(); renderCart();
}
function removeCart(id) { cart=cart.filter(x=>x.id!==id); saveCart(); renderCart(); }
function renderCart() {
  const count=cart.reduce((s,p)=>s+p.qty,0);
  $("cartCount").textContent=count; $("cartTotal").textContent="Installment plans";
  $("cartItems").innerHTML=cart.length?cart.map(p=>`
    <div class="cart-row"><img src="${safe(p.img)}" alt=""><div class="cart-row-info"><b>${safe(p.name)}</b><small>${p.monthlyInstallment?money(p.monthlyInstallment)+" / month":"Installment details pending"} • ${p.installmentMonths||"—"} months</small><small>${p.noAdvance?"No Advance":(p.advancePayment?"Advance: "+money(p.advancePayment):"Advance not listed")}</small>
    <div class="qty"><button onclick="quantity('${p.id}',-1)">−</button>${p.qty}<button onclick="quantity('${p.id}',1)">+</button></div></div>
    <button class="remove" onclick="removeCart('${p.id}')">✕</button></div>`).join(""):"<p>Your cart is empty.</p>";
  $("goCheckout").disabled=cart.length===0;
}
function toggleWish(id) {
  if(wishlist.includes(id)) { wishlist=wishlist.filter(x=>x!==id); message("Removed from wishlist"); }
  else { wishlist.push(id); message("Added to wishlist!"); }
  saveCart(); renderProducts(); renderWishlist();
}
function renderWishlist() {
  $("wishItems").innerHTML=wishlist.length?wishlist.map(id=>{
    const p=products.find(x=>x.id===id); if(!p) return "";
    return `<div class="cart-row"><img src="${safe(p.img)}" alt=""><div class="cart-row-info"><b>${safe(p.name)}</b><small>${p.monthlyInstallment?money(p.monthlyInstallment)+" / month":"Installment details pending"} • ${p.installmentMonths||"—"} months</small><small>${p.noAdvance?"No Advance":(p.advancePayment?"Advance: "+money(p.advancePayment):"Advance not listed")}</small><button class="add" onclick="addCart('${p.id}')">ADD TO CART</button></div><button class="remove" onclick="toggleWish('${p.id}')">✕</button></div>`;
  }).join(""):"<p>Your wishlist is empty.</p>";
}
$("goCheckout").addEventListener("click",()=>{
  if(!cart.length) return;
  $("orderTotal").textContent="Monthly installment plans — confirm details with AR Electronics";
  hidePanel("cartPanel"); showPanel("checkoutPanel");
});
$("orderForm").addEventListener("submit",async event=>{
  event.preventDefault(); if(!cart.length) return;
  const data=new FormData(event.target), customer=Object.fromEntries(data.entries());
  const orderId="AR"+Date.now().toString().slice(-8);
  const order={orderId,customer,items:cart.map(p=>({productId:p.id,name:p.name,monthlyInstallment:p.monthlyInstallment,installmentMonths:p.installmentMonths,advancePayment:p.advancePayment,noAdvance:p.noAdvance,qty:p.qty})),status:"WhatsApp checkout initiated",createdAt:serverTimestamp()};
  try { await addDoc(collection(db,"orders"),order); }
  catch(err) { console.error("Order record could not be saved:",err); message("Order log could not be saved. WhatsApp will still open."); }
  const lines=["*NEW ORDER - AR ELECTRONICS*","Order ID: "+orderId,"","*CUSTOMER DETAILS*",
    "Name: "+customer.name,"Phone: "+customer.phone,"Email: "+(customer.email||"Not provided"),
    "City: "+customer.city,"Address: "+customer.address,"Payment: "+customer.payment,"","*ORDER ITEMS*",
    ...cart.map(p=>p.name+" x "+p.qty+" | "+(p.monthlyInstallment?money(p.monthlyInstallment)+" / month":"Installment rate not listed")+" | "+(p.installmentMonths||"—")+" months | "+(p.noAdvance?"No advance":(p.advancePayment?"Advance "+money(p.advancePayment):"Advance not listed"))),"","Please confirm availability and delivery."];
  const popup=window.open("https://wa.me/"+SHOP_WHATSAPP+"?text="+encodeURIComponent(lines.join("\n")),"_blank");
  if(!popup) { message("Allow popups to open WhatsApp."); return; }
  hidePanel("checkoutPanel"); cart=[]; saveCart(); renderCart(); event.target.reset();
  message("WhatsApp opened. Press Send to place the order!");
});
window.addCart=addCart; window.quantity=quantity; window.removeCart=removeCart; window.toggleWish=toggleWish;
window.orderPackage=id=>{
  const p=packages.find(x=>x.id===id); if(!p) return;
  const msg=`Hello AR Electronics, I want to order this package:\n${p.name}\nItems: ${p.items||""}\nPlease share available monthly installment, advance and duration.`;
  window.open("https://wa.me/"+SHOP_WHATSAPP+"?text="+encodeURIComponent(msg),"_blank");
};
$("cartOpen").addEventListener("click",()=>{renderCart();showPanel("cartPanel");});
$("wishOpen").addEventListener("click",()=>{renderWishlist();showPanel("wishPanel");});
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>hidePanel(btn.dataset.close)));
document.querySelectorAll(".overlay").forEach(panel=>panel.addEventListener("click",e=>{if(e.target===panel)hidePanel(panel.id);}));
$("menuBtn").addEventListener("click",()=>$("nav").classList.toggle("open"));
$("nav").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>$("nav").classList.remove("open")));
$("contactWhatsApp").href="https://wa.me/"+SHOP_WHATSAPP+"?text="+encodeURIComponent("Hello AR Electronics! I need product information.");
subscribeStore();
icons();
