"use client";

import { useRef, useState } from "react";
import type { CavosStellar } from "@cavos/kit/stellar";
import {
  useFundEscrow,
  useInitializeEscrow,
} from "@trustless-work/escrow/hooks";
import type { InitializeSingleReleaseEscrowResponse } from "@trustless-work/escrow/types";
import { ESCROW_TYPE, buildDropEscrow, describeError } from "@/lib/escrow";
import { retainedFor } from "@/lib/money";
import type { RoutePoint } from "@/lib/route-points";
import { TESTNET_USDC } from "@/lib/stellar";
import type { Drop } from "@/lib/race";
import { useSignAndSend } from "@/lib/use-sign-and-send";

export type { Drop };

type Progress = { contractId?: string; fundTxHash?: string };

export type Publishing = {
  stepsDone: number;
  fundTxHash?: string;
  error: string | null;
};

type Input = {
  wallet: CavosStellar;
  cafeName: string;
  point: RoutePoint;
  prize: number;
};

export function usePublishDrop(onPublished: (drop: Drop) => void) {
  const { deployEscrow } = useInitializeEscrow();
  const { fundEscrow } = useFundEscrow();
  const signAndSend = useSignAndSend();
  const [publishing, setPublishing] = useState<Publishing | null>(null);
  const progress = useRef<Progress>({});

  const run = async ({ wallet, cafeName, point, prize }: Input) => {
    const retained = retainedFor(prize);
    const cafe = wallet.address;

    const balance = Number(await wallet.tokenBalance(TESTNET_USDC));
    if (balance < retained) throw new Error("No tienes saldo suficiente");
    setPublishing({ stepsDone: 1, error: null });

    if (!progress.current.contractId) {
      const deploy = await deployEscrow(
        buildDropEscrow(cafe, cafeName, point.label, retained),
        ESCROW_TYPE,
      );
      const { sent } = await signAndSend(wallet, deploy.unsignedTransaction);
      progress.current.contractId = (
        sent as InitializeSingleReleaseEscrowResponse
      ).contractId;
    }
    const { contractId } = progress.current;

    if (!progress.current.fundTxHash) {
      const fund = await fundEscrow(
        { contractId: contractId!, signer: cafe, amount: retained },
        ESCROW_TYPE,
      );
      const { hash } = await signAndSend(wallet, fund.unsignedTransaction);
      progress.current.fundTxHash = hash;
    }
    const { fundTxHash } = progress.current;
    setPublishing({ stepsDone: 2, fundTxHash, error: null });

    const response = await fetch("/api/drops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cafeAddress: cafe,
        routePointId: point.id,
        prize,
        retained,
        contractId,
        fundTxHash,
      }),
    });
    if (!response.ok) throw new Error("No se pudo publicar el drop");
    const drop: Drop = await response.json();
    progress.current = {};
    setPublishing(null);
    onPublished(drop);
  };

  const publish = async (input: Input) => {
    setPublishing((current) => ({
      stepsDone: current?.stepsDone ?? 0,
      fundTxHash: current?.fundTxHash,
      error: null,
    }));
    try {
      await run(input);
    } catch (cause) {
      console.warn(cause);
      setPublishing((current) => ({
        stepsDone: current?.stepsDone ?? 0,
        fundTxHash: current?.fundTxHash,
        error: describeError(cause),
      }));
    }
  };

  const cancel = () => {
    progress.current = {};
    setPublishing(null);
  };

  return { publishing, publish, cancel };
}
