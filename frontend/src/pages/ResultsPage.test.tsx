import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DivIcon } from "leaflet";
import { explainRoute, searchRouteAlternatives, searchRoutes } from "../api";
import type { Itinerary } from "../types";
import { ResultsPage } from "./ResultsPage";

vi.mock("../api", () => ({
  searchRoutes: vi.fn(),
  searchRouteAlternatives: vi.fn(),
  explainRoute: vi.fn(),
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="route-map">{children}</div>,
  Polyline: ({ pathOptions }: { pathOptions: { color: string } }) => <div data-testid="route-line" data-color={pathOptions.color} />,
  CircleMarker: ({ children, center, pathOptions }: {
    children: React.ReactNode;
    center: [number, number];
    pathOptions: { className?: string };
  }) => (
    <div
      data-testid={pathOptions.className === "journey-playback-marker" ? "journey-playback-marker" : "route-stop-marker"}
      data-position={center.join(",")}
    >
      {children}
    </div>
  ),
  Marker: ({ position, icon }: { position: [number, number]; icon: DivIcon }) => (
    <div
      data-testid="journey-playback-plane"
      data-position={position.join(",")}
      data-icon-html={typeof icon.options.html === "string" ? icon.options.html : ""}
    />
  ),
  Tooltip: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  ZoomControl: ({ position }: { position: string }) => <div data-testid="map-zoom-control" data-position={position} />,
  useMap: () => ({ fitBounds: vi.fn(), setView: vi.fn(), invalidateSize: vi.fn(), removeLayer: vi.fn() }),
}));

vi.mock("@maplibre/maplibre-gl-leaflet", () => ({
  maplibreGL: () => ({
    addTo: vi.fn(),
    getMaplibreMap: () => ({
      getLayer: vi.fn(() => true),
      setPaintProperty: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      isStyleLoaded: vi.fn(() => false),
    }),
  }),
}));

const itinerary: Itinerary = {
  origin: "France",
  destination: "Germany",
  totalCost: 765,
  totalDuration: 2.92,
  transfers: 1,
  segments: [{
    origin: { country: "France", capital: "Paris", latitude: 48.8, longitude: 2.3 },
    destination: { country: "Germany", capital: "Berlin", latitude: 52.5, longitude: 13.4 },
    transport: "plane",
    cost: 765,
    duration: 2.92,
  }],
};

