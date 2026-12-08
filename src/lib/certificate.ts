"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase/browser";

export type CertificateView = {
  code: string;
  runnerName: string;
  cafeName: string;
  prize: number;
  arrivedAt?: string;
  issuedAt: string;
  txHash?: string;
};

type Lookup = { code: string } | { runnerId: string };

async function loadCertificate(lookup: Lookup): Promise<CertificateView | null> {
  const certificates = supabase.from("certificates").select();
  const scoped =
    "code" in lookup
      ? certificates.eq("public_code", lookup.code)
      : certificates.eq("runner_id", lookup.runnerId);
  const { data: certificate } = await scoped
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!certificate) return null;

  const dropId = certificate.drop_id;
  const runnerId = certificate.runner_id;
  const [drop, runner, arrival, payout] = await Promise.all([
    supabase.from("drops").select().eq("id", dropId).single(),
    supabase.from("profiles").select().eq("id", runnerId).single(),
    supabase
      .from("arrivals")
      .select()
      .eq("drop_id", dropId)
      .eq("runner_id", runnerId)
      .maybeSingle(),
    supabase
      .from("events")
      .select()
      .eq("drop_id", dropId)
      .eq("kind", "payout")
      .limit(1)
      .maybeSingle(),
  ]);
  if (!drop.data || !runner.data) return null;

  const cafe = await supabase
    .from("profiles")
    .select()
    .eq("id", drop.data.cafe_id)
    .maybeSingle();

  return {
    code: certificate.public_code,
    runnerName: runner.data.name,
    cafeName: cafe.data?.name ?? "la cafetería",
    prize: Number(drop.data.prize),
    arrivedAt: arrival.data?.arrived_at,
    issuedAt: certificate.issued_at,
    txHash: certificate.tx_hash ?? payout.data?.tx_hash ?? undefined,
  };
}

export function useCertificate(lookup: Lookup | null) {
  const [certificate, setCertificate] = useState<CertificateView | null>();
  const key = lookup && ("code" in lookup ? lookup.code : lookup.runnerId);
  const byCode = lookup !== null && "code" in lookup;

  useEffect(() => {
    if (!key) return;
    let active = true;
    loadCertificate(byCode ? { code: key } : { runnerId: key }).then(
      (loaded) => active && setCertificate(loaded),
    );
    return () => {
      active = false;
    };
  }, [key, byCode]);

  return certificate;
}
