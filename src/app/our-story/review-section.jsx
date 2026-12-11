"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

// Review date eka visitorslata kiyawanna lesi format ekakata harawanawa.
function formatReviewDate(timestamp) {
  if (!timestamp?.toDate) return "Just now";
  return timestamp.toDate().toLocaleDateString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ReviewStars({ rating }) {
  return (
    <span className="story-review__stars" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} aria-hidden="true" className={index < rating ? "is-filled" : ""}>★</span>
      ))}
    </span>
  );
}

export default function ReviewSection() {
  // Login user, reviews list saha review form eke state tika.
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [ownReview, setOwnReview] = useState(null);
  const [ownReviewLoading, setOwnReviewLoading] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");

  // Login status balala sign-in prompt eka hari review form eka hari pennanawa.
  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setAuthLoading(false);
  }), []);

  // Aluthma customer reviews 12 live widihata load karanawa.
  useEffect(() => {
    const reviewsQuery = query(collection(db, "reviews"), orderBy("createdAt", "desc"), limit(12));
    return onSnapshot(
      reviewsQuery,
      (snapshot) => {
        setReviews(snapshot.docs.map((reviewDoc) => ({ id: reviewDoc.id, ...reviewDoc.data() })));
        setReviewsError("");
        setReviewsLoading(false);
      },
      (error) => {
        setReviewsError(error.message || "Customer reviews could not be loaded.");
        setReviewsLoading(false);
      },
    );
  }, []);

  // Signed-in customerge review eka load karala edit karanna form eka ready karanawa.
  useEffect(() => {
    if (!user) {
      setOwnReview(null);
      setOwnReviewLoading(false);
      setRating(0);
      setFeedback("");
      return undefined;
    }

    setOwnReviewLoading(true);
    return onSnapshot(
      doc(db, "reviews", user.uid),
      (snapshot) => {
        setOwnReview(snapshot.exists() ? snapshot.data() : null);
        setOwnReviewLoading(false);
      },
      (error) => {
        setFormError(error.message || "Your review could not be loaded.");
        setOwnReviewLoading(false);
      },
    );
  }, [user]);

  // Firestore eke thiyena review values form state ekata set karanawa.
  useEffect(() => {
    if (ownReviewLoading) return;
    setRating(ownReview?.rating || 0);
    setFeedback(ownReview?.feedback || "");
  }, [ownReview, ownReviewLoading]);

  // Rating saha feedback validate karala customer review eka save/update karanawa.
  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    const cleanedFeedback = feedback.trim();
    if (!rating) {
      setFormError("Choose a star rating before submitting.");
      return;
    }
    if (!cleanedFeedback) {
      setFormError("Write a few words about your experience.");
      return;
    }

    setSubmitting(true);
    try {
      await setDoc(doc(db, "reviews", user.uid), {
        userId: user.uid,
        authorName: user.displayName?.trim() || "Tea lover",
        rating,
        feedback: cleanedFeedback,
        createdAt: ownReview?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFormMessage(ownReview ? "Your review has been updated. Thank you!" : "Thank you for sharing your review!");
    } catch (error) {
      setFormError(error.message || "Your review could not be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Own review eka duplicate nokara newest review order ekata list karanawa.
  const visibleReviews = reviews
    .filter((review) => review.id !== user?.uid)
    .concat(ownReview ? [{ id: user.uid, ...ownReview }] : [])
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

  // Review form saha public review list eka me section eke render wenawa.
  return (
    <section className="story-reviews" aria-labelledby="story-reviews-title">
      <div className="story-reviews__inner">
        <header className="story-reviews__heading">
          <div>
            <p className="eyebrow">From our tea community</p>
            <h2 id="story-reviews-title">Your thoughts matter.</h2>
          </div>
          <p>Enjoyed our tea or have a suggestion? Share your rating and help us make every cup better.</p>
        </header>

        <div className="story-reviews__layout">
          <div className="story-reviews__form-card">
            {authLoading ? (
              <p className="story-reviews__muted">Checking your sign-in…</p>
            ) : !user ? (
              <div className="story-reviews__sign-in">
                <h3>Share your experience</h3>
                <p>Sign in to leave a rating and feedback for Yakkalamulla Tea Factory.</p>
                <Link className="story-reviews__button" href="/account?returnTo=%2Four-story">Sign in to review <span aria-hidden="true">↗</span></Link>
              </div>
            ) : (
              <form className="story-reviews__form" onSubmit={handleSubmit}>
                <p className="story-reviews__eyebrow">Your review</p>
                <h3>{ownReview ? "Update your review" : "How was your experience?"}</h3>
                <fieldset className="story-reviews__rating" disabled={submitting || ownReviewLoading}>
                  <legend>Your rating</legend>
                  <div className="story-reviews__rating-options">
                    {RATING_LABELS.map((label, index) => {
                      const value = index + 1;
                      return (
                        <label key={value} title={`${value} ${value === 1 ? "star" : "stars"} — ${label}`}>
                          <input
                            type="radio"
                            name="review-rating"
                            value={value}
                            checked={rating === value}
                            onChange={() => setRating(value)}
                          />
                          <span aria-hidden="true" className={value <= rating ? "is-filled" : ""}>★</span>
                          <span className="story-reviews__sr-only">{value} out of 5 stars: {label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <span className="story-reviews__rating-caption">{rating ? RATING_LABELS[rating - 1] : "Select 1 to 5 stars"}</span>
                </fieldset>
                <label className="story-reviews__feedback-label" htmlFor="story-review-feedback">Your feedback</label>
                <textarea
                  id="story-review-feedback"
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Tell us what you enjoyed or what we could improve…"
                  rows={5}
                  minLength={1}
                  maxLength={1000}
                  required
                  disabled={submitting || ownReviewLoading}
                />
                <div className="story-reviews__form-footer">
                  <span>{feedback.length}/1000</span>
                  <button className="story-reviews__button" type="submit" disabled={submitting || ownReviewLoading}>
                    {submitting ? "Saving…" : ownReview ? "Update review" : "Submit review"}
                  </button>
                </div>
                <p className="story-reviews__privacy">Your name and review will be visible to other visitors. You can edit your review later.</p>
                {formError && <p className="story-reviews__alert" role="alert">{formError}</p>}
                {formMessage && <p className="story-reviews__success" role="status">{formMessage}</p>}
              </form>
            )}
          </div>

          <div className="story-reviews__list" aria-live="polite">
            <div className="story-reviews__list-heading">
              <h3>Recent reviews</h3>
              <span>Customer stories</span>
            </div>
            {reviewsLoading ? <p className="story-reviews__muted">Loading reviews…</p> : null}
            {reviewsError && <p className="story-reviews__alert" role="alert">{reviewsError}</p>}
            {!reviewsLoading && !reviewsError && visibleReviews.length === 0 ? (
              <p className="story-reviews__empty">Be the first to share a review.</p>
            ) : null}
            {visibleReviews.map((review) => (
              <article className="story-review" key={review.id}>
                <header>
                  <div>
                    <h4>{review.authorName || "Tea lover"}</h4>
                    <time>{formatReviewDate(review.createdAt)}</time>
                  </div>
                  <ReviewStars rating={review.rating} />
                </header>
                <p>{review.feedback}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
