# Yakkalamulla Tea Factory Website

A responsive Next.js starter for the Yakkalamulla Tea Factory website.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project files

- `src/app/layout.tsx` contains the shared site header, footer, and page metadata.
- `src/app/page.tsx` contains the homepage sections.
- `src/app/globals.css` contains the responsive site styles.
- `src/app/our-teas/page.jsx` reads the public tea catalogue from Firestore.
- `src/app/admin/page.jsx` is the sign-in protected product and inventory dashboard (`/admin`).
- `firestore.rules` contains the public read and role-based product access rules.

## Connect the product dashboard to Firebase

The Firebase web app configuration is already set in `src/lib/firebase.js`. The
web API key identifies the Firebase app; access to products is enforced by
Firestore Security Rules.

1. In Firebase Console, open **Firestore Database** and create the database if
   it has not been created yet. Then open **Authentication → Sign-in method**,
   enable **Email/Password**, and create one account for the super admin under
   the Users tab.
2. In **Firestore Database → Rules**, publish the rules from `firestore.rules`.
   If the Firebase CLI is installed and signed in, run:

   ```bash
   firebase deploy --project yakkalamulla-tea-factory --only firestore:rules
   ```

3. In Firestore, create a `staff` collection. Create a document whose document
   ID is the super admin's Firebase Authentication **UID**, with this field:

   ```text
   role: "superAdmin" (string)
   ```

4. Create each admin account in Firebase Authentication, then add a `staff`
   document using that account's UID and `role: "admin"`. Only the project
   owner should assign these roles in the Firebase Console; the app does not
   allow users to change staff roles.
5. Sign in at `/admin`. The super admin can import the eight products currently
   shown on the tea page, then add, edit, and delete products. Admin accounts
   can edit existing products only. Changes appear on `/our-teas` automatically.

Product records are stored in the Firestore `products` collection. Everyone can
read that public catalogue. Firestore rules permit only admins to update product
records and only super admins to create or delete them.

## Product stock management

Each product has a `stockQuantity` field, which stores the number of available packs
or units. Admins can open **Admin → Inventory** to update quantities. The dashboard
labels a product as **Out of stock** when the quantity is zero and **Low stock** when
it is between 1 and 10. Customers can see availability on the Our Teas and Wholesale
pages. The wholesale cart prevents customers from adding more units than the available
quantity and blocks inquiry submission when a saved cart quantity is no longer valid.

After deploying the updated Firestore rules, open **Admin → Inventory** and enter the
real opening quantity for every existing product. Existing product records without a
`stockQuantity` field are treated as zero until an admin sets their quantity. Starter
products imported by the admin begin at zero because the real factory stock must be
entered rather than guessed.

A wholesale inquiry is a request for a quotation, not a confirmed sale. Therefore,
submitting an inquiry does not automatically reduce stock. Admins should update stock
when an order is confirmed, dispatched, or a stock count is completed.

## Checks

```bash
npm run lint
npm run build
```

