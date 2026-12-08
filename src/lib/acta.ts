import "server-only";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { platformKeypair } from "./platform";

const API_URL = "https://sandbox-api.acta.build";
const VC_CONTEXT = [
  "https://www.w3.org/ns/credentials/v2",
  "https://www.w3.org/ns/credentials/examples/v2",
];

export type WinnerCredential = {
  code: string;
  runnerName: string;
  runnerAddress: string;
  cafeName: string;
  prize: number;
  arrivedAt: string;
};

export const actaEnabled = () =>
  Boolean(process.env.ACTA_API_KEY_TESTNET && process.env.ACTA_ISSUER_DID);

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-ACTA-Key": process.env.ACTA_API_KEY_TESTNET ?? "",
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data as T;
}

export async function issueWinnerCredential(winner: WinnerCredential) {
  const issuer = platformKeypair();
  const vcId = `pacedrop-${winner.code}`;
  const vcData = JSON.stringify({
    "@context": VC_CONTEXT,
    type: ["VerifiableCredential", "PaceDropWinner"],
    credentialSubject: {
      id: `did:pkh:stellar:testnet:${winner.runnerAddress}`,
      name: winner.runnerName,
      achievement: "Primer lugar en un drop de PaceDrop",
      cafe: winner.cafeName,
      prize: winner.prize,
      arrivedAt: winner.arrivedAt,
    },
  });

  const prepared = await post<{ xdr: string; network: string }>(
    "/contracts/vc/issue",
    {
      owner: issuer.publicKey(),
      vcId,
      vcData,
      issuer: issuer.publicKey(),
      issuerDid: process.env.ACTA_ISSUER_DID,
      sourcePublicKey: issuer.publicKey(),
    },
  );
  const transaction = TransactionBuilder.fromXDR(prepared.xdr, prepared.network);
  transaction.sign(issuer);
  const submitted = await post<{ tx_id: string }>("/contracts/vc/issue", {
    signedXdr: transaction.toXDR(),
  });

  return { vcId, txHash: submitted.tx_id };
}
