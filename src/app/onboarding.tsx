"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CavosStellar } from "@cavos/kit/stellar";
import {
  ACCOUNT_STEPS,
  nameFromEmail,
  prepareAccount,
  saveProfile,
} from "@/lib/account";
import { useRouter } from "next/navigation";
import { ROLE_HOME, takeChosenRole } from "@/lib/role";

type Setup = { stepsDone: number; failed: boolean };

const INITIAL_SETUP: Setup = { stepsDone: 0, failed: false };

type Props = {
  wallet: CavosStellar;
  cavosUserId: string;
  email?: string;
  googleName?: string;
};

export function AccountSetup({
  wallet,
  cavosUserId,
  email,
  googleName,
}: Props) {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup>(INITIAL_SETUP);
  const started = useRef(false);

  const prepare = useCallback(async () => {
    try {
      await prepareAccount(wallet, (stepsDone) =>
        setSetup((current) => ({ ...current, stepsDone })),
      );
      const { role } = await saveProfile({
        cavosUserId,
        role: takeChosenRole(),
        name: googleName?.trim() || nameFromEmail(email),
        stellarAddress: wallet.address,
      });
      router.replace(ROLE_HOME[role]);
    } catch (cause) {
      console.error(cause);
      setSetup((current) => ({ ...current, failed: true }));
    }
  }, [wallet, cavosUserId, email, googleName, router]);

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
