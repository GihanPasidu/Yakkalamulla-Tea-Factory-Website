import Link from "next/link";

export default function Home() {
  // Home page eke hero, story intro, tea range, wholesale saha contact sections.
  return (
    <main id="home">
      {/* Page eke mulinma pennana main hero section eka. */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__image" role="img" aria-label="Loose tea leaves in round metal containers" />
        <div className="hero__shade" />
        <div className="hero__content">
          <p className="eyebrow eyebrow--light">Yakkalamulla / Sri Lanka</p>
          <h1 id="hero-title">A little closer<br />to the leaf.</h1>
          <p className="hero__copy">
            Discover Ceylon tea and the people and place behind every harvest.
          </p>
          <div className="hero__actions">
            <a className="button button--light" href="/our-teas">Explore our teas <span aria-hidden="true">↘</span></a>
            <Link className="text-link text-link--light" href="/wholesale">For wholesale buyers <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <p className="hero__caption">A tea story rooted in Yakkalamulla</p>
        <div className="hero__index" aria-hidden="true">01 / 03</div>
      </section>

      {/* Factory eke origin saha approach eka short widihata pennanawa. */}
      <section className="origin-strip" aria-label="Our approach">
        <span>From Sri Lankan tea country</span>
        <span className="origin-strip__rule" />
        <span>Made with care at every step</span>
        <span className="origin-strip__rule" />
        <span>Here for tea lovers and trade</span>
      </section>

      {/* Factory story page ekata yana introduction section eka. */}
      <section className="story section-wrap" id="story">
        <div className="story__image" role="img" aria-label="Fresh tea leaves ready for processing">
          <span className="image-note">Yakkalamulla, Galle District</span>
        </div>
        <div className="story__content">
          <p className="eyebrow">Rooted in place</p>
          <h2>Good tea begins<br />with a good story.</h2>
          <p>
            Yakkalamulla Tea Factory brings the character of Sri Lankan tea to a new generation of tea drinkers. Learn about our factory, explore the range, and find the right way to work with us.
          </p>
          <Link className="text-link" href="/our-story">Get to know us <span aria-hidden="true">↗</span></Link>
        </div>
        <span className="story__number" aria-hidden="true">01</span>
      </section>

      {/* Home page eke main tea categories tika card widihata pennanawa. */}
      <section className="tea-section" id="teas">
        <div className="section-wrap">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Find your cup</p>
              <h2>Tea for every table.</h2>
            </div>
            <p className="section-heading__note">
              Browse the range and ask us about current products, pack sizes, and availability.
            </p>
          </div>

          <div className="tea-grid">
            <article className="tea-card tea-card--black">
              <div className="tea-card__image" role="img" aria-label="A freshly poured cup of black tea" />
              <div className="tea-card__body">
                <span className="tea-card__type">01 / Everyday favourite</span>
                <h3>Black tea</h3>
                <p>Rich Ceylon Black Tea with a smooth taste and refreshing aroma, perfect for everyday enjoyment.</p>
                <a className="text-link" href="#contact">Ask about this tea <span aria-hidden="true">↗</span></a>
              </div>
            </article>
            <article className="tea-card tea-card--green">
              <div className="tea-card__image" role="img" aria-label="Green tea leaves steeping in a glass teapot" />
              <div className="tea-card__body">
                <span className="tea-card__type">02 / A lighter pour</span>
                <h3>Green tea</h3>
                <p>Fresh and delicate Green Tea with a clean taste, perfect for a refreshing tea experience.</p>
                <a className="text-link" href="#contact">Ask about this tea <span aria-hidden="true">↗</span></a>
              </div>
            </article>
            <article className="tea-card tea-card--wholesale">
              <div className="tea-card__image" role="img" aria-label="Tea leaves prepared for a wholesale order" />
              <div className="tea-card__body">
                <span className="tea-card__type">03 / For your business</span>
                <h3>Wholesale tea</h3>
                <p>Quality Ceylon Tea for wholesale needs, with flexible options to suit your requirements.</p>
                <Link className="text-link" href="/wholesale">Explore wholesale <span aria-hidden="true">↗</span></Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Wholesale buyers lata inquiry page ekata yomu karanawa. */}
      <section className="wholesale" id="wholesale">
        <div className="wholesale__ornament" aria-hidden="true">Y</div>
        <div className="wholesale__content">
          <p className="eyebrow eyebrow--light">For shops, teams and tea makers</p>
          <h2>Let’s make room<br />for good tea.</h2>
          <p>Share your requirements with us and start a conversation about wholesale supply.</p>
          <Link className="button button--gold" href="/wholesale">Start a wholesale enquiry <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="wholesale__image" role="img" aria-label="Tea being prepared for a wholesale customer" />
      </section>

      {/* Contact details saha enquiry karanna ona aya sandaha info. */}
      <section className="contact section-wrap" id="contact">
        <div>
          <p className="eyebrow">The next cup starts here</p>
          <h2>Have a question<br />about our tea?</h2>
        </div>
        <div className="contact__copy">
          <p>We’d be glad to hear from tea drinkers, retailers, and wholesale buyers. Send us your enquiry and tell us what you’re looking for.</p>
          <p className="contact__location">Yakkalamulla Tea Factory<br />Yakkalamulla, Sri Lanka <br />Phone: 077-8439478</p>
    
        </div>
      </section>
    </main>
  );
}
