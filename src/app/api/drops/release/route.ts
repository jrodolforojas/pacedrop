import { randomBytes } from "node:crypto";
import { actaEnabled, issueWinnerCredential } from "@/lib/acta";
import { formatMoney } from "@/lib/money";
import { supabaseAdmin } from "@/lib/supabase/server";
import { resolveDisputeToWinner } from "@/lib/trustless-work";

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

export async function POST(request: Request) {
  const { dropId, closeTxHash } = await request.json();
  if (typeof dropId !== "string") return fail("invalid_request", 400);

  const supabase = supabaseAdmin();
  const { data: drop } = await supabase
    .from("drops")
    .select()
    .eq("id", dropId)
    .maybeSingle();
  if (!drop) return fail("drop_not_found", 404);
  if (drop.status === "paid") return Response.json(drop);

  const { data: firstArrival } = await supabase
    .from("arrivals")
    .select()
    .eq("drop_id", dropId)
    .order("arrived_at")
    .limit(1)
    .maybeSingle();
  if (!firstArrival) return fail("no_arrivals", 409);

  const { data: winner } = await supabase
    .from("profiles")
    .select()
    .eq("id", firstArrival.runner_id)
    .single();
  if (!winner) return fail("winner_not_found", 404);

  if (drop.status === "published") {
    await supabase
      .from("drops")
      .update({
        status: "closed",
        closed_at: new Date().toISOString(),
        winner_id: winner.id,
      })
      .eq("id", dropId);
    await supabase.from("events").insert({
      drop_id: dropId,
      kind: "close",
      message: `Carrera cerrada · ${winner.name} pasó primero`,
      tx_hash: typeof closeTxHash === "string" ? closeTxHash : null,
    });
  }

  let payoutHash: string;
  try {
    const payout = await resolveDisputeToWinner(
      drop.escrow_contract_id,
      winner.stellar_address,
      Number(drop.retained),
    );
    payoutHash = payout.hash;
  } catch (cause) {
    return fail(cause instanceof Error ? cause.message : String(cause), 502);
  }

  const publicCode = randomBytes(4).toString("hex").toUpperCase();
  const { data: cafe } = await supabase
    .from("profiles")
    .select()
    .eq("id", drop.cafe_id)
    .maybeSingle();
  const credential = actaEnabled()
    ? await issueWinnerCredential({
        code: publicCode,
        runnerName: winner.name,
        runnerAddress: winner.stellar_address,
        cafeName: cafe?.name ?? "",
        prize: Number(drop.prize),
        arrivedAt: firstArrival.arrived_at,
      }).catch((cause) => {
        console.warn("Acta credential not issued", cause);
        return null;
      })
    : null;
  await supabase.from("certificates").insert({
    public_code: publicCode,
    drop_id: dropId,
    runner_id: winner.id,
    vc_id: credential?.vcId ?? null,
    tx_hash: credential?.txHash ?? null,
  });
  await supabase.from("events").insert([
    {
      drop_id: dropId,
      kind: "payout",
      message: `${formatMoney(drop.prize)} enviados a ${winner.name}`,
      tx_hash: payoutHash,
    },
    {
      drop_id: dropId,
      kind: "certificate",
      message: `Certificado emitido · ${publicCode} · verificable por cualquiera`,
      tx_hash: credential?.txHash ?? null,
    },
  ]);

  const { data: paid, error } = await supabase
    .from("drops")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", dropId)
    .select()
    .single();
  if (error) return fail(error.message, 500);

  return Response.json(paid);
}
