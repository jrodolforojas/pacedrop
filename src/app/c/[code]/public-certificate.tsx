"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CertificateCard, VerifiedLink } from "@/components/certificate-card";
import { BottomBar, Frame } from "@/components/screen";
import { useCertificate } from "@/lib/certificate";
import { firstName } from "@/lib/race";

export function PublicCertificate() {
  const { code } = useParams<{ code: string }>();
  const certificate = useCertificate({ code });

  return (
    <Frame>
      <div className="flex h-11 items-center justify-between">
        <span className="disp pr-0.5 text-lg">
          Pace<span className="text-volt">Drop</span>
        </span>
        <span className="mono text-[11px] text-terciario">c/{code}</span>
      </div>

      {certificate === null && (
        <p className="text-asfalto">No encontramos este certificado.</p>
      )}

      {certificate && (
        <>
          <h1 className="text-xl leading-[1.35] font-semibold">
            {firstName(certificate.runnerName)} ganó un drop corriendo.
          </h1>
          <CertificateCard certificate={certificate} />
          <VerifiedLink
            title="Es real: verificado en Stellar"
            certificate={certificate}
          />
        </>
      )}

      <BottomBar>
        <div className="flex flex-col gap-1">
          <Link
            href="/"
            className="disp flex h-14 items-center justify-center rounded-full bg-tiza text-[17px] text-carbon"
          >
            Corre tu primer drop
          </Link>
          <Link
            href="/"
            className="flex h-11 items-center justify-center text-sm text-asfalto"
          >
            ¿Tienes una cafetería?
            <span className="ml-1 font-semibold text-tiza">Crea un drop</span>
          </Link>
        </div>
      </BottomBar>
    </Frame>
  );
}
