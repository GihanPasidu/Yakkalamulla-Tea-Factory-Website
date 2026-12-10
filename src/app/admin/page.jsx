"use client";

import { useEffect, useMemo, useState } from "react";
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

const NAV = [
  { id: "overview", label: "Overview", icon: "grid" },
  { id: "inquiries", label: "Inquiries", icon: "inbox" },
  { id: "products", label: "Products", icon: "leaf" },
];

const STATUSES = [
  ["pending", "Pending"],
  ["paid", "Paid"],
  ["complete", "Completed"],
];

const NEXT_STEP = {
  pending: { next: "paid", label: "Mark as paid" },
  paid: { next: "complete", label: "Mark as delivered" },
};

const ICONS = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  inbox: (
    <>
      <path d="M3 13l3-8h12l3 8" />
      <path d="M3 13v6h18v-6h-5l-1.5 2.5h-5L8 13H3z" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15" />
      <path d="M5 19c3-5 6-8 10-10" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  out: (
    <>
      <path d="M10 4H5v16h5" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </>
  ),
  external: <path d="M7 17L17 7M9 7h8v8" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </>
  ),
};

function Icon({ name, size = 18 }) {
  return (
    <svg
      className="adm-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const money = (value) => `LKR ${Number(value || 0).toLocaleString("en-LK")}`;

function formatInquiryDate(timestamp) {
  if (!timestamp?.toDate) return "Just submitted";
  return timestamp
    .toDate()
    .toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function InquiryCard({ inquiry, onAdvance, busy }) {
  const statusLabel =
    STATUSES.find(([value]) => value === inquiry.status)?.[1] || inquiry.status || "Unknown";
  const step = NEXT_STEP[inquiry.status];

  return (
    <article className="adm-inquiry">
      <header className="adm-inquiry__top">
        <div className="adm-inquiry__who">
          <span className="adm-avatar" aria-hidden="true">
            {(inquiry.customerName || "?").trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h3>{inquiry.customerName}</h3>
            <p>
              {inquiry.customerEmail} · {inquiry.customerPhone}
            </p>
          </div>
        </div>
        <div className="adm-inquiry__meta">
          <span className={`adm-pill adm-pill--${inquiry.status}`}>{statusLabel}</span>
          <time>{formatInquiryDate(inquiry.createdAt)}</time>
        </div>
      </header>

      {inquiry.customerAddress && (
        <p className="adm-inquiry__address">{inquiry.customerAddress}</p>
      )}

      <ul className="adm-inquiry__items">
        {(inquiry.items || []).map((item) => (
          <li key={item.productId}>
            <span>
              {item.name} · {item.weight} × {item.quantity}
            </span>
            <strong>
              {item.lineTotal == null ? "Quote required" : money(item.lineTotal)}
            </strong>
          </li>
        ))}
      </ul>

      <div className="adm-inquiry__bottom">
        <p className="adm-inquiry__total">
          Priced products subtotal <strong>{money(inquiry.pricedTotal)}</strong>
        </p>
        {step && (
          <button
            className="adm-btn adm-btn--primary"
            type="button"
            onClick={() => onAdvance(inquiry, step.next)}
            disabled={busy}
          >
            {busy ? "Saving…" : step.label}
          </button>
        )}
      </div>

      {inquiry.notes && (
        <p className="adm-inquiry__notes">
          <strong>Notes:</strong> {inquiry.notes}
        </p>
      )}
    </article>
  );
}

export default function AdminDashboard() {
  const [authState, setAuthState] = useState("loading");
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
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
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [inquiryQuery, setInquiryQuery] = useState("");
  const [inquiryFilter, setInquiryFilter] = useState("all");
  const [productQuery, setProductQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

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

  // Auto-hide the toast message
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  // Close the product drawer with the Escape key
  useEffect(() => {
    if (!editorOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") cancelEditing();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editorOpen]);

  const stats = useMemo(() => {
    const count = { pending: 0, paid: 0, complete: 0 };
    let confirmedRevenue = 0;
    let pendingValue = 0;
    let quoteRequired = 0;

    inquiries.forEach((inquiry) => {
      if (count[inquiry.status] !== undefined) count[inquiry.status] += 1;
      const total = Number(inquiry.pricedTotal || 0);
      if (inquiry.status === "paid" || inquiry.status === "complete") confirmedRevenue += total;
      if (inquiry.status === "pending") pendingValue += total;
      if ((inquiry.items || []).some((item) => item.lineTotal == null)) quoteRequired += 1;
    });

    const byCategory = {};
    products.forEach((product) => {
      const key = product.category || "Other";
      byCategory[key] = (byCategory[key] || 0) + 1;
    });

    return { count, confirmedRevenue, pendingValue, quoteRequired, byCategory };
  }, [inquiries, products]);

  const attention = useMemo(
    () =>
      inquiries
        .filter((inquiry) => inquiry.status === "pending" || inquiry.status === "paid")
        .slice(0, 5),
    [inquiries],
  );

  const filteredInquiries = useMemo(() => {
    const query = inquiryQuery.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      if (inquiryFilter !== "all" && inquiry.status !== inquiryFilter) return false;
      if (!query) return true;
      const haystack = [
        inquiry.customerName,
        inquiry.customerEmail,
        inquiry.customerPhone,
        inquiry.customerAddress,
        inquiry.notes,
        ...(inquiry.items || []).map((item) => item.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [inquiries, inquiryQuery, inquiryFilter]);

  const filteredProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== "all" && product.category !== categoryFilter) return false;
      if (!query) return true;
      return [product.name, product.category, product.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [products, productQuery, categoryFilter]);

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
    setEditorOpen(true);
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
    setEditorOpen(true);
    setNotice("");
  }

  function cancelEditing() {
    setEditingProduct(null);
    setForm(emptyForm);
    setEditorOpen(false);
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
      setNotice(
        nextStatus === "paid" ? "Inquiry marked as paid." : "Inquiry marked as delivered.",
      );
    } catch (error) {
      setInquiriesError(error.message || "Could not update this inquiry.");
    } finally {
      setUpdatingInquiryId("");
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setNotice("");
    setActiveTab("overview");
  }

  if (authState === "loading" || authState === "checking") {
    return (
      <div className="admin-page">
        <div className="adm-auth-wrap">
          <div className="adm-auth-card adm-auth-card--loading">
            <span className="adm-spinner" aria-hidden="true" />
            <p>Checking admin access…</p>
          </div>
        </div>
      </div>
    );
  }

  if (authState !== "ready" || !user) {
    return (
      <div className="admin-page">
        <div className="adm-auth-wrap">
          <section className="adm-auth-card">
            <img className="adm-auth-card__logo" src="/yakkalamulla-tea-mark.png" alt="" />
            <p className="adm-eyebrow">YAKKALAMULLA TEA FACTORY</p>
            <h1>Admin sign in</h1>
            <p className="adm-muted">Sign in with your authorised admin account.</p>
            {authMessage && <p className="adm-alert" role="alert">{authMessage}</p>}
            <form className="adm-form" onSubmit={handleLogin}>
              <label>
                Email
                <input name="email" type="email" autoComplete="username" required />
              </label>
              <label>
                Password
                <input name="password" type="password" autoComplete="current-password" required />
              </label>
              <button className="adm-btn adm-btn--primary adm-btn--block" type="submit">
                Sign in
              </button>
            </form>
            <Link className="adm-back-link" href="/">← Back to website</Link>
          </section>
        </div>
      </div>
    );
  }

  const currentNav = NAV.find((item) => item.id === activeTab);
  const inquiryFilters = [["all", "All", inquiries.length]].concat(
    STATUSES.map(([value, label]) => [value, label, stats.count[value]]),
  );
  const categoryList = Array.from(new Set([...teaCategories, ...Object.keys(stats.byCategory)]));
  const maxCategory = Math.max(1, ...Object.values(stats.byCategory));
  const totalTracked = stats.count.pending + stats.count.paid + stats.count.complete;

  return (
    <div className="admin-page">
      <div className="adm">
        {/* Sidebar */}
        <aside className="adm-side">
          <div className="adm-side__brand">
            <img src="/yakkalamulla-tea-mark.png" alt="" />
            <div>
              <strong>Yakkalamulla</strong>
              <span>Admin console</span>
            </div>
          </div>

          <nav className="adm-nav" aria-label="Admin sections">
            {NAV.map((item) => {
              const badge =
                item.id === "inquiries"
                  ? stats.count.pending
                  : item.id === "products"
                    ? products.length
                    : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="adm-nav__item"
                  aria-current={activeTab === item.id ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {badge > 0 && (
                    <em className={item.id === "inquiries" ? "adm-badge adm-badge--alert" : "adm-badge"}>
                      {badge}
                    </em>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="adm-side__foot">
            <div className="adm-user">
              <span className="adm-avatar adm-avatar--light" aria-hidden="true">
                {(user.email || "?").charAt(0).toUpperCase()}
              </span>
              <div>
                <strong title={user.email}>{user.email}</strong>
                <span>{isSuperAdmin ? "Super admin" : "Admin"}</span>
              </div>
            </div>
            <button className="adm-side__out" type="button" onClick={handleSignOut} aria-label="Sign out" title="Sign out">
              <Icon name="out" />
            </button>
          </div>
        </aside>

        {/* Main */}
        <div className="adm-main">
          <header className="adm-top">
            <div>
              <p className="adm-eyebrow">
                {activeTab === "overview" ? greeting().toUpperCase() : "YAKKALAMULLA TEA FACTORY"}
              </p>
              <h1>{activeTab === "overview" ? "Dashboard overview" : currentNav?.label}</h1>
            </div>
            <Link className="adm-btn adm-btn--quiet" href="/">
              View website <Icon name="external" size={15} />
            </Link>
          </header>

          {/* ---------- OVERVIEW ---------- */}
          {activeTab === "overview" && (
            <div className="adm-view">
              {(inquiriesError || productsError) && (
                <p className="adm-alert" role="alert">{inquiriesError || productsError}</p>
              )}

              <section className="adm-kpis" aria-label="Key numbers">
                <article className="adm-kpi adm-kpi--warn">
                  <span className="adm-kpi__icon"><Icon name="clock" /></span>
                  <p>Pending inquiries</p>
                  <strong>{stats.count.pending}</strong>
                  <small>{money(stats.pendingValue)} awaiting payment</small>
                </article>
                <article className="adm-kpi adm-kpi--good">
                  <span className="adm-kpi__icon"><Icon name="card" /></span>
                  <p>Paid, to deliver</p>
                  <strong>{stats.count.paid}</strong>
                  <small>Ready for dispatch</small>
                </article>
                <article className="adm-kpi adm-kpi--info">
                  <span className="adm-kpi__icon"><Icon name="truck" /></span>
                  <p>Delivered</p>
                  <strong>{stats.count.complete}</strong>
                  <small>Completed orders</small>
                </article>
                <article className="adm-kpi adm-kpi--dark">
                  <span className="adm-kpi__icon"><Icon name="coins" /></span>
                  <p>Confirmed revenue</p>
                  <strong className="adm-kpi__money">{money(stats.confirmedRevenue)}</strong>
                  <small>Paid + delivered (priced items)</small>
                </article>
              </section>

              <div className="adm-grid">
                <section className="adm-card adm-card--wide">
                  <div className="adm-card__head">
                    <div>
                      <h2>Needs your attention</h2>
                      <p className="adm-muted">Latest inquiries waiting for payment or delivery.</p>
                    </div>
                    <button className="adm-btn adm-btn--quiet" type="button" onClick={() => setActiveTab("inquiries")}>
                      See all
                    </button>
                  </div>

                  {inquiriesLoading && <p className="adm-empty">Loading inquiries…</p>}
                  {!inquiriesLoading && attention.length === 0 && (
                    <p className="adm-empty">All caught up. Nothing is waiting on you.</p>
                  )}
                  <div className="adm-stack">
                    {attention.map((inquiry) => (
                      <InquiryCard
                        key={inquiry.id}
                        inquiry={inquiry}
                        onAdvance={handleInquiryStatusUpdate}
                        busy={updatingInquiryId === inquiry.id}
                      />
                    ))}
                  </div>
                </section>

                <div className="adm-col">
                  <section className="adm-card">
                    <div className="adm-card__head">
                      <h2>Order pipeline</h2>
                      <span className="adm-count">{totalTracked}</span>
                    </div>
                    <div className="adm-bar" role="img" aria-label="Pipeline split by status">
                      {totalTracked === 0 ? (
                        <span className="adm-bar__seg adm-bar__seg--empty" style={{ width: "100%" }} />
                      ) : (
                        STATUSES.map(([value]) =>
                          stats.count[value] > 0 ? (
                            <span
                              key={value}
                              className={`adm-bar__seg adm-bar__seg--${value}`}
                              style={{ width: `${(stats.count[value] / totalTracked) * 100}%` }}
                            />
                          ) : null,
                        )
                      )}
                    </div>
                    <ul className="adm-legend">
                      {STATUSES.map(([value, label]) => (
                        <li key={value}>
                          <i className={`adm-dot adm-dot--${value}`} />
                          <span>{label}</span>
                          <strong>{stats.count[value]}</strong>
                        </li>
                      ))}
                    </ul>
                    {stats.quoteRequired > 0 && (
                      <p className="adm-note">
                        {stats.quoteRequired} inquir{stats.quoteRequired === 1 ? "y has" : "ies have"} items that need a custom quote.
                      </p>
                    )}
                  </section>

                  <section className="adm-card">
                    <div className="adm-card__head">
                      <h2>Catalogue</h2>
                      <span className="adm-count">{products.length}</span>
                    </div>
                    {products.length === 0 ? (
                      <p className="adm-empty adm-empty--flat">No products yet.</p>
                    ) : (
                      <ul className="adm-cats">
                        {Object.entries(stats.byCategory).map(([category, total]) => (
                          <li key={category}>
                            <div>
                              <span>{category}</span>
                              <strong>{total}</strong>
                            </div>
                            <span className="adm-cats__track">
                              <span style={{ width: `${(total / maxCategory) * 100}%` }} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button className="adm-btn adm-btn--quiet adm-btn--block" type="button" onClick={() => setActiveTab("products")}>
                      Manage products
                    </button>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* ---------- INQUIRIES ---------- */}
          {activeTab === "inquiries" && (
            <div className="adm-view">
              {inquiriesError && <p className="adm-alert" role="alert">{inquiriesError}</p>}

              <div className="adm-filters">
                <label className="adm-search">
                  <Icon name="search" size={16} />
                  <input
                    type="search"
                    placeholder="Search name, email, phone, product…"
                    value={inquiryQuery}
                    onChange={(event) => setInquiryQuery(event.target.value)}
                  />
                </label>
                <div className="adm-chips" role="group" aria-label="Filter by status">
                  {inquiryFilters.map(([value, label, total]) => (
                    <button
                      key={value}
                      type="button"
                      className="adm-chip"
                      aria-pressed={inquiryFilter === value}
                      onClick={() => setInquiryFilter(value)}
                    >
                      {label} <span>{total}</span>
                    </button>
                  ))}
                </div>
              </div>

              {inquiriesLoading && <p className="adm-empty">Loading inquiries…</p>}
              {!inquiriesLoading && inquiries.length === 0 && (
                <p className="adm-empty">No customer inquiries have been submitted yet.</p>
              )}
              {!inquiriesLoading && inquiries.length > 0 && filteredInquiries.length === 0 && (
                <p className="adm-empty">No inquiries match your search or filter.</p>
              )}

              <div className="adm-stack">
                {filteredInquiries.map((inquiry) => (
                  <InquiryCard
                    key={inquiry.id}
                    inquiry={inquiry}
                    onAdvance={handleInquiryStatusUpdate}
                    busy={updatingInquiryId === inquiry.id}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ---------- PRODUCTS ---------- */}
          {activeTab === "products" && (
            <div className="adm-view">
              {productsError && <p className="adm-alert" role="alert">{productsError}</p>}

              <div className="adm-filters">
                <label className="adm-search">
                  <Icon name="search" size={16} />
                  <input
                    type="search"
                    placeholder="Search products…"
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                  />
                </label>
                <div className="adm-filters__actions">
                  {isSuperAdmin && products.length === 0 && !productsLoading && (
                    <button className="adm-btn adm-btn--quiet" type="button" onClick={importCurrentProducts} disabled={importing}>
                      {importing ? "Importing…" : "Import current 8 products"}
                    </button>
                  )}
                  {isSuperAdmin && (
                    <button className="adm-btn adm-btn--primary" type="button" onClick={startNewProduct}>
                      <Icon name="plus" size={16} /> Add product
                    </button>
                  )}
                </div>
              </div>

              <div className="adm-chips" role="group" aria-label="Filter by category">
                {[["all", "All", products.length]]
                  .concat(categoryList.map((category) => [category, category, stats.byCategory[category] || 0]))
                  .map(([value, label, total]) => (
                    <button
                      key={value}
                      type="button"
                      className="adm-chip"
                      aria-pressed={categoryFilter === value}
                      onClick={() => setCategoryFilter(value)}
                    >
                      {label} <span>{total}</span>
                    </button>
                  ))}
              </div>

              {productsLoading && <p className="adm-empty">Loading products…</p>}
              {!productsLoading && products.length === 0 && (
                <p className="adm-empty">No products yet. Add one to start your catalogue.</p>
              )}
              {!productsLoading && products.length > 0 && filteredProducts.length === 0 && (
                <p className="adm-empty">No products match your search or filter.</p>
              )}

              <div className="adm-products">
                {filteredProducts.map((product) => (
                  <article className="adm-product" key={product.id}>
                    <div className="adm-product__media">
                      <img src={product.image} alt="" loading="lazy" />
                      <span className="adm-product__cat">{product.category}</span>
                    </div>
                    <div className="adm-product__body">
                      <h2>{product.name}</h2>
                      <p className="adm-product__desc">{product.description}</p>
                      <div className="adm-product__meta">
                        <strong>{product.price == null ? "Request a quote" : money(product.price)}</strong>
                        <span>
                          {product.weight}
                          {product.rating != null && (
                            <>
                              {" · "}
                              <Icon name="star" size={12} /> {product.rating}
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="adm-product__actions">
                      <button className="adm-btn adm-btn--quiet" type="button" onClick={() => startEditing(product)}>
                        Edit
                      </button>
                      {isSuperAdmin && (
                        <button className="adm-btn adm-btn--danger" type="button" onClick={() => handleDeleteProduct(product)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product editor drawer */}
      {editorOpen && (
        <div className="adm-drawer-wrap">
          <button className="adm-drawer-overlay" type="button" aria-label="Close editor" onClick={cancelEditing} />
          <aside className="adm-drawer" role="dialog" aria-modal="true" aria-labelledby="adm-editor-title">
            <div className="adm-drawer__head">
              <div>
                <p className="adm-eyebrow">PRODUCT DETAILS</p>
                <h2 id="adm-editor-title">{editingProduct ? "Edit product" : "Add a product"}</h2>
              </div>
              <button className="adm-icon-btn" type="button" onClick={cancelEditing} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>

            <form className="adm-form adm-form--grid" onSubmit={handleSaveProduct}>
              {form.image && (
                <div className="adm-form__wide adm-preview">
                  <img src={form.image} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} onLoad={(event) => { event.currentTarget.style.visibility = "visible"; }} />
                </div>
              )}
              <label className="adm-form__wide">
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
                Pack size
                <input value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} required maxLength={40} placeholder="250g" />
              </label>
              <label>
                Price (LKR; blank = quote)
                <input type="number" min="0" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
              </label>
              <label>
                Rating (optional, out of 5)
                <input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} />
              </label>
              <label className="adm-form__wide">
                Image URL
                <input type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} required />
              </label>
              <label className="adm-form__wide">
                Description
                <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required maxLength={500} rows={4} />
              </label>
              <div className="adm-form__actions adm-form__wide">
                <button className="adm-btn adm-btn--primary" type="submit" disabled={saving}>
                  {saving ? "Saving…" : editingProduct ? "Save changes" : "Add product"}
                </button>
                <button className="adm-btn adm-btn--quiet" type="button" onClick={cancelEditing}>
                  Cancel
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Toast */}
      {notice && (
        <div className="adm-toast" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}