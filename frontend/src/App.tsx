import { lazy, Suspense, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { RouteSearch } from "./components/RouteSearch";
const WelcomeGlobe = lazy(() => import("./components/WelcomeGlobe").then((module) => ({ default: module.WelcomeGlobe })));
const ResultsPage = lazy(() => import("./pages/ResultsPage").then((module) => ({ default: module.ResultsPage })));

function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isWelcome = pathname === "/";

  return (
    <div className={`min-h-screen ${isWelcome ? "bg-night" : "bg-[radial-gradient(circle_at_85%_12%,var(--color-cloud-glow)_0,transparent_28%),var(--color-cloud)]"}`}>
      <header className={`site-header z-20 mx-auto flex h-24 max-w-[118rem] items-center justify-between px-8 max-sm:mx-3 max-sm:h-20 max-sm:px-4 ${isWelcome ? "site-header--welcome absolute inset-x-0 top-0 text-white" : "site-header--inner sticky top-4 mt-4"}`}>
        <Link className={`flex items-center gap-3 font-display text-[1.5rem] font-bold no-underline ${isWelcome ? "text-white" : "text-navy"}`} to="/" aria-label="Wayfinder home">
          <span className={`grid size-12 place-items-center rounded-2xl text-xl text-white shadow-[0_.8rem_2rem_var(--color-coral-shadow)] ${isWelcome ? "bg-coral-bright" : "bg-coral"}`} aria-hidden="true">✦</span>
          <span className="flex flex-col leading-tight"><span>wayfinder</span><span className={`mt-1 font-sans text-[.9rem] font-medium tracking-wide ${isWelcome ? "text-blue-dim" : "text-muted-light"}`}>PLAN SMARTER · TRAVEL FURTHER</span></span>
        </Link>
        <Link className="inline-flex items-center gap-2 rounded-full bg-coral px-5 py-3 text-sm font-bold text-white no-underline shadow-[0_.8rem_2rem_var(--color-coral-shadow)] transition hover:-translate-y-0.5 hover:bg-coral-hover max-sm:px-4 max-sm:py-2.5" to="/planner#planner">
          Plan a trip <span aria-hidden="true">↗</span>
        </Link>
      </header>
      {children}
      <footer id="about" className={`site-footer mt-auto shrink-0 ${isWelcome ? "site-footer--dark" : ""}`}>
        <div className="mx-auto flex max-w-[118rem] flex-wrap items-center justify-between gap-6 px-[2.8rem] py-8 max-sm:px-4">
          <div>
            <p className="font-display text-lg font-semibold">wayfinder</p>
            <p className="mt-1 text-xs text-footer">Find a journey that fits your priorities.</p>
          </div>
          <p className="text-xs text-footer">Compare routes. Choose your way. Go further.</p>
          <Link className="text-xs font-bold text-coral no-underline hover:underline" to="/planner">Start planning <span aria-hidden="true">→</span></Link>
        </div>
      </footer>
    </div>
  );
}

function HomePage() {
  return (
    <main>
      <section className="planner-hero relative mx-auto mt-4 max-w-[118rem] overflow-hidden rounded-[3.6rem] px-22 py-[6.8rem] max-lg:px-10 max-sm:mx-3 max-sm:rounded-[2.4rem] max-sm:px-6 max-sm:py-12">
        <div className="planner-hero__glow" aria-hidden="true" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <div className="animate-[welcome-fade-up_.8s_ease-out_both]">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-coral/15 bg-white/80 px-3 py-2 text-xs font-bold tracking-[.12em] text-coral shadow-sm">
              <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
              YOUR NEXT ADVENTURE STARTS HERE
            </p>
            <h1 className="font-display text-[clamp(3.2rem,6vw,6.4rem)] font-bold leading-[.94] tracking-[-.07em] text-navy">Plan less.<br /><em className="text-coral not-italic">Go further.</em></h1>
            <p className="mt-6 max-w-156 text-base leading-7 text-slate">
              Compare flights, trains and buses, then choose the route that fits your time, budget and travel style.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <span className="rounded-full border border-white bg-white/75 px-4 py-2 text-xs font-semibold text-slate shadow-sm">✦ Fastest or best value</span>
              <span className="rounded-full border border-white bg-white/75 px-4 py-2 text-xs font-semibold text-slate shadow-sm">⌖ Routes across countries</span>
            </div>
          </div>
          <div className="planner-visual-card relative mx-auto flex min-h-120 w-full max-w-2xl flex-col items-center justify-center overflow-hidden rounded-[3rem] border border-white/80 p-8 text-center shadow-[0_2.8rem_7rem_var(--color-shadow-dark)] max-sm:min-h-100 max-sm:rounded-[2.2rem]">
            <div className="planner-visual-card__orb" aria-hidden="true" />
            <div className="route-orbit planner-route-orbit relative z-10 rotate-12 text-[8rem] text-coral/70 max-sm:scale-75" aria-hidden="true">
              <span className="route-orbit__core">✦</span>
              <span className="route-orbit__dot route-orbit__dot--one" />
              <span className="route-orbit__dot route-orbit__dot--two" />
            </div>
            <p className="relative z-10 mt-7 text-xs font-bold uppercase tracking-[.18em] text-blue-muted">A world of possibilities</p>
            <p className="relative z-10 mt-2 font-display text-2xl font-semibold text-white">Your route, your rules.</p>
          </div>
        </div>
      </section>
      <section id="planner" className="search-lift mx-auto mt-0 max-w-[118rem] scroll-mt-12 px-0 pb-16 pt-20 max-sm:px-4 max-sm:py-12" aria-label="Route search">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3 px-2">
          <div><p className="mb-2 text-xs font-bold uppercase tracking-[.14em] text-coral">Build your journey</p><h2 className="font-display text-[2rem] font-semibold">Start with the details</h2></div>
          <p className="text-xs text-muted-light">Your route preferences stay yours to adjust.</p>
        </div>
        <RouteSearch />
      </section>
      <section className="mx-auto max-w-[118rem] px-[2.8rem] py-36 max-sm:px-4 max-sm:py-16" id="how-it-works">
        <div className="mb-8 max-w-2xl"><p className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-coral">A clearer way to travel</p><h2 className="font-display text-[clamp(2.4rem,4vw,3.8rem)] font-semibold tracking-tighter">From idea to itinerary.</h2><p className="mt-3 text-sm leading-6 text-slate">Set the priorities that matter, then explore a route you can understand at a glance.</p></div>
        <div className="grid grid-cols-3 gap-5 max-md:grid-cols-1">
          <article className="feature-card"><span className="feature-card__number">01</span><h3 className="mt-6 font-display text-2xl font-semibold">Choose your places</h3><p className="mt-3 text-sm leading-6 text-muted">Pick an origin and destination with quick country search.</p></article>
          <article className="feature-card"><span className="feature-card__number">02</span><h3 className="mt-6 font-display text-2xl font-semibold">Set your priorities</h3><p className="mt-3 text-sm leading-6 text-muted">Optimize for speed or value, then filter transport and transfers.</p></article>
          <article className="feature-card"><span className="feature-card__number">03</span><h3 className="mt-6 font-display text-2xl font-semibold">See every step</h3><p className="mt-3 text-sm leading-6 text-muted">Review your route on the map and compare journey details.</p></article>
        </div>
      </section>
    </main>
  );
}

