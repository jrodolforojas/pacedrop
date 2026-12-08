"use client";

import Link from "next/link";
import { SignOutIcon } from "@/components/icons";
import { BottomBar, Frame } from "@/components/screen";
import { formatMoney } from "@/lib/money";
import {
  type Standing,
  firstName,
  formatClock,
  formatGap,
  standingsOf,
  useLatestDrop,
  useProfile,
  useRace,
} from "@/lib/race";
import { useSession } from "@/lib/session";

export function Results() {
  const session = useSession("runner");
  const drop = useLatestDrop(session && {});
  const race = useRace(drop?.id);
  const cafe = useProfile(drop?.cafe_id);

  if (!session || drop === undefined) return <Frame />;
  if (!drop || !race) return <Frame />;

  const arrived = standingsOf(race).filter(({ arrival }) => arrival);
  const winner = arrived[0];
  const myPlace = arrived.findIndex(({ runner }) => runner.id === session.profile.id);
  const released = drop.status === "paid";
  const won = released && myPlace === 0;

  return (
    <Frame>
      <div className="flex h-11 items-center justify-between">
        <span className="mono text-xs font-bold tracking-[0.06em] text-asfalto">
          {released ? "RESULTADOS LIBERADOS" : "ESPERANDO EL CIERRE"}
        </span>
        <button
          aria-label="Salir"
          onClick={session.signOut}
          className="-mr-3 flex size-11 items-center justify-center text-asfalto"
        >
          <SignOutIcon />
        </button>
      </div>

      <div className="flex flex-col gap-6 pt-6">
        {!released && (
          <>
            <h1 className="disp text-5xl leading-[0.92]">
              Falta
              <br />
              el cierre
            </h1>
            <p className="max-w-[300px] leading-normal text-asfalto">
              La cafetería todavía no cierra la carrera. El resultado aparece
              aquí apenas se libere el premio.
            </p>
          </>
        )}
        {won && (
          <>
            <h1 className="disp text-5xl leading-[0.92]">
              Ganaste
              <br />
              el <span className="text-volt">drop</span>
            </h1>
            <div className="flex flex-col gap-2">
              <span className="mono text-5xl leading-none font-bold">
                +{formatMoney(drop.prize)}
              </span>
              <span className="text-[15px] text-asfalto">
                Ya están en tu cuenta de PaceDrop.
              </span>
            </div>
          </>
        )}
        {released && !won && winner && (
          <>
            <h1 className="disp text-5xl leading-[0.92]">
              {firstName(winner.runner.name)} ganó
              <br />
              el drop
            </h1>
            <p className="max-w-[300px] leading-normal text-asfalto">
              {lossNote(arrived, myPlace)}
            </p>
          </>
        )}
      </div>

      <div className="flex flex-col pt-4">
        <span className="pb-2 text-[13px] text-asfalto">
          Drop de {cafe?.name ?? "la cafetería"} · punto {drop.route_point}
        </span>
        {arrived.length === 0 && (
          <span className="py-4 text-terciario">Nadie ha pasado por el drop.</span>
        )}
        {arrived.map(({ runner, arrival }, place) => (
          <div
            key={runner.id}
            className={`flex items-center gap-4 border-b border-[#1E1F22] py-4 last:border-b-0 ${
              place === 0 ? "" : "text-asfalto"
            }`}
          >
            <span
              className={`mono w-6 text-[15px] font-bold ${
                place === 0 ? "text-volt" : ""
              }`}
            >
              {place + 1}.º
            </span>
            <span className="flex-1 font-semibold">
              {runner.name}
              {place === myPlace && " · tú"}
            </span>
            <span className="mono text-sm text-asfalto">
              {formatClock(arrival!.arrived_at)}
            </span>
          </div>
        ))}
      </div>

      <BottomBar>
        {won ? (
          <Link
            href="/corredor/certificado"
            className="disp flex h-14 items-center justify-center rounded-full bg-volt text-[17px] text-carbon"
          >
            Ver mi certificado
          </Link>
        ) : (
          <Link
            href="/corredor"
            className="disp flex h-14 items-center justify-center rounded-full bg-grafito text-[17px]"
          >
            Volver a la carrera
          </Link>
        )}
      </BottomBar>
    </Frame>
  );
}

const lossNote = (arrived: Standing[], myPlace: number) => {
  if (myPlace < 1) return "El próximo drop puede ser tuyo.";
  const gap = formatGap(
    arrived[0].arrival!.arrived_at,
    arrived[myPlace].arrival!.arrived_at,
  );
  return `Llegaste ${myPlace + 1}.º por ${gap}. El próximo drop puede ser tuyo.`;
};
