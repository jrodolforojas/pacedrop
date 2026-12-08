import type { CavosStellar } from "@cavos/kit/stellar";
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
