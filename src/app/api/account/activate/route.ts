import {
  Asset,
  BASE_FEE,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, horizon, platformKeypair } from "@/lib/platform";

const MIN_FEE_BALANCE_XLM = 5;
const FEE_TOP_UP_XLM = "10";

export async function POST(request: Request) {
  const { address } = await request.json();
  if (typeof address !== "string" || !StrKey.isValidEd25519PublicKey(address)) {
    return Response.json({ error: "invalid_address" }, { status: 400 });
  }

  const account = await horizon.loadAccount(address);
  const native = account.balances.find(
    (balance) => balance.asset_type === "native",
  );
  if (Number(native?.balance ?? 0) >= MIN_FEE_BALANCE_XLM) {
    return Response.json({ toppedUp: false });
  }

  const platform = platformKeypair();
  const source = await horizon.loadAccount(platform.publicKey());
  const transaction = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.payment({
        destination: address,
        asset: Asset.native(),
        amount: FEE_TOP_UP_XLM,
      }),
    )
    .setTimeout(60)
    .build();
  transaction.sign(platform);
  const { hash } = await horizon.submitTransaction(transaction);

  return Response.json({ toppedUp: true, hash });
}
