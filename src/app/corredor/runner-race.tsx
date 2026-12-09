"use client";

import { useState } from "react";
import Link from "next/link";
import { AccountActions } from "@/components/app-header";
import { LockIcon } from "@/components/icons";
import { StepList } from "@/components/step-list";
import { formatMoney } from "@/lib/money";
import {
  type Drop,
  type Race,
  firstName,
  formatClock,
  standingsOf,
  useLatestDrop,
  useProfile,
  useRace,
} from "@/lib/race";
import { routePoint } from "@/lib/route-points";
import { type Session, useSession } from "@/lib/session";

const DROP_SPOT = { x: 170, y: 220 };
const BEHIND_DROP = { x: 170, y: 266 };
const MY_START = { x: 110, y: 300 };
const RIVAL_START = { x: 70, y: 300 };

type Outcome = "running" | "first" | "late" | "missed";

export function RunnerRace() {
  const session = useSession("runner");
  const drop = useLatestDrop(session && {});
  const race = useRace(drop?.id);

  if (!session || drop === undefined) return <Shell />;
  if (!drop) {
    return (
      <Shell>
        <Sheet>
          <Message
            tag="SIN DROPS"
            title={["Aún no", "hay drop"]}
            body="Todavía no hay un drop activo en tu ruta. Cuando una cafetería publique uno, aparece aquí."
          />
          <button onClick={session.switchRole} className="h-11 text-asfalto">
            Entrar como cafetería
          </button>
          <button onClick={session.signOut} className="h-11 text-asfalto">
            Salir
          </button>
        </Sheet>
      </Shell>
    );
  }
  if (!race) return <Shell />;

  return <RaceView session={session} drop={drop} race={race} />;
}

function RaceView({
  session,
  drop,
  race,
}: {
  session: Session;
  drop: Drop;
  race: Race;
}) {
  const cafe = useProfile(drop.cafe_id);
  const { arriving, arrive } = useArrive(drop.id, session.wallet.address);
  const standings = standingsOf(race);
  const me = standings.find(({ runner }) => runner.id === session.profile.id);
  const leader = standings.find(({ arrival }) => arrival);
  const outcome = outcomeOf(drop, me?.arrival !== undefined, leader?.runner.id === me?.runner.id);
  const rivals = standings.filter(({ runner }) => runner.id !== me?.runner.id);
  const prize = formatMoney(drop.prize);
  const resultsReady = drop.status !== "published";

  return (
    <Shell
      map={
        <RunnerMap
          outcome={outcome}
          hasRival={rivals.length > 0}
          label={`DROP · ${prize}`}
        />
      }
      chip={`${me?.tag ?? "TÚ"} · ${firstName(session.profile.name).toUpperCase()}`}
      live={!resultsReady}
      session={session}
    >
      <Sheet>
        {outcome === "running" && (
          <>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <span className="text-[13px] text-asfalto">
                  Drop de {cafe?.name ?? "la cafetería"}
                </span>
                <span className="mono text-5xl leading-none font-bold">{prize}</span>
                <span className="flex items-center gap-2 text-sm text-asfalto">
                  <span className="text-volt">
                    <LockIcon />
                  </span>
                  Retenido hasta que cierre la carrera
                </span>
              </div>
              <div className="grid grid-cols-2 border-t border-[#1E1F22] pt-4">
                <Stat label="Al drop" value={routePoint(drop.route_point).distance} />
                <Stat
                  label="Rivales en ruta"
                  value={String(rivals.filter(({ arrival }) => !arrival).length)}
                />
              </div>
            </div>
            {arriving ? (
              <div className="flex flex-col gap-2">
                <StepList
                  steps={ARRIVAL_STEPS}
                  stepsDone={arriving.stepsDone}
                  failed={arriving.error !== null}
                />
                {arriving.error && (
                  <button onClick={arrive} className="h-11 text-asfalto">
                    {arriving.error} Reintentar
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  onClick={arrive}
                  className="disp h-14 rounded-full bg-volt text-[17px] text-carbon"
                >
                  Simular que llegué
                </button>
                <span className="mono text-center text-[11px] tracking-[0.06em] text-terciario">
                  DEMO · SIN GPS
                </span>
              </div>
            )}
          </>
        )}

        {outcome === "first" && (
          <>
            <Message
              volt
              tag={`✓ PASASTE PRIMERO · ${formatClock(me!.arrival!.arrived_at)}`}
              title={["El drop", "es tuyo"]}
              body={
                resultsReady
                  ? `La cafetería ya cerró la carrera. Los ${prize} van a tu cuenta con tu certificado.`
                  : `Cuando la cafetería cierre la carrera, los ${prize} llegan a tu cuenta con tu certificado.`
              }
            />
            <ResultsLink ready={resultsReady} />
          </>
        )}

        {outcome === "late" && (
          <>
            <Message
              tag={`${firstName(leader!.runner.name).toUpperCase()} PASÓ PRIMERO`}
              title={["Esta vez", "no fue"]}
              body="El premio se libera al cerrar la carrera. Sigue corriendo: viene otro drop."
            />
            <ResultsLink ready={resultsReady} />
          </>
        )}

        {outcome === "missed" && (
          <>
            <Message
              tag="CARRERA CERRADA"
              title={["Ya se", "cerró"]}
              body="Este drop ya terminó. Mira cómo quedó mientras llega el próximo."
            />
            <ResultsLink ready />
          </>
        )}
      </Sheet>
    </Shell>
  );
}

const outcomeOf = (drop: Drop, arrived: boolean, leading: boolean): Outcome => {
  if (arrived && leading) return "first";
  if (arrived) return "late";
  if (drop.status !== "published") return "missed";
  return "running";
};

const ARRIVAL_STEPS = [
  { doing: "Verificando tu paso por el drop", done: "Paso verificado" },
  { doing: "Registrando tu llegada", done: "Llegada registrada" },
];

type Arriving = { stepsDone: number; error: string | null };

function useArrive(dropId: string, runnerAddress: string) {
  const [arriving, setArriving] = useState<Arriving | null>(null);

  const arrive = async () => {
    setArriving({ stepsDone: 0, error: null });
    const response = await fetch("/api/arrivals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dropId, runnerAddress }),
    }).catch(() => null);
    if (!response?.ok) {
      setArriving({ stepsDone: 0, error: "No se pudo registrar tu llegada." });
      return;
    }
    setArriving({ stepsDone: 1, error: null });
  };

  return { arriving, arrive };
}

function Shell({
  children,
  map,
  chip,
  live = false,
  session,
}: {
  children?: React.ReactNode;
  map?: React.ReactNode;
  chip?: string;
  live?: boolean;
  session?: Session;
}) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[390px] overflow-hidden bg-mapa">
      {map}
      <div className="absolute inset-x-6 top-6 flex items-center justify-between">
        {chip && <Chip className="text-asfalto">{chip}</Chip>}
        <div className="ml-auto flex items-center gap-2">
          {live && <Chip className="text-volt">● EN VIVO</Chip>}
          {session && (
            <AccountActions session={session} className="rounded-full bg-carbon" />
          )}
        </div>
      </div>
      {children}
    </main>
  );
}

