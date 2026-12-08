"use client";

import { useCavos } from "@cavos/kit/react";
import { AccountSetup } from "./onboarding";

export function Access() {
  const { isAuthenticated, isLoading, authError, openModal, wallet, user } =
    useCavos();

  const stellar = wallet?.chain === "stellar" ? wallet : null;

  if (isAuthenticated && stellar) {
    return (
      <Screen>
        <Wordmark />
        <AccountSetup
          wallet={stellar}
          cavosUserId={user?.userId ?? ""}
          email={user?.email}
          googleName={user?.name}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="flex flex-1 flex-col justify-center gap-8">
        <Wordmark />
        <div className="flex flex-col gap-4">
          <p className="max-w-[300px] text-xl leading-[1.4] font-medium">
            La cafetería deja un premio en la ruta. Pasa primero y es tuyo.
          </p>
          <span className="flex items-center gap-2 text-sm text-asfalto">
            <LockIcon />
            El premio queda retenido hasta el final.
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <button
          className="disp flex h-14 items-center justify-center rounded-full bg-volt text-[17px] text-carbon disabled:bg-borde disabled:text-terciario"
          disabled={isLoading}
          onClick={openModal}
        >
          {isLoading ? "Entrando…" : "Entrar"}
        </button>
        <span className="text-center text-[13px] text-asfalto" aria-live="polite">
          {authError
            ? "No pudimos iniciar sesión. Inténtalo de nuevo."
            : "Corredores y cafeterías entran por aquí."}
        </span>
      </div>
    </Screen>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-8 px-7 py-10">
      {children}
    </main>
  );
}

function Wordmark() {
  return (
    <h1 className="disp pr-1.5 text-5xl leading-none whitespace-nowrap">
      Pace<span className="text-volt">Drop</span>
    </h1>
  );
}

function LockIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#C6FF00"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
