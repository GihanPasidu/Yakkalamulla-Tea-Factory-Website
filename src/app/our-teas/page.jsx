"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { teaCategories } from "@/lib/tea-products";
import "./our-teas.css";

// Stock value eka valid integer ekak nathnam product eka available naha kiyala ganan karanawa.
const productStock = (product) =>
  Number.isInteger(product.stockQuantity) && product.stockQuantity >= 0
    ? product.stockQuantity
    : 0;

function TeaRating({ product, summary, user, authLoading, saving, busy, onRate, location }) {
  // Product eke average rating saha me customerge rating control eka.
  const [hoveredRating, setHoveredRating] = useState(0);
  const average = summary?.count ? summary.average : product.rating;
  const ownRating = summary?.ownRating || 0;

  return (
    <div className="tea-rating">
      <p className="tea-product-rating" aria-label={
        average == null
          ? "No customer rating yet"
          : `Rating ${average.toFixed(1)} out of 5${summary?.count ? ` from ${summary.count} ratings` : ""}`
      }>
        <span aria-hidden="true">★</span>{" "}
        {average == null ? "Not rated yet" : average.toFixed(1)}
        {summary?.count > 0 && <span className="tea-rating-count">({summary.count})</span>}
      </p>

      {user ? (
        <fieldset
          className="tea-rating-control"
          disabled={authLoading || busy}
          onMouseLeave={() => setHoveredRating(0)}
        >
          <legend className="tea-visually-hidden">Rate {product.name}</legend>
          <div className="tea-rating-stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} title={`${value} ${value === 1 ? "star" : "stars"}`}>
                <input
                  type="radio"
                  name={`tea-rating-${location}-${product.id}`}
                  value={value}
                  checked={ownRating === value}
                  aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                  onChange={() => onRate(value)}
                  onFocus={() => setHoveredRating(value)}
                  onBlur={() => setHoveredRating(0)}
                  onMouseEnter={() => setHoveredRating(value)}
                />
                <span
                  aria-hidden="true"
                  className={value <= (hoveredRating || ownRating) ? "is-filled" : ""}
                >
                  ★
                </span>
              </label>
            ))}
          </div>
          <span className="tea-rating-caption">
            {saving ? "Saving your rating…" : ownRating ? "Your rating" : "Rate this tea"}
          </span>
        </fieldset>
      ) : authLoading ? (
        <span className="tea-rating-caption">Checking sign-in…</span>
      ) : (
        <Link className="tea-rating-sign-in" href="/account?returnTo=%2Four-teas">
          Sign in to rate
        </Link>
      )}
    </div>
  );
}

