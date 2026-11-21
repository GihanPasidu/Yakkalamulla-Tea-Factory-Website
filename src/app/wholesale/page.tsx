import type { Metadata } from "next";
import Link from "next/link";
import "./wholesale.css";

export const metadata: Metadata = {
  title: "Wholesale Ceylon Tea | Yakkalamulla Tea Factory",
  description:
    "Talk to Yakkalamulla Tea Factory about Ceylon tea for your shop, team, or tea business.",
};

const enquiryDetails = [
  {
    number: "01",
    title: "What you need",
    description: "Tell us which teas you are interested in and how you plan to serve or sell them.",
  },
  {
    number: "02",
    title: "Your order details",
    description: "Share the quantity, pack size, and destination you have in mind.",
  },
  {
    number: "03",
    title: "Let’s talk options",
    description: "We’ll get back to you to discuss current products, availability, and pricing.",
  },
];

export default function WholesalePage() {
  return (
    <div className="wholesale-page">
      <section className="wholesale-hero" aria-labelledby="wholesale-title">
        <div className="wholesale-hero__content">
          <p className="eyebrow eyebrow--light">For shops, teams and tea makers</p>
          <h1 id="wholesale-title">Good tea<br />belongs everywhere.</h1>
          <p>
            Explore Ceylon tea supply for your business. Tell us what you are looking for and we’ll help you discuss the right options.
          </p>
          <a className="button button--gold" href="https://wa.me/94778439478?text=Hello%2C%20I%27m%20interested%20in%20wholesale%20tea.">
            Start a WhatsApp enquiry <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="wholesale-hero__image" role="img" aria-label="Ceylon tea leaves ready to be packed" />
      </section>

      <section className="wholesale-offer section-wrap">
        <div className="wholesale-offer__heading">
          <p className="eyebrow">Wholesale tea</p>
          <h2>For businesses<br />that love good tea.</h2>
        </div>
        <div className="wholesale-offer__copy">
          <p>
            We welcome enquiries from retailers, cafés, hospitality teams, and tea makers looking for Ceylon tea. Share your requirements and we can talk through the products, pack sizes, and availability that suit your business.
          </p>
          <Link className="text-link" href="/our-teas">See our tea range <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="wholesale-enquiry" aria-labelledby="enquiry-title">
        <div className="section-wrap">
          <p className="eyebrow">A simple place to start</p>
          <h2 id="enquiry-title">Tell us a little<br />about your enquiry.</h2>
          <div className="wholesale-enquiry__steps">
            {enquiryDetails.map((item) => (
              <article key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wholesale-contact section-wrap">
        <div>
          <p className="eyebrow">Get in touch</p>
          <h2>Let’s talk tea.</h2>
          <p>Message or call Yakkalamulla Tea Factory to discuss wholesale supply.</p>
        </div>
        <div className="wholesale-contact__actions">
          <a className="button button--light" href="https://wa.me/94778439478?text=Hello%2C%20I%27m%20interested%20in%20wholesale%20tea.">
            WhatsApp 077 843 9478 <span aria-hidden="true">↗</span>
          </a>
          <a className="wholesale-contact__phone" href="tel:+94778439478">Call 077 843 9478</a>
        </div>
      </section>

      <nav className="wholesale-next section-wrap" aria-label="Continue exploring">
        <Link className="text-link" href="/our-story">Our story <span aria-hidden="true">↗</span></Link>
        <Link className="text-link" href="/our-teas">Our teas <span aria-hidden="true">↗</span></Link>
      </nav>
    </div>
  );
}
