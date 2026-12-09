"use client";

import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { teaCategories, teaProductSeeds } from "@/lib/tea-products";
import Link from "next/link";
import "./admin.css";

const emptyForm = {
  name: "",
  category: teaCategories[0],
  price: "",
  rating: "",
  weight: "",
  image: "",
  description: "",
};

export default function AdminDashboard() {
  const [authState, setAuthState] = useState("loading");
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("");
  const [activeTab, setActiveTab] = useState("inquiries");
  const [authMessage, setAuthMessage] = useState("");
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState("");
  const [updatingInquiryId, setUpdatingInquiryId] = useState("");
  const [notice, setNotice] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const isSuperAdmin = role === "superAdmin";
  const canEdit = role === "admin" || isSuperAdmin;

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setRole("");
        setAuthState("signedOut");
        return;
      }

      setAuthState("checking");

      try {
        const staffDoc = await getDoc(doc(db, "staff", firebaseUser.uid));
        const staffRole = staffDoc.exists() ? staffDoc.data().role : "";

        if (staffRole !== "admin" && staffRole !== "superAdmin") {
          setAuthMessage(
            "This account does not have admin access. Ask the super admin to assign a role.",
          );
          await signOut(auth);
          setAuthState("signedOut");
          return;
        }

        setUser(firebaseUser);
        setRole(staffRole);
        setAuthMessage("");
        setAuthState("ready");
      } catch (error) {
        setAuthMessage(
          error.message || "Could not check this account's admin role.",
        );
        await signOut(auth).catch(() => {});
        setAuthState("signedOut");
      }
    });
  }, []);

  useEffect(() => {
    if (authState !== "ready" || !canEdit) return undefined;

    setProductsLoading(true);
    return onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const items = snapshot.docs
          .map((productDoc) => ({ id: productDoc.id, ...productDoc.data() }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setProducts(items);
        setProductsError("");
        setProductsLoading(false);
      },
      (error) => {
        setProductsError(error.message || "Could not load products.");
        setProductsLoading(false);
      },
    );
  }, [authState, canEdit]);

  useEffect(() => {
    if (authState !== "ready" || !canEdit) return undefined;

    setInquiriesLoading(true);
    return onSnapshot(
      collection(db, "inquiries"),
      (snapshot) => {
        const entries = snapshot.docs
          .map((inquiryDoc) => ({ id: inquiryDoc.id, ...inquiryDoc.data() }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setInquiries(entries);
        setInquiriesError("");
        setInquiriesLoading(false);
      },
      (error) => {
        setInquiriesError(error.message || "Could not load wholesale inquiries.");
        setInquiriesLoading(false);
      },
    );
  }, [authState, canEdit]);

  useEffect(() => {
    if (editingProduct) {
      document.getElementById("product-editor")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [editingProduct]);

  async function handleLogin(event) {
    event.preventDefault();
    setAuthMessage("");

    const formData = new FormData(event.currentTarget);
    try {
      await signInWithEmailAndPassword(
        auth,
        String(formData.get("email")).trim(),
        String(formData.get("password")),
      );
    } catch (error) {
      setAuthMessage(
        error.code === "auth/invalid-credential"
          ? "Email or password is incorrect."
          : error.message || "Could not sign in.",
      );
    }
  }

  function startNewProduct() {
    setActiveTab("products");
    setEditingProduct(null);
    setForm(emptyForm);
    setNotice("");
  }

  function startEditing(product) {
    setActiveTab("products");
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      category: product.category || teaCategories[0],
      price: product.price == null ? "" : String(product.price),
      rating: product.rating == null ? "" : String(product.rating),
      weight: product.weight || "",
      image: product.image || "",
      description: product.description || "",
    });
    setNotice("");
  }

  function cancelEditing() {
    setEditingProduct(null);
    setForm(emptyForm);
  }

  async function handleSaveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");

    const productData = {
      name: form.name.trim(),
      category: form.category,
      price: form.price === "" ? null : Number(form.price),
      rating: form.rating === "" ? null : Number(form.rating),
      weight: form.weight.trim(),
      image: form.image.trim(),
      description: form.description.trim(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProduct) {
        await updateDoc(doc(db, "products", editingProduct.id), productData);
        setNotice("Product updated.");
      } else {
        const nextSortOrder = products.reduce(
          (highest, product) => Math.max(highest, product.sortOrder ?? -1),
          -1,
        ) + 1;
        await addDoc(collection(db, "products"), {
          ...productData,
          sortOrder: nextSortOrder,
          createdAt: serverTimestamp(),
        });
        setNotice("Product added.");
      }

      cancelEditing();
    } catch (error) {
      setNotice(error.message || "Could not save this product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(product) {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;

    setNotice("");
    try {
      await deleteDoc(doc(db, "products", product.id));
      if (editingProduct?.id === product.id) cancelEditing();
      setNotice("Product deleted.");
    } catch (error) {
      setNotice(error.message || "Could not delete this product.");
    }
  }

  async function importCurrentProducts() {
    setImporting(true);
    setNotice("");

    try {
      const existingProducts = await getDocs(collection(db, "products"));
      if (!existingProducts.empty) {
        setNotice("Products already exist. The starter products were not imported.");
        return;
      }

      const batch = writeBatch(db);
      teaProductSeeds.forEach(({ id, ...product }, index) => {
        batch.set(doc(db, "products", id), {
          ...product,
          sortOrder: index,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setNotice("The 8 products from the current tea page were imported.");
    } catch (error) {
      setNotice(error.message || "Could not import the current tea products.");
    } finally {
      setImporting(false);
    }
  }

  async function handleInquiryStatusUpdate(inquiry, nextStatus) {
    setUpdatingInquiryId(inquiry.id);
    setInquiriesError("");
    try {
      await updateDoc(doc(db, "inquiries", inquiry.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setInquiriesError(error.message || "Could not update this inquiry.");
    } finally {
      setUpdatingInquiryId("");
    }
  }

  function formatInquiryDate(timestamp) {
    if (!timestamp?.toDate) return "Just submitted";
    return timestamp.toDate().toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
  }

  function handleDashboardTabKeyDown(event) {
    const tabs = ["inquiries", "products"];
    const currentIndex = tabs.indexOf(activeTab);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab);
    document.getElementById(`admin-tab-${nextTab}`)?.focus();
  }

  async function handleSignOut() {
    await signOut(auth);
    setNotice("");
  }

  if (authState === "loading" || authState === "checking") {
    return (
      <div className="admin-page">
        <div className="admin-auth-card"><p>Checking admin access…</p></div>
      </div>
    );
  }

  if (authState !== "ready" || !user) {
    return (
      <div className="admin-page">
        <section className="admin-auth-card">
          <p className="admin-eyebrow">YAKKALAMULLA TEA FACTORY</p>
          <h1>Product admin</h1>
          <p className="admin-muted">Sign in with your authorised admin account.</p>
          {authMessage && <p className="admin-alert" role="alert">{authMessage}</p>}
          <form className="admin-form" onSubmit={handleLogin}>
            <label>
              Email
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              Password
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className="admin-button admin-button--primary" type="submit">
              Sign in
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-shell">
        <header className="admin-header">
          <div>
            <p className="admin-eyebrow">YAKKALAMULLA TEA FACTORY</p>
            <h1>Admin dashboard</h1>
            <p className="admin-muted">
              Signed in as {user.email} · {isSuperAdmin ? "Super admin" : "Admin"}
            </p>
          </div>
          <div className="admin-header__actions">
            <Link className="admin-button admin-button--quiet" href="/">
              View website <span aria-hidden="true">↗</span>
            </Link>
            <button className="admin-button admin-button--quiet" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </header>

        <div className="admin-tabs" role="tablist" aria-label="Admin dashboard sections" onKeyDown={handleDashboardTabKeyDown}>
          <button
            id="admin-tab-inquiries"
            className="admin-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "inquiries"}
            aria-controls="admin-inquiries-panel"
            tabIndex={activeTab === "inquiries" ? 0 : -1}
            onClick={() => setActiveTab("inquiries")}
          >
            Customer inquiries <span className="admin-tab__count">{inquiries.length}</span>
          </button>
          <button
            id="admin-tab-products"
            className="admin-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "products"}
            aria-controls="admin-products-panel"
            tabIndex={activeTab === "products" ? 0 : -1}
            onClick={() => setActiveTab("products")}
          >
            Product catalogue <span className="admin-tab__count">{products.length}</span>
          </button>
        </div>

        <section
          id="admin-inquiries-panel"
          className="admin-tabpanel"
          role="tabpanel"
          aria-labelledby="admin-tab-inquiries"
          tabIndex={0}
          hidden={activeTab !== "inquiries"}
        >
          {inquiriesError && <p className="admin-alert" role="alert">{inquiriesError}</p>}
          <section className="admin-inquiries" aria-labelledby="admin-inquiries-title">
          <div className="admin-inquiries__heading">
            <div>
              <p className="admin-eyebrow">WHOLESALE ORDERS</p>
              <h2 id="admin-inquiries-title">Customer inquiries</h2>
            </div>
            <span className="admin-count">{inquiries.length}</span>
          </div>
          {inquiriesLoading && <p className="admin-empty">Loading inquiries…</p>}
          {!inquiriesLoading && inquiries.length === 0 && (
            <p className="admin-empty">No customer inquiries have been submitted yet.</p>
          )}
          {[
            ["pending", "Pending"],
            ["paid", "Paid"],
            ["complete", "Completed"],
          ].map(([status, label]) => {
            const statusInquiries = inquiries.filter((inquiry) => inquiry.status === status);
            return (
              <section className="admin-inquiry-group" key={status} aria-labelledby={`admin-inquiries-${status}`}>
                <div className="admin-inquiry-group__heading">
                  <h3 id={`admin-inquiries-${status}`}>{label}</h3>
                  <span>{statusInquiries.length}</span>
                </div>
                {statusInquiries.length === 0 ? (
                  <p className="admin-inquiry-empty">No {status} inquiries.</p>
                ) : statusInquiries.map((inquiry) => (
                  <article className="admin-inquiry" key={inquiry.id}>
                    <header className="admin-inquiry__header">
                      <div>
                        <span className={`admin-inquiry__status admin-inquiry__status--${status}`}>{label}</span>
                        <h4>{inquiry.customerName}</h4>
                        <p>{inquiry.customerEmail} · {inquiry.customerPhone}</p>
                      </div>
                      <time>{formatInquiryDate(inquiry.createdAt)}</time>
                    </header>
                    <p className="admin-inquiry__address">{inquiry.customerAddress}</p>
                    <ul className="admin-inquiry__items">
                      {(inquiry.items || []).map((item) => (
                        <li key={item.productId}>
                          <span>{item.name} · {item.weight} × {item.quantity}</span>
                          <strong>{item.lineTotal == null ? "Quote required" : `LKR ${Number(item.lineTotal).toLocaleString("en-LK")}`}</strong>
                        </li>
                      ))}
                    </ul>
                    <p className="admin-inquiry__total">Priced products subtotal <strong>LKR {Number(inquiry.pricedTotal || 0).toLocaleString("en-LK")}</strong></p>
                    {inquiry.notes && <p className="admin-inquiry__notes"><strong>Notes:</strong> {inquiry.notes}</p>}
                    {status === "pending" && (
                      <div className="admin-inquiry__actions">
                        <button className="admin-button admin-button--primary" type="button" onClick={() => handleInquiryStatusUpdate(inquiry, "paid")} disabled={updatingInquiryId === inquiry.id}>
                          {updatingInquiryId === inquiry.id ? "Saving…" : "Mark as paid"}
                        </button>
                      </div>
                    )}
                    {status === "paid" && (
                      <div className="admin-inquiry__actions">
                        <button className="admin-button admin-button--primary" type="button" onClick={() => handleInquiryStatusUpdate(inquiry, "complete")} disabled={updatingInquiryId === inquiry.id}>
                          {updatingInquiryId === inquiry.id ? "Saving…" : "Mark as delivered"}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            );
          })}
          </section>
        </section>

        <section
          id="admin-products-panel"
          className="admin-tabpanel admin-products-panel"
          role="tabpanel"
          aria-labelledby="admin-tab-products"
          tabIndex={0}
          hidden={activeTab !== "products"}
        >
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          {productsError && <p className="admin-alert" role="alert">{productsError}</p>}
          <section className="admin-toolbar">
          <div>
            <span className="admin-count">{products.length}</span>
            <span>{products.length === 1 ? " product" : " products"} in the catalogue</span>
          </div>
          {isSuperAdmin && (
            <div className="admin-toolbar__actions">
              {products.length === 0 && !productsLoading && (
                <button className="admin-button admin-button--quiet" type="button" onClick={importCurrentProducts} disabled={importing}>
                  {importing ? "Importing…" : "Import current 8 products"}
                </button>
              )}
              <button className="admin-button admin-button--primary" type="button" onClick={startNewProduct}>
                + Add product
              </button>
            </div>
          )}
          </section>

          <section className="admin-product-list" aria-label="Product catalogue">
          {productsLoading && <p className="admin-empty">Loading products…</p>}
          {!productsLoading && products.length === 0 && (
            <p className="admin-empty">No products yet. Add one to start your catalogue.</p>
          )}
          {products.map((product) => (
            <article className="admin-product" key={product.id}>
              <img className="admin-product__image" src={product.image} alt="" />
              <div className="admin-product__details">
                <span className="admin-product__category">{product.category}</span>
                <h2>{product.name}</h2>
                <p>
                  {product.price == null ? "Request a quote" : `LKR ${Number(product.price).toLocaleString()}`}
                  {product.weight ? ` · ${product.weight}` : ""}
                </p>
              </div>
              <div className="admin-product__actions">
                <button className="admin-button admin-button--quiet" type="button" onClick={() => startEditing(product)}>
                  Edit
                </button>
                {isSuperAdmin && (
                  <button className="admin-button admin-button--danger" type="button" onClick={() => handleDeleteProduct(product)}>
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
          </section>

          {(isSuperAdmin || editingProduct) && (
          <section className="admin-editor" id="product-editor">
            <div className="admin-editor__heading">
              <div>
                <p className="admin-eyebrow">PRODUCT DETAILS</p>
                <h2>{editingProduct ? "Edit product" : "Add a product"}</h2>
              </div>
              {editingProduct && (
                <button className="admin-button admin-button--quiet" type="button" onClick={cancelEditing}>
                  Cancel
                </button>
              )}
            </div>

            <form className="admin-form admin-form--grid" onSubmit={handleSaveProduct}>
              <label>
                Product name
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required maxLength={100} />
              </label>
              <label>
                Category
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {teaCategories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>
                Price (LKR; leave blank for quote)
                <input type="number" min="0" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
              </label>
              <label>
                Rating (optional, out of 5)
                <input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} />
              </label>
              <label>
                Pack size
                <input value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} required maxLength={40} placeholder="250g" />
              </label>
              <label>
                Image URL
                <input type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} required />
              </label>
              <label className="admin-form__wide">
                Description
                <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required maxLength={500} rows={4} />
              </label>
              <div className="admin-form__actions admin-form__wide">
                <button className="admin-button admin-button--primary" type="submit" disabled={saving}>
                  {saving ? "Saving…" : editingProduct ? "Save changes" : "Add product"}
                </button>
                {editingProduct && (
                  <button className="admin-button admin-button--quiet" type="button" onClick={cancelEditing}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
          )}
        </section>
      </div>
    </div>
  );
}
