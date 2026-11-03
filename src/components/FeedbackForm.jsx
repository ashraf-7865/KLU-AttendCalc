import { useState } from 'react';
import './FeedbackForm.css';

const WEB3FORMS_URL = 'https://api.web3forms.com/submit';
const ACCESS_KEY = '0bf68534-fa9d-4e3d-9638-961cd8e61033';

const BATCH_REGEX = /^[Yy]\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GMAIL_REGEX = /^[^\s@]+@gmail\.com$/i;

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const FEEDBACK_ABOUT_OPTIONS = [
  'Overall Website',
  'Individual Attendance',
  'Overall / LTPS Attendance',
  'Future Attendance',
  'Required Attendance',
  'Bunk Calculator',
  'Future Attendance Planner',
  'UI / Design',
  'Something Else',
];

const INITIAL_FORM = {
  name: '',
  email: '',
  batch: '',
  currentYear: '',
  feedbackAbout: '',
  feedback: '',
  contactPreference: '',
};

const INITIAL_ERRORS = {
  name: '',
  email: '',
  batch: '',
  currentYear: '',
  feedbackAbout: '',
  feedback: '',
  contactPreference: '',
};

function validateField(name, value) {
  switch (name) {
    case 'name':
      return value.trim() === '' ? 'Please enter your name.' : '';

    case 'email':
      if (value.trim() === '') return 'Please enter your Gmail address.';
      if (!EMAIL_REGEX.test(value.trim())) return 'Please enter a valid email address.';
      if (!GMAIL_REGEX.test(value.trim())) return 'Please enter a Gmail address (e.g., example@gmail.com).';
      return '';

    case 'batch':
      if (value.trim() === '') return 'Please enter your batch (e.g., Y23).';
      if (!BATCH_REGEX.test(value.trim())) return 'Batch must be in Y## format (e.g., Y23, Y24).';
      return '';

    case 'currentYear':
      return value === '' ? 'Please select your current year.' : '';

    case 'feedbackAbout':
      return value === '' ? 'Please select a feedback category.' : '';

    case 'feedback':
      if (value.trim() === '') return 'Please enter your feedback.';
      if (value.trim().length < 10) return 'Feedback is too short — please share a bit more (at least 10 characters).';
      if (value.trim().length > 2000) return 'Feedback is too long — please keep it under 2000 characters.';
      return '';

    case 'contactPreference':
      return value === '' ? 'Please let us know if we can contact you.' : '';

    default:
      return '';
  }
}

function FeedbackForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'error' | null

  function handleChange(e) {
    const { name, value } = e.target;

    // Auto-uppercase batch: 'y' -> 'Y'
    let processedValue = value;
    if (name === 'batch') {
      processedValue = value.replace(/^[yY]/, 'Y');
    }

    setForm((prev) => ({ ...prev, [name]: processedValue }));

    // Validate on change if the field has already been touched
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, processedValue) }));
    }
  }

  function handleBlur(e) {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  }

  function validateAll() {
    const newErrors = {};
    let hasError = false;
    Object.keys(INITIAL_FORM).forEach((fieldName) => {
      const msg = validateField(fieldName, form[fieldName]);
      newErrors[fieldName] = msg;
      if (msg) hasError = true;
    });
    setErrors(newErrors);
    // Mark all fields as touched so errors show
    const allTouched = {};
    Object.keys(INITIAL_FORM).forEach((k) => { allTouched[k] = true; });
    setTouched(allTouched);
    return !hasError;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitStatus(null);

    if (!validateAll()) return;

    setSubmitting(true);

    const normalisedBatch = form.batch.trim().toUpperCase();

    const payload = {
      access_key: ACCESS_KEY,
      subject: 'KLU AttendCalc — New Student Feedback',
      name: form.name.trim(),
      email: form.email.trim(),
      batch: normalisedBatch,
      current_year: form.currentYear,
      feedback_about: form.feedbackAbout,
      feedback: form.feedback.trim(),
      contact_preference: form.contactPreference,
    };

    try {
      const res = await fetch(WEB3FORMS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        setSubmitStatus('success');
        setForm(INITIAL_FORM);
        setErrors(INITIAL_ERRORS);
        setTouched({});
      } else {
        setSubmitStatus('error');
      }
    } catch {
      setSubmitStatus('error');
    } finally {
      setSubmitting(false);
    }
  }

  const charCount = form.feedback.trim().length;
  const charNearLimit = charCount > 1800;

  return (
    <section
      id="feedback"
      className="feedback-section"
      aria-labelledby="feedback-section-heading"
    >
      <div className="container">
        <div className="feedback-section__header">
          <div className="feedback-section__badge">Student Feedback</div>
          <h2
            className="feedback-section__heading"
            id="feedback-section-heading"
          >
            Leave Us a Feedback
          </h2>
          <p className="feedback-section__subheading">
            Tell us what you like, what&apos;s confusing, or what you&apos;d like us to
            improve. Your feedback directly shapes KLU AttendCalc.
          </p>
        </div>

        <div className="feedback-card">
          {/* Success State */}
          {submitStatus === 'success' ? (
            <div className="feedback-success" role="alert" aria-live="polite">
              <div className="feedback-success__icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 className="feedback-success__title">
                Thank you for your feedback!
              </h3>
              <p className="feedback-success__body">
                Your feedback helps us improve KLU AttendCalc.
              </p>
              <button
                id="feedback-submit-another"
                className="feedback-btn feedback-btn--secondary"
                onClick={() => setSubmitStatus(null)}
              >
                Submit Another Response
              </button>
            </div>
          ) : (
            <form
              className="feedback-form"
              onSubmit={handleSubmit}
              noValidate
              aria-label="Student feedback form"
            >
              {/* Global error banner */}
              {submitStatus === 'error' && (
                <div
                  className="feedback-alert feedback-alert--error"
                  role="alert"
                  aria-live="assertive"
                >
                  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  Something went wrong while submitting your feedback. Please try again.
                </div>
              )}

              {/* Name */}
              <div
                className={`feedback-field${errors.name && touched.name ? ' feedback-field--error' : ''}`}
              >
                <label htmlFor="fb-name" className="feedback-field__label">
                  Name <span className="feedback-field__required" aria-hidden="true">*</span>
                </label>
                <input
                  id="fb-name"
                  name="name"
                  type="text"
                  className="feedback-field__input"
                  placeholder="e.g., Mohammad Ashraf"
                  value={form.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  autoComplete="name"
                  aria-required="true"
                  aria-describedby={errors.name && touched.name ? 'fb-name-error' : undefined}
                />
                {errors.name && touched.name && (
                  <span id="fb-name-error" className="feedback-field__error" role="alert">
                    {errors.name}
                  </span>
                )}
              </div>

              {/* Gmail */}
              <div
                className={`feedback-field${errors.email && touched.email ? ' feedback-field--error' : ''}`}
              >
                <label htmlFor="fb-email" className="feedback-field__label">
                  Gmail <span className="feedback-field__required" aria-hidden="true">*</span>
                </label>
                <input
                  id="fb-email"
                  name="email"
                  type="email"
                  className="feedback-field__input"
                  placeholder="e.g., example@gmail.com"
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  autoComplete="email"
                  aria-required="true"
                  aria-describedby={errors.email && touched.email ? 'fb-email-error' : undefined}
                />
                {errors.email && touched.email && (
                  <span id="fb-email-error" className="feedback-field__error" role="alert">
                    {errors.email}
                  </span>
                )}
              </div>

              {/* Batch & Current Year — two-col on wider screens */}
              <div className="feedback-row">
                {/* Batch */}
                <div
                  className={`feedback-field${errors.batch && touched.batch ? ' feedback-field--error' : ''}`}
                >
                  <label htmlFor="fb-batch" className="feedback-field__label">
                    Batch <span className="feedback-field__required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="fb-batch"
                    name="batch"
                    type="text"
                    className="feedback-field__input"
                    placeholder="e.g., Y23"
                    value={form.batch}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    maxLength={3}
                    aria-required="true"
                    aria-describedby={
                      errors.batch && touched.batch ? 'fb-batch-error' : 'fb-batch-hint'
                    }
                  />
                  {errors.batch && touched.batch ? (
                    <span id="fb-batch-error" className="feedback-field__error" role="alert">
                      {errors.batch}
                    </span>
                  ) : (
                    <span id="fb-batch-hint" className="feedback-field__hint">
                      Format: Y + two digits (e.g., Y23)
                    </span>
                  )}
                </div>

                {/* Current Year */}
                <div
                  className={`feedback-field${errors.currentYear && touched.currentYear ? ' feedback-field--error' : ''}`}
                >
                  <label htmlFor="fb-current-year" className="feedback-field__label">
                    Current Year <span className="feedback-field__required" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="fb-current-year"
                    name="currentYear"
                    className="feedback-field__input feedback-field__select"
                    value={form.currentYear}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-required="true"
                    aria-describedby={
                      errors.currentYear && touched.currentYear ? 'fb-current-year-error' : undefined
                    }
                  >
                    <option value="" disabled>Select your current year</option>
                    {YEAR_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  {errors.currentYear && touched.currentYear && (
                    <span id="fb-current-year-error" className="feedback-field__error" role="alert">
                      {errors.currentYear}
                    </span>
                  )}
                </div>
              </div>

              {/* Feedback About */}
              <div
                className={`feedback-field${errors.feedbackAbout && touched.feedbackAbout ? ' feedback-field--error' : ''}`}
              >
                <label htmlFor="fb-about" className="feedback-field__label">
                  What are you giving feedback about?{' '}
                  <span className="feedback-field__required" aria-hidden="true">*</span>
                </label>
                <select
                  id="fb-about"
                  name="feedbackAbout"
                  className="feedback-field__input feedback-field__select"
                  value={form.feedbackAbout}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-required="true"
                  aria-describedby={
                    errors.feedbackAbout && touched.feedbackAbout ? 'fb-about-error' : undefined
                  }
                >
                  <option value="" disabled>Select an option</option>
                  {FEEDBACK_ABOUT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.feedbackAbout && touched.feedbackAbout && (
                  <span id="fb-about-error" className="feedback-field__error" role="alert">
                    {errors.feedbackAbout}
                  </span>
                )}
              </div>

              {/* Feedback Textarea */}
              <div
                className={`feedback-field${errors.feedback && touched.feedback ? ' feedback-field--error' : ''}`}
              >
                <label htmlFor="fb-feedback" className="feedback-field__label">
                  Your Feedback{' '}
                  <span className="feedback-field__required" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="fb-feedback"
                  name="feedback"
                  className="feedback-field__input feedback-field__textarea"
                  placeholder="Tell us what you liked, what didn't work, or what you would like us to improve..."
                  value={form.feedback}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  rows={5}
                  aria-required="true"
                  aria-describedby={
                    errors.feedback && touched.feedback ? 'fb-feedback-error' : 'fb-feedback-count'
                  }
                />
                <div className="feedback-field__footer-row">
                  {errors.feedback && touched.feedback ? (
                    <span id="fb-feedback-error" className="feedback-field__error" role="alert">
                      {errors.feedback}
                    </span>
                  ) : (
                    <span id="fb-feedback-count" />
                  )}
                  <span
                    className={`feedback-field__char-count${charNearLimit ? ' feedback-field__char-count--warn' : ''}`}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {charCount} / 2000
                  </span>
                </div>
              </div>

              {/* Contact Preference */}
              <fieldset
                className={`feedback-field feedback-field--fieldset${errors.contactPreference && touched.contactPreference ? ' feedback-field--error' : ''}`}
              >
                <legend className="feedback-field__label">
                  Would you like us to contact you about your feedback?{' '}
                  <span className="feedback-field__required" aria-hidden="true">*</span>
                </legend>
                <div
                  className="feedback-contact-options"
                  aria-describedby={
                    errors.contactPreference && touched.contactPreference
                      ? 'fb-contact-error'
                      : undefined
                  }
                >
                  <label
                    className={`feedback-contact-option${form.contactPreference === 'Yes' ? ' feedback-contact-option--selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="contactPreference"
                      value="Yes"
                      checked={form.contactPreference === 'Yes'}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="feedback-contact-option__radio"
                    />
                    <span className="feedback-contact-option__check" aria-hidden="true" />
                    <span className="feedback-contact-option__label">Yes, please contact me</span>
                  </label>
                  <label
                    className={`feedback-contact-option${form.contactPreference === 'No' ? ' feedback-contact-option--selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="contactPreference"
                      value="No"
                      checked={form.contactPreference === 'No'}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="feedback-contact-option__radio"
                    />
                    <span className="feedback-contact-option__check" aria-hidden="true" />
                    <span className="feedback-contact-option__label">No, just record my feedback</span>
                  </label>
                </div>
                {errors.contactPreference && touched.contactPreference && (
                  <span id="fb-contact-error" className="feedback-field__error" role="alert">
                    {errors.contactPreference}
                  </span>
                )}
              </fieldset>

              {/* Submit */}
              <div className="feedback-actions">
                <button
                  id="feedback-submit-btn"
                  type="submit"
                  className="feedback-btn feedback-btn--primary"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="feedback-btn__spinner" aria-hidden="true" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Feedback'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default FeedbackForm;
