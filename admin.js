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
const starterProducts = [
{id:1,name:"iPhone 16 Pro Max",cat:"Mobiles",price:449999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=600"},
{id:2,name:"Samsung Galaxy S25",cat:"Mobiles",price:249999,tag:"NEW",img:"https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600"},
{id:3,name:"Xiaomi Redmi Smartphone",cat:"Mobiles",price:64999,tag:"DEAL",img:"https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600"},
{id:4,name:"Apple MacBook Air",cat:"Laptops",price:289999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600"},
{id:5,name:"Dell Inspiron Laptop",cat:"Laptops",price:179999,tag:"DEAL",img:"https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600"},
{id:6,name:"HP Business Laptop",cat:"Laptops",price:154999,tag:"FEATURED",img:"https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600"},
{id:7,name:"Lenovo ThinkPad",cat:"Laptops",price:139999,tag:"DEAL",img:"https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600"},
{id:8,name:"Desktop Computer",cat:"Computers",price:119999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600"},
{id:9,name:"Gaming Monitor",cat:"Computers",price:79999,tag:"NEW",img:"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600"},
{id:10,name:"Wireless Keyboard",cat:"Computers",price:8999,tag:"DEAL",img:"https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600"},
{id:11,name:"Samsung Smart LED TV",cat:"Televisions",price:189999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=600"},
{id:12,name:"Sony 4K Smart TV",cat:"Televisions",price:229999,tag:"NEW",img:"https://images.unsplash.com/photo-1593784991095-a205069470b6?w=600"},
{id:13,name:"Haier Refrigerator",cat:"Appliances",price:139999,tag:"DEAL",img:"https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=600"},
{id:14,name:"Washing Machine",cat:"Appliances",price:89999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=600"},
{id:15,name:"Air Conditioner",cat:"Appliances",price:159999,tag:"FEATURED",img:"https://images.unsplash.com/photo-1631545806609-8d8f6b3c0a5c?w=600"},
{id:16,name:"Microwave Oven",cat:"Appliances",price:32999,tag:"DEAL",img:"https://images.unsplash.com/photo-1585659722983-3a675dabf23d?w=600"},
{id:17,name:"Sony Wireless Headphones",cat:"Audio",price:45999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"},
{id:18,name:"Bluetooth Speaker",cat:"Audio",price:12999,tag:"DEAL",img:"https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600"},
{id:19,name:"Wireless Earbuds",cat:"Audio",price:9999,tag:"NEW",img:"https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?w=600"},
{id:20,name:"Gaming Controller",cat:"Gaming",price:17999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=600"},
{id:21,name:"Gaming Headset",cat:"Gaming",price:14999,tag:"DEAL",img:"https://images.unsplash.com/photo-1599669454699-248893623440?w=600"},
{id:22,name:"Smart Watch",cat:"Accessories",price:24999,tag:"NEW",img:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"},
{id:23,name:"Power Bank",cat:"Accessories",price:7999,tag:"POPULAR",img:"https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=600"},
{id:24,name:"Mobile Charger",cat:"Accessories",price:2499,tag:"DEAL",img:"https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600"}
];
async function seedStarterCatalogueIfEmpty(){
 const existing=await getDocs(collection(db,"products"));
 if(!existing.empty) return;
 const batch=writeBatch(db);
 starterProducts.forEach(p=>{
   const ref=doc(collection(db,"products"));
   batch.set(ref,{name:p.name,category:p.cat,price:p.price,installmentPrice:0,imageUrl:p.img,tag:p.tag,description:"",active:true,createdAt:serverTimestamp()});
 });
 await batch.commit();
 status("Original sample catalogue imported. You can edit or remove these products.","ok");
}

function startData(){if(started)return;started=true;status("Connected. Loading products, packages and orders…");
 seedStarterCatalogueIfEmpty().catch(e=>status("Initial catalogue import: "+e.message,"err"));
 onSnapshot(collection(db,"products"),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()}));renderProducts();$("totalProducts").textContent=products.length;status("Live data connected","ok");},e=>status("Products: "+e.message,"err"));
 onSnapshot(collection(db,"packages"),snap=>{packages=snap.docs.map(d=>({id:d.id,...d.data()}));renderPackages();$("totalPackages").textContent=packages.length;},e=>status("Packages: "+e.message,"err"));
 onSnapshot(query(collection(db,"orders"),orderBy("createdAt","desc")),snap=>{orders=snap.docs.map(d=>({id:d.id,...d.data()}));renderOrders();$("totalOrders").textContent=orders.length;},e=>{console.error(e);status("Orders: "+e.message,"err");});
 getDoc(doc(db,"settings","store")).then(s=>{if(s.exists()){const v=s.data();$("downPayment").value=v.downPayment??10000;$("duration").value=String(v.duration??3);$("extraCharges").value=v.extraCharges??0;}}).catch(e=>status("Settings: "+e.message,"err"));
}
function renderProducts(){$("productList").innerHTML=products.map(p=>`<tr><td>${p.imageUrl?`<img class="thumb" src="${esc(p.imageUrl)}" alt="">`:"—"}</td><td><b>${esc(p.name)}</b><br><small>${esc(p.tag||"")}</small></td><td>${esc(p.category)}</td><td>${money(p.price)}</td><td><div class="actions"><button class="btn light" data-edit-product="${p.id}">Edit</button><button class="btn red" data-delete-product="${p.id}">Delete</button></div></td></tr>`).join("")||'<tr><td colspan="5">No products yet. Add your first product above.</td></tr>';
 document.querySelectorAll("[data-edit-product]").forEach(b=>b.onclick=()=>editProduct(b.dataset.editProduct));document.querySelectorAll("[data-delete-product]").forEach(b=>b.onclick=()=>removeProduct(b.dataset.deleteProduct));}
function clearProduct(){$("productForm").reset();$("productId").value="";$("productHeading").textContent="Add Product";$("saveProduct").textContent="Save Product";}
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;$("productId").value=id;$("pName").value=p.name||"";$("pCategory").value=p.category||"Other Electronics";$("pPrice").value=p.price||0;$("pInstallment").value=p.installmentPrice||"";$("pImage").value=p.imageUrl||"";$("pTag").value=p.tag||"FEATURED";$("pDescription").value=p.description||"";$("productHeading").textContent="Edit Product";$("saveProduct").textContent="Update Product";tab("products");window.scrollTo({top:0,behavior:"smooth"});}
$("cancelEdit").onclick=clearProduct;
$("productForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("productId").value;const data={name:$("pName").value.trim(),category:$("pCategory").value,price:Number($("pPrice").value),installmentPrice:Number($("pInstallment").value||0),imageUrl:$("pImage").value.trim(),tag:$("pTag").value,description:$("pDescription").value.trim(),updatedAt:serverTimestamp(),active:true};try{if(id)await setDoc(doc(db,"products",id),data,{merge:true});else await addDoc(collection(db,"products"),{...data,createdAt:serverTimestamp()});clearProduct();status(id?"Product updated.":"Product added to live website.","ok");}catch(err){status("Could not save product: "+err.message,"err");}});
async function removeProduct(id){const p=products.find(x=>x.id===id);if(!p||!confirm(`Delete "${p.name}" from the website?`))return;try{await deleteDoc(doc(db,"products",id));status("Product deleted.","ok");}catch(e){status("Delete failed: "+e.message,"err");}}
function renderPackages(){$("packageList").innerHTML=packages.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.items)}</td><td>${money(p.price)}</td><td><div class="actions"><button class="btn light" data-edit-package="${p.id}">Edit</button><button class="btn red" data-delete-package="${p.id}">Delete</button></div></td></tr>`).join("")||'<tr><td colspan="4">No packages yet.</td></tr>';
 document.querySelectorAll("[data-edit-package]").forEach(b=>b.onclick=()=>{const p=packages.find(x=>x.id===b.dataset.editPackage);$("packageId").value=p.id;$("pkgName").value=p.name;$("pkgItems").value=p.items;$("pkgPrice").value=p.price;$("pkgDescription").value=p.description||"";});
 document.querySelectorAll("[data-delete-package]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this package?"))try{await deleteDoc(doc(db,"packages",b.dataset.deletePackage));status("Package deleted.","ok");}catch(e){status(e.message,"err");}});}
$("packageForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("packageId").value;const data={name:$("pkgName").value.trim(),items:$("pkgItems").value.trim(),price:Number($("pkgPrice").value),description:$("pkgDescription").value.trim(),updatedAt:serverTimestamp()};try{if(id)await setDoc(doc(db,"packages",id),data,{merge:true});else await addDoc(collection(db,"packages"),{...data,createdAt:serverTimestamp()});$("packageForm").reset();$("packageId").value="";status("Package saved.","ok");}catch(err){status("Package save failed: "+err.message,"err");}});
$("clearPackage").onclick=()=>$("packageForm").reset();
$("settingsForm").addEventListener("submit",async e=>{e.preventDefault();const data={downPayment:Number($("downPayment").value),duration:Number($("duration").value),extraCharges:Number($("extraCharges").value),updatedAt:serverTimestamp()};try{await setDoc(doc(db,"settings","store"),data,{merge:true});status("Installment settings saved.","ok");}catch(err){status("Settings save failed: "+err.message,"err");}});
$("calculate").onclick=()=>{const price=Number($("calcPrice").value),down=Number($("calcDown").value),months=Number($("calcMonths").value),extra=Number($("extraCharges").value||0);if(price<=0||down<0||down>=price){$("calcResult").textContent="Enter a valid price and down payment.";return;}const monthly=Math.ceil(((price-down)*(1+extra/100))/months);$("calcResult").textContent="Monthly Installment: "+money(monthly);};
function renderOrders(){$("orderList").innerHTML=orders.map(o=>`<tr><td>${esc(o.orderId||o.id)}</td><td>${esc(o.customer?.name)}</td><td>${esc(o.customer?.phone)}</td><td>${money(o.total)}</td><td>${esc(o.status||"New")}</td><td>${o.createdAt?.toDate?o.createdAt.toDate().toLocaleString():"—"}</td></tr>`).join("")||'<tr><td colspan="6">No orders recorded yet.</td></tr>';}
