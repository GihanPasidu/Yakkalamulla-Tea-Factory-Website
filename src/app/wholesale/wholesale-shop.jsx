"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

const CART_STORAGE_KEY = "yakkalamulla-wholesale-cart";

function formatPrice(value) {
  return value == null ? "Request a quote" : `LKR ${Number(value).toLocaleString("en-LK")}`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function createInquiryDocument({ contact, cartProducts, generatedAt, pricedTotalLabel, quoteItems }) {
  const rows = cartProducts.map((product) => `
    <tr>
      <td>${escapeHtml(product.name)}</td>
      <td>${escapeHtml(product.weight || "On request")}</td>
      <td class="number">${product.quantity}</td>
      <td class="number">${escapeHtml(formatPrice(product.price))}</td>
      <td class="number">${product.price == null ? "Quote required" : escapeHtml(formatPrice(Number(product.price) * product.quantity))}</td>
    </tr>`).join("");
  const notes = contact.notes.trim()
    ? `<section class="notes"><h2>Notes and requirements</h2><p>${escapeHtml(contact.notes).replace(/\r?\n/g, "<br>")}</p></section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Product inquiry | Yakkalamulla Tea Factory</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #18251c; font: 11px/1.55 Arial, Helvetica, sans-serif; }
    .brand { margin: 0 0 9px; color: #9b4b32; font-size: 9px; font-weight: 700; letter-spacing: .9px; text-transform: uppercase; }
    h1 { margin: 0 0 5px; color: #163a2e; font: 30px/1.15 Georgia, "Times New Roman", serif; }
    .date { margin: 0; color: #6f7168; font-size: 10px; }
    header { margin-bottom: 20px; border-bottom: 2px solid #163a2e; padding-bottom: 15px; }
    .customer { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 24px; margin: 0 0 22px; }
    .customer p { margin: 0; overflow-wrap: anywhere; }
    .customer strong { color: #163a2e; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 10px; }
    col:nth-child(1) { width: 34%; } col:nth-child(2) { width: 16%; }
    col:nth-child(3) { width: 12%; } col:nth-child(4) { width: 18%; }
    col:nth-child(5) { width: 20%; }
    thead { display: table-header-group; }
    th, td { border: 1px solid #c9cfc8; padding: 8px 7px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
    th { background: #eae6db; color: #163a2e; font-size: 9px; font-weight: 700; }
    .number { text-align: right; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .total { margin-top: 14px; color: #163a2e; font-size: 12px; font-weight: 700; text-align: right; break-inside: avoid; }
    .quote-note { margin: 4px 0 0; color: #6f7168; font-size: 10px; font-weight: 400; }
    .notes { margin-top: 25px; break-inside: avoid; }
    .notes h2 { margin: 0 0 5px; color: #163a2e; font-size: 10px; letter-spacing: .8px; text-transform: uppercase; }
    .notes p { margin: 0; white-space: normal; overflow-wrap: anywhere; }
    footer { margin-top: 32px; border-top: 1px solid #c9cfc8; padding-top: 9px; color: #6f7168; font-size: 9px; }
    @media print { th { print-color-adjust: exact; } }
  </style>
</head>
<body>
  <header>
    <p class="brand">Yakkalamulla Tea Factory</p>
    <h1>Product inquiry</h1>
    <p class="date">Prepared ${escapeHtml(generatedAt)}</p>
  </header>
  <section class="customer" aria-label="Customer details">
    <p><strong>Customer</strong><br>${escapeHtml(contact.name.trim())}</p>
    ${contact.email.trim() ? `<p><strong>Email</strong><br>${escapeHtml(contact.email.trim())}</p>` : ""}
    ${contact.phone.trim() ? `<p><strong>Phone</strong><br>${escapeHtml(contact.phone.trim())}</p>` : ""}
  </section>
  <table>
    <colgroup><col><col><col><col><col></colgroup>
    <thead><tr><th>Product</th><th>Pack size</th><th class="number">Qty</th><th class="number">Unit price</th><th class="number">Line total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="total">
    <div>Priced products subtotal: ${escapeHtml(pricedTotalLabel)}</div>
    ${quoteItems > 0 ? `<p class="quote-note">${quoteItems} product${quoteItems === 1 ? "" : "s"} require a separate price quote.</p>` : ""}
  </div>
  ${notes}
  <footer>Yakkalamulla, Sri Lanka&nbsp;&nbsp;·&nbsp;&nbsp;077 843 9478</footer>
</body>
</html>`;
}

export default function WholesaleShop() {
  const [products, setProducts] = useState([]);
  const [productsState, setProductsState] = useState("loading");
  const [cartItems, setCartItems] = useState([]);
  const [cartReady, setCartReady] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", phone: "", notes: "" });
  const [formError, setFormError] = useState("");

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

  useEffect(() => {
    try {
      const savedItems = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || "[]");
      if (Array.isArray(savedItems)) {
        setCartItems(savedItems.filter((item) => item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0));
      }
    } catch {
      setCartItems([]);
    }
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (!cartReady) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems, cartReady]);

  const cartProducts = useMemo(
    () => cartItems
      .map((cartItem) => {
        const product = products.find((item) => item.id === cartItem.id);
        return product ? { ...product, quantity: cartItem.quantity } : null;
      })
      .filter(Boolean),
    [cartItems, products],
  );

  const itemCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const pricedTotal = cartProducts.reduce(
    (total, product) => total + (product.price == null ? 0 : Number(product.price) * product.quantity),
    0,
  );
  const hasPricedItems = cartProducts.some((product) => product.price != null);
  const pricedTotalLabel = hasPricedItems ? formatPrice(pricedTotal) : "Price on request";
  const quoteItems = cartProducts.filter((product) => product.price == null).length;

  function addToCart(product) {
    setCartItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { id: product.id, quantity: 1 }];
    });
  }

  function changeQuantity(productId, amount) {
    setCartItems((current) => current
      .map((item) => item.id === productId ? { ...item, quantity: item.quantity + amount } : item)
      .filter((item) => item.quantity > 0));
  }

  function removeFromCart(productId) {
    setCartItems((current) => current.filter((item) => item.id !== productId));
  }

  function handleExport(event) {
    event.preventDefault();
    if (cartProducts.length === 0) {
      setFormError("Add at least one product to your inquiry cart first.");
      return;
    }
    if (!contact.name.trim()) {
      setFormError("Please enter your name.");
      return;
    }
    if (!contact.email.trim() && !contact.phone.trim()) {
      setFormError("Please enter an email address or phone number so we can contact you.");
      return;
    }

    setFormError("");
    const printWindow = window.open("", "_blank", "popup,width=920,height=760");
    if (!printWindow) {
      setFormError("Your browser blocked the PDF window. Allow pop-ups for this site, then try again.");
      return;
    }

    const generatedAt = new Date().toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
    printWindow.document.open();
    printWindow.document.write(createInquiryDocument({ contact, cartProducts, generatedAt, pricedTotalLabel, quoteItems }));
    printWindow.document.close();
    try {
      printWindow.history.replaceState(null, "", `${window.location.origin}/wholesale#inquiry-pdf`);
    } catch {
      // Keep the print window working if a browser prevents its URL from being updated.
    }
    printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
    printWindow.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  }

  return (
    <div className="wholesale-page">
      <section className="wholesale-hero" aria-labelledby="wholesale-title">
        <div className="wholesale-hero__content">
          <p className="eyebrow eyebrow--light">For shops, teams and tea makers</p>
          <h1 id="wholesale-title">Choose your tea.<br />Build your enquiry.</h1>
          <p>
            Browse the current range, add the products and quantities you need, then export your inquiry as a PDF.
          </p>
          <a className="button button--gold" href="#wholesale-products">
            Browse products <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="wholesale-hero__image" role="img" aria-label="Ceylon tea leaves ready to be packed" />
      </section>

      <section className="wholesale-products section-wrap" id="wholesale-products" aria-labelledby="products-title">
        <div className="wholesale-section-heading">
          <div>
            <p className="eyebrow">The current range</p>
            <h2 id="products-title">Choose products for your inquiry.</h2>
          </div>
          <a className="wholesale-cart-shortcut" href="#inquiry-cart">
            Inquiry cart <span>{itemCount}</span>
          </a>
        </div>

        {productsState === "loading" ? (
          <p className="wholesale-state" role="status">Loading tea products…</p>
        ) : productsState === "error" ? (
          <p className="wholesale-state wholesale-state--error" role="alert">
            Products could not be loaded right now. Please refresh the page and try again.
          </p>
        ) : products.length === 0 ? (
          <p className="wholesale-state">No products are available right now.</p>
        ) : (
          <div className="wholesale-product-grid">
            {products.map((product) => {
              const quantityInCart = cartItems.find((item) => item.id === product.id)?.quantity || 0;
              return (
                <article className="wholesale-product-card" key={product.id}>
                  <div className="wholesale-product-card__image-wrap">
                    {product.image ? <img src={product.image} alt={product.name} loading="lazy" /> : <div className="wholesale-product-card__image-placeholder">Yakkalamulla Tea</div>}
                    <span>{product.category}</span>
                  </div>
                  <div className="wholesale-product-card__body">
                    <p className="wholesale-product-card__weight">{product.weight || "Available on request"}</p>
                    <h3>{product.name}</h3>
                    <p className="wholesale-product-card__description">{product.description}</p>
                    <div className="wholesale-product-card__footer">
                      <strong>{formatPrice(product.price)}</strong>
                      <button className="button button--pine" type="button" onClick={() => addToCart(product)}>
                        {quantityInCart ? `Add another · ${quantityInCart} in cart` : "Add to cart"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="wholesale-cart-section" id="inquiry-cart" aria-labelledby="cart-title">
        <div className="section-wrap wholesale-cart-layout">
          <div className="wholesale-cart-copy">
            <p className="eyebrow">Your selection</p>
            <h2 id="cart-title">Inquiry cart</h2>
            <p>Set the quantities you need and add your contact details. Your inquiry stays on this device and is exported as a PDF.</p>
          </div>

          <div className="wholesale-cart-panel">
            {cartProducts.length === 0 ? (
              <div className="wholesale-cart-empty">
                <p>Your cart is empty.</p>
                <a className="text-link" href="#wholesale-products">Browse products <span aria-hidden="true">↗</span></a>
              </div>
            ) : (
              <>
                <div className="wholesale-cart-items">
                  {cartProducts.map((product) => (
                    <article className="wholesale-cart-item" key={product.id}>
                      <div className="wholesale-cart-item__details">
                        <span>{product.category} · {product.weight || "Pack size on request"}</span>
                        <h3>{product.name}</h3>
                        <p>{formatPrice(product.price)}</p>
                      </div>
                      <div className="wholesale-cart-item__controls">
                        <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                          <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(product.id, -1)}>−</button>
                          <span>{product.quantity}</span>
                          <button type="button" aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(product.id, 1)}>+</button>
                        </div>
                        <button className="wholesale-remove-button" type="button" onClick={() => removeFromCart(product.id)}>Remove</button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="wholesale-cart-total">
                  <span>Priced products subtotal</span>
                  <strong>{pricedTotalLabel}</strong>
                  {quoteItems > 0 && <p>{quoteItems} product{quoteItems === 1 ? "" : "s"} need a separate price quote.</p>}
                </div>

                <form className="wholesale-inquiry-form" onSubmit={handleExport}>
                  <p className="eyebrow">Inquiry contact</p>
                  <label>
                    Your name
                    <input value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} maxLength={120} required />
                  </label>
                  <div className="wholesale-contact-fields">
                    <label>
                      Email
                      <input type="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} maxLength={180} />
                    </label>
                    <label>
                      Phone
                      <input type="tel" value={contact.phone} onChange={(event) => setContact({ ...contact, phone: event.target.value })} maxLength={50} />
                    </label>
                  </div>
                  <label>
                    Notes or requirements
                    <textarea value={contact.notes} onChange={(event) => setContact({ ...contact, notes: event.target.value })} maxLength={1000} rows={4} placeholder="Delivery location, preferred delivery date, or other requirements" />
                  </label>
                  {formError && <p className="wholesale-form-error" role="alert">{formError}</p>}
                  <button className="button button--pine wholesale-export-button" type="submit">
                    Export inquiry PDF
                  </button>
                  <p className="wholesale-print-hint">A print window will open. Choose “Save as PDF” to download your inquiry.</p>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="wholesale-contact section-wrap">
        <div>
          <p className="eyebrow">Talk with the factory</p>
          <h2>Let’s talk tea.</h2>
          <p>Call Yakkalamulla Tea Factory if you would like to discuss a product or your inquiry.</p>
        </div>
        <a className="wholesale-contact__phone" href="tel:+94778439478">Call 077 843 9478</a>
      </section>

      <nav className="wholesale-next section-wrap" aria-label="Continue exploring">
        <Link className="text-link" href="/our-teas">Our teas <span aria-hidden="true">↗</span></Link>
        <Link className="text-link" href="/our-story">Our story <span aria-hidden="true">↗</span></Link>
      </nav>

    </div>
  );
}
