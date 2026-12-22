
import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
 collection, doc, addDoc, setDoc, deleteDoc, onSnapshot, getDoc, getDocs, writeBatch,
 query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const $=id=>document.getElementById(id);
let products=[],packages=[],orders=[];
const money=n=>"Rs. "+Number(n||0).toLocaleString("en-PK");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function status(msg,type=""){const el=$("dashStatus");el.textContent=msg;el.className="status "+type;}
function loginStatus(msg,type=""){const el=$("loginStatus");el.textContent=msg;el.className="status "+type;}
function tab(id){document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("active",x.id===id));document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("active",x.dataset.tab===id));}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>tab(b.dataset.tab)));
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();loginStatus("Signing in…");try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);}catch(err){loginStatus(authError(err),"err");}});
$("logoutBtn").addEventListener("click",()=>signOut(auth));
function authError(e){return e.code==="auth/invalid-credential"?"Email or password is incorrect.":e.code==="auth/unauthorized-domain"?"Add this website domain in Firebase Authentication → Settings → Authorized domains.":e.message||"Login failed.";}
onAuthStateChanged(auth,user=>{
 $("loginCard").classList.toggle("hidden",!!user);$("dashboard").classList.toggle("hidden",!user);$("logoutBtn").classList.toggle("hidden",!user);
 if(user){$("adminEmail").textContent=user.email||"Admin";startData();}else{loginStatus("Sign in with your Firebase admin account.");}
});
let started=false;
function startData(){if(started)return;started=true;status("Connected. Loading products, packages and orders…");
 onSnapshot(collection(db,"products"),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()}));renderProducts();$("totalProducts").textContent=products.length;status("Live data connected","ok");},e=>status("Products: "+e.message,"err"));
 onSnapshot(collection(db,"packages"),snap=>{packages=snap.docs.map(d=>({id:d.id,...d.data()}));renderPackages();$("totalPackages").textContent=packages.length;},e=>status("Packages: "+e.message,"err"));
 onSnapshot(query(collection(db,"orders"),orderBy("createdAt","desc")),snap=>{orders=snap.docs.map(d=>({id:d.id,...d.data()}));renderOrders();$("totalOrders").textContent=orders.length;},e=>{console.error(e);status("Orders: "+e.message,"err");});
}

const importBtn=$("importCatalogBtn");
if(importBtn) importBtn.addEventListener("click",async()=>{
 if(!confirm("Import the reference catalogue into Firestore? Existing products will NOT be deleted.")) return;
 importBtn.disabled=true; importBtn.textContent="Importing…";
 try {
  const response=await fetch("./catalog.json"); if(!response.ok) throw new Error("catalog.json could not be loaded");
  const data=await response.json(); const list=data.products||[];
  for(let i=0;i<list.length;i+=400){ const batch=writeBatch(db); list.slice(i,i+400).forEach(p=>{const {id,...record}=p;batch.set(doc(db,"products",id),{...record,createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});}); await batch.commit(); }
  status(`${list.length} reference products imported. Existing unrelated products were kept.`,"ok");
 } catch(error){status("Catalog import failed: "+error.message,"err");}
 finally {importBtn.disabled=false;importBtn.textContent="Import Reference Catalogue";}
});

function renderProducts(){$("productList").innerHTML=products.map(p=>`<tr><td>${p.imageUrl?`<img class="thumb" src="${esc(p.imageUrl)}" alt="">`:"—"}</td><td><b>${esc(p.name)}</b><br><small>${esc(p.tag||"")}</small></td><td>${esc(p.category)}</td><td><b>${money(p.monthlyInstallment ?? p.installmentPrice)} / month</b><br><small>${Number(p.installmentMonths||p.months||0)} months • ${p.noAdvance?"No Advance":(p.advancePayment?"Advance "+money(p.advancePayment):"Advance not listed")}</small><br><small>${esc(p.availability||"In stock")}</small></td><td><div class="actions"><button class="btn light" data-edit-product="${p.id}">Edit</button><button class="btn red" data-delete-product="${p.id}">Delete</button></div></td></tr>`).join("")||'<tr><td colspan="5">No products yet. Add your first product above.</td></tr>';
 document.querySelectorAll("[data-edit-product]").forEach(b=>b.onclick=()=>editProduct(b.dataset.editProduct));document.querySelectorAll("[data-delete-product]").forEach(b=>b.onclick=()=>removeProduct(b.dataset.deleteProduct));}
