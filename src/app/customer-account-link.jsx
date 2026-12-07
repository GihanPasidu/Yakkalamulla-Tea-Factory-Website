"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function CustomerAccountLink() {
  const [user, setUser] = useState(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const label = user ? "My account" : "Sign in";
  const initial = (user?.displayName || user?.email || "A").slice(0, 1).toUpperCase();

  return (
    <Link className="account-link" href="/account" aria-label={label}>
      <span className="account-link__avatar" aria-hidden="true">{user ? initial : "↗"}</span>
      <span>{label}</span>
    </Link>
  );
}
