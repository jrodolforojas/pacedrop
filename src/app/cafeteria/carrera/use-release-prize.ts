"use client";

import { useRef, useState } from "react";
import type { CavosStellar } from "@cavos/kit/stellar";
import { useStartDispute } from "@trustless-work/escrow/hooks";
import { ESCROW_TYPE, describeError } from "@/lib/escrow";
import type { Drop } from "@/lib/race";
import { useSignAndSend } from "@/lib/use-sign-and-send";

export type Releasing = { closed: boolean; busy: boolean; error: string | null };

export function useReleasePrize() {
  const { startDispute } = useStartDispute();
  const signAndSend = useSignAndSend();
  const [releasing, setReleasing] = useState<Releasing | null>(null);
  const closeTxHash = useRef<string | undefined>(undefined);

  const run = async (wallet: CavosStellar, drop: Drop) => {
    const needsClosing = drop.status === "published" && !closeTxHash.current;
    if (needsClosing) {
      const dispute = await startDispute(
        { contractId: drop.escrow_contract_id, signer: wallet.address },
        ESCROW_TYPE,
      );
      const { hash } = await signAndSend(wallet, dispute.unsignedTransaction);
      closeTxHash.current = hash;
    }
    setReleasing({ closed: true, busy: true, error: null });

    const response = await fetch("/api/drops/release", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dropId: drop.id, closeTxHash: closeTxHash.current }),
    });
    if (!response.ok) throw new Error("No se pudo liberar el premio");
  };

  const release = async (wallet: CavosStellar, drop: Drop) => {
    setReleasing((current) => ({
      closed: current?.closed ?? false,
      busy: true,
      error: null,
    }));
    try {
      await run(wallet, drop);
      setReleasing((current) => current && { ...current, busy: false });
    } catch (cause) {
      console.warn(cause);
      setReleasing((current) => ({
        closed: current?.closed ?? false,
        busy: false,
        error: describeError(cause),
      }));
    }
  };

  return { releasing, release };
}
