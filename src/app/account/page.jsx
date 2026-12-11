"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import "./account.css";

const ORDER_STATUSES = ["pending", "paid", "complete"];

// Inquiry status ekata pennana nama saha progress eke steps me lists walin control wenawa.
const STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  complete: "Completed",
};

const PROGRESS_STEPS = [
  { key: "pending", label: "Inquiry sent" },
  { key: "paid", label: "Payment confirmed" },
  { key: "complete", label: "Completed" },
];

function formatPrice(value) {
  return value == null ? "Price on request" : `LKR ${Number(value).toLocaleString("en-LK")}`;
}

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Just submitted";
  return timestamp.toDate().toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
}

function getReturnTo() {
  if (typeof window === "undefined") return "";
  const path = new URLSearchParams(window.location.search).get("returnTo") || "";
  return path.startsWith("/") && !path.startsWith("//") ? path : "";
}

function authErrorMessage(error) {
  if (["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password"].includes(error.code)) {
    return "That email and password do not match. Please try again.";
  }
  if (error.code === "auth/email-already-in-use") return "An account already uses this email. Sign in instead.";
  if (error.code === "auth/weak-password") return "Choose a password with at least 8 characters.";
  if (error.code === "auth/invalid-email") return "Enter a valid email address.";
  return error.message || "Something went wrong. Please try again.";
}