function clearProduct(){$("productForm").reset();$("productId").value="";$("productHeading").textContent="Add Product";$("saveProduct").textContent="Save Product";}
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;$("productId").value=id;$("pName").value=p.name||"";$("pCategory").value=p.category||"Other Electronics";$("pMonthly").value=p.monthlyInstallment??p.installmentPrice??"";$("pMonths").value=p.installmentMonths??p.months??"";$("pAdvance").value=p.advancePayment??p.advance??0;$("pNoAdvance").value=String(!!p.noAdvance);$("pAvailability").value=p.availability||"In stock";$("pSourceUrl").value=p.sourceUrl||"";$("pImage").value=p.imageUrl||"";$("pTag").value=p.tag||"FEATURED";$("pDescription").value=p.description||"";$("productHeading").textContent="Edit Product";$("saveProduct").textContent="Update Product";tab("products");window.scrollTo({top:0,behavior:"smooth"});}
$("cancelEdit").onclick=clearProduct;
$("productForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("productId").value;const noAdvance=$("pNoAdvance").value==="true";const data={name:$("pName").value.trim(),category:$("pCategory").value,monthlyInstallment:Number($("pMonthly").value),installmentMonths:Number($("pMonths").value),advancePayment:noAdvance?0:Number($("pAdvance").value||0),noAdvance,imageUrl:$("pImage").value.trim(),sourceUrl:$("pSourceUrl").value.trim(),availability:$("pAvailability").value,tag:$("pTag").value,description:$("pDescription").value.trim(),updatedAt:serverTimestamp(),active:true};try{if(id)await setDoc(doc(db,"products",id),data,{merge:true});else await addDoc(collection(db,"products"),{...data,createdAt:serverTimestamp()});clearProduct();status(id?"Product updated.":"Product added to live website.","ok");}catch(err){status("Could not save product: "+err.message,"err");}});
async function removeProduct(id){const p=products.find(x=>x.id===id);if(!p||!confirm(`Delete "${p.name}" from the website?`))return;try{await deleteDoc(doc(db,"products",id));status("Product deleted.","ok");}catch(e){status("Delete failed: "+e.message,"err");}}
function renderPackages(){$("packageList").innerHTML=packages.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.items)}</td><td>${money(p.price)}</td><td><div class="actions"><button class="btn light" data-edit-package="${p.id}">Edit</button><button class="btn red" data-delete-package="${p.id}">Delete</button></div></td></tr>`).join("")||'<tr><td colspan="4">No packages yet.</td></tr>';
 document.querySelectorAll("[data-edit-package]").forEach(b=>b.onclick=()=>{const p=packages.find(x=>x.id===b.dataset.editPackage);$("packageId").value=p.id;$("pkgName").value=p.name;$("pkgItems").value=p.items;$("pkgPrice").value=p.price;$("pkgDescription").value=p.description||"";});
 document.querySelectorAll("[data-delete-package]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this package?"))try{await deleteDoc(doc(db,"packages",b.dataset.deletePackage));status("Package deleted.","ok");}catch(e){status(e.message,"err");}});}
$("packageForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("packageId").value;const data={name:$("pkgName").value.trim(),items:$("pkgItems").value.trim(),price:Number($("pkgPrice").value),description:$("pkgDescription").value.trim(),updatedAt:serverTimestamp()};try{if(id)await setDoc(doc(db,"packages",id),data,{merge:true});else await addDoc(collection(db,"packages"),{...data,createdAt:serverTimestamp()});$("packageForm").reset();$("packageId").value="";status("Package saved.","ok");}catch(err){status("Package save failed: "+err.message,"err");}});
$("clearPackage").onclick=()=>$("packageForm").reset();
function renderOrders(){$("orderList").innerHTML=orders.map(o=>`<tr><td>${esc(o.orderId||o.id)}</td><td>${esc(o.customer?.name)}</td><td>${esc(o.customer?.phone)}</td><td>${(o.items||[]).map(i=>`${esc(i.name)} — ${money(i.monthlyInstallment||0)}/month × ${Number(i.installmentMonths||0)} months`).join("<br>")}</td><td>${esc(o.status||"New")}</td><td>${o.createdAt?.toDate?o.createdAt.toDate().toLocaleString():"—"}</td></tr>`).join("")||'<tr><td colspan="6">No orders recorded yet.</td></tr>';}
