import { readFileSync, writeFileSync } from "node:fs";
import {
  ActaClient,
  type Signer,
  isTxPrepareResponse,
  testNet,
} from "@acta-team/credentials";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";

const ENV_FILE = ".env.local";
const DID_KEY = "ACTA_ISSUER_DID";

const readEnvValue = (env: string, key: string) =>
  env.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1]?.trim() ?? "";

const writeEnvValue = (env: string, key: string, value: string) => {
  const line = new RegExp(`^${key}=.*$`, "m");
  if (!line.test(env)) return `${env.trimEnd()}\n${key}=${value}\n`;
  return env.replace(line, `${key}=${value}`);
};

const env = readFileSync(ENV_FILE, "utf8");
const apiKey = readEnvValue(env, "ACTA_API_KEY_TESTNET");
const secret = readEnvValue(env, "PLATFORM_STELLAR_SECRET");
if (!apiKey) throw new Error("ACTA_API_KEY_TESTNET is empty in .env.local");
if (!secret) throw new Error("PLATFORM_STELLAR_SECRET is empty in .env.local");
if (readEnvValue(env, DID_KEY)) {
  console.log(`Acta issuer already set up: ${readEnvValue(env, DID_KEY)}`);
  process.exit(0);
}

const platform = Keypair.fromSecret(secret);
const owner = platform.publicKey();
const sign: Signer = async (unsignedXdr, { networkPassphrase }) => {
  const transaction = TransactionBuilder.fromXDR(unsignedXdr, networkPassphrase);
  transaction.sign(platform);
  return transaction.toXDR();
};

// The SDK ships a stale registry id; the API only resolves DIDs from the registry it reports.
const config: { didStellarRegistryId?: string } = await fetch(`${testNet}/config`).then(
  (response) => response.json(),
);
// The DID signing key is not needed after registration: issuing only sends the DID string.
const client = new ActaClient(testNet, apiKey, {
  allowEphemeralStorage: true,
  registryContractId: config.didStellarRegistryId,
});
const identity = await client.getOrCreateIssuerIdentity({
  controller: owner,
  signTransaction: sign,
});
writeFileSync(ENV_FILE, writeEnvValue(env, DID_KEY, identity.did));
console.log(`Issuer DID registered: ${identity.did}`);

const prepared = await client
  .vaultCreate({ owner, didUri: identity.did, sourcePublicKey: owner })
  .catch((cause) => {
    console.log(`Vault not created (it may already exist): ${cause.code ?? cause}`);
    return null;
  });
if (prepared && isTxPrepareResponse(prepared)) {
  const signedXdr = await sign(prepared.xdr, { networkPassphrase: prepared.network });
  await client.vaultCreate({ signedXdr });
  console.log("Vault created");
}
