import { Onboarding } from "./onboarding";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center gap-8 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="disp text-5xl">
          Pace<span className="text-volt">Drop</span>
        </h1>
        <p className="text-asfalto">Pasa primero. El drop es tuyo.</p>
      </header>
      <Onboarding />
    </main>
  );
}
