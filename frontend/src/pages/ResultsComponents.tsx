import { useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { LatLngTuple } from "leaflet";
import { formatRouteCost } from "../currency";
import { routeSearchHref } from "../routeSearchParams";
import type { Itinerary, RoutePreference, RouteSegment, SearchRequest } from "../types";

function FitRouteBounds({ positions }: { positions: LatLngTuple[] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(positions, { padding: [36, 36], maxZoom: 5 });
    } else {
      map.setView(positions[0], 4);
    }
  }, [map, positions]);
  return null;
}

function ResizeMapOnFullscreenChange({ isFullscreen }: { isFullscreen: boolean }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize({ pan: false });
  }, [isFullscreen, map]);
  return null;
}

export function RouteMap({ itinerary }: { itinerary: Itinerary }) {
  const [tileError, setTileError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const mapElement = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const updateFullscreenState = () => {
      const active = document.fullscreenElement === mapElement.current;
      setIsFullscreen(active);
    };
    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

  const points = useMemo(
    () => itinerary.segments.flatMap((segment, index) => index === 0 ? [segment.origin, segment.destination] : [segment.destination]),
    [itinerary.segments],
  );
  const positions = useMemo(
    () => points.map((point) => [point.latitude, point.longitude] as LatLngTuple),
    [points],
  );
  if (points.length === 0) {
    return <p className="rounded-3xl border border-border bg-white p-5 text-sm text-slate" role="status">A map is unavailable for this itinerary.</p>;
  }
  const stopDescription = points.map((point) => `${point.capital}, ${point.country}`).join(" to ");

  const toggleFullscreen = async () => {
    setFullscreenError("");
    try {
      if (document.fullscreenElement === mapElement.current) {
        await document.exitFullscreen();
      } else if (mapElement.current?.requestFullscreen) {
        await mapElement.current.requestFullscreen();
      } else {
        throw new Error("Fullscreen is not supported by this browser.");
      }
    } catch {
      setFullscreenError("Fullscreen map could not be opened. Check your browser permissions and try again.");
    }
  };

  return (
    <div ref={mapElement} className="route-map-shell route-depth-card relative isolate h-152 overflow-hidden rounded-[2.8rem] border border-white/80 bg-panel shadow-[0_2.4rem_6rem_var(--color-shadow-dark)] max-sm:h-120 max-sm:rounded-3xl" role="group" aria-labelledby="route-map-title" aria-describedby="route-map-description">
      <h2 id="route-map-title" className="sr-only">Route map</h2>
      <p id="route-map-description" className="sr-only">Route from {itinerary.origin} to {itinerary.destination}. Stops in order: {stopDescription}. The step-by-step itinerary below provides the same route as text.</p>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-500 flex items-start justify-between gap-3 p-5 max-sm:p-3">
        <div className="rounded-2xl border border-white/75 bg-white/90 px-4 py-3 shadow-[0_1rem_3rem_var(--color-shadow-dark)] backdrop-blur-md max-sm:px-3 max-sm:py-2">
          <p className="text-[1rem] font-bold uppercase tracking-[.12em] text-muted">Route overview</p>
          <p className="mt-1 text-sm font-semibold text-navy">{itinerary.origin} <span className="px-1 text-coral" aria-hidden="true">→</span> {itinerary.destination}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/75 bg-white/90 px-3 py-2 text-xs font-bold text-green-dark shadow-[0_1rem_3rem_var(--color-shadow-dark)] backdrop-blur-md max-sm:hidden">
            {itinerary.segments.length} {itinerary.segments.length === 1 ? "leg" : "legs"}
          </span>
          <button type="button" className="pointer-events-auto rounded-full border border-white/75 bg-navy px-4 py-2.5 text-xs font-bold text-white shadow-[0_1rem_3rem_var(--color-shadow-dark)] transition hover:-translate-y-0.5 hover:bg-coral focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen map" : "Show map fullscreen"} aria-pressed={isFullscreen}>
            {isFullscreen ? "Exit fullscreen" : "Full screen"}
          </button>
        </div>
      </div>
      <MapContainer className="h-full w-full" center={positions[0]} zoom={3} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        <FitRouteBounds positions={positions} />
        <ResizeMapOnFullscreenChange isFullscreen={isFullscreen} />
        <Polyline positions={positions} pathOptions={{ color: "var(--color-coral)", weight: 5, opacity: 0.96, lineCap: "round", lineJoin: "round", className: "route-map-line" }} />
        {points.map((point, index) => (
          <CircleMarker
            key={`${point.country}-${index}`}
            center={[point.latitude, point.longitude]}
            radius={index === 0 || index === points.length - 1 ? 9 : 7}
            pathOptions={{
              color: index === 0 ? "#315d48" : "var(--color-coral)",
              weight: 3,
              fillColor: "var(--color-white)",
              fillOpacity: 1,
              className: "route-map-marker",
            }}
          >
            <Tooltip direction="top" offset={[0, -8]} permanent>{point.capital}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      {isFullscreen && <DraggableRouteDetails itinerary={itinerary} mapElement={mapElement} />}
      {fullscreenError && <p className="absolute inset-x-4 bottom-4 z-600 rounded-xl bg-white/95 p-3 text-sm text-error shadow" role="alert">{fullscreenError}</p>}
      {tileError && <p className="absolute inset-x-4 bottom-4 rounded-xl bg-white/95 p-3 text-sm text-slate shadow" role="alert">Map tiles are unavailable. Use the itinerary details for the route.</p>}
    </div>
  );
}

type PanelPosition = { x: number; y: number };

function DraggableRouteDetails({ itinerary, mapElement }: {
  itinerary: Itinerary;
  mapElement: RefObject<HTMLDivElement | null>;
}) {
  const panelElement = useRef<HTMLElement>(null);
  const dragStart = useRef<{ pointerId: number; x: number; y: number; position: PanelPosition } | null>(null);
  const [position, setPosition] = useState<PanelPosition>({ x: 0, y: 0 });

  const constrainPosition = (next: PanelPosition, previous: PanelPosition): PanelPosition => {
    const panelBounds = panelElement.current?.getBoundingClientRect();
    const mapBounds = mapElement.current?.getBoundingClientRect();
    if (!panelBounds || !mapBounds) return next;

    const left = panelBounds.left - mapBounds.left - previous.x;
    const top = panelBounds.top - mapBounds.top - previous.y;
    return {
      x: Math.max(-left, Math.min(next.x, mapBounds.width - left - panelBounds.width)),
      y: Math.max(-top, Math.min(next.y, mapBounds.height - top - panelBounds.height)),
    };
  };

  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, position };
  };

  const movePanel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    setPosition((current) => constrainPosition({
      x: start.position.x + event.clientX - start.x,
      y: start.position.y + event.clientY - start.y,
    }, current));
  };

  const moveWithKeyboard = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 48 : 20;
    const directions: Record<string, PanelPosition> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    setPosition((current) => constrainPosition({
      x: current.x + direction.x,
      y: current.y + direction.y,
    }, current));
  };

  return (
    <aside ref={panelElement} className="route-details-float" style={{ transform: `translate(${position.x}px, ${position.y}px)` }} aria-label="Fullscreen route details">
      <div className="route-details-float__heading">
        <div className="min-w-0">
          <p className="text-[1rem] font-bold uppercase tracking-[.13em] text-coral">Journey details</p>
          <h2 className="mt-1 wrap-break-word font-display text-xl font-semibold text-navy">{itinerary.origin} <span className="text-coral" aria-hidden="true">→</span> {itinerary.destination}</h2>
        </div>
        <button
          type="button"
          className="route-details-drag-handle"
          aria-label="Move route details panel"
          aria-describedby="route-details-drag-hint"
          title="Drag to move; use arrow keys to reposition"
          onPointerDown={startDrag}
          onPointerMove={movePanel}
          onPointerUp={() => { dragStart.current = null; }}
          onPointerCancel={() => { dragStart.current = null; }}
          onKeyDown={moveWithKeyboard}
        >
          <span aria-hidden="true">⠿</span>
          <span id="route-details-drag-hint" className="sr-only">Drag to move this panel. Use the arrow keys to reposition it; hold Shift to move farther.</span>
        </button>
      </div>
      <dl className="route-details-metrics">
        <div><dt>Cost</dt><dd>{formatRouteCost(itinerary.totalCost)}</dd></div>
        <div><dt>Duration</dt><dd>{itinerary.totalDuration}h</dd></div>
        <div><dt>Transfers</dt><dd>{itinerary.transfers}</dd></div>
      </dl>
      <ol className="route-details-legs" aria-label="Journey legs">
        {itinerary.segments.map((segment, index) => (
          <li key={`${segment.origin.country}-${index}`}>
            <strong>{segment.origin.capital} <span aria-hidden="true">→</span> {segment.destination.capital}</strong>
            <span className="capitalize">{segment.transport} · {segment.duration}h</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function RouteSummary({ itinerary }: { itinerary: Itinerary }) {
  return (
    <dl className="mb-6 grid grid-cols-3 gap-3 max-sm:gap-2">
      <div className="route-depth-card min-w-0 rounded-3xl border border-white bg-[linear-gradient(145deg,#fff,#fff7f3)] p-6 shadow-[0_1.4rem_4rem_var(--color-shadow)] max-sm:rounded-2xl max-sm:p-3">
        <dt className="text-xs font-bold uppercase tracking-widest text-muted max-sm:text-[.9rem]">Total cost</dt>
        <dd className="mt-2 wrap-break-word font-display text-[2.8rem] font-semibold tracking-[-.04em] text-navy max-sm:text-[1.8rem]">{formatRouteCost(itinerary.totalCost)}</dd>
      </div>
      <div className="route-depth-card min-w-0 rounded-3xl border border-white bg-[linear-gradient(145deg,#fff,#f3f7ff)] p-6 shadow-[0_1.4rem_4rem_var(--color-shadow)] max-sm:rounded-2xl max-sm:p-3">
        <dt className="text-xs font-bold uppercase tracking-widest text-muted max-sm:text-[.9rem]">Duration</dt>
        <dd className="mt-2 font-display text-[2.8rem] font-semibold tracking-[-.04em] text-navy max-sm:text-[1.8rem]">{itinerary.totalDuration}h</dd>
      </div>
      <div className="route-depth-card min-w-0 rounded-3xl border border-white bg-[linear-gradient(145deg,#fff,#f1f7f1)] p-6 shadow-[0_1.4rem_4rem_var(--color-shadow)] max-sm:rounded-2xl max-sm:p-3">
        <dt className="text-xs font-bold uppercase tracking-widest text-muted max-sm:text-[.9rem]">Transfers</dt>
        <dd className="mt-2 font-display text-[2.8rem] font-semibold tracking-[-.04em] text-navy max-sm:text-[1.8rem]">{itinerary.transfers}</dd>
      </div>
    </dl>
  );
}

export function RouteCriteria({ request }: { request: SearchRequest }) {
  const transportLabels = {
    plane: "Flight",
    train: "Train",
    bus: "Bus",
    other: "Other",
  };
  const transportCriteria = request.transportTypes.length > 0
    ? request.transportTypes.map((transport) => transportLabels[transport])
    : ["All transport"];
  const maximumTransfers = request.maximumTransfers;

  return (
    <ul className="mb-6 flex flex-wrap gap-2" aria-label="Search criteria">
      <li className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate">
        {request.preference === "fastest" ? "Fastest" : "Best value"}
      </li>
      {transportCriteria.map((transport) => (
        <li key={transport} className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate">
          {transport}
        </li>
      ))}
      {maximumTransfers !== undefined && (
        <li className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate">
          Max {maximumTransfers} {maximumTransfers === 1 ? "transfer" : "transfers"}
        </li>
      )}
    </ul>
  );
}

function Segment({ segment }: { segment: RouteSegment }) {
  return <li className="relative flex min-w-0 items-center gap-4 border-t border-border-faint py-6 first:mt-7 max-sm:gap-3 max-sm:py-5">
    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-coral-pale text-lg text-coral shadow-[inset_0_1px_0_white]" aria-hidden="true">
      <TransportIcon transport={segment.transport} />
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <strong className="wrap-break-word text-base font-medium sm:text-lg">{segment.origin.country} <span className="mx-1 text-border-blue" aria-hidden="true">→</span> {segment.destination.country}</strong>
      <span className="text-xs capitalize text-muted-light">{segment.transport} · {segment.duration}h</span>
    </div>
    <strong className="shrink-0 text-sm">{formatRouteCost(segment.cost)}</strong>
  </li>;
}

function TransportIcon({ transport }: { transport: RouteSegment["transport"] }) {
  if (transport === "train") {
    return (
      <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 16h16l-2-7h-5V5H8v4H6l-2 7Z" />
        <path d="M8 9h5m0-4h3" />
        <circle cx="8" cy="18" r="1.5" />
        <circle cx="17" cy="18" r="1.5" />
        <path d="M5 21h14" />
      </svg>
    );
  }

  if (transport === "bus") {
    return (
      <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 4h12a2 2 0 0 1 2 2v12H4V6a2 2 0 0 1 2-2Z" />
        <path d="M4 12h16M7 8h.01M17 8h.01M7 16h.01M17 16h.01M7 18v2m10-2v2" />
      </svg>
    );
  }

  return <span>{transport === "plane" ? "✈" : "↗"}</span>;
}

export function ItineraryCard({ itinerary }: { itinerary: Itinerary }) {
  return (
    <div className="route-depth-card rounded-[2.5rem] border border-white bg-white p-[2.6rem] shadow-[0_1.4rem_4rem_var(--color-shadow)] max-sm:rounded-3xl max-sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-coral">The way there</p><h2 className="font-display text-[1.8rem] font-semibold">Recommended itinerary</h2></div>
        <span className="rounded-full border border-green/10 bg-green-soft px-3 py-1.5 text-xs font-bold text-green">Best match</span>
      </div>
      <ol aria-label="Route segments">
        {itinerary.segments.map((segment, index) => <Segment key={`${segment.origin.country}-${index}`} segment={segment} />)}
      </ol>
    </div>
  );
}

export function RouteComparison({ itinerary, primary, request, alternatePreference, isLoading, error, onRetry }: {
  itinerary?: Itinerary;
  primary: Itinerary;
  request: SearchRequest;
  alternatePreference: RoutePreference;
  isLoading: boolean;
  error?: string;
  onRetry: () => void;
}) {
  return (
    <div className="route-depth-card mt-6 rounded-[2.5rem] border border-white bg-[linear-gradient(145deg,#fff,#f3f7f2)] p-6 shadow-[0_1.4rem_4rem_var(--color-shadow)] max-sm:rounded-3xl max-sm:p-5">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-green">A different pace</p>
      <h2 className="font-display text-[1.8rem] font-semibold">Compare options</h2>
      <p className="text-sm leading-6 text-muted">See how the alternate priority changes this journey.</p>
      {isLoading && <p className="my-4 rounded-lg bg-green-pale p-3 text-sm text-green-dark" role="status">Finding the alternate route…</p>}
      {error && <div className="my-4 rounded-lg bg-warning-bg p-3 text-sm text-warning-text" role="alert"><p>{error}</p><button type="button" className="mt-2 rounded-lg border border-warning-text px-3 py-1.5 font-bold focus-visible:ring-4 focus-visible:ring-coral/40" onClick={onRetry}>Retry alternate route</button></div>}
      {itinerary && <div className="my-4 rounded-lg bg-green-pale p-3 text-sm">
        <div className="flex justify-between gap-3">
          <div><span className="block text-muted-light">{alternatePreference === "fastest" ? "Fastest" : "Best value"}</span><strong>{itinerary.totalDuration}h · {formatRouteCost(itinerary.totalCost)}</strong></div>
          <span className="shrink-0">{itinerary.transfers} transfers</span>
        </div>
        <p className="mt-2 border-t border-green-dark/15 pt-2 text-xs font-medium text-green-dark">
          Compared with the recommended route: {getRouteTradeoffs(primary, itinerary).join(" · ")}.
        </p>
      </div>}
      <Link to={routeSearchHref("/planner", request)} className="inline-flex rounded-2xl bg-green-pale px-5 py-3.5 font-bold text-sm text-green-dark no-underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40">Adjust search</Link>
    </div>
  );
}

function getRouteTradeoffs(primary: Itinerary, alternate: Itinerary): string[] {
  const tradeoffs: string[] = [];
  const costDifference = alternate.totalCost - primary.totalCost;
  const durationDifference = alternate.totalDuration - primary.totalDuration;
  const transferDifference = alternate.transfers - primary.transfers;

  if (costDifference < 0) {
    tradeoffs.push(`Saves ${formatRouteCost(-costDifference)}`);
  } else if (costDifference > 0) {
    tradeoffs.push(`Costs ${formatRouteCost(costDifference)} more`);
  }

  if (durationDifference < 0) {
    tradeoffs.push(`${formatHours(-durationDifference)} faster`);
  } else if (durationDifference > 0) {
    tradeoffs.push(`${formatHours(durationDifference)} slower`);
  }

  if (transferDifference < 0) {
    const fewerTransfers = Math.abs(transferDifference);
    tradeoffs.push(`${fewerTransfers} fewer ${fewerTransfers === 1 ? "transfer" : "transfers"}`);
  } else if (transferDifference > 0) {
    tradeoffs.push(`${transferDifference} more ${transferDifference === 1 ? "transfer" : "transfers"}`);
  }

  return tradeoffs.length > 0 ? tradeoffs : ["Same cost, duration and transfers"];
}

function formatHours(hours: number): string {
  return `${new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(hours)}h`;
}

export function AiExplanationCard({ explanation, isLoading, error, onExplain, onRetry }: {
  explanation?: string;
  isLoading: boolean;
  error?: string;
  onExplain: () => void;
  onRetry: () => void;
}) {
  return <div className="mt-[1.8rem] rounded-4xl border border-blue-soft/40 bg-night-soft p-6 text-blue-muted">
    <p className="mb-2 text-xs font-bold uppercase tracking-[.09em] text-blue-soft">AI-generated explanation</p>
    {!explanation && !isLoading && !error && <button type="button" className="rounded-xl border border-coral-bright px-4 py-2 text-sm font-bold text-coral-bright hover:bg-coral-bright hover:text-white focus-visible:ring-4 focus-visible:ring-coral-bright/50" onClick={onExplain}>Explain this route</button>}
    {isLoading && <p role="status">Generating an explanation…</p>}
    {error && <div role="alert"><p className="text-sm">{error}</p><button type="button" className="mt-2 rounded-xl border border-coral-bright px-4 py-2 text-sm font-bold text-coral-bright focus-visible:ring-4 focus-visible:ring-coral-bright/50" onClick={onRetry}>Retry explanation</button></div>}
    {explanation && <p className="text-sm leading-6">{explanation}</p>}
  </div>;
}

export function LoadingState() {
  return <div className="rounded-4xl border border-border bg-white p-20 text-center text-slate max-sm:p-10" role="status" aria-live="polite" aria-busy="true"><span className="mr-2 inline-block size-5 animate-spin rounded-full border-[.3rem] border-border-green border-t-coral align-middle" aria-hidden="true" /> Finding your best route…</div>;
}

export function ErrorState({ message }: { message: string }) {
  return <div className="rounded-4xl border border-border bg-white p-12 text-center text-error max-sm:p-6" role="alert"><h2 className="font-display text-xl font-semibold">We couldn’t load this route.</h2><p className="mt-2 text-sm">{message}</p></div>;
}
