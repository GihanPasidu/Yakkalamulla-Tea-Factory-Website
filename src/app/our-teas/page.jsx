"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { teaCategories } from "@/lib/tea-products";
import "./our-teas.css";

export default function OurTeasPage() {
  const [products, setProducts] = useState([]);
  const [productsState, setProductsState] = useState("loading");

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
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const teaOnlyCategories = teaCategories.filter((category) => category !== "Wholesale");
  const categories = ["All", ...teaOnlyCategories];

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

  return (
    <main className="our-teas-page">

      {/* HERO */}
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

      {/* INTRO */}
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

      {/* SEARCH */}
      <section className="tea-search-section">
        <input
          type="search"
          className="tea-search-input"
          placeholder="Search tea products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </section>

      {/* FILTERS */}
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

      {/* PRODUCT GRID */}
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

                  {product.rating !== null && (
                    <p className="tea-product-rating">
                      ★ {product.rating}
                    </p>
                  )}
                </div>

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

      {/* PRODUCT DETAILS MODAL */}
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

            {selectedProduct.price != null && (
              <p>
                Price: LKR{" "}
                {selectedProduct.price.toLocaleString()}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
