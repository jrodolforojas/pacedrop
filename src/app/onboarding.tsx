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
import { ROLE_HOME, type Role } from "@/lib/role";
import { supabase } from "@/lib/supabase/browser";

type Setup = { stepsDone: number; failed: boolean; choosingRole: boolean };

const INITIAL_SETUP: Setup = {
  stepsDone: 0,
  failed: false,
  choosingRole: false,
};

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

  const enter = useCallback(
    async (chosenRole: Role | null) => {
      try {
        const { role } = await saveProfile({
          cavosUserId,
          role: chosenRole,
          name: googleName?.trim() || nameFromEmail(email),
          stellarAddress: wallet.address,
        });
        router.replace(ROLE_HOME[role]);
      } catch (cause) {
        console.error(cause);
        setSetup((current) => ({ ...current, failed: true }));
      }
    },
    [wallet, cavosUserId, email, googleName, router],
  );

  const prepare = useCallback(async () => {
    try {
      await prepareAccount(wallet, (stepsDone) =>
        setSetup((current) => ({ ...current, stepsDone })),
      );
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("cavos_user_id", cavosUserId)
        .maybeSingle();
      if (existing) return enter(null);
      setSetup((current) => ({ ...current, choosingRole: true }));
    } catch (cause) {
      console.error(cause);
      setSetup((current) => ({ ...current, failed: true }));
    }
  }, [wallet, cavosUserId, enter]);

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

  if (setup.choosingRole && !setup.failed) return <RoleChoice onChoose={enter} />;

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

const ROLE_CHOICES: { role: Role; title: string; body: string }[] = [
  {
    role: "runner",
    title: "Soy corredor",
    body: "Corre hacia el drop. Si pasas primero, el premio es tuyo.",
  },
  {
    role: "cafe",
    title: "Tengo una cafetería",
    body: "Pon un premio en la ruta y queda retenido hasta el final.",
  },
];

function RoleChoice({ onChoose }: { onChoose: (role: Role) => void }) {
  const [chosen, setChosen] = useState<Role | null>(null);

  const choose = (role: Role) => {
    setChosen(role);
    onChoose(role);
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">¿Cómo vas a usar PaceDrop?</h2>
        <p className="text-asfalto">Tu cuenta ya está lista. Elige una opción.</p>
      </div>
      <div className="flex flex-col gap-3">
        {ROLE_CHOICES.map(({ role, title, body }) => (
          <button
            key={role}
            disabled={chosen !== null}
            onClick={() => choose(role)}
            className={`flex flex-col gap-1 rounded-2xl border p-5 text-left disabled:opacity-60 ${
              chosen === role ? "border-volt bg-grafito" : "border-borde"
            }`}
          >
            <span className="text-[17px] font-semibold">{title}</span>
            <span className="text-sm text-asfalto">{body}</span>
          </button>
        ))}
      </div>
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
