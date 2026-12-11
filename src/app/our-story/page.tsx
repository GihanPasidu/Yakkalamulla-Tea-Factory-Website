import type { Metadata } from "next";
import Link from "next/link";
import ReviewSection from "./review-section";
import "./our-story.css";

export const metadata: Metadata = {
  title: "Our Story | Yakkalamulla Tea Factory",
  description:
    "Meet Yakkalamulla Tea Factory, see how Ceylon tea goes from leaf to cup, and learn how to brew and buy our teas.",
};

// Page eke quick facts, process steps, tea details saha FAQ text me lists walin edit karanna.
const quickFacts = [
  { label: "Where", value: "Yakkalamulla, Galle District" },
  { label: "Origin", value: "Ceylon tea, Sri Lanka" },
  { label: "Our range", value: "Black, green, special and tea dust" },
  { label: "Wholesale", value: "Bulk enquiries welcome" },
];

const processSteps = [
  {
    title: "Plucking",
    text: "The best of the tea bush is picked by hand, usually the tender bud and the top leaves, while the leaf is fresh.",
  },
  {
    title: "Withering",
    text: "Fresh leaf is spread out to rest. It loses moisture and becomes soft and supple, ready for rolling.",
  },
  {
    title: "Rolling",
    text: "The leaf is rolled and twisted so its cells break open and release the juices that give tea its character.",
  },
  {
    title: "Oxidation",
    text: "The rolled leaf is left to oxidise and develop its colour, aroma and flavour. Green tea skips this step.",
  },
  {
    title: "Firing",
    text: "Heat stops the oxidation and dries the leaf, locking in the flavour so the tea keeps well.",
  },
  {
    title: "Sorting and grading",
    text: "The dried tea is sorted by leaf size into grades such as BOP, FBOP and tea dust, each suited to a different cup.",
  },
];

const teaRange = [
  {
    category: "Black tea",
    title: "Rich and refreshing",
    text: "Our Ceylon black teas, from Premium Ceylon Black to BOP, FBOP and English Breakfast, are bright, full-bodied and well suited to a morning cup with or without milk.",
    brew: "Freshly boiled water, 3 to 5 minutes",
  },
  {
    category: "Green tea",
    title: "Light and natural",
    text: "A refreshing Ceylon green tea with a light taste. Gentler water keeps it smooth rather than bitter.",
    brew: "About 80°C water, 2 to 3 minutes",
  },
  {
    category: "Special tea",
    title: "Delicate and rare",
    text: "Specialty teas such as Ceylon Silver Tips are chosen for their delicate character and are best enjoyed plain.",
    brew: "About 80 to 85°C water, 3 to 5 minutes",
  },
  {
    category: "Tea dust",
    title: "Strong and quick",
    text: "The finest grade brews fast into a strong, colourful cup, which makes it a practical everyday choice.",
    brew: "Freshly boiled water, 2 to 3 minutes",
  },
];

const wholesalePoints = [
  "Browse the full range and add the teas you need to an inquiry.",
  "Some products are priced online, others are quoted on request.",
  "Follow every inquiry from Pending to Paid to Completed in your account.",
];

const faqs = [
  {
    q: "Where is Yakkalamulla Tea Factory?",
    a: "We are in Yakkalamulla, in the Galle District of Sri Lanka.",
  },
  {
    q: "What do BOP and FBOP mean?",
    a: "BOP stands for Broken Orange Pekoe, a traditional grade of broken leaf that gives a strong flavour and bright liquor. FBOP is Flowery Broken Orange Pekoe, the same style with more of the tender tips for extra aroma.",
  },
  {
    q: "How do I place a wholesale inquiry?",
    a: "Create a free account or sign in, add the teas you need on the wholesale page and send your inquiry. We follow up with you, and you can track its progress from your account.",
  },
  {
    q: "Is every tea priced on the website?",
    a: "Most teas show a price. Bulk and wholesale selections are quoted on request, and your inquiry tells you which items need a quote.",
  },
  {
    q: "How should I store my tea?",
    a: "Keep it in an airtight container in a cool, dry, dark place and away from strong smells. Tea absorbs aromas easily and tastes best when it is fresh.",
  },
];

