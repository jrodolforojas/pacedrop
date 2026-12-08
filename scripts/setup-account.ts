import { readFileSync, writeFileSync } from "node:fs";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { TESTNET_USDC } from "../src/lib/stellar";

const ENV_FILE = ".env.local";
const HORIZON_URL = "https://horizon-testnet.stellar.org";
const ACCOUNTS = {
  platform: {
    secretKey: "PLATFORM_STELLAR_SECRET",
    addressKey: "NEXT_PUBLIC_PLATFORM_STELLAR_ADDRESS",
  },
  "test-winner": {
    secretKey: "TEST_WINNER_STELLAR_SECRET",
    addressKey: "NEXT_PUBLIC_TEST_WINNER_STELLAR_ADDRESS",
  },
} as const;

const accountName = process.argv[2] as keyof typeof ACCOUNTS;
if (!(accountName in ACCOUNTS)) {
  throw new Error(`Usage: setup-account.ts <${Object.keys(ACCOUNTS).join("|")}>`);
}
const { secretKey: SECRET_KEY, addressKey: ADDRESS_KEY } = ACCOUNTS[accountName];

const readEnvValue = (env: string, key: string) =>
  env.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1]?.trim() ?? "";

const writeEnvValue = (env: string, key: string, value: string) => {
  const line = new RegExp(`^${key}=.*$`, "m");
  if (!line.test(env)) return `${env.trimEnd()}\n${key}=${value}\n`;
  return env.replace(line, `${key}=${value}`);
};

const env = readFileSync(ENV_FILE, "utf8");
const existingSecret = readEnvValue(env, SECRET_KEY);
const keypair = existingSecret
  ? Keypair.fromSecret(existingSecret)
  : Keypair.random();

writeFileSync(
  ENV_FILE,
  writeEnvValue(
    writeEnvValue(env, SECRET_KEY, keypair.secret()),
    ADDRESS_KEY,
    keypair.publicKey(),
  ),
);

const server = new Horizon.Server(HORIZON_URL);
const accountExists = await server
  .loadAccount(keypair.publicKey())
  .then(() => true)
  .catch(() => false);

if (!accountExists) {
  const funded = await fetch(
    `https://friendbot.stellar.org?addr=${keypair.publicKey()}`,
  );
  if (!funded.ok) throw new Error(`Friendbot failed: ${funded.status}`);
}

const account = await server.loadAccount(keypair.publicKey());
const hasTrustline = account.balances.some(
  (balance) =>
    "asset_code" in balance &&
    balance.asset_code === TESTNET_USDC.code &&
    balance.asset_issuer === TESTNET_USDC.issuer,
);

if (!hasTrustline) {
  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.changeTrust({
        asset: new Asset(TESTNET_USDC.code, TESTNET_USDC.issuer),
      }),
    )
    .setTimeout(60)
    .build();
  transaction.sign(keypair);
  await server.submitTransaction(transaction);
}

console.log(`${accountName} account ready: ${keypair.publicKey()}`);
