import type { Metadata } from "next";
import Link from "next/link";
import ReviewSection from "./review-section";
import "./our-story.css";

export const metadata: Metadata = {
  title: "Our Story | Yakkalamulla Tea Factory",
  description:
    "Meet Yakkalamulla Tea Factory and discover the place and care behind our Ceylon tea.",
};

export default function OurStoryPage() {
  return (
    <div className="our-story-page">
      <section className="story-hero" aria-labelledby="story-hero-title">
        <div className="story-hero__image" role="img" aria-label="Tea growing in the Sri Lankan highlands" />
        <div className="story-hero__shade" />
        <div className="story-hero__content">
          <p className="eyebrow eyebrow--light">Yakkalamulla / Sri Lanka</p>
          <h1 id="story-hero-title">Rooted in place.<br />Made for sharing.</h1>
          <p>Discover the place and care behind every cup from Yakkalamulla.</p>
          <Link className="button button--light" href="/our-teas">
            Meet our teas <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <span className="story-hero__caption">A little closer to the leaf</span>
      </section>

      <section className="story-intro section-wrap">
        <div className="story-intro__image" role="img" aria-label="Fresh tea leaves ready for processing">
          <span>Yakkalamulla, Galle District</span>
        </div>
        <div className="story-intro__copy">
          <p className="eyebrow">Our story</p>
          <h2>Good tea begins<br />with a good story.</h2>
          <p>
            Yakkalamulla Tea Factory brings the character of Sri Lankan tea to a new generation of tea drinkers. Our story begins with a simple idea: make it easier to get closer to the leaf, the place, and the people behind every harvest.
          </p>
          <p>
            Whether you are choosing a tea for home or looking for a supply partner, we would be glad to help you find the right way to enjoy Ceylon tea.
          </p>
          <Link className="text-link" href="/our-teas">Explore our teas <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="story-values" aria-labelledby="story-values-title">
        <div className="section-wrap">
          <p className="eyebrow eyebrow--light">What guides us</p>
          <h2 id="story-values-title">A closer connection<br />to every cup.</h2>
          <div className="story-values__grid">
            <article>
              <span>01</span>
              <h3>From Sri Lanka</h3>
              <p>We share the character of Ceylon tea and the place we call home.</p>
            </article>
            <article>
              <span>02</span>
              <h3>Made with care</h3>
              <p>We want every tea we offer to feel considered, welcoming, and easy to enjoy.</p>
            </article>
            <article>
              <span>03</span>
              <h3>Here to help</h3>
              <p>From a first cup to a wholesale enquiry, we make it easy to start a conversation.</p>
            </article>
          </div>
        </div>
      </section>

      <ReviewSection />

      <section className="story-next section-wrap">
        <div>
          <p className="eyebrow">Continue exploring</p>
          <h2>Find your way<br />to good tea.</h2>
        </div>
        <div className="story-next__links">
          <Link className="text-link" href="/our-teas">Browse our teas <span aria-hidden="true">↗</span></Link>
          <Link className="text-link" href="/wholesale">Talk to us about wholesale <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
    </div>
  );
}
