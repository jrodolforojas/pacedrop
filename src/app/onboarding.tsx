"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CavosStellar } from "@cavos/kit/stellar";
import {
  ACCOUNT_STEPS,
  formatMoney,
  nameFromEmail,
  prepareAccount,
  saveProfile,
} from "@/lib/account";
import { type Role, takeChosenRole } from "@/lib/role";

type Setup = {
  stepsDone: number;
  failed: boolean;
  ready: { balance: string; role: Role; name: string } | null;
};

const INITIAL_SETUP: Setup = { stepsDone: 0, failed: false, ready: null };

const ROLE_LABELS: Record<Role, string> = {
  runner: "Corredor",
  cafe: "Cafetería",
};

type Props = {
  wallet: CavosStellar;
  cavosUserId: string;
  email?: string;
  onSignOut: () => void;
};

export function AccountSetup({ wallet, cavosUserId, email, onSignOut }: Props) {
  const [setup, setSetup] = useState<Setup>(INITIAL_SETUP);
  const started = useRef(false);

  const prepare = useCallback(async () => {
    try {
      const balance = await prepareAccount(wallet, (stepsDone) =>
        setSetup((current) => ({ ...current, stepsDone })),
      );
      const { role, name } = await saveProfile({
        cavosUserId,
        role: takeChosenRole(),
        name: nameFromEmail(email),
        stellarAddress: wallet.address,
      });
      setSetup({
        stepsDone: ACCOUNT_STEPS.length,
        failed: false,
        ready: { balance, role, name },
      });
    } catch (cause) {
      console.error(cause);
      setSetup((current) => ({ ...current, failed: true }));
    }
  }, [wallet, cavosUserId, email]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    prepare();
  }, [prepare]);

  const retry = () => {
    setSetup(INITIAL_SETUP);
    prepare();
  };

  if (wallet.status === "needs-device-approval") {
    return (
      <p className="text-asfalto" aria-live="polite">
        Tu cuenta ya existe en otro dispositivo. Vuelve a entrar con Google para
        abrirla aquí.
      </p>
    );
  }

  if (!setup.ready) {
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
        <h2 className="text-xl font-semibold">Hola, {setup.ready.name}</h2>
        <p className="text-asfalto">
          Tu cuenta de {ROLE_LABELS[setup.ready.role].toLowerCase()} está lista.
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-terciario">Saldo</span>
        <span className="mono text-5xl font-bold">
          {formatMoney(setup.ready.balance)}
        </span>
      </div>
      <details className="text-sm text-terciario">
        <summary className="cursor-pointer">Datos para el demo</summary>
        <p className="mono mt-2 break-all text-asfalto">{wallet.address}</p>
      </details>
      <button className="h-11 text-asfalto" onClick={onSignOut}>
        Salir
      </button>
    </section>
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
