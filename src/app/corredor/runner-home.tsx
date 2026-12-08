"use client";

import { AppHeader } from "@/components/app-header";
import { useSession } from "@/lib/session";

export function RunnerHome() {
  const session = useSession("runner");
  if (!session) return null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-6 px-6 pt-6">
      <AppHeader name={session.profile.name} onSignOut={session.signOut} />
      <p className="text-asfalto">Todavía no hay un drop activo en tu ruta.</p>
    </main>
  );
}
