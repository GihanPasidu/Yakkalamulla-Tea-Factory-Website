"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const CART_STORAGE_KEY = "yakkalamulla-wholesale-cart";

// Missing/invalid stock value ekak stock nathi widihata treat karanawa.
const productStock = (product) =>
  Number.isInteger(product.stockQuantity) && product.stockQuantity >= 0
    ? product.stockQuantity
    : 0;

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

function createInquiryDocument({ contact, cartProducts, generatedAt, pricedTotalLabel, quoteItems, inquiryId }) {
  // User-entered values escape karala printable inquiry document eka hadanawa.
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
    <p class="date">Inquiry ${escapeHtml(inquiryId)} · Prepared ${escapeHtml(generatedAt)}</p>
  </header>
  <section class="customer" aria-label="Customer details">
    <p><strong>Customer</strong><br>${escapeHtml(contact.name.trim())}</p>
    ${contact.email.trim() ? `<p><strong>Email</strong><br>${escapeHtml(contact.email.trim())}</p>` : ""}
    ${contact.phone.trim() ? `<p><strong>Phone</strong><br>${escapeHtml(contact.phone.trim())}</p>` : ""}
    ${contact.address.trim() ? `<p><strong>Address</strong><br>${escapeHtml(contact.address.trim())}</p>` : ""}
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
  // Product list, cart, signed-in customer saha submit state tika.
  const [products, setProducts] = useState([]);
  const [productsState, setProductsState] = useState("loading");
  const [cartItems, setCartItems] = useState([]);
  const [cartReady, setCartReady] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [contact, setContact] = useState({ notes: "" });
  const [formError, setFormError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedPdfData, setSubmittedPdfData] = useState(null);

  // User login/logout unama inquiry submit karanna puluwanda kiyala update wenawa.
  useEffect(() => onAuthStateChanged(auth, (user) => {
    setAuthUser(user);
    setAuthLoading(false);
  }), []);

  // Signed-in customerge contact details inquiry form ekata load karanawa.
  useEffect(() => {
    if (!authUser) {
      setCustomerProfile(null);
      setProfileLoading(false);
      return undefined;
    }

    setProfileLoading(true);
    return onSnapshot(
      doc(db, "customers", authUser.uid),
      (snapshot) => {
        setCustomerProfile(snapshot.exists() ? snapshot.data() : null);
        setProfileLoading(false);
      },
      () => {
        setCustomerProfile(null);
        setProfileLoading(false);
      },
    );
  }, [authUser]);

  // Product catalogue eka Firestore eken live load karanawa.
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

  // Browser eke kalin save karapu cart eka page load eke restore karanawa.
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

  // Cart changes browser storage eke persist karanawa.
  useEffect(() => {
    if (!cartReady) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems, cartReady]);

  // Cart ID walin latest catalogue data hoyala cart summary ganan karanawa.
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
  const cartStockIssues = cartProducts.filter((product) => product.quantity > productStock(product));

  // Stock limit eka passe yanna denne nathuwa product eka cart ekata add karanawa.
  function addToCart(product) {
    const availableStock = productStock(product);
    if (availableStock <= 0) return;

    setCartItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= availableStock) return current;
        return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { id: product.id, quantity: 1 }];
    });
    setFormError("");
  }

  // Cart quantity eka wadi/adukarala zero unoth item eka remove karanawa.
  function changeQuantity(productId, amount) {
    const product = products.find((item) => item.id === productId);
    const availableStock = product ? productStock(product) : 0;
    setCartItems((current) => current
      .map((item) => {
        if (item.id !== productId) return item;
        const nextQuantity = item.quantity + amount;
        if (amount > 0 && nextQuantity > availableStock) return item;
        return { ...item, quantity: nextQuantity };
      })
      .filter((item) => item.quantity > 0));
  }

  // Thoragaththa product eka cart eken ain karanawa.
  function removeFromCart(productId) {
    setCartItems((current) => current.filter((item) => item.id !== productId));
  }

  // Inquiry saha stock reservations eka transaction ekakin ekama warata save karanawa.
  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSubmitMessage("");

    if (cartProducts.length === 0) {
      setFormError("Add at least one product to your inquiry cart first.");
      return;
    }

    const unavailableProduct = cartProducts.find((product) => productStock(product) === 0);
    if (unavailableProduct) {
      setFormError(`${unavailableProduct.name} is currently out of stock. Remove it from your cart to continue.`);
      return;
    }

    const overStockProduct = cartProducts.find((product) => product.quantity > productStock(product));
    if (overStockProduct) {
      setFormError(`The available stock for ${overStockProduct.name} has changed. Please reduce the quantity and try again.`);
      return;
    }

    if (!authUser) {
      setFormError("Sign in to submit your inquiry.");
      return;
    }
    if (!customerProfile) {
      setFormError("Your account details are still loading. Refresh this page and try again.");
      return;
    }

    // Same product rows thibunoth ekathu karala transaction eke ekaparak read/update karanawa.
    const requestedProductsById = new Map();
    cartProducts.forEach((product) => {
      const existing = requestedProductsById.get(product.id);
      if (existing) {
        existing.quantity += product.quantity;
      } else {
        requestedProductsById.set(product.id, { ...product });
      }
    });
    const requestedProducts = [...requestedProductsById.values()];

    const generatedAt = new Date().toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
    const inquiryContact = {
      name: customerProfile.name,
      email: customerProfile.email,
      phone: customerProfile.phone,
      address: customerProfile.address,
      notes: contact.notes.trim(),
    };
    const inquiryRef = doc(collection(db, "inquiries"));

    setSubmitting(true);
    try {
      // Inquiry eka saha stock deduction eka atomic widihata commit wenawa.
      // Anith customer kenek stock wenas karala nam Firestore retry karala latest ganana check karanawa.
      const reservation = await runTransaction(db, async (transaction) => {
        const productRefs = requestedProducts.map((product) => doc(db, "products", product.id));
        const productSnapshots = await Promise.all(
          productRefs.map((productRef) => transaction.get(productRef)),
        );

        const confirmedProducts = productSnapshots.map((snapshot, index) => {
          const requestedProduct = requestedProducts[index];
          if (!snapshot.exists()) {
            throw new Error(`${requestedProduct.name} is no longer available. Refresh the page and try again.`);
          }

          const latestProduct = snapshot.data();
          const availableStock = productStock(latestProduct);
          if (requestedProduct.quantity > availableStock) {
            throw new Error(
              `The available stock for ${latestProduct.name || requestedProduct.name} has changed. Your inquiry was not submitted. Please update your cart.`,
            );
          }

          return {
            ...latestProduct,
            id: snapshot.id,
            quantity: requestedProduct.quantity,
          };
        });

        const inquiryItems = confirmedProducts.map((product) => ({
          productId: product.id,
          name: product.name,
          category: product.category || "Tea",
          weight: product.weight || "On request",
          unitPrice: product.price == null ? null : Number(product.price),
          quantity: product.quantity,
          lineTotal: product.price == null ? null : Number(product.price) * product.quantity,
        }));
        const confirmedPricedTotal = confirmedProducts.reduce(
          (total, product) => total + (product.price == null ? 0 : Number(product.price) * product.quantity),
          0,
        );
        const confirmedQuoteItems = confirmedProducts.filter((product) => product.price == null).length;

        // Firestore transaction rule eka anuwa writes walata kalin product reads okkoma karanawa.
        confirmedProducts.forEach((product, index) => {
          transaction.update(productRefs[index], {
            stockQuantity: productStock(product) - product.quantity,
            updatedAt: serverTimestamp(),
            lastStockChangeInquiryId: inquiryRef.id,
          });
        });

        transaction.set(inquiryRef, {
          userId: authUser.uid,
          customerName: inquiryContact.name,
          customerEmail: inquiryContact.email,
          customerPhone: inquiryContact.phone,
          customerAddress: inquiryContact.address,
          notes: inquiryContact.notes,
          items: inquiryItems,
          pricedTotal: confirmedPricedTotal,
          quoteItemsCount: confirmedQuoteItems,
          status: "pending",
          createdAt: serverTimestamp(),
        });

        return {
          cartProducts: confirmedProducts,
          pricedTotal: confirmedPricedTotal,
          quoteItems: confirmedQuoteItems,
        };
      });

      const confirmedPricedTotalLabel = reservation.cartProducts.some((product) => product.price != null)
        ? formatPrice(reservation.pricedTotal)
        : "Price on request";
      setSubmittedPdfData({
        contact: inquiryContact,
        cartProducts: reservation.cartProducts,
        generatedAt,
        inquiryId: inquiryRef.id,
        pricedTotalLabel: confirmedPricedTotalLabel,
        quoteItems: reservation.quoteItems,
      });
      setSubmitMessage("Your inquiry was submitted successfully and the requested stock has been reserved.");
      setCartItems([]);
      setContact({ notes: "" });
    } catch (error) {
      setFormError(error.code === "permission-denied"
        ? "Your order could not be reserved. Check your sign-in and Firestore security rules, then try again."
        : error.message || "Could not submit your inquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Saved inquiry data print window ekakin PDF widihata download karanna denawa.
  function handleDownloadPdf() {
    if (!submittedPdfData) return;
    const printWindow = window.open("", "_blank", "popup,width=920,height=760");
    if (!printWindow) {
      setFormError("Your inquiry is saved. Allow pop-ups for this site to download the PDF.");
      return;
    }

    setFormError("");
    printWindow.document.open();
    printWindow.document.write(createInquiryDocument(submittedPdfData));
    printWindow.document.close();
    printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
    printWindow.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  }

  // Product selection, cart, login prompt saha inquiry submit flow eka render karanawa.
  return (
    <div className="wholesale-page">
      <section className="wholesale-hero" aria-labelledby="wholesale-title">
        <div className="wholesale-hero__content">
          <p className="eyebrow eyebrow--light">For shops, teams and tea makers</p>
          <h1 id="wholesale-title">Choose your tea.<br />Build your enquiry.</h1>
          <p>
            Browse the current range, add the products and quantities you need, then send your inquiry to the factory.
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
              const availableStock = productStock(product);
              const isOutOfStock = availableStock === 0;
              const reachedStockLimit = quantityInCart >= availableStock;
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
                    <p className={`wholesale-stock-label ${isOutOfStock ? "wholesale-stock-label--out" : ""}`}>
                      {isOutOfStock ? "Out of stock" : "In stock"}
                    </p>
                    <div className="wholesale-product-card__footer">
                      <strong>{formatPrice(product.price)}</strong>
                      <button className="button button--pine" type="button" onClick={() => addToCart(product)} disabled={isOutOfStock || reachedStockLimit}>
                        {isOutOfStock ? "Out of stock" : reachedStockLimit ? "Stock limit reached" : quantityInCart ? `Add another · ${quantityInCart} in cart` : "Add to cart"}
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
            <p>Set the quantities you need and send your request. You can follow its payment and delivery status from your account.</p>
          </div>

          <div className="wholesale-cart-panel">
            {submitMessage && (
              <div className="wholesale-submit-success" role="status">
                <p>{submitMessage}</p>
                <button className="text-link" type="button" onClick={handleDownloadPdf}>Download inquiry PDF <span aria-hidden="true">↓</span></button>
              </div>
            )}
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
                        <small className={`wholesale-cart-stock ${productStock(product) === 0 ? "wholesale-cart-stock--out" : ""}`}>
                          {productStock(product) === 0 ? "Out of stock" : "In stock"}
                        </small>
                        {product.quantity > productStock(product) && (
                          <small className="wholesale-stock-warning">The available stock has changed. Reduce this quantity before submitting.</small>
                        )}
                      </div>
                      <div className="wholesale-cart-item__controls">
                        <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                          <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(product.id, -1)}>−</button>
                          <span>{product.quantity}</span>
                          <button type="button" aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(product.id, 1)} disabled={product.quantity >= productStock(product)}>+</button>
                        </div>
                        <button className="wholesale-remove-button" type="button" onClick={() => removeFromCart(product.id)}>Remove</button>
                      </div>
                    </article>
                  ))}
                </div>

                {cartStockIssues.length > 0 && (
                  <p className="wholesale-stock-warning" role="alert">One or more selected products are no longer available in the requested quantities. Adjust the quantities before submitting the inquiry.</p>
                )}

                <div className="wholesale-cart-total">
                  <span>Priced products subtotal</span>
                  <strong>{pricedTotalLabel}</strong>
                  {quoteItems > 0 && <p>{quoteItems} product{quoteItems === 1 ? "" : "s"} need a separate price quote.</p>}
                </div>

                {authLoading || (authUser && profileLoading) ? (
                  <p className="wholesale-account-state">Checking your account…</p>
                ) : !authUser ? (
                  <div className="wholesale-auth-prompt">
                    <p className="eyebrow">Sign in to continue</p>
                    <p>Register or sign in to send this inquiry and keep it in your order history.</p>
                    <div>
                      <Link className="button button--pine" href="/account?returnTo=%2Fwholesale%23inquiry-cart">Sign in</Link>
                      <Link className="text-link" href="/account?mode=register&returnTo=%2Fwholesale%23inquiry-cart">Create account <span aria-hidden="true">↗</span></Link>
                    </div>
                  </div>
                ) : customerProfile ? (
                  <form className="wholesale-inquiry-form" onSubmit={handleSubmit}>
                    <p className="eyebrow">Inquiry contact</p>
                    <div className="wholesale-inquiry-customer">
                      <strong>{customerProfile.name}</strong>
                      <span>{customerProfile.email} · {customerProfile.phone}</span>
                      <span>{customerProfile.address}</span>
                    </div>
                    <label>
                      Notes or requirements
                      <textarea value={contact.notes} onChange={(event) => setContact({ ...contact, notes: event.target.value })} maxLength={1000} rows={4} placeholder="Delivery location, preferred delivery date, or other requirements" />
                    </label>
                    {formError && <p className="wholesale-form-error" role="alert">{formError}</p>}
                    <button className="button button--pine wholesale-export-button" type="submit" disabled={submitting || cartStockIssues.length > 0}>
                      {submitting ? "Sending inquiry…" : "Submit inquiry"}
                    </button>
                    <p className="wholesale-print-hint">Your inquiry will appear as Pending in your account and the admin dashboard. Available stock is reserved when you submit it.</p>
                  </form>
                ) : (
                  <div className="wholesale-auth-prompt">
                    <p className="wholesale-form-error" role="alert">Your saved account details could not be loaded. Please sign in again.</p>
                    <Link className="text-link" href="/account">Open your account <span aria-hidden="true">↗</span></Link>
                  </div>
                )}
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
