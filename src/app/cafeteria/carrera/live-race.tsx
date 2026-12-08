"use client";

import Link from "next/link";
import { BackIcon, LockIcon, UnlockIcon } from "@/components/icons";
import { BottomBar, Frame } from "@/components/screen";
import { StepList } from "@/components/step-list";
import { formatMoney } from "@/lib/money";
import {
  type Drop,
  type Race,
  type Standing,
  eventHash,
  firstName,
  formatClock,
  standingsOf,
  useLatestDrop,
  useRace,
} from "@/lib/race";
import { type Session, useSession } from "@/lib/session";
import { type Releasing, useReleasePrize } from "./use-release-prize";

const NOTES = {
  held: "Ni tuyo ni del corredor hasta que cierres la carrera.",
  releasing: "No cierres esta pantalla. Te mostramos cada paso.",
};

export function LiveRace() {
  const session = useSession("cafe");
  const drop = useLatestDrop(session && { cafeId: session.profile.id });
  const race = useRace(drop?.id);

  if (!session || drop === undefined) return <Frame />;
  if (!drop) {
    return (
      <Frame>
        <Header />
        <p className="text-asfalto">Todavía no tienes un drop publicado.</p>
        <BottomBar>
          <Link
            href="/cafeteria"
            className="disp flex h-14 items-center justify-center rounded-full bg-volt text-[17px] text-carbon"
          >
            Crear un drop
          </Link>
        </BottomBar>
      </Frame>
    );
  }
  if (!race) return <Frame />;

  return <RaceBoard session={session} drop={drop} race={race} />;
}

function RaceBoard({
  session,
  drop,
  race,
}: {
  session: Session;
  drop: Drop;
  race: Race;
}) {
  const { releasing, release } = useReleasePrize();
  const standings = standingsOf(race);
  const winner = standings.find(({ arrival }) => arrival)?.runner;
  const released = drop.status === "paid";
  const closing = releasing !== null || drop.status === "closed";
  const showSteps = released || closing;
  const stalled = closing && !released && !releasing?.busy;
  const prize = formatMoney(drop.prize);
  const start = () => release(session.wallet, drop);

  return (
    <Frame>
      <Header />

      <div className="flex flex-col gap-3">
        <span
          className={`flex items-center gap-2 text-[13px] ${
            showSteps ? "text-volt" : "text-asfalto"
          }`}
        >
          {released ? <UnlockIcon /> : <LockIcon />}
          {escrowTitle(released, closing)}
        </span>
        <span className="mono text-5xl leading-none font-bold">{prize}</span>
        <span className="max-w-[300px] text-sm leading-normal text-asfalto">
          {escrowNote(released, closing, winner?.name)}
        </span>
      </div>

      {showSteps ? (
        <ReleaseSteps
          race={race}
          prize={prize}
          winnerName={winner ? firstName(winner.name) : ""}
          stepsDone={stepsDone(released, drop, releasing)}
          failed={stalled}
        />
      ) : (
        <RaceMap standings={standings} />
      )}

      <RunnerList standings={standings} released={released} prize={prize} />

      <BottomBar>
        <Actions
          released={released}
          closing={closing}
          stalled={stalled}
          error={releasing?.error ?? null}
          winnerName={winner?.name}
          onRelease={start}
        />
      </BottomBar>
    </Frame>
  );
}

const escrowTitle = (released: boolean, closing: boolean) => {
  if (released) return "Premio liberado";
  if (closing) return "Liberando premio";
  return "Premio retenido";
};

const escrowNote = (released: boolean, closing: boolean, winner?: string) => {
  if (released) return `Enviado a ${winner}. Su certificado ya está emitido.`;
  if (closing) return NOTES.releasing;
  return NOTES.held;
};

const stepsDone = (released: boolean, drop: Drop, releasing: Releasing | null) => {
  if (released) return 3;
  if (drop.status === "closed" || releasing?.closed) return 1;
  return 0;
};

function Header() {
  return (
    <div className="flex h-11 items-center gap-2">
      <Link
        href="/cafeteria"
        aria-label="Volver al drop"
        className="-ml-3 flex size-11 items-center justify-center text-asfalto"
      >
        <BackIcon />
      </Link>
      <h1 className="disp text-[22px]">Carrera en vivo</h1>
    </div>
  );
}

function ReleaseSteps({
  race,
  prize,
  winnerName,
  stepsDone,
  failed,
}: {
  race: Race;
  prize: string;
  winnerName: string;
  stepsDone: number;
  failed: boolean;
}) {
  const steps = [
    {
      doing: "Cerrando la carrera",
      done: "Carrera cerrada",
      hash: eventHash(race, "close"),
    },
    {
      doing: `Liberando ${prize} a ${winnerName}`,
      done: `${prize} enviados a ${winnerName}`,
      hash: eventHash(race, "payout"),
    },
    {
      doing: "Emitiendo su certificado",
      done: "Certificado emitido",
      hash: eventHash(race, "certificate"),
    },
  ];
  return <StepList steps={steps} stepsDone={stepsDone} failed={failed} />;
}