function WelcomePage() {
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const move = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      page.style.setProperty("--pointer-x", `${x * 14}px`);
      page.style.setProperty("--pointer-y", `${y * 10}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <main ref={pageRef} className="welcome-stage relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-night px-[2.8rem] py-32 text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_42%,var(--color-night-glow)_0,transparent_38%),linear-gradient(145deg,var(--color-night),var(--color-night-soft))]" />
      <div className="welcome-grid absolute inset-[-10%] -z-10 opacity-30" aria-hidden="true" />
      <div className="welcome-halo welcome-halo--one" aria-hidden="true" />
      <div className="welcome-halo welcome-halo--two" aria-hidden="true" />
      <div className="absolute left-[8%] top-[18%] size-2 rounded-full bg-coral-bright shadow-[0_0_2.4rem_.8rem_var(--color-coral-bright)55]" />
      <div className="absolute right-[14%] top-[30%] size-1.5 rounded-full bg-blue shadow-[0_0_1.8rem_.6rem_var(--color-blue)55]" />
      <div className="mx-auto flex w-full max-w-[118rem] flex-col items-center text-center">
        <p className="animate-[welcome-fade-up_.7s_ease-out_both] mb-5 text-xs font-bold tracking-[.28em] text-blue-soft">A BETTER WAY TO TRAVEL</p>
        <h1 className="animate-[welcome-fade-up_.8s_.12s_ease-out_both] max-w-304 font-display text-[clamp(2.7rem,7vw,6.2rem)] font-bold leading-[.94] tracking-[-.07em]">
          Your next route<br /><span className="text-coral-bright">starts here.</span>
        </h1>
        <p className="animate-[welcome-fade-up_.8s_.24s_ease-out_both] mt-6 max-w-176 text-base leading-7 text-blue-muted">
          Explore the world, compare your options, and find the journey worth taking.
        </p>
        <div className="animate-[welcome-globe_1.3s_.35s_cubic-bezier(.22,1,.36,1)_both]">
          <Suspense fallback={<div className="h-[min(78vw,82rem)] w-[min(78vw,82rem)]" aria-label="Loading interactive globe" />}>
            <WelcomeGlobe />
          </Suspense>
        </div>
        <Link
          to="/planner"
          className="animate-[welcome-fade-up_.8s_.65s_ease-out_both] inline-flex items-center gap-4 rounded-full bg-coral-bright px-8 py-4 font-bold text-sm text-white no-underline shadow-[0_1.4rem_3.6rem_var(--color-coral-bright)44] transition hover:-translate-y-1 hover:bg-coral-hover"
        >
          Go ahead <span aria-hidden="true">→</span>
        </Link>
        <p className="animate-[welcome-fade-up_.8s_.8s_ease-out_both] mt-5 text-xs text-blue-dim">Drag the globe to explore</p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/planner" element={<HomePage />} />
        <Route path="/results" element={<Suspense fallback={<main className="p-20 text-center" role="status">Loading route results…</main>}><ResultsPage /></Suspense>} />
      </Routes>
    </Shell>
  );
}
