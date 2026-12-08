"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { LockIcon } from "@/components/icons";
import { StepList } from "@/components/step-list";
import { formatMoney, retainedFor } from "@/lib/money";
import { ROUTE_POINTS, type RoutePoint, routePoint } from "@/lib/route-points";
import { type Session, useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase/browser";
import { type Drop, type Publishing, usePublishDrop } from "./use-publish-drop";

const MIN_PRIZE = 1;
const MAX_PRIZE = 500;
const PRIZE_STEP = 1;
const DEFAULT_PRIZE = 2;

export function CreateDrop() {
  const session = useSession("cafe");
  const [activeDrop, setActiveDrop] = useState<Drop | null | undefined>();
  const cafeId = session?.profile.id;

  useEffect(() => {
    if (!cafeId) return;
    let active = true;
    supabase
      .from("drops")
      .select()
      .eq("cafe_id", cafeId)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => active && setActiveDrop(data));
    return () => {
      active = false;
    };
  }, [cafeId]);

  if (!session || activeDrop === undefined) return <Frame />;

  return (
    <Frame>
      <AppHeader name={session.profile.name} onSignOut={session.signOut} />
      {activeDrop ? (
        <Published drop={activeDrop} />
      ) : (
        <DropForm session={session} onPublished={setActiveDrop} />
      )}
    </Frame>
  );
}

function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-6 px-6 pt-6 pb-[136px]">
      {children}
    </main>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[390px] bg-carbon px-6 pt-4 pb-8">
      {children}
    </div>
  );
}

function DropForm({
  session,
  onPublished,
}: {
  session: Session;
  onPublished: (drop: Drop) => void;
}) {
  const [pointId, setPointId] = useState<RoutePoint["id"]>(2);
  const [prize, setPrize] = useState(DEFAULT_PRIZE);
  const { publishing, publish, cancel } = usePublishDrop(onPublished);
  const point = routePoint(pointId);

  const start = () =>
    publish({
      wallet: session.wallet,
      cafeName: session.profile.name,
      point,
      prize,
    });

  if (publishing) {
    return (
      <Holding
        prize={prize}
        publishing={publishing}
        onRetry={start}
        onBack={cancel}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="disp text-[32px] leading-none">Nuevo drop</h1>
          <span className="text-[15px] text-asfalto">
            Toca un punto de la ruta para ponerlo.
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <RouteMap selected={pointId} onSelect={setPointId} />
          <span className="text-sm text-asfalto">
            Drop en{" "}
            <span className="font-semibold text-tiza">{point.label}</span> ·{" "}
            <span className="mono">{point.distance}</span> desde la salida
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-asfalto">Premio</span>
            <span className="mono text-4xl leading-none font-bold">
              {formatMoney(prize)}
            </span>
          </div>
          <div className="flex gap-2">
            <StepperButton
              label="Bajar premio"
              onClick={() => setPrize(Math.max(MIN_PRIZE, prize - PRIZE_STEP))}
            >
              −
            </StepperButton>
            <StepperButton
              label="Subir premio"
              onClick={() => setPrize(Math.min(MAX_PRIZE, prize + PRIZE_STEP))}
            >
              +
            </StepperButton>
          </div>
        </div>

        <span className="border-t border-[#1E1F22] pt-4 text-sm leading-normal text-asfalto">
          El <span className="font-semibold text-tiza">primero</span> que pase
          por el punto se lleva el premio completo. Se retienen{" "}
          <span className="mono text-tiza">
            {formatMoney(retainedFor(prize))}
          </span>{" "}
          con la comisión de la red.
        </span>
      </div>

      <BottomBar>
        <button
          onClick={start}
          className="disp flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-volt text-[17px] text-carbon"
        >
          <LockIcon size={18} />
          Retener y publicar
        </button>
      </BottomBar>
    </>
  );
}

function Holding({
  prize,
  publishing,
  onRetry,
  onBack,
}: {
  prize: number;
  publishing: Publishing;
  onRetry: () => void;
  onBack: () => void;
}) {
  const retained = formatMoney(retainedFor(prize));
  const steps = [
    { doing: "Confirmando tu saldo", done: "Saldo confirmado" },
    {
      doing: `Reteniendo ${retained}`,
      done: `${retained} retenidos`,
      hash: publishing.fundTxHash,
    },
    { doing: "Publicando el drop", done: "Drop publicado" },
  ];

  return (
    <>
      <div className="flex flex-col gap-8 pt-12">
        <div className="flex flex-col gap-4">
          <span className="mono text-xs font-bold tracking-[0.06em] text-volt">
            PROCESANDO
          </span>
          <h2 className="disp text-[40px] leading-[0.95]">
            Reteniendo
            <br />
            tu premio
          </h2>
          <span className="mono text-[40px] leading-none font-bold">
            {formatMoney(prize)}
          </span>
        </div>
        <StepList
          steps={steps}
          stepsDone={publishing.stepsDone}
          failed={publishing.error !== null}
        />
        <p className="text-sm leading-normal text-asfalto" aria-live="polite">
          {publishing.error ??
            "Puede tardar unos segundos. Aprueba cada paso cuando se te pida y no cierres esta pantalla."}
        </p>
      </div>

      <BottomBar>
        {publishing.error ? (
          <div className="flex flex-col gap-2">
            <button
              onClick={onRetry}
              className="disp h-14 w-full rounded-full bg-volt text-[17px] text-carbon"
            >
              Reintentar
            </button>
            <button onClick={onBack} className="h-11 text-asfalto">
              Cambiar el premio
            </button>
          </div>
        ) : (
          <button
            disabled
            className="disp h-14 w-full rounded-full bg-grafito text-[17px] text-terciario"
          >
            Procesando…
          </button>
        )}
      </BottomBar>
    </>
  );
}

function Published({ drop }: { drop: Drop }) {
  const point = routePoint(drop.route_point);

  return (
    <>
      <div className="flex flex-col gap-8 pt-12">
        <div className="flex flex-col gap-4">
          <span className="mono text-xs font-bold tracking-[0.06em] text-volt">
            ● DROP ACTIVO
          </span>
          <h2 className="disp text-[44px] leading-[0.95]">
            Drop
            <br />
            publicado
          </h2>
        </div>
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 text-[13px] text-asfalto">
            <span className="text-volt">
              <LockIcon />
            </span>
            Premio retenido
          </span>
          <span className="mono text-[40px] leading-none font-bold">
            {formatMoney(drop.prize)}
          </span>
          <span className="text-sm text-asfalto">
            En {point.label} · {point.distance} desde la salida
          </span>
        </div>
        <p className="max-w-80 leading-normal text-asfalto">
          Ya no está en tu cuenta y todavía no es de nadie. Se libera al ganador
          cuando cierres la carrera.
        </p>
      </div>

      <BottomBar>
        <Link
          href="/cafeteria/carrera"
          className="disp flex h-14 items-center justify-center rounded-full bg-volt text-[17px] text-carbon"
        >
          Ver carrera en vivo
        </Link>
      </BottomBar>
    </>
  );
}

function StepperButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="size-11 rounded-full bg-grafito text-xl"
    >
      {children}
    </button>
  );
}

