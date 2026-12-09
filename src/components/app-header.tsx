import { OTHER_ROLE, ROLE_LABEL, type Role } from "@/lib/role";
import type { Session } from "@/lib/session";
import { SignOutIcon, SwitchIcon } from "./icons";

export function AppHeader({ session }: { session: Session }) {
  return (
    <div className="flex h-11 items-center justify-between">
      <span className="disp text-lg">{session.profile.name}</span>
      <AccountActions session={session} />
    </div>
  );
}

export function AccountActions({
  session,
  className = "-mr-3",
}: {
  session: Session;
  className?: string;
}) {
  const otherRole = OTHER_ROLE[session.profile.role as Role];

  return (
    <div className={`flex items-center ${className}`}>
      <button
        aria-label={`Cambiar a ${ROLE_LABEL[otherRole]}`}
        title={`Cambiar a ${ROLE_LABEL[otherRole]}`}
        onClick={session.switchRole}
        className="flex size-11 items-center justify-center text-asfalto"
      >
        <SwitchIcon />
      </button>
      <button
        aria-label="Salir"
        onClick={session.signOut}
        className="flex size-11 items-center justify-center text-asfalto"
      >
        <SignOutIcon />
      </button>
    </div>
  );
}