function renderResults(initialEntry = "/results?origin=France&destination=Germany&preference=fastest&maximumTransfers=3") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryClientProvider client={queryClient}>
        <ResultsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("ResultsPage", () => {
  let originalClipboard: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    vi.mocked(searchRoutes).mockResolvedValue(itinerary);
    vi.mocked(searchRouteAlternatives).mockResolvedValue([itinerary]);
    vi.mocked(explainRoute).mockResolvedValue({ explanation: "This route is calculated by the planner." });
  });

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, "clipboard", originalClipboard);
    } else {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("renders route details and the interactive map boundary", async () => {
    renderResults();

    expect(await screen.findByText("Recommended itinerary")).toBeVisible();
    expect(screen.getByTestId("route-map")).toBeVisible();
    expect(screen.getByTestId("route-line")).toHaveAttribute("data-color", "#000000");
    const optionsHeading = screen.getByRole("heading", { name: "Route options" });
    expect(optionsHeading.closest("section")).toHaveAttribute("aria-label", "Itinerary and route options");
    const routeMap = screen.getByRole("group", { name: "Route map" });
    expect(routeMap).toHaveClass("route-map-shell--sticky");
    expect(routeMap.closest(".route-results-layout")).not.toBeNull();
    expect(optionsHeading.closest("section")).toHaveClass("route-results-scroll");
    expect(screen.getByTestId("map-zoom-control")).toHaveAttribute("data-position", "bottomleft");
    expect(screen.getByText(/Stops in order: Paris, France to Berlin, Germany/)).toBeInTheDocument();
    expect(screen.getAllByText("₹64,260").length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("button", { name: "Explain this route" }));
    expect(await screen.findByText(/calculated by the planner/i)).toBeVisible();
  });

  it("plays and pauses the airplane along the itinerary", async () => {
    const firstSegment = itinerary.segments[0];
    const secondSegment = {
      origin: firstSegment.destination,
      destination: { country: "Italy", capital: "Rome", latitude: 41.9, longitude: 12.5 },
      transport: "train" as const,
      cost: 120,
      duration: 2,
    };
    vi.mocked(searchRoutes).mockResolvedValueOnce({
      ...itinerary,
      totalDuration: firstSegment.duration + secondSegment.duration,
      segments: [firstSegment, secondSegment],
    });
    renderResults();

    await screen.findByText("Recommended itinerary");
    const playbackPlane = screen.getByTestId("journey-playback-plane");
    const initialMarkerPosition = playbackPlane.getAttribute("data-position");
    const initialIcon = playbackPlane.getAttribute("data-icon-html");
    expect(playbackPlane.getAttribute("data-icon-html")).toContain("<svg");
    expect(playbackPlane.getAttribute("data-icon-html")).toContain("--journey-bearing:");
    expect(screen.queryByRole("slider", { name: "Journey timeline" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Journey playback" })).not.toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("button", { name: "Play journey" }));
      expect(screen.getByRole("button", { name: "Pause journey" })).toBeVisible();
      act(() => vi.advanceTimersByTime(12_000));
      expect(playbackPlane.getAttribute("data-position")).not.toBe(initialMarkerPosition);
      expect(playbackPlane.getAttribute("data-icon-html")).not.toBe(initialIcon);
      fireEvent.click(screen.getByRole("button", { name: "Pause journey" }));
      expect(screen.getByRole("button", { name: "Play journey" })).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("supports entering and exiting fullscreen map mode", async () => {
    const originalRequestFullscreen = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "requestFullscreen");
    const originalFullscreenElement = Object.getOwnPropertyDescriptor(document, "fullscreenElement");
    const originalExitFullscreen = Object.getOwnPropertyDescriptor(document, "exitFullscreen");
    let activeFullscreenElement: Element | null = null;
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => activeFullscreenElement,
    });
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn(() => {
        activeFullscreenElement = document.getElementById("route-map-title")?.parentElement ?? null;
        document.dispatchEvent(new Event("fullscreenchange"));
        return Promise.resolve();
      }),
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: vi.fn(() => {
        activeFullscreenElement = null;
        document.dispatchEvent(new Event("fullscreenchange"));
        return Promise.resolve();
      }),
    });

    try {
      const user = userEvent.setup();
      renderResults();
      await screen.findByText("Recommended itinerary");
      const showMap = screen.getByRole("button", { name: "Show map fullscreen" });
      await user.click(showMap);
      await waitFor(() => expect(showMap).toHaveAttribute("aria-pressed", "true"));

      const detailsPanel = screen.getByRole("complementary", { name: "Fullscreen route details" });
      expect(detailsPanel).toHaveTextContent("Paris → Berlin");
      expect(screen.getByRole("list", { name: "Journey legs" })).toHaveTextContent("plane · 2.92h · ₹64,260");
      vi.spyOn(detailsPanel, "getBoundingClientRect").mockReturnValue(new DOMRect(32, 112, 360, 300));
      vi.spyOn(screen.getByRole("group", { name: "Route map" }), "getBoundingClientRect")
        .mockReturnValue(new DOMRect(0, 0, 1000, 700));
      fireEvent.keyDown(screen.getByRole("button", { name: "Move route details panel" }), { key: "ArrowRight" });
      expect(detailsPanel).toHaveStyle({ transform: "translate(20px, 0px)" });

      const exitMap = screen.getByRole("button", { name: "Exit fullscreen map" });
      await user.click(exitMap);
      await waitFor(() => expect(exitMap).toHaveAttribute("aria-pressed", "false"));
    } finally {
      if (originalRequestFullscreen) {
        Object.defineProperty(HTMLElement.prototype, "requestFullscreen", originalRequestFullscreen);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
      }
      if (originalFullscreenElement) {
        Object.defineProperty(document, "fullscreenElement", originalFullscreenElement);
      } else {
        Reflect.deleteProperty(document, "fullscreenElement");
      }
      if (originalExitFullscreen) {
        Object.defineProperty(document, "exitFullscreen", originalExitFullscreen);
      } else {
        Reflect.deleteProperty(document, "exitFullscreen");
      }
    }
  });

  it("renders a clear no-route error", async () => {
    vi.mocked(searchRoutes).mockRejectedValueOnce(new Error("No route available"));
    renderResults();

    await waitFor(() => {
      expect(screen.getByText(/We couldn’t load this route/i)).toBeVisible();
    });
  });

  it("uses search details from the URL for direct links", async () => {
    renderResults("/results?origin=France&destination=Germany&preference=cheapest&transport=plane&transport=train&maximumTransfers=2");

    await screen.findByText("Recommended itinerary");
    expect(screen.getByText("Best value")).toBeVisible();
    expect(screen.getByText("Flight")).toBeVisible();
    expect(screen.getByText("Train")).toBeVisible();
    expect(screen.getByText("Max 2 transfers")).toBeVisible();
    expect(vi.mocked(searchRoutes).mock.calls[0][0]).toEqual({
      origin: "France",
      destination: "Germany",
      preference: "cheapest",
      transportTypes: ["plane", "train"],
      maximumTransfers: 2,
    });
  });

  it("copies a shareable URL and announces success", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderResults();

    await user.click(await screen.findByRole("button", { name: "Copy route link" }));

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(
      "/results?origin=France&destination=Germany&preference=fastest&maximumTransfers=3",
    ));
    expect(await screen.findByRole("status")).toHaveTextContent("Route link copied to clipboard.");
  });

  it("explains cost, duration, and transfer trade-offs for each route option", async () => {
    vi.mocked(searchRouteAlternatives).mockResolvedValueOnce([
      itinerary,
      {
        ...itinerary,
        totalCost: 700,
        totalDuration: 4.25,
        transfers: 2,
      },
    ]);
    renderResults();

    const comparisons = await screen.findAllByText(/Compared with your recommended route:/);
    expect(comparisons[1]).toHaveTextContent(
      "Saves ₹5,460 · 1.3h slower · 1 more transfer.",
    );
    expect(screen.getByRole("heading", { name: "Trade-off 1" })).toBeVisible();
  });

  it("shows a clear empty state for incomplete route URLs", () => {
    renderResults("/results?origin=France");

    expect(screen.getByRole("heading", { name: "This route link is incomplete." })).toBeVisible();
    expect(screen.getByRole("link", { name: "Back to search" })).toHaveAttribute("href", "/planner");
    expect(searchRoutes).not.toHaveBeenCalled();
  });
});
