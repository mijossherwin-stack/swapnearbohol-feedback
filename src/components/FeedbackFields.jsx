import { ROLES } from "../lib/api.js";
import Stars from "./Stars.jsx";

export const emptyForm = {
  name: "",
  role: "",
  rating: 0,
  liked: "",
  suggestions: "",
  email: "",
};

export function validate(f) {
  const e = {};
  if (!f.role) e.role = "Please choose one.";
  if (!f.rating) e.rating = "Please give a rating.";
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Please enter a valid email.";
  return e;
}

/** Shared by the public form and the admin create/edit modal. */
export default function FeedbackFields({ form, setForm, errors, idPrefix = "f" }) {
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <div className="field">
        <label htmlFor={`${idPrefix}-name`}>
          Name <span className="opt">(optional)</span>
        </label>
        <input id={`${idPrefix}-name`} type="text" value={form.name} onChange={set("name")} autoComplete="name" />
      </div>

      <div className="field">
        <span className="label">I am a…</span>
        <div className="chips" role="radiogroup" aria-label="I am a">
          {ROLES.map((r) => (
            <label className="chip" key={r}>
              <input type="radio" name={`${idPrefix}-role`} checked={form.role === r} onChange={() => setForm({ ...form, role: r })} />
              <span>{r}</span>
            </label>
          ))}
        </div>
        {errors.role && !form.role && <div className="error-msg">{errors.role}</div>}
      </div>

      <div className="field">
        <span className="label">How would you rate SwapNearBohol?</span>
        <Stars value={form.rating} onChange={(n) => setForm({ ...form, rating: n })} label="Rate SwapNearBohol" />
        <span className="hint">Tap a star.</span>
        {errors.rating && !form.rating && <div className="error-msg">{errors.rating}</div>}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-liked`}>What did you like about SwapNearBohol?</label>
        <textarea id={`${idPrefix}-liked`} value={form.liked} onChange={set("liked")} />
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-sugg`}>Suggestions to make it better</label>
        <textarea id={`${idPrefix}-sugg`} value={form.suggestions} onChange={set("suggestions")} />
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-email`}>
          Email <span className="opt">(optional, if you want a reply)</span>
        </label>
        <input id={`${idPrefix}-email`} type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        {errors.email && <div className="error-msg">{errors.email}</div>}
      </div>
    </>
  );
}