function Chip({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  return (
    <span
      className={`mono rounded-full bg-carbon px-3 py-2 text-xs font-bold ${className}`}
    >
      {children}
    </span>
  );
}

function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[400px] flex-col justify-between rounded-t-[28px] bg-carbon px-6 py-8">
      {children}
    </div>
  );
}

function Message({
  tag,
  title,
  body,
  volt = false,
}: {
  tag: string;
  title: [string, string];
  body: string;
  volt?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <span
        className={`mono text-xs font-bold tracking-[0.06em] ${
          volt ? "text-volt" : "text-asfalto"
        }`}
      >
        {tag}
      </span>
      <h1 className="disp text-[40px] leading-[0.95]">
        {title[0]}
        <br />
        {title[1]}
      </h1>
      <p className="leading-normal text-asfalto">{body}</p>
    </div>
  );
}

function ResultsLink({ ready }: { ready: boolean }) {
  return (
    <Link
      href="/corredor/resultado"
      className={`disp flex h-14 items-center justify-center rounded-full text-[17px] ${
        ready ? "bg-volt text-carbon" : "bg-grafito"
      }`}
    >
      Ver resultados
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] text-asfalto">{label}</span>
      <span className="mono text-xl font-bold">{value}</span>
    </div>
  );
}

const MY_SPOT: Record<Outcome, { x: number; y: number }> = {
  running: MY_START,
  missed: MY_START,
  first: DROP_SPOT,
  late: BEHIND_DROP,
};

const RIVAL_SPOT: Record<Outcome, { x: number; y: number }> = {
  running: RIVAL_START,
  missed: DROP_SPOT,
  first: BEHIND_DROP,
  late: DROP_SPOT,
};

function RunnerMap({
  outcome,
  hasRival,
  label,
}: {
  outcome: Outcome;
  hasRival: boolean;
  label: string;
}) {
  const me = MY_SPOT[outcome];
  const rival = RIVAL_SPOT[outcome];

  return (
    <svg
      viewBox="0 0 390 460"
      role="img"
      aria-label="Mapa: tu posición, tu rival y el punto del drop"
      className="absolute top-0 left-0 w-full"
    >
      <g stroke="#1E1F22" strokeWidth="14" strokeLinecap="round">
        <path d="M-10 300h410M-10 140h410M40 -10v480M170 -10v480M300 -10v480" />
      </g>
      <path
        d="M40 470 L40 300 L170 300 L170 140 L400 140"
        fill="none"
        stroke="#F4F4EF"
        strokeOpacity="0.4"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 10"
      />
      <circle cx={DROP_SPOT.x} cy={DROP_SPOT.y} r="26" fill="#C6FF00" fillOpacity="0.18" />
      <circle
        cx={DROP_SPOT.x}
        cy={DROP_SPOT.y}
        r="10"
        fill="#C6FF00"
        stroke="#0B0B0C"
        strokeWidth="3"
      />
      <text
        x="190"
        y="225"
        fill="#C6FF00"
        fontFamily="var(--font-jetbrains-mono), monospace"
        fontSize="12"
        fontWeight="700"
      >
        {label}
      </text>
      {hasRival && (
        <circle
          cx={rival.x}
          cy={rival.y}
          r="7"
          fill="#5A5C61"
          stroke="#0B0B0C"
          strokeWidth="2.5"
        />
      )}
      <circle cx={me.x} cy={me.y} r="16" fill="#F4F4EF" fillOpacity="0.2" />
      <circle cx={me.x} cy={me.y} r="8" fill="#F4F4EF" stroke="#0B0B0C" strokeWidth="3" />
    </svg>
  );
}
