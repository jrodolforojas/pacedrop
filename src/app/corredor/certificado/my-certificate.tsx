"use client";

import Link from "next/link";
import { CertificateCard, VerifiedLink } from "@/components/certificate-card";
import { BackIcon } from "@/components/icons";
import { BottomBar, Frame } from "@/components/screen";
import { useCertificate } from "@/lib/certificate";
import { useSession } from "@/lib/session";

export function MyCertificate() {
  const session = useSession("runner");
  const certificate = useCertificate(session && { runnerId: session.profile.id });

  return (
    <Frame>
      <div className="flex h-11 items-center gap-2">
        <Link
          href="/corredor/resultado"
          aria-label="Volver a resultados"
          className="-ml-3 flex size-11 items-center justify-center text-asfalto"
        >
          <BackIcon />
        </Link>
        <span className="text-[15px] font-semibold">Tu certificado</span>
      </div>

      {certificate === null && (
        <p className="text-asfalto">
          Todavía no tienes un certificado. Gana un drop y aparece aquí.
        </p>
      )}

      {certificate && (
        <>
          <CertificateCard certificate={certificate} />
          <VerifiedLink title="Verificado en Stellar" certificate={certificate} />
          <BottomBar>
            <Link
              href={`/c/${certificate.code}`}
              className="disp flex h-14 items-center justify-center gap-2.5 rounded-full bg-tiza text-[17px] text-carbon"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
              </svg>
              Compartir mi drop
            </Link>
          </BottomBar>
        </>
      )}
    </Frame>
  );
}