export default function OurTeasPage() {
  // Catalogue, login, ratings saha product details modal eke state tika.
  const [products, setProducts] = useState([]);
  const [productsState, setProductsState] = useState("loading");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [ratingSummaries, setRatingSummaries] = useState({});
  const [ratingErrors, setRatingErrors] = useState({});
  const [savingRatingId, setSavingRatingId] = useState("");

  // Firestore catalogue changes awoth product cards live update wenawa.
  useEffect(() => {
    return onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const items = snapshot.docs
          .map((productDoc) => ({ id: productDoc.id, ...productDoc.data() }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setProducts(items);
        setProductsState("ready");
      },
      () => setProductsState("error"),
    );
  }, []);

  // Rating action eka login userta witharak available wenna auth check karanawa.
  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setAuthLoading(false);
  }), []);

  // Visible products walata customer ratings listen karala average ganan karanawa.
  useEffect(() => {
    if (!products.length) return undefined;

    const unsubscribeRatings = products.map((product) =>
      onSnapshot(
        collection(db, "products", product.id, "ratings"),
        (snapshot) => {
          const ratings = snapshot.docs
            .map((ratingDoc) => ratingDoc.data().rating)
            .filter((rating) => Number.isInteger(rating) && rating >= 1 && rating <= 5);
          const ownRating = user
            ? snapshot.docs.find((ratingDoc) => ratingDoc.id === user.uid)?.data().rating || 0
            : 0;

          setRatingSummaries((current) => ({
            ...current,
            [product.id]: {
              average: ratings.length
                ? ratings.reduce((total, rating) => total + rating, 0) / ratings.length
                : 0,
              count: ratings.length,
              ownRating,
            },
          }));
          setRatingErrors((current) => ({ ...current, [product.id]: "" }));
        },
        (error) => {
          setRatingErrors((current) => ({
            ...current,
            [product.id]: error.message || "Customer ratings could not be loaded.",
          }));
        },
      ),
    );

    return () => unsubscribeRatings.forEach((unsubscribe) => unsubscribe());
  }, [products, user]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Customerge rating eka product rating subcollection eke save/update karanawa.
  async function handleRate(product, rating) {
    if (!user || savingRatingId) return;

    setSavingRatingId(product.id);
    setRatingErrors((current) => ({ ...current, [product.id]: "" }));

    try {
      const ratingRef = doc(db, "products", product.id, "ratings", user.uid);
      const existingRating = await getDoc(ratingRef);
      await setDoc(ratingRef, {
        rating,
        createdAt: existingRating.exists() ? existingRating.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setRatingErrors((current) => ({
        ...current,
        [product.id]: error.message || "Your rating could not be saved. Please try again.",
      }));
    } finally {
      setSavingRatingId("");
    }
  }

  // Public tea filters walin wholesale category eka ain karanawa.
  const teaOnlyCategories = teaCategories.filter((category) => category !== "Wholesale");
  const categories = ["All", ...teaOnlyCategories];

  // Search text saha selected category dekama match wena products thoragannawa.
  const filteredProducts = products.filter((product) => {
    if (product.category === "Wholesale") return false;
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Tea landing page, live catalogue saha selected product modal eka render karanawa.
  return (
    <main className="our-teas-page">

      {/* Tea collection page eke hero image saha headline. */}
      <section className="teas-hero">
        <div className="teas-hero-overlay">
          <div className="teas-hero-content">
            <Link href="/" className="teas-home-link">
              ← Back to Home
            </Link>

            <p className="teas-label">OUR COLLECTION</p>
            <h1>Discover Our Ceylon Teas</h1>

            <p>
              Explore the taste, aroma and quality of authentic
              Ceylon tea from Yakkalamulla.
            </p>
          </div>
        </div>
      </section>

      {/* Collection introduction saha wholesale link. */}
      <section className="teas-intro">
        <p className="teas-label">PURE CEYLON TEA</p>
        <h2>Find Your Perfect Cup</h2>

        <p>
          Discover our selection of Ceylon teas. Choose your
          preferred product and view its details. For products and
          order enquiries, visit our wholesale page.
        </p>
        <Link href="/wholesale" className="teas-wholesale-link">
          Browse products for your inquiry <span aria-hidden="true">↗</span>
        </Link>
      </section>

      {/* Product name/category search input eka. */}
      <section className="tea-search-section">
        <input
          type="search"
          className="tea-search-input"
          placeholder="Search tea products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </section>

      {/* Tea category select karana buttons. */}
      <section className="tea-filters">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={
              selectedCategory === category ? "active" : ""
            }
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </section>

      {/* Live product cards, loading/error saha empty state. */}
      <section className="tea-products">
        {productsState === "loading" ? (
          <div className="empty-cart" role="status">
            Loading tea products…
          </div>
        ) : productsState === "error" ? (
          <div className="empty-cart" role="alert">
            Our tea products could not be loaded right now. Please try again later.
          </div>
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <article className="tea-product-card" key={product.id}>
              <div className="tea-product-image">
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                />
                <span>{product.category}</span>
              </div>

              <div className="tea-product-details">
                <p className="tea-product-category">
                  {product.category}
                </p>

                <h3>{product.name}</h3>

                <p className="tea-product-weight">
                  {product.weight}
                </p>
                <p className={`tea-stock-status ${productStock(product) > 0 ? "tea-stock-status--available" : "tea-stock-status--out"}`}>
                  {productStock(product) > 0 ? "In Stock" : "Out of Stock"}
                </p>

                <div className="tea-product-meta">
                  {product.price !== null ? (
                    <p className="tea-product-price">
                      LKR {product.price.toLocaleString()}
                    </p>
                  ) : (
                    <p className="tea-product-price">
                      Contact for Price
                    </p>
                  )}

                  <TeaRating
                    product={product}
                    summary={ratingSummaries[product.id]}
                    user={user}
                    authLoading={authLoading}
                    saving={savingRatingId === product.id}
                    busy={Boolean(savingRatingId)}
                    onRate={(rating) => handleRate(product, rating)}
                    location="card"
                  />
                </div>

                {ratingErrors[product.id] && (
                  <p className="tea-rating-message" role="alert">{ratingErrors[product.id]}</p>
                )}

                <div className="tea-product-actions">
                  <button
                    type="button"
                    className="tea-details-button"
                    onClick={() => setSelectedProduct(product)}
                  >
                    View Details
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="empty-cart">
            <h3>No Products Found</h3>
            <p>Try searching for another tea product.</p>
          </div>
        )}
      </section>

      {/* Thoragaththa tea eke full details pennana modal eka. */}
      {selectedProduct && (
        <div
          className="tea-modal-overlay"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="tea-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="tea-modal-close"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close"
            >
              ×
            </button>

            <img
              className="tea-modal-image"
              src={selectedProduct.image}
              alt={selectedProduct.name}
            />

            <p className="teas-label">
              {selectedProduct.category}
            </p>

            <h2>{selectedProduct.name}</h2>
            <p>{selectedProduct.description}</p>
            <p>Weight: {selectedProduct.weight}</p>
            <p className={`tea-stock-status ${productStock(selectedProduct) > 0 ? "tea-stock-status--available" : "tea-stock-status--out"}`}>
              {productStock(selectedProduct) > 0 ? `In Stock · ${productStock(selectedProduct)} available` : "Out of Stock"}
            </p>

            {selectedProduct.price != null && (
              <p>
                Price: LKR{" "}
                {selectedProduct.price.toLocaleString()}
              </p>
            )}

            <TeaRating
              product={selectedProduct}
              summary={ratingSummaries[selectedProduct.id]}
              user={user}
              authLoading={authLoading}
              saving={savingRatingId === selectedProduct.id}
              busy={Boolean(savingRatingId)}
              onRate={(rating) => handleRate(selectedProduct, rating)}
              location="details"
            />
            {ratingErrors[selectedProduct.id] && (
              <p className="tea-rating-message" role="alert">{ratingErrors[selectedProduct.id]}</p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
