import type { AiExplanation, AiPreferences, ApiError, Itinerary, Location, RouteAlternatives, SearchRequest } from "./types";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers,
  });
  const payload = (await response.json()) as T | ApiError;
  if (!response.ok) {
    const error = payload as ApiError;
    throw new Error(error.error?.message ?? "The API request failed.");
  }
  return payload as T;
}

export async function getLocations(): Promise<Location[]> {
  const response = await request<{ locations: Location[] }>("/locations");
  return response.locations;
}

export async function searchRoutes(input: SearchRequest, signal?: AbortSignal): Promise<Itinerary> {
  return request<Itinerary>("/routes/search", {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
}

export async function searchRouteAlternatives(input: SearchRequest, signal?: AbortSignal): Promise<Itinerary[]> {
  const response = await request<RouteAlternatives>("/routes/alternatives", {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
  return response.alternatives;
}

export async function parsePreferences(prompt: string): Promise<AiPreferences> {
  return request<AiPreferences>("/preferences/parse", {
    method: "POST",
    body: JSON.stringify({ prompt }),
  });
}

export async function explainRoute(itinerary: Itinerary, signal?: AbortSignal): Promise<AiExplanation> {
  return request<AiExplanation>("/routes/explain", {
    method: "POST",
    body: JSON.stringify(itinerary),
    signal,
  });
}
