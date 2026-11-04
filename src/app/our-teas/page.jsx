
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
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=700",
    description: "Rich Ceylon black tea with a smooth taste and refreshing aroma."
  },
  {
    id: 2,
    name: "BOP Black Tea",
    category: "Black Tea",
    price: 1100,
    rating: 4.7,
    weight: "250g",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=700",
    description: "A strong and balanced black tea, perfect for everyday enjoyment."
  },
  {
    id: 3,
    name: "Premium Green Tea",
    category: "Green Tea",
    price: 1500,
    rating: 4.9,
    weight: "250g",
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=700",
    description: "Delicate green tea with a light flavour and refreshing finish."
  },
  {
    id: 4,
    name: "Ceylon Silver Tips",
    category: "Special Tea",
    price: 2800,
    rating: 4.9,
    weight: "100g",
    image: "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=700",
    description: "A special tea selection with a delicate character and elegant aroma."
  },
  {
    id: 5,
    name: "English Breakfast Tea",
    category: "Special Tea",
    price: 1350,
    rating: 4.6,
    weight: "250g",
    image: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=700",
    description: "A full-bodied tea selection suitable for a satisfying morning cup."
  },
  {
    id: 6,
    name: "Ceylon FBOP Tea",
    category: "Black Tea",
    price: 1450,
    rating: 4.8,
    weight: "250g",
    image: "https://images.unsplash.com/photo-1563911892437-1feda0179e1b?w=700",
    description: "A flavourful black tea with a pleasant aroma and distinctive character."
  },
  {
    id: 7,
    name: "Ceylon Tea Dust",
    category: "Black Tea",
    price: 850,
    rating: 4.5,
    weight: "250g",
    image: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=700",
    description: "A bold tea option that produces a rich colour and strong flavour."
  },
  {
    id: 8,
    name: "Wholesale Tea Collection",
    category: "Wholesale",
    price: null,
    rating: null,
    weight: "Bulk orders",
    image: "https://images.unsplash.com/photo-1563911892437-1feda0179e1b?w=700",
    description: "Tea supply options for retailers and distributors. Contact us for a quotation."
  }
];

export default function OurTeas() {
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState("All");

  function addToCart(product) {
    setCart((oldCart) => {
      const existing = oldCart.find((item) => item.id === product.id);

      if (existing) {
        return oldCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...oldCart, { ...product, quantity: 1 }];
    });
  }

  function removeFromCart(id) {
    setCart((oldCart) => oldCart.filter((item) => item.id !== id));
  }

  const categories = [
    "All",
    "Black Tea",
    "Green Tea",
    "Special Tea",
    "Wholesale"
  ];

  const filteredProducts = products.filter(
    (product) => category === "All" || product.category === category
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <main className="our-teas-page">

      {/* Hero Section */}
      <section className="teas-hero">
        <Link href="/" className="teas-home-link">
          YAKKALAMULLA TEA FACTORY
        </Link>

        <h1>Discover Our Teas</h1>
        <span>Explore the taste and quality of Ceylon tea.</span>
      </section>

      {/* Introduction */}
      <section className="teas-intro">
        <p className="teas-label">OUR COLLECTION</p>
        <h2>A Tea for Every Moment</h2>
        <p>
          Discover our selection of Ceylon tea products.
          Find your favourite tea and contact us for more details.
        </p>
      </section>

      {/* Category Filters */}
      <section className="tea-filters">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? "selected" : ""}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </section>

      {/* Products */}
      <section className="tea-products">
        {filteredProducts.map((product) => (
          <article className="tea-product-card" key={product.id}>

            <div className="tea-product-image">
              <img src={product.image} alt={product.name} />
              <span>{product.category}</span>
            </div>

            <div className="tea-product-details">
              <div className="tea-rating">
                {product.rating
                  ? `★ ${product.rating} / 5`
                  : "Wholesale enquiry"}
              </div>

              <h3>{product.name}</h3>

              <p>{product.description}</p>

              <div className="tea-product-bottom">
                <div>
                  <strong>
                    {product.price
                      ? `LKR ${product.price.toLocaleString()}`
                      : "Request a quote"}
                  </strong>
                  <small>{product.weight}</small>
                </div>

                <button onClick={() => addToCart(product)}>
                  Add to Cart +
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Cart */}
      <section className="tea-cart">
        <div className="tea-cart-heading">
          <div>
            <p className="teas-label">YOUR SELECTION</p>
            <h2>My Tea Cart</h2>
          </div>

          <span>{totalItems} Items</span>
        </div>

        {cart.length === 0 ? (
          <p className="empty-cart">
            Your cart is empty. Add your favourite tea products.
          </p>
        ) : (
          <>
            {cart.map((item) => (
              <div className="tea-cart-item" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <small>
                    Quantity: {item.quantity} | {item.weight}
                  </small>
                </div>

                <button onClick={() => removeFromCart(item.id)}>
                  Remove
                </button>
              </div>
            ))}
          </>
        )}

        <p className="tea-cart-note">
          This cart is for product enquiries only.
          Online purchases and payments are not available.
        </p>
      </section>

    </main>
  );
}
