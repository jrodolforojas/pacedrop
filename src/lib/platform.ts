import "server-only";
import { Horizon, Keypair, Networks } from "@stellar/stellar-sdk";

export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;

export const horizon = new Horizon.Server(HORIZON_URL);

export function platformKeypair() {
  const secret = process.env.PLATFORM_STELLAR_SECRET;
  if (!secret) throw new Error("PLATFORM_STELLAR_SECRET is not set");
  return Keypair.fromSecret(secret);
}
