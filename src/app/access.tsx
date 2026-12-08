"use client";

import { useState } from "react";
import { useCavos } from "@cavos/kit/react";
import { type Role, rememberRole } from "@/lib/role";
import { AccountSetup } from "./onboarding";

const HINTS: Record<Role, string> = {
  runner: "Entra y corre hacia el próximo drop.",
  cafe: "Crea un drop y deja el premio retenido.",
};

export function Access() {
  const { isAuthenticated, isLoading, authError, login, logout, wallet, user } =
    useCavos();
  const [role, setRole] = useState<Role>("runner");
  const [redirecting, setRedirecting] = useState(false);

  const stellar = wallet?.chain === "stellar" ? wallet : null;

  const signIn = () => {
    rememberRole(role);
    setRedirecting(true);
    login("google").catch(() => setRedirecting(false));
  };

  if (isAuthenticated && stellar) {
    return (
      <Screen>
        <Wordmark />
        <AccountSetup
          wallet={stellar}
          cavosUserId={user?.userId ?? ""}
          email={user?.email}
          onSignOut={logout}
        />
      </Screen>
    );
  }

  const busy = isLoading || redirecting;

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

      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <span className="text-[13px] text-asfalto">Entrar como</span>
          <div
            role="radiogroup"
            aria-label="Tipo de cuenta"
            className="grid grid-cols-2 gap-1 rounded-full bg-grafito p-1"
          >
            <RoleOption
              label="Corredor"
              selected={role === "runner"}
              onSelect={() => setRole("runner")}
            />
            <RoleOption
              label="Cafetería"
              selected={role === "cafe"}
              onSelect={() => setRole("cafe")}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <button
            className="flex h-14 items-center justify-center gap-3 rounded-full bg-tiza text-base font-semibold text-carbon disabled:bg-borde disabled:text-terciario"
            disabled={busy}
            onClick={signIn}
          >
            <GoogleIcon />
            {busy ? "Entrando…" : "Continuar con Google"}
          </button>
          <span className="text-center text-[13px] text-asfalto" aria-live="polite">
            {authError
              ? "No pudimos iniciar sesión. Inténtalo de nuevo."
              : HINTS[role]}
          </span>
        </div>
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

function RoleOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`h-11 rounded-full text-[15px] font-semibold ${
        selected ? "bg-borde text-tiza" : "text-asfalto"
      }`}
    >
      {label}
    </button>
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

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}