function ProgressTracker({ status }) {
  const currentIndex = PROGRESS_STEPS.findIndex((step) => step.key === status);
  // Danata thiyena status eka complete; eeta passe step eka balagena inna step eka.
  const doneCount = Math.max(currentIndex, 0) + 1;

  return (
    <ol className="dash-steps" aria-label={`Inquiry progress: ${STATUS_LABELS[status] || status}`}>
      {PROGRESS_STEPS.map((step, index) => {
        const state = index < doneCount ? "is-done" : index === doneCount ? "is-current" : "";
        return (
          <li key={step.key} className={state}>
            <span className="dash-steps__dot" aria-hidden="true">{index < doneCount ? "✓" : index + 1}</span>
            <span className="dash-steps__label">{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function AccountPage() {
  // Login, profile, inquiry saha page eke form states.
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [filter, setFilter] = useState("all");

  // URL eken register mode eka illala thiyenawanam form eka e mode eken open karanawa.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register") {
      setMode("register");
    }
  }, []);

  // Firebase login state eka wenas unama page state eka update karanawa.
  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setAuthLoading(false);
    setFormError("");
  }), []);

  // Login wela inna userge profile eka live update widihata load karanawa.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return undefined;
    }

    setProfileLoading(true);
    return onSnapshot(
      doc(db, "customers", user.uid),
      (snapshot) => {
        setProfile(snapshot.exists() ? snapshot.data() : null);
        setProfileLoading(false);
      },
      (error) => {
        setFormError(error.message || "Could not load your account details.");
        setProfileLoading(false);
      },
    );
  }, [user]);

  // Userge wholesale inquiries load karala newest eka issarahata sort karanawa.
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setOrdersLoading(false);
      return undefined;
    }

    setOrdersLoading(true);
    return onSnapshot(
      query(collection(db, "inquiries"), where("userId", "==", user.uid)),
      (snapshot) => {
        const entries = snapshot.docs
          .map((orderDoc) => ({ id: orderDoc.id, ...orderDoc.data() }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setOrders(entries);
        setOrdersError("");
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersError(error.message || "Could not load your inquiry history.");
        setOrdersLoading(false);
      },
    );
  }, [user]);

  // Dashboard eke inquiry ganan saha priced value calculate karanawa.
  const stats = useMemo(() => {
    const counts = { pending: 0, paid: 0, complete: 0 };
    let total = 0;
    orders.forEach((order) => {
      if (counts[order.status] !== undefined) counts[order.status] += 1;
      total += Number(order.pricedTotal) || 0;
    });
    return { counts, total, all: orders.length };
  }, [orders]);

  // Inquiry history eken user wadiyenma illapu teas 3 hoyanawa.
  const favourites = useMemo(() => {
    const totals = new Map();
    orders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const current = totals.get(item.productId) || { productId: item.productId, name: item.name, quantity: 0 };
        current.quantity += Number(item.quantity) || 0;
        totals.set(item.productId, current);
      });
    });
    return [...totals.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 3);
  }, [orders]);

  // Login form data Firebase Auth ekata yawana handler eka.
  async function handleLogin(event) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      await signInWithEmailAndPassword(auth, String(formData.get("email")).trim().toLowerCase(), String(formData.get("password")));
      const returnTo = getReturnTo();
      if (returnTo) router.replace(returnTo);
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  // Account eka hadala customer profile eka Firestore eke save karanawa.
  async function handleRegister(event) {
    event.preventDefault();
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password"));
    if (password !== String(formData.get("confirmPassword"))) {
      setFormError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const name = String(formData.get("name")).trim();
      const email = String(formData.get("email")).trim().toLowerCase();
      const phone = String(formData.get("phone")).trim();
      const address = String(formData.get("address")).trim();
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      await setDoc(doc(db, "customers", credential.user.uid), {
        name,
        email,
        phone,
        address,
        createdAt: serverTimestamp(),
      });

      const returnTo = getReturnTo();
      if (returnTo) router.replace(returnTo);
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  // Profile eka hadanna bari una nam signed-in userta details complete karanna denawa.
  async function handleCompleteProfile(event) {
    event.preventDefault();
    setFormError("");
    setSavingProfile(true);
    const formData = new FormData(event.currentTarget);
    try {
      await setDoc(doc(db, "customers", user.uid), {
        name: String(formData.get("name")).trim(),
        email: user.email,
        phone: String(formData.get("phone")).trim(),
        address: String(formData.get("address")).trim(),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      setFormError(error.message || "Could not save your account details. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  // Sign out unama dashboard filters saha mode mulata reset karanawa.
  async function handleSignOut() {
    await signOut(auth);
    setMode("login");
    setFilter("all");
  }

  // Auth check iwara wenakan temporary loading state eka pennanawa.
  if (authLoading) {
    return <main className="account-page"><div className="account-shell account-loading">Loading your account…</div></main>;
  }

  // Signed-in userta inquiry dashboard eka pennanawa.
  if (user) {
    const displayName = profile?.name || user.displayName || user.email || "there";
    const firstName = displayName.split(" ")[0];
    const visibleOrders = filter === "all" ? orders : orders.filter((order) => order.status === filter);
    const latestOrder = orders[0];

    // Signed-out userta login/register forms dekama me panel eken pennanawa.
    return (
      <main className="account-page">
        <div className="account-shell dash">
          <header className="account-heading">
            <div>
              <p className="eyebrow">Yakkalamulla Tea Factory</p>
              <h1>Welcome back, {firstName}</h1>
              <p>Track your wholesale inquiries and manage your details in one place.</p>
            </div>
            <button className="account-button account-button--quiet" type="button" onClick={handleSignOut}>Sign out</button>
          </header>

          {formError && <p className="account-alert" role="alert">{formError}</p>}

          <section className="dash-stats" aria-label="Inquiry summary">
            <article className="dash-stat"><span>Total inquiries</span><strong>{stats.all}</strong></article>
            <article className="dash-stat dash-stat--pending"><span>Pending</span><strong>{stats.counts.pending}</strong></article>
            <article className="dash-stat dash-stat--paid"><span>Paid</span><strong>{stats.counts.paid}</strong></article>
            <article className="dash-stat dash-stat--complete"><span>Completed</span><strong>{stats.counts.complete}</strong></article>
            <article className="dash-stat dash-stat--wide"><span>Total priced value</span><strong>{formatPrice(stats.total)}</strong></article>
          </section>

          <div className="dash-grid">
            <div className="dash-main">
              <section className="dash-card" aria-labelledby="dash-latest-title">
                <div className="account-section-heading">
                  <div>
                    <p className="account-eyebrow">Latest inquiry</p>
                    <h2 id="dash-latest-title">Where things stand</h2>
                  </div>
                </div>
                {ordersLoading ? (
                  <p className="account-muted">Loading your inquiries…</p>
                ) : latestOrder ? (
                  <div className="dash-latest">
                    <div className="dash-latest__meta">
                      <p>Inquiry {latestOrder.id.slice(0, 8).toUpperCase()}</p>
                      <time>{formatDate(latestOrder.createdAt)}</time>
                    </div>
                    <ProgressTracker status={latestOrder.status} />
                    <p className="dash-latest__summary">
                      {(latestOrder.items || []).length} product{(latestOrder.items || []).length === 1 ? "" : "s"}
                      {" · "}
                      <strong>{formatPrice(latestOrder.pricedTotal)}</strong>
                    </p>
                  </div>
                ) : (
                  <div className="dash-empty">
                    <p>You have not sent any inquiries yet.</p>
                    <Link className="account-button account-button--primary" href="/wholesale">Start your first inquiry</Link>
                  </div>
                )}
              </section>

              <section className="dash-card" aria-labelledby="account-orders-title">
                <div className="account-section-heading">
                  <div>
                    <p className="account-eyebrow">Wholesale</p>
                    <h2 id="account-orders-title">Inquiry history</h2>
                  </div>
                  <Link className="account-text-link" href="/wholesale">New inquiry <span aria-hidden="true">↗</span></Link>
                </div>

                <div className="dash-tabs" role="tablist" aria-label="Filter inquiries">
                  {["all", ...ORDER_STATUSES].map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={filter === key}
                      className={filter === key ? "is-active" : ""}
                      onClick={() => setFilter(key)}
                    >
                      {key === "all" ? "All" : STATUS_LABELS[key]}
                      <span>{key === "all" ? stats.all : stats.counts[key]}</span>
                    </button>
                  ))}
                </div>

                {ordersError && <p className="account-alert" role="alert">{ordersError}</p>}
                {ordersLoading && <p className="account-muted">Loading your inquiry history…</p>}

                {!ordersLoading && visibleOrders.length === 0 && (
                  <p className="account-order-empty">
                    {filter === "all" ? "No inquiries yet." : `No ${STATUS_LABELS[filter].toLowerCase()} inquiries.`}
                  </p>
                )}

                {!ordersLoading && visibleOrders.map((order, index) => (
                  <details className="dash-order" key={order.id} open={index === 0 && filter === "all"}>
                    <summary>
                      <span className="dash-order__id">
                        Inquiry {order.id.slice(0, 8).toUpperCase()}
                        <small>{formatDate(order.createdAt)}</small>
                      </span>
                      <span className="dash-order__right">
                        <strong>{formatPrice(order.pricedTotal)}</strong>
                        <span className={`account-status account-status--${order.status}`}>{STATUS_LABELS[order.status] || order.status}</span>
                      </span>
                    </summary>

                    <div className="dash-order__body">
                      <ProgressTracker status={order.status} />

                      <ul className="account-order__items">
                        {(order.items || []).map((item) => (
                          <li key={item.productId}>
                            <span>{item.name} <small>× {item.quantity}{item.weight ? ` · ${item.weight}` : ""}</small></span>
                            <strong>{item.lineTotal == null ? "Quote" : formatPrice(item.lineTotal)}</strong>
                          </li>
                        ))}
                      </ul>

                      <p className="account-order__total">Priced products subtotal <strong>{formatPrice(order.pricedTotal)}</strong></p>
                      {order.quoteItemsCount > 0 && (
                        <p className="account-order__notes">
                          {order.quoteItemsCount} item{order.quoteItemsCount === 1 ? "" : "s"} in this inquiry will be quoted separately.
                        </p>
                      )}
                      {order.customerAddress && (
                        <p className="account-order__notes"><strong>Delivery address:</strong> {order.customerAddress}</p>
                      )}
                      {order.notes && <p className="account-order__notes"><strong>Your notes:</strong> {order.notes}</p>}
                    </div>
                  </details>
                ))}
              </section>
            </div>

            <aside className="dash-side">
              <section className="dash-card" aria-labelledby="dash-actions-title">
                <p className="account-eyebrow">Quick actions</p>
                <h2 id="dash-actions-title" className="dash-side-title">What would you like to do?</h2>
                <div className="dash-actions">
                  <Link href="/wholesale"><span>New wholesale inquiry</span><span aria-hidden="true">↗</span></Link>
                  <Link href="/our-teas"><span>Browse our teas</span><span aria-hidden="true">↗</span></Link>
                  <Link href="/our-story"><span>Leave a review</span><span aria-hidden="true">↗</span></Link>
                </div>
              </section>

              {favourites.length > 0 && (
                <section className="dash-card" aria-labelledby="dash-fav-title">
                  <p className="account-eyebrow">Your most requested</p>
                  <h2 id="dash-fav-title" className="dash-side-title">Favourite teas</h2>
                  <ol className="dash-fav">
                    {favourites.map((tea) => (
                      <li key={tea.productId}>
                        <span>{tea.name}</span>
                        <strong>× {tea.quantity}</strong>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <section className="dash-card" aria-labelledby="account-details-title">
                <p className="account-eyebrow">Your details</p>
                <h2 id="account-details-title" className="dash-side-title">Account information</h2>
                {profileLoading ? <p className="account-muted">Loading your details…</p> : profile ? (
                  <dl className="dash-details">
                    <div><dt>Name</dt><dd>{profile.name}</dd></div>
                    <div><dt>Email</dt><dd>{profile.email}</dd></div>
                    <div><dt>Phone</dt><dd>{profile.phone}</dd></div>
                    <div><dt>Address</dt><dd>{profile.address}</dd></div>
                  </dl>
                ) : (
                  <div className="account-profile-repair">
                    <p>Your sign-in is active, but the account details were not saved. Add them here to finish setting up your account.</p>
                    <form className="account-form account-form--repair" onSubmit={handleCompleteProfile}>
                      <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
                      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={50} /></label>
                      <label>Email<input value={user.email || ""} type="email" readOnly /></label>
                      <label>Address<textarea name="address" autoComplete="street-address" required maxLength={500} rows={3} /></label>
                      <button className="account-button account-button--primary" type="submit" disabled={savingProfile}>{savingProfile ? "Saving details…" : "Save account details"}</button>
                    </form>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="account-page">
      <div className="account-shell account-auth-shell">
        <section className="account-auth-card">
          <p className="eyebrow">Yakkalamulla Tea Factory</p>
          <h1>{mode === "register" ? "Create your account" : "Welcome back"}</h1>
          <p className="account-auth-intro">
            {mode === "register" ? "Register to save your details and send wholesale inquiries." : "Sign in to send a wholesale inquiry and see its progress."}
          </p>

          {formError && <p className="account-alert" role="alert">{formError}</p>}

          {mode === "login" ? (
            <form className="account-form" onSubmit={handleLogin}>
              <label>Email<input name="email" type="email" autoComplete="email" required maxLength={180} /></label>
              <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
              <button className="account-button account-button--primary" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
            </form>
          ) : (
            <form className="account-form" onSubmit={handleRegister}>
              <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={50} /></label>
              <label>Email<input name="email" type="email" autoComplete="email" required maxLength={180} /></label>
              <label>Address<textarea name="address" autoComplete="street-address" required maxLength={500} rows={3} /></label>
              <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={8} /></label>
              <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} /></label>
              <button className="account-button account-button--primary" type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}</button>
            </form>
          )}

          <p className="account-mode-switch">
            {mode === "register" ? "Already registered?" : "New to wholesale?"}{" "}
            <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setFormError(""); }}>
              {mode === "register" ? "Sign in" : "Create an account"}
            </button>
          </p>
          <Link className="account-back-link" href="/wholesale">Back to wholesale <span aria-hidden="true">↗</span></Link>
        </section>
      </div>
    </main>
  );
}