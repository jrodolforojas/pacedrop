import type { CertificateView } from "@/lib/certificate";
import { explorerUrl, shortHash } from "@/lib/escrow";
import { formatMoney } from "@/lib/money";
import { formatClock } from "@/lib/race";

const formatDay = (iso: string) =>
  new Date(iso)
    .toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" })
    .replace(/\./g, "")
    .toUpperCase();

export function CertificateCard({ certificate }: { certificate: CertificateView }) {
  const passedAt = certificate.arrivedAt
    ? `1.º EN PASAR · ${formatClock(certificate.arrivedAt)}`
    : "1.º EN PASAR";

  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-[28px] bg-volt p-6 text-carbon">
      <div className="flex items-center justify-between">
        <span className="disp pr-0.5 text-base">PaceDrop</span>
        <span className="mono rounded-full bg-carbon px-2.5 py-1.5 text-[11px] font-bold text-volt">
          ✓ VERIFICADO
        </span>
      </div>
      <p className="disp pr-1 text-5xl leading-[0.92]">
        Gané
        <br />
        el drop
      </p>
      <svg viewBox="0 0 294 96" aria-hidden="true" className="block w-full">
        <path
          d="M8 86 L8 60 L120 60 L120 20 L286 20"
          fill="none"
          stroke="#0B0B0C"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="2 9"
          strokeOpacity="0.5"
        />
        <path
          d="M8 86 L8 60 L120 60 L120 40"
          fill="none"
          stroke="#0B0B0C"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="86" r="5" fill="#0B0B0C" />
        <circle cx="120" cy="40" r="15" fill="#0B0B0C" />
        <path
          d="M120 32l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"
          fill="#C6FF00"
        />
        <text
          x="142"
          y="45"
          fill="#0B0B0C"
          fontFamily="var(--font-jetbrains-mono), monospace"
          fontSize="11"
          fontWeight="700"
        >
          {passedAt}
        </text>
      </svg>
      <span className="mono text-[40px] leading-none font-bold">
        +{formatMoney(certificate.prize)}
      </span>
      <div className="flex items-end justify-between border-t-[1.5px] border-carbon/20 pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[17px] font-bold">{certificate.runnerName}</span>
          <span className="text-[13px] opacity-70">
            Drop de {certificate.cafeName}
          </span>
        </div>
        <span className="mono text-[11px] font-bold opacity-70">
          {formatDay(certificate.issuedAt)}
        </span>
      </div>
    </div>
  );
}

export function VerifiedLink({
  title,
  certificate,
}: {
  title: string;
  certificate: CertificateView;
}) {
  if (!certificate.txHash) return null;

  return (
    <a
      href={explorerUrl(certificate.txHash)}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center gap-3"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#C6FF00"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="flex-none"
      >
        <path d="M5 12l5 5 9-10" />
      </svg>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-sm font-semibold">{title}</span>
        <span className="mono text-xs text-asfalto">
          {shortHash(certificate.txHash)} · nadie lo puede alterar
        </span>
      </span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#A1A3A8"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M7 17L17 7M9 7h8v8" />
      </svg>
    </a>
  );
}
