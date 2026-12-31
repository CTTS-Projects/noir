"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Image from "next/image";
import { Basket } from "@lucasmarkes/hairline/react";
import type { LiveBlend } from "@/lib/blends";
import { BOTTLE_SIZE } from "@/lib/blends";
import { CONDITIONS, GOALS, hasProfile } from "@/lib/profile";
import { clearProfile, setProfile, setQuantity, startFresh, update, useOrder } from "@/lib/store";
import { recordOrder, track } from "@/lib/track";
import { eventMessage, link, newRef, profileLines } from "@/lib/whatsapp";
import type { PublicReview } from "@/server/catalogue";
import { Farm } from "./farm/Farm";
import { naira, plural, Stepper, WhatsAppIcon, WhatsAppLink } from "./controls";

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export function Site({ blends, reviews }: { blends: LiveBlend[]; reviews: PublicReview[] }) {
  useReveal();
  useCounting();
  return (
    <>
      <Nav blends={blends} />
      <main>
        <Hero blends={blends} />
        <Shelf blends={blends} />
        <Order blends={blends} />
        <Philosophy blends={blends} />
        <Farm />
        <Events />
        <Reviews blends={blends} reviews={reviews} />
      </main>
      <Close blends={blends} />
      <OrderBar blends={blends} />
    </>
  );
}

