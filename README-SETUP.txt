
AR ELECTRONICS — INSTALLMENT CATALOG WEBSITE
============================================

FILES
-----
index.html       Public AR Electronics storefront
style.css        Responsive storefront styling
script.js        Firestore products, search, categories, cart, wishlist and WhatsApp checkout
catalog.json     118 installment catalogue entries used as storefront fallback and admin import
admin.html       Firebase admin login and dashboard
admin.js         Firebase Authentication and Firestore admin functions
firebase.js      Existing AR Electronics Firebase project connection
firestore.rules  Existing Firestore security rules
favicon.svg      AR Electronics browser icon
CATALOG-IMPORT-NOTES.txt  Catalogue and import notes

WHAT THIS VERSION DOES
----------------------
- AR Electronics branding and Firebase project are retained.
- Product cards show monthly installment, plan duration, advance / no advance and availability.
- Product cash prices are not shown on the public storefront or WhatsApp product order summary.
- Includes 118 catalogue records based on the public Karachi Electronics product listing checked
  on 22 Dec 2026. Reconfirm rates and stock before taking orders; these may change.
- If Firestore has no products, the storefront reads catalog.json so products appear immediately.
- Admin Dashboard includes an Import Reference Catalogue button. After login, use it to add the
  catalogue records to Firestore. Existing products are not deleted by this import.
- Admin can add, edit and delete products; images are public image URLs (no Firebase Storage).
- Firebase Auth login, existing orders, packages, Firestore configuration and WhatsApp checkout
  are retained.

GITHUB UPLOAD
-------------
1. Extract this ZIP on your computer.
2. Open your GitHub repository and upload the FILES INSIDE the extracted folder to the repository
   root (not the containing folder).
3. Replace same-named files when GitHub asks. Keep all files together in the root.
4. Commit changes. Netlify should deploy automatically.
5. Open the live website and press Ctrl+F5.

ADMIN CATALOG IMPORT
--------------------
1. Open https://ar-electronics-wt7c.netlify.app/admin.html
2. Sign in using your existing Firebase admin email and password.
3. Open Products and click Import Reference Catalogue.
4. Confirm the import. It adds the 118 catalogue records; it does not delete unrelated existing
   Firestore products.
5. Add AR-owned or licensed public image URLs to products through the dashboard.

FIREBASE
--------
The Firebase project configuration is unchanged. Do not replace firebase.js with a new project.
Do not delete Firestore products or change security rules as part of the GitHub upload.
The Firestore rules still require the authorized admin UID configured in firestore.rules.

IMPORTANT
---------
The reference website's rates and availability can change. Verify them with the seller before
publishing or accepting orders. Product photos and banners are not copied; add AR-owned or licensed
images in the admin dashboard. The public storefront uses monthly installment, duration and
advance fields only; it does not calculate a plan from cash price.
