import "server-only";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, platformKeypair } from "./platform";

const API_URL = "https://dev.api.trustlesswork.com";

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY ?? "",
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data as T;
}

async function signAsPlatformAndSend(unsignedTransaction: string) {
  const transaction = TransactionBuilder.fromXDR(
    unsignedTransaction,
    NETWORK_PASSPHRASE,
  );
  transaction.sign(platformKeypair());
  return post<{ status: string; message?: string }>(
    "/helper/send-transaction",
    { signedXdr: transaction.toXDR() },
  );
}

export async function resolveDisputeToWinner(
  contractId: string,
  winner: string,
  amount: number,
) {
  const { unsignedTransaction } = await post<{ unsignedTransaction: string }>(
    "/escrow/single-release/resolve-dispute",
    {
      contractId,
      disputeResolver: platformKeypair().publicKey(),
      distributions: [{ address: winner, amount }],
    },
  );
  return signAsPlatformAndSend(unsignedTransaction);
}