/** Blocks marked data-rise fade in once, the first time they are seen. */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute("data-in", ""); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    document.querySelectorAll("[data-rise]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function useCounting() {
  useEffect(() => {
    track("visit", undefined, true);
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && track("section", (e.target as HTMLElement).dataset.section, true)),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    document.querySelectorAll("[data-section]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
}

const LINKS = [
  ["#blends", "Blends"],
  ["#profile", "Wellness profile"],
  ["#events", "Offices and events"],
  ["#reviews", "Reviews"],
] as const;

function Nav({ blends }: { blends: LiveBlend[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header className="nav" data-open={open || undefined}>
      <a className="nav-logo" href="#top" aria-label="NOIR Fresh Juices, back to the top">
        <Image src="/brand/noir.webp" alt="" width={570} height={330} sizes="6rem" priority />
      </a>
      <nav id="menu" aria-label="Main">
        {LINKS.map(([href, name]) => <a key={href} href={href} onClick={() => setOpen(false)}>{name}</a>)}
      </nav>
      <WhatsAppLink blends={blends} className="button nav-order" from="menu">Order</WhatsAppLink>
      <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
    </header>
  );
}

function Hero({ blends }: { blends: LiveBlend[] }) {
  return (
    <section className="hero wrap" id="top" data-section="hero">
      <h1>Naturally refreshed</h1>
      <div className="hero-copy">
        <p>Fresh juice blends from the farm, made with fruits, nuts, roots and botanicals. 100% organic 🍍</p>
        <div className="actions">
          <WhatsAppLink blends={blends} from="hero">Order on WhatsApp</WhatsAppLink>
          <a className="button quiet" href="#events">Order for an event</a>
        </div>
      </div>
    </section>
  );
}

/** Every blend side by side. The bottles are cut out, so the fruit of one can overlap the next. */
function Shelf({ blends }: { blends: LiveBlend[] }) {
  return (
    <section className="blends" id="blends" data-section="blends" style={{ "--count": blends.length } as CSSProperties}>
      <h2 className="sr-only">Our blends</h2>
      <ul className="shelf">
        {blends.map((b, i) => <ShelfItem key={b.slug} blend={b} first={i < 2} share={123 / Math.max(4, blends.length)} />)}
      </ul>
    </section>
  );
}

function ShelfItem({ blend, first, share }: { blend: LiveBlend; first: boolean; share: number }) {
  const qty = useOrder().quantities[blend.slug] ?? 0;
  const action = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const added = qty > 0;
  useEffect(() => {
    // the button and the counter replace each other: keep keyboard focus on whichever is there now
    if (pressed.current) action.current?.querySelector<HTMLButtonElement>("button:last-of-type")?.focus({ preventScroll: true });
    pressed.current = false;
  }, [added]);
  return (
    <li>
      <Image
        className="shelf-photo" src={`/bottles/${blend.slug}.webp`} alt={`A ${BOTTLE_SIZE} bottle of NOIR ${blend.name} juice`}
        width={864} height={896} quality={90} sizes={`(max-width: 52rem) 77vw, (max-aspect-ratio: 9/10) 26rem, (max-width: 75rem) 41vw, (min-width: 120rem) ${share * 1.2}rem, ${share}vw`} priority={first} loading={first ? undefined : "eager"}
      />
      <div className="shelf-copy">
        <h3>{blend.name.replace("& ", "&\u00a0")}</h3>
        <p>{blend.line}</p>
        <p className="size">{BOTTLE_SIZE}{blend.priceNgn ? <strong>{naira(blend.priceNgn)}</strong> : null}</p>
        <div className="shelf-action" ref={action} onClickCapture={() => (pressed.current = qty < 2)}>
          {added ? (
            <Stepper blend={blend} />
          ) : (
            <button type="button" className="button" aria-label={`Add ${blend.name} to your order`} onClick={() => { setQuantity(blend.slug, 1); track("blend", blend.slug); }}>
              Add to order
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function Order({ blends }: { blends: LiveBlend[] }) {
  const o = useOrder();
  const rows = useRef(0);
  const picked = blends.map((b) => ({ ...b, qty: o.quantities[b.slug] ?? 0 })).filter((b) => b.qty > 0);
  const total = picked.reduce((n, b) => n + b.qty, 0);
  const priced = picked.length > 0 && picked.every((b) => b.priceNgn);
  const sum = picked.reduce((n, b) => n + b.qty * (b.priceNgn ?? 0), 0);
  const attached = o.attachProfile && hasProfile(o.profile);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // a removed row takes its focused button with it: hand focus to the card, not back to the top of the page
    if (rows.current > picked.length && document.activeElement === document.body) card.current?.focus({ preventScroll: true });
    rows.current = picked.length;
  }, [picked.length]);
  return (
    <section className="order" id="order" data-section="order">
      <div className="wrap">
        <div className="order-details" data-rise>
          <h2>Your order</h2>
          <p className="lead">Send it on WhatsApp. We confirm {blends.every((b) => b.priceNgn) ? "" : "the price and "}delivery in the chat.</p>
          <div className="fields">
            <label className="field">
              <span>Your name</span>
              <input type="text" autoComplete="name" maxLength={60} value={o.name} onChange={(e) => update({ name: e.target.value })} />
            </label>
            <label className="field">
              <span>Delivery area</span>
              <input type="text" autoComplete="address-level2" maxLength={120} value={o.area} onChange={(e) => update({ area: e.target.value })} />
            </label>
            <label className="field wide">
              <span>Anything else (optional)</span>
              <input type="text" maxLength={300} value={o.note} onChange={(e) => update({ note: e.target.value })} />
            </label>
          </div>
          <WellnessProfile blends={blends} />
        </div>

        <div className="receipt" ref={card} tabIndex={-1} aria-label="Your order" role="region" data-rise>
          {picked.length === 0 ? (
            <div className="receipt-empty">
              <Basket label="An empty basket" intensity={0.3} />
              <p>The bottles you add appear here.</p>
              <a className="button quiet" href="#blends">Choose your bottles</a>
            </div>
          ) : (
            <>
              <ul>
                {picked.map((b) => (
                  <li key={b.slug}>
                    <Image src={`/bottles/${b.slug}.webp`} alt="" width={864} height={896} quality={90} sizes="6rem" />
                    <h3>{b.name}</h3>
                    {b.priceNgn ? <p>{naira(b.qty * b.priceNgn)}</p> : null}
                    <Stepper blend={b} />
                  </li>
                ))}
              </ul>
              <p className="total"><span>Total</span><strong>{plural(total)}{priced ? `, ${naira(sum)}` : ""}</strong></p>
            </>
          )}
          {attached && (
            <div className="receipt-profile">
              {profileLines(o.profile).map((l) => <p key={l}>{l}</p>)}
              <button type="button" className="text-button" onClick={() => update({ attachProfile: false })}>Leave my profile out</button>
            </div>
          )}
          {picked.length > 0 && (
            <>
              <WhatsAppLink blends={blends} from="order">Send order on WhatsApp</WhatsAppLink>
              <button type="button" className="text-button" onClick={startFresh}>Empty my order</button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const HEADS_UP: Record<string, string> = {
  Diabetes: "Fruit juice contains natural sugars. Please check with your doctor before ordering.",
  "Pregnancy or breastfeeding": "Please check with your doctor or midwife first, and ask us how each blend is made.",
};

/** Optional, so it stays folded until someone asks for it. */
function WellnessProfile({ blends }: { blends: LiveBlend[] }) {
  const o = useOrder();
  const p = o.profile;
  const [open, setOpen] = useState(false);

  // the menu links straight here, so arriving by link also unfolds it
  useEffect(() => {
    const arrive = () => location.hash === "#profile" && setOpen(true);
    const click = (e: MouseEvent) => (e.target as Element).closest?.('a[href="#profile"]') && setOpen(true);
    arrive();
    window.addEventListener("hashchange", arrive);
    document.addEventListener("click", click);
    return () => { window.removeEventListener("hashchange", arrive); document.removeEventListener("click", click); };
  }, []);

  const change = (next: Parameters<typeof setProfile>[0]) => { setProfile(next); track("profile", "added", true); };
  const flip = (key: "conditions" | "goals", value: string) => {
    let next = p[key].includes(value) ? p[key].filter((v) => v !== value) : [...p[key], value];
    if (key === "conditions" && next.includes(value))
      next = value === "No known condition" ? [value] : next.filter((v) => v !== "No known condition");
    change({ [key]: next });
  };
  const sensitive = p.conditions.includes("Stomach ulcer") || p.conditions.includes("Acid reflux");
  const sharp = blends.filter((b) => b.contains.some((c) => c === "ginger" || c === "pineapple"));
  const notes = [
    ...p.conditions.flatMap((c) => HEADS_UP[c] ?? []),
    ...(sensitive && sharp.length ? [`Ginger and pineapple can bother a sensitive stomach. You'll find them in ${list(sharp.map((b) => b.name))}.`] : []),
  ];

  return (
    <section className="profile" id="profile" data-section="profile">
      <div className="profile-head">
        <div>
          <h3>Your wellness profile</h3>
          <p>Optional. Tell us about any health conditions, your goals, or ingredients to avoid.</p>
        </div>
        <button type="button" className="button quiet" aria-expanded={open} aria-controls="profile-form" onClick={() => setOpen(!open)}>
          {open ? "Close" : hasProfile(p) ? "Edit" : "Fill it in"}
        </button>
      </div>
      <form id="profile-form" className="profile-form" hidden={!open} onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>Health conditions</legend>
          <div className="chips">
            {CONDITIONS.map((c) => (
              <label key={c} className="chip">
                <input type="checkbox" checked={p.conditions.includes(c)} onChange={() => flip("conditions", c)} />
                <span>{c}</span>
              </label>
            ))}
          </div>
          {p.conditions.includes("Other") && (
            <label className="field">
              <span>Please specify</span>
              <input type="text" maxLength={120} value={p.otherCondition} onChange={(e) => change({ otherCondition: e.target.value })} />
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend>Wellness goals</legend>
          <div className="chips">
            {GOALS.map((g) => (
              <label key={g} className="chip">
                <input type="checkbox" checked={p.goals.includes(g)} onChange={() => flip("goals", g)} />
                <span>{g}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>Additional information</span>
          <textarea rows={3} maxLength={600} value={p.notes} onChange={(e) => change({ notes: e.target.value })} aria-describedby="notes-hint" />
          <small id="notes-hint">Any other health or dietary details, including ingredients you need to avoid.</small>
        </label>
        {notes.length > 0 && (
          <div className="heads-up" role="status">
            {notes.map((n) => <p key={n}>{n}</p>)}
            <p>This is general information, not medical advice.</p>
          </div>
        )}
        <p className="fine">
          Your answers are added to your WhatsApp message and nowhere else. This website doesn&rsquo;t save them.{" "}
          {hasProfile(p) && <button type="button" className="text-button" onClick={clearProfile}>Clear my answers</button>}
        </p>
      </form>
    </section>
  );
}

const BELIEFS = [
  ["Nature", "It starts with fruits, nuts, roots and botanicals, carefully selected."],
  ["Nourishment", "Great taste comes first, and everyday nourishment comes with it."],
  ["Wellness", "Healthy choices should be enjoyable and part of everyday living."],
] as const;

function Philosophy({ blends }: { blends: LiveBlend[] }) {
  const blend = blends.find((b) => b.slug === "beetroot-watermelon") ?? blends[0];
  return (
    <section className="beliefs" id="philosophy" data-section="make" aria-label="Our philosophy">
      <div className="wrap">
        <Image
          className="beliefs-photo" src={`/bottles/${blend.slug}.webp`} alt={`NOIR ${blend.name} juice with its fresh ingredients`}
          width={864} height={896} quality={90} sizes="(max-width: 52rem) 100vw, 40rem" data-rise
        />
        <ul data-rise>
          {BELIEFS.map(([title, body]) => (
            <li key={title}>
              <h2>{title}</h2>
              <p className="lead">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const OCCASIONS = ["Office", "Event", "Something else"] as const;

function Events() {
  const [amount, setAmount] = useState("50");
  const [occasion, setOccasion] = useState<(typeof OCCASIONS)[number]>("Event");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [ref, setRef] = useState("");
  useEffect(() => setRef(newRef()), []);
  const bottles = Math.max(1, Math.min(5000, Math.round(Number(amount)) || 1));
  return (
    <section className="events" id="events" data-section="events">
      <div className="wrap">
        <div className="events-head" data-rise>
          <h2>Juice for offices and events</h2>
          <p className="lead">Tell us the occasion and how many bottles you need. We&rsquo;ll send you a quote on WhatsApp.</p>
        </div>
        <form className="events-form" data-rise onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend>Occasion</legend>
            <div className="chips">
              {OCCASIONS.map((c) => (
                <label key={c} className="chip">
                  <input type="radio" name="occasion" checked={occasion === c} onChange={() => setOccasion(c)} />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span>Bottles</span>
            <input type="number" inputMode="numeric" min={1} max={5000} value={amount} onChange={(e) => setAmount(e.target.value)} onBlur={() => setAmount(String(bottles))} />
          </label>
          <label className="field">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field wide">
            <span>Location</span>
            <input type="text" maxLength={120} value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <a
            className="button cream wide" target="_blank" rel="noopener noreferrer"
            href={link(eventMessage({ bottles, occasion, date, place, ref }))}
            onClick={() => { track("whatsapp", "events"); recordOrder({ ref, kind: "event", items: [], bottles, occasion }); }}
          >
            <WhatsAppIcon />
            <span>Ask for a quote</span>
          </a>
        </form>
      </div>
    </section>
  );
}

/** A rating out of five, in bottles. */
function Rating({ value }: { value: number }) {
  return (
    <span className="rating" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <BottleMark key={n} on={n <= value} />)}
    </span>
  );
}

function BottleMark({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 32" aria-hidden="true" data-on={on || undefined}>
      <path className="mark-cap" d="M6 1.5h8v4H6z" />
      <path className="mark-body" d="M7 7.5h6c.3 2.6 4.8 3.4 4.8 8V27a3.6 3.6 0 0 1-3.6 3.6H5.8A3.6 3.6 0 0 1 2.2 27V15.5c0-4.6 4.5-5.4 4.8-8Z" />
    </svg>
  );
}

const WORDS = ["", "Not for me", "Could be better", "Good", "Very good", "Loved it"];

function Reviews({ blends, reviews }: { blends: LiveBlend[]; reviews: PublicReview[] }) {
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return setError("Choose a rating from one to five.");
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    try {
      const r = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: f.get("name"), about: f.get("about"), body: f.get("body"), website: f.get("website") ?? "",
          rating, canPublish: f.get("publish") === "on",
        }),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "That didn't send. Please try again.");
      track("review", String(rating));
      setState("sent");
    } catch (err) {
      setState("idle");
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "That didn't send. Check your connection and try again.");
    }
  }

  return (
    <section className="reviews" id="reviews" data-section="reviews">
      <div className="wrap">
        {reviews.length > 0 && (
          <div className="reviews-list" data-rise>
            <h2>What customers say</h2>
            <ul>
              {reviews.map((r) => (
                <li key={r.id}>
                  <Rating value={r.rating} />
                  <blockquote>{r.body}</blockquote>
                  <p>{r.name}<span>{r.about}</span></p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="reviews-ask" data-rise>
          <h2>How was your bottle?</h2>
          <p className="lead">Rate the juice, the delivery or the service. We only publish a review with your permission.</p>
        </div>
        <div className="reviews-form" data-rise>
          {state === "sent" ? (
            <div className="sent" role="status">
              <Rating value={rating} />
              <p>Your review is with the NOIR team. Thank you for taking the time.</p>
              <button type="button" className="text-button" onClick={() => { setState("idle"); setRating(0); }}>Write another</button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset className="rate">
                <legend>Your rating</legend>
                <div>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n}>
                      <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError(""); }} aria-label={`${n} out of 5, ${WORDS[n]}`} />
                      <BottleMark on={n <= rating} />
                    </label>
                  ))}
                  <span aria-hidden="true">{WORDS[rating]}</span>
                </div>
              </fieldset>
              <label className="field">
                <span>What is it about?</span>
                <select name="about" defaultValue={blends[0].name}>
                  {blends.map((b) => <option key={b.slug}>{b.name}</option>)}
                  <option>Delivery and service</option>
                  <option>NOIR overall</option>
                </select>
              </label>
              <label className="field">
                <span>Your review or feedback</span>
                <textarea name="body" rows={4} required minLength={3} maxLength={1200} />
              </label>
              <label className="field">
                <span>Your name</span>
                <input name="name" type="text" required maxLength={60} autoComplete="given-name" />
              </label>
              <input className="trap" name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <label className="tick">
                <input name="publish" type="checkbox" />
                <span>NOIR may show this review and my name on the website</span>
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button type="submit" className="button" disabled={state === "sending"}>{state === "sending" ? "Sending" : "Send review"}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function Close({ blends }: { blends: LiveBlend[] }) {
  return (
    <footer className="close" id="contact" data-section="close">
      <div className="wrap">
        <Image className="close-logo" src="/brand/noir-light.webp" alt="" width={570} height={330} sizes="12rem" />
        <h2>Your next bottle is one message away</h2>
        <WhatsAppLink blends={blends} className="button cream" from="footer">Order on WhatsApp</WhatsAppLink>
        <dl>
          <div><dt>Call</dt><dd><a href="tel:+2349162379953">0916 237 9953</a></dd></div>
          <div><dt>Based in</dt><dd>Nigeria</dd></div>
          <div><dt>We stand for</dt><dd>Nature, nourishment, wellness</dd></div>
        </dl>
        <div className="close-foot">
          <p className="fine">© {new Date().getFullYear()} NOIR Fresh Juices. We count visits without cookies and never store health answers on our server.</p>
          <p className="fine">Powered by CTTS</p>
        </div>
      </div>
    </footer>
  );
}

/** Follows along once there is something to send. */
function OrderBar({ blends }: { blends: LiveBlend[] }) {
  const o = useOrder();
  const total = blends.reduce((n, b) => n + (o.quantities[b.slug] ?? 0), 0);
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    // out of the way wherever a send button is already on screen
    const on = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? on.add(e.target) : on.delete(e.target)));
      setCovered(on.size > 0);
    }, { rootMargin: "0px 0px -15% 0px" });
    document.querySelectorAll(".receipt, .events-form, #contact").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <div className="order-bar" hidden={total === 0 || covered}>
      <a href="#order" aria-label={`${plural(total)}, see your order`}>{plural(total)}<span> in your order</span></a>
      <WhatsAppLink blends={blends} from="bar">Send on WhatsApp</WhatsAppLink>
    </div>
  );
}
