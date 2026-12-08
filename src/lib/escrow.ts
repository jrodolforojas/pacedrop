import { Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import type { InitializeSingleReleaseEscrowPayload } from "@trustless-work/escrow/types";
import { TESTNET_USDC } from "./stellar";

export const ESCROW_TYPE = "single-release";

const PLATFORM_ADDRESS = process.env.NEXT_PUBLIC_PLATFORM_STELLAR_ADDRESS ?? "";

export function buildDropEscrow(
  cafeAddress: string,
  cafeName: string,
  pointLabel: string,
  retained: number,
): InitializeSingleReleaseEscrowPayload {
  return {
    signer: cafeAddress,
    engagementId: `drop-${Date.now()}`,
    title: `Drop de ${cafeName}`,
    description: `Premio retenido en ${pointLabel} para el primero en pasar`,
    roles: {
      approver: cafeAddress,
      serviceProvider: cafeAddress,
      releaseSigner: cafeAddress,
      platformAddress: PLATFORM_ADDRESS,
      disputeResolver: PLATFORM_ADDRESS,
      receiver: PLATFORM_ADDRESS,
    },
    amount: retained,
    platformFee: 0,
    milestones: [{ description: "Primer corredor en pasar por el punto" }],
    trustline: { address: TESTNET_USDC.issuer, symbol: TESTNET_USDC.code },
  } as InitializeSingleReleaseEscrowPayload;
}

export const txHashOf = (signedXdr: string) =>
  Array.from(TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET).hash())
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

export const shortHash = (hash: string) =>
  `tx ${hash.slice(0, 4)}…${hash.slice(-4)}`;

export const explorerUrl = (hash: string) =>
  `https://stellar.expert/explorer/testnet/tx/${hash}`;

const FRIENDLY_ERRORS: [RegExp, string][] = [
  [/rejected/i, "Cancelaste la aprobación. Puedes intentarlo de nuevo."],
  [/tx_too_late/i, "La aprobación tardó demasiado. Inténtalo de nuevo."],
  [/insufficient/i, "No tienes saldo suficiente."],
];

function rawMessage(cause: unknown) {
  if (typeof cause !== "object" || cause === null) return String(cause);
  const data = (cause as { response?: { data?: { message?: string } } })
    .response?.data;
  if (data?.message) return data.message;
  return cause instanceof Error ? cause.message : JSON.stringify(cause);
}

export function describeError(cause: unknown) {
  const message = rawMessage(cause);
  const friendly = FRIENDLY_ERRORS.find(([pattern]) => pattern.test(message));
  return friendly?.[1] ?? message;
}
