import type { CavosStellar } from "@cavos/kit/stellar";
import type { Role } from "./role";
import { TESTNET_USDC } from "./stellar";

export const ACCOUNT_STEPS = [
  "Creando tu cuenta segura",
  "Activando tu saldo",
] as const;

const NO_TRUSTLINE_BALANCE = "0";

export async function prepareAccount(
  wallet: CavosStellar,
  onStepDone: (stepsDone: number) => void,
): Promise<string> {
  await wallet.create();
  onStepDone(1);

  await coverNetworkFees(wallet.address);

  const balance = await wallet.tokenBalance(TESTNET_USDC);
  if (balance !== NO_TRUSTLINE_BALANCE) {
    onStepDone(2);
    return balance;
  }

  await wallet.addTrustline(TESTNET_USDC);
  onStepDone(2);
  return wallet.tokenBalance(TESTNET_USDC);
}

export type ProfileInput = {
  cavosUserId: string;
  role: Role | null;
  name: string;
  stellarAddress: string;
};

export type Profile = { role: Role; name: string };

export async function saveProfile(profile: ProfileInput): Promise<Profile> {
  const response = await fetch("/api/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!response.ok) throw new Error("No se pudo guardar el perfil");
  return response.json();
}

export const nameFromEmail = (email?: string) => {
  const handle = email?.split("@")[0]?.replace(/[._\d]+/g, " ").trim();
  if (!handle) return "Corredor";
  return handle.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

async function coverNetworkFees(address: string) {
  const response = await fetch("/api/account/activate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address }),
  });
  if (!response.ok) throw new Error("No se pudo activar la cuenta");
}

export const formatMoney = (amount: string) =>
  `$${Number(amount).toFixed(2)}`;