function RouteMap({
  selected,
  onSelect,
}: {
  selected: RoutePoint["id"];
  onSelect: (id: RoutePoint["id"]) => void;
}) {
  return (
    <svg
      viewBox="0 0 342 210"
      role="group"
      aria-label="Mapa de la ruta del run club"
      className="block w-full rounded-[20px] bg-mapa"
    >
      <g stroke="#1E1F22" strokeWidth="12" strokeLinecap="round">
        <path d="M-10 130h360M-10 60h360M36 -10v230M140 -10v230M252 -10v230" />
      </g>
      <path
        d="M36 190 L36 130 L140 130 L140 60 L312 60"
        fill="none"
        stroke="#F4F4EF"
        strokeOpacity="0.5"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 9"
      />
      <circle cx="36" cy="190" r="6" fill="#0B0B0C" stroke="#A1A3A8" strokeWidth="3" />
      <text
        x="50"
        y="194"
        fill="#A1A3A8"
        fontFamily="var(--font-jetbrains-mono), monospace"
        fontSize="10"
        fontWeight="700"
      >
        SALIDA
      </text>
      {ROUTE_POINTS.map((point) => (
        <g
          key={point.id}
          role="button"
          tabIndex={0}
          aria-label={`Poner el drop en ${point.label}`}
          aria-pressed={point.id === selected}
          className="cursor-pointer"
          onClick={() => onSelect(point.id)}
          onKeyDown={(event) => event.key === "Enter" && onSelect(point.id)}
        >
          <circle
            cx={point.x}
            cy={point.y}
            r="22"
            fill="#C6FF00"
            fillOpacity={point.id === selected ? 0.25 : 0}
          />
          <circle
            cx={point.x}
            cy={point.y}
            r="8"
            fill={point.id === selected ? "#C6FF00" : "#5A5C61"}
            stroke="#0B0B0C"
            strokeWidth="3"
          />
        </g>
      ))}
    </svg>
  );
}
