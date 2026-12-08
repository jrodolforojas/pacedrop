"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase/browser";
import type { Tables } from "./supabase/database.types";

export type Drop = Tables<"drops">;
export type Profile = Tables<"profiles">;
export type Arrival = Tables<"arrivals">;
export type RaceEvent = Tables<"events">;

export type Race = {
  dropId: string;
  runners: Profile[];
  arrivals: Arrival[];
  events: RaceEvent[];
};

export type Standing = { runner: Profile; tag: string; arrival?: Arrival };

type DropFilter = { cafeId?: string };

const POLL_MS = 5000;

export function useProfile(id: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    supabase
      .from("profiles")
      .select()
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => active && setProfile(data));
    return () => {
      active = false;
    };
  }, [id]);

  return profile?.id === id ? profile : null;
}

export function useLatestDrop(filter: DropFilter | null) {
  const [drop, setDrop] = useState<Drop | null | undefined>();
  const waiting = filter === null;
  const cafeId = filter?.cafeId;

  useEffect(() => {
    if (waiting) return;
    let active = true;
    const load = () => {
      const drops = supabase.from("drops").select();
      const scoped = cafeId ? drops.eq("cafe_id", cafeId) : drops;
      scoped
        .order("published_at", { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(({ data }) => active && setDrop(data));
    };
    load();
    const poll = setInterval(load, POLL_MS);
    const channel = supabase
      .channel(`drops-${cafeId ?? "all"}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "drops" },
        load,
      )
      .subscribe();
    return () => {
      active = false;
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [waiting, cafeId]);

  return drop;
}

export function useRace(dropId: string | undefined) {
  const [race, setRace] = useState<Race | null>(null);

  useEffect(() => {
    if (!dropId) return;
    let active = true;
    const load = async () => {
      const [arrivals, events] = await Promise.all([
        supabase.from("arrivals").select().eq("drop_id", dropId).order("arrived_at"),
        supabase.from("events").select().eq("drop_id", dropId).order("id"),
      ]);
      const arrivedIds = (arrivals.data ?? []).map((arrival) => arrival.runner_id);
      const runners = await supabase
        .from("profiles")
        .select()
        .or(["role.eq.runner", `id.in.(${arrivedIds.join(",")})`].join(","))
        .order("created_at");
      if (!active) return;
      setRace({
        dropId,
        runners: runners.data ?? [],
        arrivals: arrivals.data ?? [],
        events: events.data ?? [],
      });
    };
    load();
    const poll = setInterval(load, POLL_MS);
    const changes = { event: "*", schema: "public" } as const;
    const channel = supabase
      .channel(`race-${dropId}`)
      .on("postgres_changes", { ...changes, table: "arrivals" }, load)
      .on("postgres_changes", { ...changes, table: "events" }, load)
      .subscribe();
    return () => {
      active = false;
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [dropId]);

  return race?.dropId === dropId ? race : null;
}

export function standingsOf(race: Race): Standing[] {
  const tagOf = (runner: Profile) => `C${race.runners.indexOf(runner) + 1}`;
  const arrived = race.arrivals.flatMap((arrival) => {
    const runner = race.runners.find(({ id }) => id === arrival.runner_id);
    return runner ? [{ runner, tag: tagOf(runner), arrival }] : [];
  });
  const onRoute = race.runners
    .filter(({ id }) => !race.arrivals.some((a) => a.runner_id === id))
    .map((runner) => ({ runner, tag: tagOf(runner) }));
  return [...arrived, ...onRoute];
}

export const eventHash = (race: Race, kind: string) =>
  race.events.find((event) => event.kind === kind)?.tx_hash ?? undefined;

export const formatClock = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-CR", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

export const firstName = (name: string) => name.split(" ")[0];

export function formatGap(fromIso: string, toIso: string) {
  const seconds = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 1000);
  if (seconds < 60) return `${seconds} segundos`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}