export default function OurStoryPage() {
  // Me page eka story, tea process, wholesale details saha reviews sections walin hadila thiyenawa.
  return (
    <div className="our-story-page">
      {/* Story page hero saha tea range ekata yomu wena link eka. */}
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

      {/* Factory/location details ekama glance ekakin pennanawa. */}
      <section className="story-facts" aria-label="Yakkalamulla at a glance">
        <dl className="story-facts__grid section-wrap">
          {quickFacts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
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
            Sri Lanka, once known as Ceylon, is one of the best-known tea origins in the world. Its tea is loved for a bright, clean taste and a lively aroma, and every region gives the leaf a character of its own. We are proud to make tea in the Galle District and to share it with the people who enjoy it.
          </p>
          <p>
            Whether you are choosing a tea for home or looking for a supply partner, we would be glad to help you find the right way to enjoy Ceylon tea.
          </p>
          <Link className="text-link" href="/our-teas">Explore our teas <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      {/* Tea leaf process steps tika list ekak widihata pennanawa. */}
      <section className="story-process" aria-labelledby="story-process-title">
        <div className="section-wrap">
          <div className="story-process__heading">
            <div>
              <p className="eyebrow">From leaf to cup</p>
              <h2 id="story-process-title">How Ceylon tea<br />is made.</h2>
            </div>
            <p>Every tea starts as a fresh leaf. These are the steps that turn it into the tea in your cup.</p>
          </div>
          <ol className="story-process__steps">
            {processSteps.map((step, index) => (
              <li key={step.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Factory values saha ewa guide wena principles. */}
      <section className="story-values" aria-labelledby="story-values-title">
        <div className="section-wrap">
          <p className="eyebrow eyebrow--light">What guides us</p>
          <h2 id="story-values-title">A closer connection<br />to every cup.</h2>
          <div className="story-values__grid">
            <article>
              <span>01</span>
              <h3>From Sri Lanka</h3>
              <p>We share the character of Ceylon tea and the place we call home, from the leaf to the label.</p>
            </article>
            <article>
              <span>02</span>
              <h3>Made with care</h3>
              <p>We want every tea we offer to feel considered, welcoming, and easy to enjoy, whether it is a first cup or a regular favourite.</p>
            </article>
            <article>
              <span>03</span>
              <h3>Here to help</h3>
              <p>From a first cup to a wholesale enquiry, we make it easy to start a conversation and we are happy to guide you.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Tea category details saha brew tips. */}
      <section className="story-range" aria-labelledby="story-range-title">
        <div className="section-wrap">
          <div className="story-range__heading">
            <div>
              <p className="eyebrow">Our range</p>
              <h2 id="story-range-title">Find your cup,<br />and brew it well.</h2>
            </div>
            <Link className="text-link" href="/our-teas">See every tea <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="story-range__grid">
            {teaRange.map((tea) => (
              <article key={tea.category}>
                <p className="story-range__tag">{tea.category}</p>
                <h3>{tea.title}</h3>
                <p>{tea.text}</p>
                <p className="story-range__brew"><span>How to brew</span>{tea.brew}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Wholesale buyer kenek inquiry ekak arambha karana details. */}
      <section className="story-wholesale" aria-labelledby="story-wholesale-title">
        <div className="section-wrap story-wholesale__inner">
          <div>
            <p className="eyebrow">For wholesale buyers</p>
            <h2 id="story-wholesale-title">Looking for a<br />supply partner?</h2>
            <p className="story-wholesale__lead">
              We work with shops, cafes, hotels and tea lovers who need Ceylon tea in larger quantities. Tell us what you need and we will take it from there.
            </p>
          </div>
          <div className="story-wholesale__panel">
            <ul>
              {wholesalePoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="story-wholesale__actions">
              <Link className="story-wholesale__button" href="/wholesale">Start a wholesale inquiry <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/account">Sign in or create an account <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Common questions tika open/close karanna puluwan widihata. */}
      <section className="story-faq" aria-labelledby="story-faq-title">
        <div className="section-wrap story-faq__inner">
          <div>
            <p className="eyebrow">Good to know</p>
            <h2 id="story-faq-title">Questions,<br />answered.</h2>
          </div>
          <div className="story-faq__list">
            {faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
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