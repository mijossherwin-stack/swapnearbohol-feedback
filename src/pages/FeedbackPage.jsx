import { useState } from "react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import FeedbackFields, { emptyForm, validate } from "../components/FeedbackFields.jsx";
import { submitFeedback } from "../lib/api.js";

export default function FeedbackPage() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setFailure("");
    try {
      await submitFeedback(form);
      setSent(true);
    } catch (err) {
      setFailure(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setForm(emptyForm);
    setErrors({});
    setSent(false);
  }

  return (
    <main className="container">
      <Brand>Thank you for trying our system! Tell us what you think.</Brand>

      <section className="card">
        {sent ? (
          <div className="thanks" role="status">
            <div className="tick">✓</div>
            <h2>Thank you!</h2>
            <p>Your feedback was sent to the SwapNearBohol team.</p>
            <button className="btn btn-ghost" onClick={reset}>Send another response</button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            {failure && <div className="banner-error" role="alert">{failure}</div>}
            <FeedbackFields form={form} setForm={setForm} errors={errors} />
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send Feedback ✓"}
            </button>
          </form>
        )}
      </section>

      <footer className="footer">
        SwapNearBohol · Cristal e-College · Computer Studies
        <br />
        <Link to="/admin">Admin</Link>
      </footer>
    </main>
  );
}
