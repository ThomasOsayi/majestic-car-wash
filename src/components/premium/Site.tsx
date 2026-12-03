"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { makeInk } from "@/lib/patterns/ink";
import {
  ADDRESS, ALACARTE, BAND, CLUB, DETAILS, DIRECTIONS, FACEBOOK, HOURS, INSTAGRAM, NAV, PHONE, REVIEWS, SAVE, STATEMENT, STEPS, TEL, TIERS, WEEKLY, YELP,
} from "./content";

/* Majestic Car Wash, premium redesign. Patterns from the Motion Library (PATTERNS.md):
   bg-foam-wipe (hero), text-word-fill, scroll-sticky-steps, scroll-band, nav-glass-dock,
   ui-pill-pour, text-roll-hover. */

function Roll({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="roll" aria-hidden="true">
        {Array.from(text).map((c, i) => (
          <span key={i} className="ch" style={{ ["--i" as string]: i }}>
            {c}
          </span>
        ))}
      </span>
    </>
  );
}
function Pill({ href, children, solid, ...rest }: { href: string; children: React.ReactNode; solid?: boolean } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={"pill" + (solid ? " solid" : "")} href={href} {...rest}>
      <span className="pl-roll">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </a>
  );
}
const ext = { target: "_blank", rel: "noopener" };

function openStatus() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
  const [o, c] = HOURS[now.getDay()];
  const h = now.getHours() + now.getMinutes() / 60;
  const fmt = (x: number) => `${x > 12 ? x - 12 : x}${x >= 12 ? "PM" : "AM"}`;
  if (h >= o && h < c) return `Open now · until ${fmt(c)}`;
  if (h < o) return `Opens today at ${fmt(o)}`;
  const [o2] = HOURS[(now.getDay() + 1) % 7];
  return `Closed · opens tomorrow ${fmt(o2)}`;
}

