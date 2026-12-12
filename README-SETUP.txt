AR ELECTRONICS — FIREBASE CONNECTED WEBSITE
===========================================

FILES
-----
index.html       Public storefront
style.css        Original storefront styling + package styles
script.js        Firestore-powered storefront, cart, wishlist and WhatsApp checkout
admin.html       Admin login + management dashboard
admin.js         Firebase Authentication + Firestore admin functions
firebase.js      Your Firebase project connection
firestore.rules  Firestore security rules
README-SETUP.txt This guide

WHAT IS CONNECTED
-----------------
- Products: admin add/edit/delete -> immediately appear on storefront.
- Packages: admin add/edit/delete -> appear on storefront.
- Installment settings: saved in Firestore and calculator uses the current extra-charge setting.
- Orders: checkout initiation is recorded in Firestore and sent to WhatsApp.
- Admin login: Firebase Authentication (no hard-coded demo password).
- Product photos: paste an externally hosted public image URL. This is the selected free option;
  Firebase Storage is NOT used, and no Blaze upgrade is needed for product image uploads.

IMPORTANT FIREBASE SETUP (ONE TIME)
-----------------------------------
1. Open Firebase Console and select project: ar-electronics-6e592.
2. Authentication -> Sign-in method -> enable Email/Password.
3. Authentication -> Users -> add/create your admin email and password.
4. Firestore Database -> Rules -> paste the complete contents of firestore.rules -> Publish.
   The rules allow admin writes only for UID:
   FKpWT38E3dN1A5CUiePbvUZZu7T2
   Make sure the Firebase Authentication admin account you sign in with has this exact UID.
   If it does not, replace the UID in firestore.rules with the actual admin user's UID, then Publish.
5. Authentication -> Settings -> Authorized domains:
   ensure localhost and your deployed hosting domain are listed.
6. No Storage setup and no billing upgrade are required for this version.

RUN LOCALLY
-----------
Do NOT double-click index.html (Firebase ES modules need a local web server).
In VS Code:
- Open this extracted folder.
- Install/use the Live Server extension.
- Right-click index.html -> Open with Live Server.
- Open admin.html from the same local server to sign in.

DEPLOY TO FIREBASE HOSTING
-------------------------
Put all these files in the Hosting public folder (commonly public/), then deploy with Firebase CLI:
  firebase deploy --only hosting
If Firebase Hosting is already initialized in your project, copy these files into its configured
public directory before deploying. Keep firebase.js alongside index.html and admin.html.

HOW TO ADD A PRODUCT
--------------------
Admin Dashboard -> Products -> fill product name/category/prices.
For image, paste a publicly accessible https image URL.
Click Save Product. It should appear on the public website without editing script.js.

SECURITY NOTES
-------------
- Never publish your admin password in code.
- firebase.js contains the standard Firebase web app config; Firebase web config is not a password.
- Firestore security is enforced by firestore.rules. Do not publish permissive test rules.
- The provided admin rule uses the known admin UID from the prior setup. Verify it matches the
  account in Authentication -> Users before relying on the dashboard.
- WhatsApp orders are logged when checkout opens WhatsApp; the site cannot know whether the
  customer subsequently pressed Send in WhatsApp.
