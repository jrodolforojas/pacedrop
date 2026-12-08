"use client";

import { useEffect, useState } from "react";
import { explorerUrl } from "@/lib/escrow";
import { formatMoney } from "@/lib/money";
import {
  type Drop,
  type RaceEvent,
  firstName,
  formatClock,
  useLatestDrop,
  useProfile,
  useRace,
} from "@/lib/race";
import { supabase } from "@/lib/supabase/browser";

const COLUMNS = "grid grid-cols-[120px_150px_1fr_190px] gap-6";
const RECENT_ACCOUNTS = 3;

const TAGS: Record<string, { label: string; highlight?: boolean }> = {
  account: { label: "CUENTA" },
  drop: { label: "DROP" },
  escrow: { label: "ESCROW", highlight: true },
  arrival: { label: "CARRERA" },
  close: { label: "CARRERA" },
  payout: { label: "ESCROW", highlight: true },
  certificate: { label: "CERTIFICADO", highlight: true },
};

export function Board() {
  const drop = useLatestDrop({});
  const race = useRace(drop?.id);
  const cafe = useProfile(drop?.cafe_id);
  const winner = useProfile(drop?.winner_id ?? undefined);
  const accounts = useRecentAccounts();
  const events = [...accounts, ...(race?.events ?? [])].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  const finished = drop?.status === "paid";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1280px] flex-col gap-8 px-14 py-10">
      <div className="flex h-14 items-center justify-between">
        <div className="flex items-baseline gap-6">
          <span className="disp pr-0.5 text-[28px]">
            Pace<span className="text-volt">Drop</span>
          </span>
          <span className="text-[17px] text-asfalto">
            {cafe ? `Drop de ${cafe.name} · ` : ""}lo que pasa por debajo
          </span>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-[13px] text-asfalto">
            {escrowLabel(drop, winner?.name)}
          </span>
          <span
            className={`mono text-[28px] leading-none font-bold ${
              drop ? "text-volt" : "text-terciario"
            }`}
          >
            {formatMoney(drop?.prize ?? 0)}
          </span>
        </div>
      </div>

      <div className={`${COLUMNS} border-b border-borde pb-3 text-[13px] text-terciario`}>
        <span>Hora</span>
        <span>Tipo</span>
        <span>Evento</span>
        <span className="text-right">Prueba en Stellar</span>
      </div>

      <div role="log" aria-live="polite" className="-mt-5 flex flex-col">
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
        {!finished && (
          <div className="flex min-h-[50px] items-center gap-3 pl-36">
            <span className="mono animate-[pd-blink_1s_steps(1)_infinite] text-[15px] text-volt">
              ▍
            </span>
            <span className="text-[15px] text-terciario">
              Esperando el siguiente evento…
            </span>
          </div>
        )}
      </div>
    </main>
  );
}

const escrowLabel = (drop: Drop | null | undefined, winnerName?: string) => {
  if (!drop) return "Sin fondos aún";
  if (drop.status !== "paid") return "Retenido en escrow";
  return `Liberado a ${winnerName ? firstName(winnerName) : "quien ganó"}`;
};

function EventRow({ event }: { event: RaceEvent }) {
  const tag = TAGS[event.kind] ?? { label: event.kind.toUpperCase() };
  const [title, ...detail] = event.message.split(" · ");

  return (
    <div className={`${COLUMNS} min-h-[50px] items-center border-b border-[#161618]`}>
      <span className="mono text-[15px] text-terciario">
        {formatClock(event.created_at)}
      </span>
      <span
        className={`mono text-xs font-bold tracking-[0.06em] ${
          tag.highlight ? "text-volt" : "text-asfalto"
        }`}
      >
        {tag.label}
      </span>
      <span className="flex min-w-0 items-baseline gap-3">
        <span className="text-lg font-semibold whitespace-nowrap">{title}</span>
        <span className="truncate text-sm text-asfalto">{detail.join(" · ")}</span>
      </span>
      {event.tx_hash ? (
        <a
          href={explorerUrl(event.tx_hash)}
          target="_blank"
          rel="noreferrer"
          className="mono text-right text-sm text-asfalto"
        >
          {event.tx_hash.slice(0, 4)}…{event.tx_hash.slice(-4)} ↗
        </a>
      ) : (
        <span className="mono text-right text-sm text-terciario">—</span>
      )}
    </div>
  );
}

function useRecentAccounts() {
  const [accounts, setAccounts] = useState<RaceEvent[]>([]);

  useEffect(() => {
    let active = true;
    supabase
      .from("events")
      .select()
      .eq("kind", "account")
      .order("id", { ascending: false })
      .limit(RECENT_ACCOUNTS)
      .then(({ data }) => active && setAccounts(data ?? []));
    return () => {
      active = false;
    };
  }, []);

  return accounts;
}
