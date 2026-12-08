"use client";

import type { CavosStellar } from "@cavos/kit/stellar";
import { useSendTransaction } from "@trustless-work/escrow/hooks";
import { txHashOf } from "./escrow";

export function useSignAndSend() {
  const { sendTransaction } = useSendTransaction();

  return async (wallet: CavosStellar, unsigned?: string) => {
    if (!unsigned) throw new Error("No se pudo preparar la operación");
    const signedXdr = await wallet.signXdr(unsigned);
    const sent = await sendTransaction(signedXdr);
    if (sent.status !== "SUCCESS") throw new Error(sent.message);
    return { sent, hash: txHashOf(signedXdr) };
  };
}
