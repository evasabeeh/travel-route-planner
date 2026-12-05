import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { getLocations, parsePreferences } from "../api";
import { getRouteSearchDefaults, routeSearchHref } from "../routeSearchParams";
import type { SearchRequest, TransportType } from "../types";
import { CountryCombobox, PreferenceSelector, TransportFilter } from "./RouteSearchFields";

const schema = z.object({
  origin: z.string().min(1, "Choose an origin"),
  destination: z.string().min(1, "Choose a destination"),
  preference: z.enum(["fastest", "cheapest"]),
  transportTypes: z.array(z.enum(["plane", "train", "bus", "other"])),
  maximumTransfers: z.coerce.number().int().min(0).max(10),
});

type FormValues = z.output<typeof schema>;
type FormInput = z.input<typeof schema>;
const transportOptions: { value: TransportType; label: string }[] = [
  { value: "plane", label: "Flights" },
  { value: "train", label: "Trains" },
  { value: "bus", label: "Buses" },
];

export function RouteSearch() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: locations = [], isLoading, isError } = useQuery({ queryKey: ["locations"], queryFn: getLocations });
  const { register, control, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: getRouteSearchDefaults(searchParams),
  });
  const [prompt, setPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  useEffect(() => {
    reset(getRouteSearchDefaults(searchParams));
  }, [reset, searchParams]);

  const applyAiPreferences = async () => {
    if (!prompt.trim()) {
      setAiMessage("Describe the journey you want first.");
      return;
    }
    setAiLoading(true);
    setAiMessage("");
    try {
      const preferences = await parsePreferences(prompt);
      setValue("origin", preferences.origin);
      setValue("destination", preferences.destination);
      setValue("preference", preferences.preference);
      setValue("transportTypes", preferences.transportTypes.filter((type) => type !== "other"));
      setValue("maximumTransfers", preferences.maximumTransfers ?? 10);
      setAiMessage("Preferences extracted. Review them below, then search.");
    } catch (error) {
      setAiMessage(error instanceof Error ? error.message : "AI could not understand that request.");
    } finally {
      setAiLoading(false);
    }
  };

  const onSubmit = (values: FormValues) => {
    const request: SearchRequest = {
      ...values,
      maximumTransfers: values.maximumTransfers,
    };
    navigate(routeSearchHref("/results", request));
  };

  return (
    <form className="planner-search-card rounded-[2.8rem] border border-white bg-white p-10 shadow-[0_2.2rem_6rem_var(--color-shadow-dark)] max-sm:rounded-3xl max-sm:p-5" onSubmit={handleSubmit(onSubmit)}>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div><p className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-coral">Route planner</p><h2 className="font-display text-[2.4rem] font-semibold tracking-[-.04em]">Where will you go?</h2><p className="mt-2 text-sm text-muted-light">Start with the places, then tune the journey.</p></div>
        <span className="rounded-full border border-green/10 bg-green-soft px-3 py-1.5 text-xs font-bold text-green">STEP 01</span>
      </div>
      {isError && <p className="rounded-2xl bg-warning-bg p-3 text-sm text-warning-text" role="alert">Connect the routing API to load locations. Set <code>VITE_API_BASE_URL</code> to its address.</p>}
      <div className="ai-assistant-card mb-8 rounded-3xl p-6 text-white max-sm:p-4">
        <label htmlFor="trip-prompt" className="flex flex-col gap-2">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.09em] text-blue-soft"><span aria-hidden="true">✦</span> Trip assistant <span className="rounded-full border border-blue-dim/40 px-2 py-0.5 text-[.9rem] tracking-normal text-blue-muted">OPTIONAL</span></span>
        <textarea id="trip-prompt" className="min-h-20 resize-y rounded-2xl border border-blue-dim/30 bg-night/80 p-4 text-sm text-white outline-none placeholder:text-blue-dim focus:border-coral-bright focus-visible:ring-4 focus-visible:ring-coral-bright/50" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="e.g. Cheapest route from France to Germany, no buses" />
        </label>
        <div className="mt-3 flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-stretch">
          <small className="text-blue-muted">Suggestions are optional. You can edit all fields before searching.</small>
          <button type="button" className="rounded-full border border-coral-bright/70 px-5 py-2.5 text-sm font-bold text-coral-bright transition hover:bg-coral-bright hover:text-white disabled:cursor-wait disabled:opacity-50" onClick={applyAiPreferences} disabled={aiLoading}>
            {aiLoading ? "Understanding…" : "Use AI"}
          </button>
        </div>
        {aiMessage && <p className="mt-3 text-sm text-blue-soft" aria-live="polite">{aiMessage}</p>}
      </div>
      <div className="my-7 grid grid-cols-[1fr_3rem_1fr] items-end gap-3 max-sm:grid-cols-1">
        <Controller control={control} name="origin" render={({ field }) => (
        <CountryCombobox label="From" locations={locations} value={field.value} onChange={field.onChange} loading={isLoading} error={errors.origin?.message} />
        )} />
        <div className="mb-3 grid size-10 place-items-center self-end justify-self-center rounded-full border border-border-soft bg-white text-coral shadow-sm max-sm:hidden" aria-hidden="true">
          <svg className="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 12h16m-4-4 4 4-4 4M8 8l-4 4 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <Controller control={control} name="destination" render={({ field }) => (
          <CountryCombobox label="To" locations={locations} value={field.value} onChange={field.onChange} loading={isLoading} error={errors.destination?.message} />
        )} />
      </div>
      <div className="mb-8 flex items-end justify-between gap-6 border-t border-border-faint pt-7 max-sm:flex-col max-sm:items-stretch max-sm:gap-6">
        <PreferenceSelector register={register} />
        <label htmlFor="maximum-transfers" className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-[.09em] text-muted-light">Max transfers</span>
          <input id="maximum-transfers" className="mt-2 w-24 rounded-2xl border border-border-soft bg-white-soft p-3.5 shadow-inner outline-none transition focus:border-coral focus-visible:ring-4 focus-visible:ring-coral/40" type="number" min="0" max="10" aria-invalid={Boolean(errors.maximumTransfers)} aria-describedby={errors.maximumTransfers ? "maximum-transfers-error" : undefined} {...register("maximumTransfers")} />
          {errors.maximumTransfers && <small id="maximum-transfers-error" className="text-error-dark">{errors.maximumTransfers.message}</small>}
        </label>
      </div>
      <TransportFilter register={register} options={transportOptions} />
      <button className="search-submit mt-7 flex w-full items-center justify-center gap-4 rounded-2xl border-0 bg-navy px-5 py-4 font-bold text-sm text-white shadow-[0_1rem_2.5rem_var(--color-shadow-dark)] transition hover:-translate-y-0.5 hover:bg-coral focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40" type="submit">Search routes <span className="text-lg" aria-hidden="true">→</span></button>
    </form>
  );
}
