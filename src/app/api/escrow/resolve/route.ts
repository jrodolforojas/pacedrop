import { StrKey } from "@stellar/stellar-sdk";
import { resolveDisputeToWinner } from "@/lib/trustless-work";

export async function POST(request: Request) {
  const { contractId, winner, amount } = await request.json();
  const isValid =
    typeof contractId === "string" &&
    StrKey.isValidContract(contractId) &&
    typeof winner === "string" &&
    StrKey.isValidEd25519PublicKey(winner) &&
    typeof amount === "number" &&
    amount > 0;
  if (!isValid) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const sent = await resolveDisputeToWinner(contractId, winner, amount);
    return Response.json(sent);
  } catch (cause) {
    const error = cause instanceof Error ? cause.message : String(cause);
    return Response.json({ error }, { status: 502 });
  }
}
