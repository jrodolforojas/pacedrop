import { explorerUrl, shortHash } from "@/lib/escrow";

export type ProgressStep = { doing: string; done: string; hash?: string };

type Props = { steps: ProgressStep[]; stepsDone: number; failed?: boolean };

export function StepList({ steps, stepsDone, failed = false }: Props) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2">
      {steps.map((step, index) => (
        <StepRow
          key={step.doing}
          step={step}
          done={index < stepsDone}
          active={index === stepsDone && !failed}
        />
      ))}
    </div>
  );
}

function StepRow({
  step,
  done,
  active,
}: {
  step: ProgressStep;
  done: boolean;
  active: boolean;
}) {
  return (
    <div className="flex min-h-10 items-center gap-3">
      <StepMark done={done} active={active} />
      <span
        className={`flex-1 text-[15px] ${
          done || active ? "font-semibold text-tiza" : "text-terciario"
        }`}
      >
        {done ? step.done : active ? `${step.doing}…` : step.doing}
      </span>
      {done && step.hash && (
        <a
          className="mono text-[11px] text-asfalto"
          href={explorerUrl(step.hash)}
          target="_blank"
          rel="noreferrer"
        >
          {shortHash(step.hash)}
        </a>
      )}
    </div>
  );
}

function StepMark({ done, active }: { done: boolean; active: boolean }) {
  if (done) {
    return (
      <span className="flex size-6 flex-none items-center justify-center rounded-full bg-volt">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0B0B0C"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
    );
  }
  if (active) {
    return (
      <span className="size-6 flex-none animate-spin rounded-full border-2 border-volt border-t-transparent" />
    );
  }
  return <span className="size-6 flex-none rounded-full border-2 border-borde" />;
}