function Actions({
  released,
  closing,
  stalled,
  error,
  winnerName,
  onRelease,
}: {
  released: boolean;
  closing: boolean;
  stalled: boolean;
  error: string | null;
  winnerName?: string;
  onRelease: () => void;
}) {
  if (released) {
    return (
      <Link
        href="/cafeteria"
        className="disp flex h-14 items-center justify-center rounded-full bg-grafito text-base"
      >
        Crear otro drop
      </Link>
    );
  }
  if (stalled) {
    return (
      <ActionWithNote
        label="Reintentar"
        note={error ?? "La carrera ya está cerrada. Falta enviar el premio."}
        onClick={onRelease}
      />
    );
  }
  if (closing) {
    return <ActionWithNote label="Procesando…" note="Puede tardar unos segundos." />;
  }
  if (!winnerName) {
    return (
      <ActionWithNote
        label="Finalizar y liberar fondos"
        note="Se activa cuando alguien pase por el drop."
      />
    );
  }
  return (
    <ActionWithNote
      label="Finalizar y liberar fondos"
      note={`El premio va a ${winnerName}, que pasó primero.`}
      onClick={onRelease}
    />
  );
}

function ActionWithNote({
  label,
  note,
  onClick,
}: {
  label: string;
  note: string;
  onClick?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <button
        disabled={!onClick}
        onClick={onClick}
        className="disp h-14 rounded-full bg-volt text-base text-carbon disabled:bg-grafito disabled:text-terciario"
      >
        {label}
      </button>
      <span className="text-center text-[13px] text-asfalto" aria-live="polite">
        {note}
      </span>
    </div>
  );
}

function RunnerList({
  standings,
  released,
  prize,
}: {
  standings: Standing[];
  released: boolean;
  prize: string;
}) {
  return (
    <div className="flex flex-col">
      <span className="pb-2 text-[13px] text-asfalto">Corredores</span>
      {standings.length === 0 && (
        <span className="py-3 text-[15px] text-terciario">
          Aún no hay corredores en la ruta.
        </span>
      )}
      {standings.map((standing, position) => (
        <RunnerRow
          key={standing.runner.id}
          standing={standing}
          status={runnerStatus(standing, position, released, prize)}
          leads={position === 0 && Boolean(standing.arrival)}
        />
      ))}
    </div>
  );
}

const runnerStatus = (
  { arrival }: Standing,
  position: number,
  released: boolean,
  prize: string,
) => {
  if (!arrival) return "En ruta";
  if (position > 0) return `Llegó ${position + 1}.º`;
  if (released) return `Ganó · cobró ${prize}`;
  return "✓ Pasó primero por el drop";
};

function RunnerRow({
  standing: { runner, tag, arrival },
  status,
  leads,
}: {
  standing: Standing;
  status: string;
  leads: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#1E1F22] py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <span
          className={`mono flex size-9 items-center justify-center rounded-full bg-grafito text-xs font-bold ${
            leads ? "" : "text-asfalto"
          }`}
        >
          {tag}
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold">{runner.name}</span>
          <span className={`text-[13px] ${leads ? "text-volt" : "text-asfalto"}`}>
            {status}
          </span>
        </div>
      </div>
      <span className="mono text-sm font-bold text-asfalto">
        {arrival ? formatClock(arrival.arrived_at) : "—"}
      </span>
    </div>
  );
}

const DROP_SPOT = { x: 160, y: 75 };

const spotOf = ({ arrival }: Standing, position: number) => {
  if (!arrival) return { x: Math.max(52, 130 - position * 30), y: 110 };
  if (position === 0) return DROP_SPOT;
  return { x: 160, y: 98 };
};

function RaceMap({ standings }: { standings: Standing[] }) {
  return (
    <svg
      viewBox="0 0 342 150"
      role="img"
      aria-label="Mapa: posición de los corredores y el punto del drop"
      className="block w-full flex-none rounded-[20px] bg-mapa"
    >
      <g stroke="#1E1F22" strokeWidth="10" strokeLinecap="round">
        <path d="M-10 110h360M-10 40h360M40 -10v170M160 -10v170M280 -10v170" />
      </g>
      <path
        d="M40 140 L40 110 L160 110 L160 40 L322 40"
        fill="none"
        stroke="#F4F4EF"
        strokeOpacity="0.4"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 9"
      />
      <circle cx={DROP_SPOT.x} cy={DROP_SPOT.y} r="18" fill="#C6FF00" fillOpacity="0.2" />
      <circle
        cx={DROP_SPOT.x}
        cy={DROP_SPOT.y}
        r="8"
        fill="#C6FF00"
        stroke="#0B0B0C"
        strokeWidth="3"
      />
      <text
        x="176"
        y="79"
        fill="#C6FF00"
        fontFamily="var(--font-jetbrains-mono), monospace"
        fontSize="10"
        fontWeight="700"
      >
        DROP
      </text>
      {standings.map((standing, position) => {
        const { x, y } = spotOf(standing, position);
        const color = position === 0 ? "#F4F4EF" : "#A1A3A8";
        return (
          <g key={standing.runner.id}>
            <circle cx={x} cy={y} r="7" fill={color} stroke="#0B0B0C" strokeWidth="2.5" />
            <text
              x={x - 28}
              y={position === 0 ? y - 12 : y + 20}
              fill={color}
              fontFamily="var(--font-jetbrains-mono), monospace"
              fontSize="10"
              fontWeight="700"
            >
              {standing.tag}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
