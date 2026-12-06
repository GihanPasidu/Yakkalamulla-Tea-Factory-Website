"use client";

import { useState } from "react";
import Link from "next/link";
import "./our-teas.css";

const products = [
  {
    id: 1,
    name: "Premium Ceylon Black Tea",
    category: "Black Tea",
    price: 1250,
    rating: 4.8,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=700",
    description:
      "A rich and refreshing Ceylon black tea with a beautiful aroma and smooth taste.",
  },
  {
    id: 2,
    name: "BOP Black Tea",
    category: "Black Tea",
    price: 1100,
    rating: 4.7,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=700",
    description:
      "A traditional Broken Orange Pekoe tea with a strong flavour and bright liquor.",
  },
  {
    id: 3,
    name: "Premium Green Tea",
    category: "Green Tea",
    price: 1500,
    rating: 4.9,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=700",
    description:
      "A refreshing Ceylon green tea with a light taste and natural character.",
  },
  {
    id: 4,
    name: "Ceylon Silver Tips",
    category: "Special Tea",
    price: 2800,
    rating: 4.9,
    weight: "100g",
    image:
      "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=700",
    description:
      "A premium specialty tea selected for its delicate character.",
  },
  {
    id: 5,
    name: "English Breakfast Tea",
    category: "Black Tea",
    price: 1350,
    rating: 4.6,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=700",
    description:
      "A full-bodied black tea suitable for a refreshing breakfast cup.",
  },
  {
    id: 6,
    name: "Ceylon FBOP Tea",
    category: "Black Tea",
    price: 1450,
    rating: 4.8,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1563911892437-1feda0179e1b?w=700",
    description:
      "A flavourful Ceylon tea with a distinctive aroma and rich character.",
  },
  {
    id: 7,
    name: "Ceylon Tea Dust",
    category: "Tea Dust",
    price: 850,
    rating: 4.5,
    weight: "250g",
    image:
      "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=700",
    description:
      "A strong and colourful tea suitable for everyday tea preparation.",
  },
  {
    id: 8,
    name: "Wholesale Tea Collection",
    category: "Wholesale",
    price: null,
    rating: null,
    weight: "Bulk orders",
    image:
      "https://images.unsplash.com/photo-1563911892437-1feda0179e1b?w=700",
    description:
      "Contact us for wholesale tea selections and bulk quantity requirements.",
  },
];

export default function OurTeasPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [inquiryProduct, setInquiryProduct] = useState(null);

  const [customerName, setCustomerName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [weight, setWeight] = useState("250g");
  const [additionalMessage, setAdditionalMessage] = useState("");

  const categories = [
    "All",
    "Black Tea",
    "Green Tea",
    "Special Tea",
    "Tea Dust",
    "Wholesale",
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const openInquiry = (product) => {
    setInquiryProduct(product);
    setSelectedProduct(null);
    setCustomerName("");
    setQuantity("1");
    setWeight(
      product.category === "Wholesale" ? "Bulk order" : product.weight
    );
    setAdditionalMessage("");
  };

  const sendWhatsAppInquiry = (e) => {
    e.preventDefault();

    if (!customerName.trim()) {
      alert("Please enter your name.");
      return;
    }

    if (!quantity || Number(quantity) <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    const message = `
Hello Yakkalamulla Tea Factory,

I would like to make a product inquiry.

Customer Name: ${customerName}
Product: ${inquiryProduct.name}
Category: ${inquiryProduct.category}
Quantity: ${quantity}
Weight / Order Type: ${weight}

Additional Message:
${additionalMessage.trim() || "No additional message"}

Please let me know the available Lot Number and product details.

Thank you.
`;

    const whatsappURL =
      `https://wa.me/94778439478?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank", "noopener,noreferrer");
    setInquiryProduct(null);
  };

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
          preferred product and send us an inquiry directly
          through WhatsApp.
        </p>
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
        {filteredProducts.length > 0 ? (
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

                  <button
                    type="button"
                    className="tea-whatsapp-button"
                    onClick={() => openInquiry(product)}
                  >
                    Send Inquiry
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

            {selectedProduct.price !== null && (
              <p>
                Price: LKR{" "}
                {selectedProduct.price.toLocaleString()}
              </p>
            )}

            <button
              type="button"
              className="tea-whatsapp-button tea-modal-inquiry"
              onClick={() => openInquiry(selectedProduct)}
            >
              Send Inquiry
            </button>
          </div>
        </div>
      )}

      {/* CUSTOMER INQUIRY MODAL */}
      {inquiryProduct && (
        <div
          className="tea-modal-overlay"
          onClick={() => setInquiryProduct(null)}
        >
          <div
            className="tea-modal tea-inquiry-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="tea-modal-close"
              onClick={() => setInquiryProduct(null)}
              aria-label="Close"
            >
              ×
            </button>

            <p className="teas-label">PRODUCT INQUIRY</p>
            <h2>Send Your Inquiry</h2>

            <p className="tea-inquiry-description">
              Enter your details below. Our team will contact
              you with available Lot Number information.
            </p>

            <form onSubmit={sendWhatsAppInquiry}>
              <label>
                Customer Name
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label>
                Selected Product
                <input
                  type="text"
                  value={inquiryProduct.name}
                  readOnly
                />
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  required
                />
              </label>

              <label>
                Weight / Order Type
                <select
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  required
                >
                  <option value="100g">100g</option>
                  <option value="250g">250g</option>
                  <option value="500g">500g</option>
                  <option value="1kg">1kg</option>
                  <option value="Bulk order">Bulk order</option>
                </select>
              </label>

              <label>
                Additional Message
                <textarea
                  value={additionalMessage}
                  onChange={(e) =>
                    setAdditionalMessage(e.target.value)
                  }
                  placeholder="Enter any additional requirements..."
                  rows={4}
                />
              </label>

              <button
                type="submit"
                className="tea-send-inquiry"
              >
                Send Inquiry via WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}