"use client";

import { useEffect, useState } from "react";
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

export default function AccountPage() {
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

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register") {
      setMode("register");
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setAuthLoading(false);
    setFormError("");
  }), []);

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

  async function handleSignOut() {
    await signOut(auth);
    setMode("login");
  }

  if (authLoading) {
    return <main className="account-page"><div className="account-shell account-loading">Loading your account…</div></main>;
  }

  if (user) {
    const groupedOrders = Object.fromEntries(ORDER_STATUSES.map((status) => [status, orders.filter((order) => order.status === status)]));

    return (
      <main className="account-page">
        <div className="account-shell">
          <header className="account-heading">
            <div>
              <p className="eyebrow">Yakkalamulla Tea Factory</p>
              <h1>Your account</h1>
              <p>View your details and follow each wholesale inquiry.</p>
            </div>
            <button className="account-button account-button--quiet" type="button" onClick={handleSignOut}>Sign out</button>
          </header>

          {formError && <p className="account-alert" role="alert">{formError}</p>}

          <section className="account-profile" aria-labelledby="account-details-title">
            <div className="account-section-heading">
              <div>
                <p className="account-eyebrow">Your details</p>
                <h2 id="account-details-title">Account information</h2>
              </div>
            </div>
            {profileLoading ? <p className="account-muted">Loading your details…</p> : profile ? (
              <dl className="account-details">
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

          <section className="account-orders" aria-labelledby="account-orders-title">
            <div className="account-section-heading">
              <div>
                <p className="account-eyebrow">Wholesale</p>
                <h2 id="account-orders-title">Inquiry history</h2>
              </div>
              <Link className="account-text-link" href="/wholesale">Build an inquiry <span aria-hidden="true">↗</span></Link>
            </div>

            {ordersError && <p className="account-alert" role="alert">{ordersError}</p>}
            {ordersLoading && <p className="account-muted">Loading your inquiry history…</p>}
            {!ordersLoading && ORDER_STATUSES.map((status) => (
              <section className="account-order-group" key={status} aria-labelledby={`orders-${status}`}>
                <div className="account-order-group__heading">
                  <h3 id={`orders-${status}`}>{status === "complete" ? "Completed" : status[0].toUpperCase() + status.slice(1)}</h3>
                  <span>{groupedOrders[status].length}</span>
                </div>
                {groupedOrders[status].length === 0 ? (
                  <p className="account-order-empty">No {status === "complete" ? "completed" : status} inquiries.</p>
                ) : groupedOrders[status].map((order) => (
                  <article className="account-order" key={order.id}>
                    <header className="account-order__header">
                      <div>
                        <p>Inquiry {order.id.slice(0, 8).toUpperCase()}</p>
                        <time>{formatDate(order.createdAt)}</time>
                      </div>
                      <span className={`account-status account-status--${status}`}>{status === "complete" ? "Completed" : status}</span>
                    </header>
                    <ul className="account-order__items">
                      {(order.items || []).map((item) => (
                        <li key={item.productId}>
                          <span>{item.name} <small>× {item.quantity}</small></span>
                          <strong>{item.lineTotal == null ? "Quote" : formatPrice(item.lineTotal)}</strong>
                        </li>
                      ))}
                    </ul>
                    <p className="account-order__total">Priced products subtotal <strong>{formatPrice(order.pricedTotal)}</strong></p>
                    {order.notes && <p className="account-order__notes"><strong>Your notes:</strong> {order.notes}</p>}
                  </article>
                ))}
              </section>
            ))}
          </section>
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
