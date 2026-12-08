"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCavos } from "@cavos/kit/react";
import { SpikeEscrow } from "./spike-escrow";
import { ACCOUNT_STEPS, formatMoney, prepareAccount } from "@/lib/account";

type Setup = { stepsDone: number; balance: string | null; failed: boolean };

const INITIAL_SETUP: Setup = { stepsDone: 0, balance: null, failed: false };

export function Onboarding() {
  const { isAuthenticated, isLoading, authError, login, logout, wallet } =
    useCavos();
  const [redirecting, setRedirecting] = useState(false);
  const [setup, setSetup] = useState<Setup>(INITIAL_SETUP);
  const started = useRef(false);

  const stellar = wallet?.chain === "stellar" ? wallet : null;

  const prepare = useCallback(() => {
    if (!stellar) return;
    prepareAccount(stellar, (stepsDone) =>
      setSetup((current) => ({ ...current, stepsDone })),
    )
      .then((balance) =>
        setSetup({ stepsDone: ACCOUNT_STEPS.length, balance, failed: false }),
      )
      .catch((cause) => {
        console.error(cause);
        setSetup((current) => ({ ...current, failed: true }));
      });
  }, [stellar]);

  useEffect(() => {
    if (!stellar || started.current) return;
    started.current = true;
    prepare();
  }, [stellar, prepare]);

  const signIn = () => {
    setRedirecting(true);
    login("google").catch(() => setRedirecting(false));
  };

  const retry = () => {
    setSetup(INITIAL_SETUP);
    prepare();
  };

  if (isLoading || redirecting) return <Status>Entrando con Google…</Status>;

  if (!isAuthenticated || !stellar) {
    return (
      <div className="flex flex-col gap-3">
        <button
          className="h-12 rounded-full bg-volt font-semibold text-carbon"
          onClick={signIn}
        >
          Continuar con Google
        </button>
        {authError && (
          <p className="text-sm text-asfalto" aria-live="polite">
            No pudimos iniciar sesión. Inténtalo de nuevo.
          </p>
        )}
      </div>
    );
  }

  if (stellar.status === "needs-device-approval") {
    return (
      <Status>
        Tu cuenta ya existe en otro dispositivo. Vuelve a entrar con Google
        para abrirla aquí.
      </Status>
    );
  }

  if (setup.balance === null) {
    return (
      <section className="flex flex-col gap-6" aria-live="polite">
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Preparando tu cuenta</h2>
          <p className="text-asfalto">
            Aquí vas a recibir tus premios. Queda protegida con tu Google y solo
            toma unos segundos.
          </p>
        </div>
        <ol className="flex flex-col gap-4">
          {ACCOUNT_STEPS.map((label, index) => (
            <Step
              key={label}
              label={label}
              done={index < setup.stepsDone}
              active={index === setup.stepsDone && !setup.failed}
            />
          ))}
        </ol>
        {setup.failed && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-asfalto">
              Algo falló al preparar tu cuenta.
            </p>
            <button
              className="h-12 rounded-full bg-volt font-semibold text-carbon"
              onClick={retry}
            >
              Reintentar
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Tu cuenta está lista</h2>
        <p className="text-asfalto">Aquí vas a recibir tus premios.</p>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-terciario">Saldo</span>
        <span className="mono text-5xl font-bold">
          {formatMoney(setup.balance)}
        </span>
      </div>
      <details className="text-sm text-terciario">
        <summary className="cursor-pointer">Datos para el demo</summary>
        <p className="mono mt-2 break-all text-asfalto">{stellar.address}</p>
      </details>
      <SpikeEscrow wallet={stellar} />
      <button className="h-11 text-asfalto" onClick={logout}>
        Salir
      </button>
    </section>
  );
}

function Status({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-asfalto" aria-live="polite">
      {children}
    </p>
  );
}

function Step({
  label,
  done,
  active,
}: {
  label: string;
  done: boolean;
  active: boolean;
}) {
  return (
    <li className="flex items-center gap-3">
      <StepIcon done={done} active={active} />
      <span className={done || active ? "text-tiza" : "text-terciario"}>
        {label}
      </span>
    </li>
  );
}

function StepIcon({ done, active }: { done: boolean; active: boolean }) {
  if (done) {
    return (
      <span
        className="flex size-5 items-center justify-center rounded-full bg-volt text-xs font-bold text-carbon"
        aria-label="Listo"
      >
        ✓
      </span>
    );
  }
  if (active) {
    return (
      <span
        className="size-5 animate-spin rounded-full border-2 border-borde border-t-volt"
        aria-label="En curso"
      />
    );
  }
  return <span className="size-5 rounded-full border-2 border-borde" />;
}
