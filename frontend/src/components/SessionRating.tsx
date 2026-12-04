import { useEffect, useState, type FormEvent } from "react";
import {
  fetchUsageRating,
  submitUsageRating,
  type UsageRating,
} from "../api/client";
import { useI18n } from "../i18n/I18nContext";
import type { TranslationKey } from "../i18n/translations";

const SCORES = [1, 2, 3, 4, 5] as const;

const FIELDS = [
  { key: "ease", label: "rating.ease" },
  { key: "clarity", label: "rating.clarity" },
  { key: "overall", label: "rating.overall" },
] as const;

type ScoreKey = (typeof FIELDS)[number]["key"];

export function SessionRating({
  sampleId,
  jobId,
}: {
  sampleId: string;
  jobId?: string | null;
}) {
  const { t } = useI18n();
  const [scores, setScores] = useState<Record<ScoreKey, number | null>>({
    ease: null,
    clarity: null,
    overall: null,
  });
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<UsageRating | null>(null);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setSaved(null);
    setEditing(false);
    setError(null);
    setScores({ ease: null, clarity: null, overall: null });
    setComment("");

    fetchUsageRating(sampleId, jobId)
      .then((rating) => {
        if (!alive || !rating) return;
        setSaved(rating);
        setScores({
          ease: rating.ease,
          clarity: rating.clarity,
          overall: rating.overall,
        });
        setComment(rating.comment ?? "");
      })
      .catch(() => {
        /* The form still works if the previous score cannot be loaded. */
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [sampleId, jobId]);

  function applySaved(rating: UsageRating) {
    setSaved(rating);
    setScores({
      ease: rating.ease,
      clarity: rating.clarity,
      overall: rating.overall,
    });
    setComment(rating.comment ?? "");
    setEditing(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (
      scores.ease == null ||
      scores.clarity == null ||
      scores.overall == null ||
      submitting
    ) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const rating = await submitUsageRating({
        sampleId,
        jobId,
        ease: scores.ease,
        clarity: scores.clarity,
        overall: scores.overall,
        comment,
      });
      applySaved(rating);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  const ready =
    scores.ease != null && scores.clarity != null && scores.overall != null;

  if (loading) {
    return (
      <section className="rating-card" aria-labelledby="rating-title" aria-busy="true">
        <p className="eyebrow">{t("rating.eyebrow")}</p>
        <h2 id="rating-title" className="section-title report-section-title">
          {t("rating.title")}
        </h2>
        <p className="busy">
          <span className="spinner" /> {t("rating.loading")}
        </p>
      </section>
    );
  }

  if (saved && !editing) {
    return (
      <section className="rating-card" aria-labelledby="rating-title">
        <p className="eyebrow">{t("rating.eyebrow")}</p>
        <h2 id="rating-title" className="section-title report-section-title">
          {t("rating.title")}
        </h2>
        <p className="rating-thanks">{t("rating.thanks")}</p>
        <dl className="rating-saved">
          {FIELDS.map((field) => (
            <div key={field.key}>
              <dt>{t(field.label)}</dt>
              <dd>{t("rating.outOf", { n: saved[field.key] })}</dd>
            </div>
          ))}
        </dl>
        {saved.comment && <p className="rating-saved-comment">{saved.comment}</p>}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setEditing(true)}
        >
          {t("rating.edit")}
        </button>
      </section>
    );
  }

  return (
    <section className="rating-card" aria-labelledby="rating-title">
      <p className="eyebrow">{t("rating.eyebrow")}</p>
      <h2 id="rating-title" className="section-title report-section-title">
        {t("rating.title")}
      </h2>
      <p className="section-lead">{t("rating.lead")}</p>
      <form onSubmit={onSubmit}>
        <p className="rating-scale">{t("rating.scale")}</p>
        {FIELDS.map((field) => (
          <fieldset key={field.key} className="rating-row">
            <legend>{t(field.label as TranslationKey)}</legend>
            <div className="rating-scores">
              {SCORES.map((score) => (
                <button
                  key={score}
                  type="button"
                  className="rating-score"
                  aria-pressed={scores[field.key] === score}
                  onClick={() =>
                    setScores((current) => ({ ...current, [field.key]: score }))
                  }
                >
                  {score}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <label className="rating-comment">
          <span>{t("rating.comment")}</span>
          <textarea
            value={comment}
            maxLength={1000}
            placeholder={t("rating.commentPlaceholder")}
            onChange={(event) => setComment(event.target.value)}
          />
        </label>
        {error && <div className="error-banner">{error}</div>}
        <div className="actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!ready || submitting}
          >
            {submitting ? t("rating.submitting") : t("rating.submit")}
          </button>
        </div>
      </form>
    </section>
  );
}
