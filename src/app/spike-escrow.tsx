"use client";

import { useState } from "react";
import type { CavosStellar } from "@cavos/kit/stellar";
import {
  useFundEscrow,
  useInitializeEscrow,
  useSendTransaction,
  useStartDispute,
} from "@trustless-work/escrow/hooks";
import type {
  InitializeSingleReleaseEscrowPayload,
  InitializeSingleReleaseEscrowResponse,
} from "@trustless-work/escrow/types";
import { TESTNET_USDC } from "@/lib/stellar";

const PLATFORM_ADDRESS = process.env.NEXT_PUBLIC_PLATFORM_STELLAR_ADDRESS ?? "";
const TEST_WINNER_ADDRESS =
  process.env.NEXT_PUBLIC_TEST_WINNER_STELLAR_ADDRESS ?? "";
const PRIZE = 1;
const ESCROW_TYPE = "single-release";

const buildTestEscrow = (cafe: string) => ({
  signer: cafe,
  engagementId: `spike-${Date.now()}`,
  title: "Drop de prueba",
  description: "Spike: premio retenido y pagado al ganador por disputa",
  roles: {
    approver: cafe,
    serviceProvider: cafe,
    releaseSigner: cafe,
    platformAddress: PLATFORM_ADDRESS,
    disputeResolver: PLATFORM_ADDRESS,
    receiver: PLATFORM_ADDRESS,
  },
  amount: PRIZE,
  platformFee: 0,
  milestones: [{ description: "Primer corredor en pasar por el punto" }],
  trustline: { address: TESTNET_USDC.issuer, symbol: TESTNET_USDC.code },
});

export function SpikeEscrow({ wallet }: { wallet: CavosStellar }) {
  const { deployEscrow } = useInitializeEscrow();
  const { fundEscrow } = useFundEscrow();
  const { startDispute } = useStartDispute();
  const { sendTransaction } = useSendTransaction();
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const note = (line: string) => setLog((lines) => [...lines, line]);

  const signAndSend = async (unsignedTransaction?: string) => {
    if (!unsignedTransaction) throw new Error("Sin transacción para firmar");
    const signedXdr = await wallet.signXdr(unsignedTransaction);
    const sent = await sendTransaction(signedXdr);
    if (sent.status !== "SUCCESS") throw new Error(sent.message);
    return sent;
  };

  const runSpike = async () => {
    const cafe = wallet.address;
    const payload: InitializeSingleReleaseEscrowPayload = buildTestEscrow(cafe);

    const deploy = await deployEscrow(payload, ESCROW_TYPE);
    const deployed = (await signAndSend(
      deploy.unsignedTransaction,
    )) as InitializeSingleReleaseEscrowResponse;
    const { contractId } = deployed;
    note(`1 creado ${contractId}`);

    const fund = await fundEscrow(
      { contractId, signer: cafe, amount: PRIZE },
      ESCROW_TYPE,
    );
    await signAndSend(fund.unsignedTransaction);
    note(`2 fondeado $${PRIZE}`);

    const dispute = await startDispute(
      { contractId, signer: cafe },
      ESCROW_TYPE,
    );
    await signAndSend(dispute.unsignedTransaction);
    note("3 carrera cerrada (disputa abierta)");

    const response = await fetch("/api/escrow/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contractId,
        winner: TEST_WINNER_ADDRESS,
        amount: PRIZE,
      }),
    });
    const resolved = await response.json();
    if (!response.ok) throw new Error(JSON.stringify(resolved));
    note(`4 pagado al ganador ${TEST_WINNER_ADDRESS}`);
  };

  const start = async () => {
    setBusy(true);
    setLog([]);
    try {
      await runSpike();
    } catch (cause) {
      console.error(cause);
      note(`ERROR ${describeError(cause)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-t border-borde pt-6">
      <span className="text-sm text-terciario">
        Spike 2 · retener y pagar al ganador
      </span>
      <button
        className="h-12 rounded-full bg-volt font-semibold text-carbon disabled:bg-borde disabled:text-terciario"
        disabled={busy}
        onClick={start}
      >
        {busy ? "Corriendo…" : "Correr spike 2"}
      </button>
      <ol
        className="mono flex flex-col gap-1 text-xs text-asfalto"
        aria-live="polite"
      >
        {log.map((line) => (
          <li key={line} className="break-all">
            {line}
          </li>
        ))}
      </ol>
    </div>
  );
}

function describeError(cause: unknown) {
  if (typeof cause !== "object" || cause === null) return String(cause);
  const response = (cause as { response?: { data?: unknown } }).response;
  if (response?.data) return JSON.stringify(response.data);
  return cause instanceof Error ? cause.message : JSON.stringify(cause);
}
