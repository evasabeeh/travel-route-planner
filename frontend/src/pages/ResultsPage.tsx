import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { explainRoute, searchRouteAlternatives, searchRoutes } from "../api";
import { parseRouteSearchParams } from "../routeSearchParams";
import type { SearchRequest } from "../types";
import { AiExplanationCard, ErrorState, ItineraryCard, LoadingState, RouteCriteria, RouteMap, RouteSummary, RouteTradeoffExplorer } from "./ResultsComponents";

export function ResultsPage() {
  const location = useLocation();
  const request = parseRouteSearchParams(new URLSearchParams(location.search));
  const [shareStatus, setShareStatus] = useState("");

  const copyRouteLink = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(
        `${window.location.origin}${location.pathname}${location.search}`,
      );
      setShareStatus("Route link copied to clipboard.");
    } catch {
      setShareStatus("Could not copy the link. Copy it from your address bar.");
    }
  };

  const { data, isLoading, isError, error, refetch: refetchPrimary } = useQuery({
    queryKey: ["route", request],
    queryFn: ({ signal }) => {
      if (!request) throw new Error("Route parameters are missing.");
      return searchRoutes(request, signal);
    },
    enabled: Boolean(request),
  });
  const alternativesRequest: SearchRequest | null = data ? request : null;
  const {
    data: alternatives,
    isFetching: areAlternativesLoading,
    isError: areAlternativesError,
    error: alternativesError,
    refetch: refetchAlternatives,
  } = useQuery({
    queryKey: ["route-alternatives", alternativesRequest],
    queryFn: ({ signal }) => {
      if (!alternativesRequest) throw new Error("Route parameters are missing.");
      return searchRouteAlternatives(alternativesRequest, signal);
    },
    enabled: Boolean(alternativesRequest),
  });
  const [explanationRequested, setExplanationRequested] = useState(false);
  const {
    data: explanation,
    isFetching: isExplanationLoading,
    isError: isExplanationError,
    error: explanationError,
    refetch: refetchExplanation,
  } = useQuery({
    queryKey: ["route-explanation", data],
    queryFn: ({ signal }) => explainRoute(data!, signal),
    enabled: Boolean(data && explanationRequested),
    retry: false,
  });

  if (!request) {
    return (
      <main className="mx-auto mt-24 max-w-7xl px-6 text-center max-sm:mt-12">
        <h1 className="font-display text-2xl font-semibold">This route link is incomplete.</h1>
        <p className="mt-3 text-sm text-slate">Add an origin and destination to search for a route.</p>
        <Link className="mt-5 inline-flex rounded-2xl bg-navy px-5 py-3.5 font-bold text-white no-underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40" to="/planner">Back to search</Link>
      </main>
    );
  }

  const showResults = Boolean(data && alternativesRequest);

  return (
    <main className="mx-auto max-w-[118rem] px-[2.8rem] pb-24 pt-10 max-sm:px-4 max-sm:py-10">
      <div className={showResults ? "route-results-layout grid grid-cols-[1.05fr_.95fr] gap-7 max-md:grid-cols-1" : ""}>
        <section
          className={showResults ? "route-results-scroll" : ""}
          aria-label={showResults ? "Itinerary and route options" : undefined}
        >
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-coral/20 bg-white/80 px-3 py-1.5 text-xs font-bold tracking-[.12em] text-coral shadow-sm">
                <span className="size-1.5 rounded-full bg-coral shadow-[0_0_0_.4rem_var(--color-coral-shadow)]" aria-hidden="true" />
                YOUR JOURNEY
              </p>
              <h1 className="wrap-break-word font-display text-[clamp(2.4rem,4.5vw,4.4rem)] font-bold leading-[1.05] tracking-[-.06em]">
                {request.origin} <span className="text-coral" aria-hidden="true">→</span> {request.destination}
              </h1>
              <p className="mt-3 text-sm text-slate">A route shaped around the way you want to travel.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
              <button type="button" className="rounded-2xl border border-border-soft bg-white px-5 py-3.5 text-sm font-bold text-slate shadow-[0_.8rem_2rem_var(--color-shadow)] transition hover:-translate-y-0.5 hover:border-coral hover:shadow-[0_1rem_2.4rem_var(--color-shadow-dark)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40 max-sm:flex-1" onClick={copyRouteLink}>
                Copy route link
              </button>
            </div>
          </div>
          <RouteCriteria request={request} />
          {shareStatus && <p className="mb-4 text-sm text-green" role="status" aria-live="polite">{shareStatus}</p>}
          {isLoading && <LoadingState />}
          {isError && <ErrorState message={error instanceof Error ? error.message : "API unavailable. Check that the routing API is running, then retry."} />}
          {isError && <button type="button" className="mt-4 rounded-2xl bg-navy px-5 py-3.5 font-bold text-white focus-visible:ring-4 focus-visible:ring-coral/40" onClick={() => refetchPrimary()}>Retry route search</button>}
          {data && alternativesRequest && <>
            <RouteSummary itinerary={data} />
            <ItineraryCard itinerary={data} />
            <AiExplanationCard
              explanation={explanation?.explanation}
              isLoading={isExplanationLoading}
              error={isExplanationError ? (explanationError instanceof Error ? explanationError.message : "AI explanation is unavailable.") : undefined}
              onExplain={() => setExplanationRequested(true)}
              onRetry={() => refetchExplanation()}
            />
            <RouteTradeoffExplorer itineraries={alternatives} primary={data} request={alternativesRequest} isLoading={areAlternativesLoading} error={areAlternativesError ? (alternativesError instanceof Error ? alternativesError.message : "Route alternatives are unavailable.") : undefined} onRetry={() => refetchAlternatives()} />
          </>}
        </section>
        {data && alternativesRequest && <aside className="min-h-0" aria-label="Route map">
          <RouteMap itinerary={data} sticky />
        </aside>}
      </div>
    </main>
  );
}
