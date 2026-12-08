import { SignOutIcon } from "./icons";

export function AppHeader({
  name,
  onSignOut,
}: {
  name: string;
  onSignOut: () => void;
}) {
  return (
    <div className="flex h-11 items-center justify-between">
      <span className="disp text-lg">{name}</span>
      <button
        aria-label="Salir"
        onClick={onSignOut}
        className="-mr-3 flex size-11 items-center justify-center text-asfalto"
      >
        <SignOutIcon />
      </button>
    </div>
  );
}