export default function Site() {
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Mon to Sat 8AM–6PM · Sun 8AM–5PM");
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const st = requestAnimationFrame(() => setStatus(openStatus()));
    const el = root.current!;
    const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T;
    const $$ = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll(s)) as T[];
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const offs: (() => void)[] = [];
    const on = (t: EventTarget, ev: string, fn: EventListener, o?: AddEventListenerOptions) => {
      t.addEventListener(ev, fn, o);
      offs.push(() => t.removeEventListener(ev, fn, o));
    };

    /* smooth scroll */
    let lenis: Lenis | null = null, lraf = 0;
    if (!reduce) {
      lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
      const raf = (t: number) => {
        lenis?.raf(t);
        lraf = requestAnimationFrame(raf);
      };
      lraf = requestAnimationFrame(raf);
    }
    on(el, "click", ((e: MouseEvent) => {
      const a = (e.target as Element).closest('a[href^="#"]');
      if (!a) return;
      const t = document.getElementById(a.getAttribute("href")!.slice(1));
      if (!t) return;
      e.preventDefault();
      setMenu(false);
      if (lenis) lenis.scrollTo(t, { duration: 1.3 });
      else t.scrollIntoView();
    }) as EventListener);

    /* hero: suds over glossy paint, wiped by the cursor or a finger */
    const paint = $<HTMLImageElement>("#mjPaint");
    const ink = makeInk(
      $<HTMLCanvasElement>("#mjFoam"),
      $("#top"),
      [],
      $<HTMLElement>("#mjHint"),
      { motion: () => !reduce, dark: () => false, onMotion: () => {}, onTheme: () => {} },
      { target: paint, foam: 0.002, stir: -10, radius: 5, decay: 1, flow: 0.6, push: 1.2, sim: 0.5, touch: true, foamColor: "#f2f3f5" },
    );
    if (ink) {
      $("#top").classList.add("gl");
      // an opening swipe clears a streak of paint, like the first pass of a mitt
      const wide = innerWidth > 860;
      const t = window.setTimeout(
        () => ink.wipe(wide ? [[0.98, 0.12], [0.72, 0.3], [0.62, 0.55], [0.8, 0.8], [1.02, 0.9]] : [[1.05, 0.08], [0.35, 0.16], [0.1, 0.3], [0.7, 0.4], [1.05, 0.34]], 1600),
        reduce ? 0 : 500,
      );
      offs.push(() => clearTimeout(t));
    }
    offs.push(() => ink?.destroy());

    /* glass dock once the hero has scrolled away */
    const dock = $(".dock");
    const checkDock = () => dock.classList.toggle("in", $("#top").getBoundingClientRect().bottom < 60);
    on(window, "scroll", checkDock, { passive: true });
    checkDock();

    /* statement fills word by word while pinned */
    const words = $$(".statement .w"), sec = $("#why"), bar = $(".progress");
    const fill = () => {
      const r = sec.getBoundingClientRect();
      const p = reduce ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
      const k = clamp(p / 0.8, 0, 1) * (words.length + 1);
      words.forEach((w, i) => (w.style.opacity = reduce ? "1" : (0.16 + clamp(k - i, 0, 1) * 0.84).toFixed(3)));
      bar.style.setProperty("--p", p.toFixed(3));
    };
    on(window, "scroll", fill, { passive: true });
    fill();

    /* sticky steps: the picture follows whichever step is in the middle of the screen */
    const figs = $$(".steps-fig figure"), steps = $$(".mj-step");
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const k = steps.indexOf(e.target as HTMLElement);
          steps.forEach((s, i) => s.classList.toggle("on", i === k));
          figs.forEach((f, i) => f.classList.toggle("on", i === k));
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.forEach((s) => io.observe(s));
    offs.push(() => io.disconnect());

    /* specials band: drifts, speeds up and flips with scroll */
    const track = $(".band-track");
    let x = 0, lastY = scrollY, boost = 0, dir = 1, braf = 0;
    const band = () => {
      braf = requestAnimationFrame(band);
      const dy = scrollY - lastY;
      lastY = scrollY;
      if (reduce) return;
      if (Math.abs(dy) > 0.5) dir = dy > 0 ? 1 : -1;
      boost += (Math.min(Math.abs(dy), 80) * 0.25 - boost) * 0.1;
      x -= (0.6 + boost) * dir;
      const half = track.scrollWidth / 2;
      if (half > 0) {
        if (-x > half) x += half;
        if (x > 0) x -= half;
      }
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };
    braf = requestAnimationFrame(band);

    /* reveal on scroll */
    const rio = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), rio.unobserve(e.target))), { rootMargin: "0px 0px -12% 0px" });
    $$("[data-rv]").forEach((n) => rio.observe(n));
    offs.push(() => rio.disconnect());

    /* pills lean toward the cursor */
    if (fine && !reduce)
      $$(".pill").forEach((p) => {
        on(p, "pointermove", ((e: PointerEvent) => {
          const r = p.getBoundingClientRect();
          p.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
        }) as EventListener);
        on(p, "pointerleave", () => (p.style.transform = ""));
      });

    return () => {
      cancelAnimationFrame(st);
      cancelAnimationFrame(lraf);
      cancelAnimationFrame(braf);
      lenis?.destroy();
      offs.forEach((f) => f());
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  return (
    <div className="mj" ref={root}>

      <div className={"dock" + (menu ? " hide" : "")}>
        <nav className="dock-links" aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              <Roll text={n.label} />
            </a>
          ))}
        </nav>
        <button type="button" className="dock-btn" onClick={() => setMenu(true)} aria-label="Open menu">
          Menu <span aria-hidden="true">≡</span>
        </button>
        <a className="dock-call" href={TEL}>
          Call
        </a>
      </div>

      <div className="sheet" hidden={!menu} role="dialog" aria-modal="true" aria-label="Menu">
        <div className="sheet-top">
          <span className="script">Majestic</span>
          <button type="button" className="burger x" aria-label="Close menu" onClick={() => setMenu(false)}>
            <i />
            <i />
          </button>
        </div>
        <ol>
          {NAV.map((n, i) => (
            <li key={n.href}>
              <a href={n.href} style={{ ["--i" as string]: i }}>
                <small>{String(i + 1).padStart(2, "0")}</small>
                <Roll text={n.label} />
              </a>
            </li>
          ))}
        </ol>
        <div className="sheet-foot">
          <Pill href={TEL} solid>
            Call {PHONE}
          </Pill>
          <Pill href={DIRECTIONS} {...ext}>
            Directions ↗
          </Pill>
        </div>
      </div>

      <main>
        <section className="mj-hero" id="top" aria-labelledby="mjTitle">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img id="mjPaint" className="hero-paint" src="/premium/paint.jpg" alt="" crossOrigin="anonymous" />
          <canvas id="mjFoam" aria-hidden="true" />
          <header className="head">
            <a className="brand" href="#top" aria-label="Majestic Car Wash, top">
              <span className="script">Majestic</span>
              <span className="sub">Hand Car Wash · Beverly Grove</span>
            </a>
            <nav className="head-nav" aria-label="Main">
              {NAV.map((n) => (
                <a key={n.href} href={n.href}>
                  <Roll text={n.label} />
                </a>
              ))}
            </nav>
            <Pill href={TEL} solid>
              Call {PHONE}
            </Pill>
            <button type="button" className="burger" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>
              <i />
              <i />
            </button>
          </header>
          <div className="hero-over">
            <p className="hero-kicker">
              <span className="dot" aria-hidden="true" /> {status}
            </p>
            <h1 id="mjTitle" className="hero-title">
              <span>Washed by hand.</span>
              <span>Finished by our crew.</span>
            </h1>
            <div className="hero-foot">
              <p className="hero-who">
                100% hand wash and complete auto detailing.
                <br />
                One block west of Fairfax.
              </p>
              <p className="hint" id="mjHint">
                <span className="h-mouse">Move to wipe the foam</span>
                <span className="h-touch">Swipe to wipe the foam</span>
              </p>
              <div className="hero-acts">
                <Pill href="#washes" solid>
                  See the menu
                </Pill>
                <Pill href={DIRECTIONS} {...ext}>
                  Directions ↗
                </Pill>
              </div>
            </div>
          </div>
        </section>

        <div className="band" aria-label={`Specials: ${BAND.join(", ")}`}>
          <div className="band-track" aria-hidden="true">
            {[0, 1].map((k) => (
              <span key={k}>
                {BAND.map((b) => (
                  <Fragment key={b}>
                    {b} <i>✦</i>{" "}
                  </Fragment>
                ))}
              </span>
            ))}
          </div>
        </div>

        <section className="why" id="why" aria-label="Why a hand wash">
          <div className="why-pin">
            <p className="eyebrow">Why Majestic</p>
            <p className="statement">
              {STATEMENT.split(/(\s+)/).map((p, i) => (/^\s+$/.test(p) ? <Fragment key={i}>{p}</Fragment> : p ? <span key={i} className="w">{p}</span> : null))}
            </p>
            <span className="progress" aria-hidden="true">
              <i />
            </span>
          </div>
        </section>

        <section className="steps" aria-labelledby="mjSteps">
          <div className="steps-fig" aria-hidden="true">
            {STEPS.map((s, i) => (
              <figure key={s.n} className={i === 0 ? "on" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt="" loading="lazy" />
              </figure>
            ))}
          </div>
          <div className="steps-list">
            <h2 id="mjSteps" className="eyebrow">
              Every wash, four steps
            </h2>
            {STEPS.map((s, i) => (
              <article key={s.n} className={"mj-step" + (i === 0 ? " on" : "")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="step-img" src={s.img} alt="" loading="lazy" />
                <span className="step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="washes" id="washes" aria-labelledby="mjWashes">
          <header className="sec-head" data-rv>
            <p className="eyebrow">The menu</p>
            <h2 id="mjWashes">
              Pick your wash.
              <br />
              <em>Or the full detail.</em>
            </h2>
            <p className="sec-lead">Three hand-wash tiers plus a complete detail menu. Every package starts with a 100% hand wash. Drive in, no appointment needed.</p>
          </header>
          <div className="tiers">
            {TIERS.map((t, i) => (
              <article key={t.name} className={"tier" + (t.hot ? " hot" : "")} data-rv style={{ ["--d" as string]: `${i * 90}ms` }}>
                <header>
                  <h3>{t.name}</h3>
                  <p className="tag">{t.tag}</p>
                </header>
                <p className="price">
                  <sup>$</sup>
                  {t.price.split(".")[0]}
                  <span>.{t.price.split(".")[1]}</span>
                </p>
                <ul>
                  {t.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <p className="note">{t.note}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="detailing" id="detailing" aria-labelledby="mjDetail">
          <div className="det-media" data-rv>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/premium/detail.jpg" alt="" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="det-real" src="/majestic/detailing-bay.jpg" alt="The Majestic detailing bay" loading="lazy" />
            <p className="cap">Our detailing bay on W 3rd St.</p>
          </div>
          <div className="det-list">
            <header data-rv>
              <p className="eyebrow">Detailing services</p>
              <h2 id="mjDetail">Done right, inside and out.</h2>
            </header>
            <ul>
              {DETAILS.map((d) => (
                <li key={d.name} className="det-row roll-host" data-rv>
                  <h3>
                    <Roll text={d.name} />
                  </h3>
                  <span className="dp">
                    {d.price} <small>& up</small>
                  </span>
                  <p>{d.body}</p>
                </li>
              ))}
            </ul>
            <div className="alc" data-rv>
              <h3 className="eyebrow">À la carte</h3>
              <dl>
                {ALACARTE.map(([n, p]) => (
                  <div key={n}>
                    <dt>{n}</dt>
                    <dd>{p}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="club" id="club" aria-labelledby="mjClub">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="club-bg" src="/premium/club.jpg" alt="" loading="lazy" />
          <header className="sec-head" data-rv>
            <p className="eyebrow">Membership</p>
            <h2 id="mjClub">
              Majestic Club.
              <br />
              <em>Wash more, pay less.</em>
            </h2>
            <p className="sec-lead">Not an unlimited model. Members pay a low monthly fee for member pricing, perks and real savings, and still pay less per wash. No contracts, cancel anytime.</p>
          </header>
          <div className="club-tiers">
            {CLUB.map((c, i) => (
              <article key={c.name} className={"ctier" + (c.hot ? " hot" : "")} data-rv style={{ ["--d" as string]: `${i * 90}ms` }}>
                {c.hot && <span className="flag">Most popular</span>}
                <h3>{c.name}</h3>
                <p className="price">
                  <sup>$</sup>
                  {c.price}
                  <span>.99/mo</span>
                </p>
                <p className="tag">{c.tag}</p>
                <ul>
                  {c.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <Pill href={TEL} solid={c.hot}>
                  Call to join
                </Pill>
              </article>
            ))}
          </div>
          <p className="club-note" data-rv>
            Frequent wash cards are available to everyone. Ask the cashier on your next visit, or call {PHONE} to start a membership.
          </p>
        </section>

        <section className="specials" id="specials" aria-labelledby="mjSpecials">
          <header className="sec-head" data-rv>
            <p className="eyebrow">Coupons & specials</p>
            <h2 id="mjSpecials">
              Save every time
              <br />
              <em>you visit.</em>
            </h2>
          </header>
          <div className="sp-grid">
            <article className="mj-coupon" data-rv>
              <p className="c-off">
                $7 <span>off</span>
              </p>
              <h3>Silver Wash with Sealer Wax</h3>
              <p className="c-reg">Regularly $34.99</p>
              <p className="c-fine">One coupon per customer. Cannot be combined with other offers. We also accept competitor coupons, honored at our Thursday Special price of $27.99, first visit only.</p>
            </article>
            <ul className="weekly">
              {WEEKLY.map((w) => (
                <li key={w.name} data-rv>
                  <span className="w-off">{w.off}</span>
                  <span className="w-name">{w.name}</span>
                  <span className="w-price">
                    Full Service Wash <b>{w.price}</b>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="save">
            {SAVE.map((s, i) => (
              <article key={s.name} data-rv style={{ ["--d" as string]: `${i * 60}ms` }}>
                <h3>{s.name}</h3>
                <p>{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="reviews" aria-labelledby="mjReviews">
          <p className="eyebrow" id="mjReviews">
            What drivers say · Yelp
          </p>
          <div className="rv-list">
            {REVIEWS.map((r, i) => (
              <figure key={r.name} data-rv style={{ ["--d" as string]: `${i * 80}ms` }}>
                <p className="stars" aria-label="5 out of 5 stars">
                  ★★★★★
                </p>
                <blockquote>“{r.quote}”</blockquote>
                <figcaption>
                  {r.name} · {r.when}
                </figcaption>
              </figure>
            ))}
          </div>
          <a className="rv-more" href={YELP} {...ext}>
            <Roll text="Read the reviews on Yelp ↗" />
          </a>
        </section>

        <section className="visit" id="visit" aria-labelledby="mjVisit">
          <div className="v-media" data-rv>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/majestic/storefront.jpg" alt="Majestic Hand Car Wash sign on W 3rd Street" loading="lazy" />
          </div>
          <div className="v-info">
            <p className="eyebrow">Find us</p>
            <h2 id="mjVisit" data-rv>
              Beverly Grove,
              <br />
              <em>Los Angeles.</em>
            </h2>
            <dl data-rv>
              <div>
                <dt>Address</dt>
                <dd>
                  {ADDRESS[0]}
                  <br />
                  {ADDRESS[1]}
                </dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>
                  Monday to Saturday 8AM to 6PM
                  <br />
                  Sunday 8AM to 5PM
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={TEL}>{PHONE}</a>
                </dd>
              </div>
              <div>
                <dt>Fuel</dt>
                <dd>Shell gas on-site. Fill up while we wash your car.</dd>
              </div>
            </dl>
            <p className="walkin" data-rv>
              Drive in, no appointment needed. Walk-ins welcome 7 days a week.
            </p>
            <div className="v-acts" data-rv>
              <Pill href={DIRECTIONS} solid {...ext}>
                Get directions ↗
              </Pill>
              <Pill href={TEL}>Call {PHONE}</Pill>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <p className="foot-mark" aria-hidden="true">
          Majestic
        </p>
        <div className="foot-cols">
          <div>
            <p className="eyebrow">The menu</p>
            <a href="#washes">Silver Wash $31.99</a>
            <a href="#washes">Gold Wash $36.99</a>
            <a href="#washes">Diamond Wash $41.99</a>
            <a href="#detailing">Detailing services</a>
          </div>
          <div>
            <p className="eyebrow">Save</p>
            <a href="#specials">Coupons & specials</a>
            <a href="#club">Majestic Club</a>
            <a href="#specials">Wash books</a>
          </div>
          <div>
            <p className="eyebrow">Connect</p>
            <a href={INSTAGRAM} {...ext}>Instagram</a>
            <a href={FACEBOOK} {...ext}>Facebook</a>
            <a href={YELP} {...ext}>Yelp</a>
            <a href={DIRECTIONS} {...ext}>Google Maps</a>
          </div>
        </div>
        <p className="foot-legal">
          © 2026 Majestic Car Wash · {ADDRESS[0]}, {ADDRESS[1]} · {PHONE} · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>
        </p>
      </footer>

      <nav className="mbar" aria-label="Quick actions">
        <a href={TEL}>Call</a>
        <a href={DIRECTIONS} {...ext}>
          Directions
        </a>
        <a href="#washes">Menu</a>
      </nav>
    </div>
  );
}
