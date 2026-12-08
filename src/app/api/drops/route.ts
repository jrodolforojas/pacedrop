import { StrKey } from "@stellar/stellar-sdk";
import { formatMoney } from "@/lib/money";
import { routePoint } from "@/lib/route-points";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { cafeAddress, routePointId, prize, retained, contractId, fundTxHash } =
    await request.json();
  const isValid =
    typeof cafeAddress === "string" &&
    StrKey.isValidEd25519PublicKey(cafeAddress) &&
    [1, 2, 3].includes(routePointId) &&
    typeof prize === "number" &&
    prize > 0 &&
    typeof retained === "number" &&
    retained >= prize &&
    typeof contractId === "string" &&
    StrKey.isValidContract(contractId) &&
    typeof fundTxHash === "string";
  if (!isValid) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  const supabase = supabaseAdmin();
  const { data: cafe } = await supabase
    .from("profiles")
    .select()
    .eq("stellar_address", cafeAddress)
    .eq("role", "cafe")
    .maybeSingle();
  if (!cafe) return Response.json({ error: "cafe_not_found" }, { status: 404 });

  const { data: drop, error } = await supabase
    .from("drops")
    .insert({
      cafe_id: cafe.id,
      route_point: routePointId,
      prize,
      retained,
      escrow_contract_id: contractId,
    })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const point = routePoint(routePointId);
  await supabase.from("events").insert([
    {
      drop_id: drop.id,
      kind: "escrow",
      message: `${formatMoney(prize)} retenidos · ${cafe.name}`,
      tx_hash: fundTxHash,
    },
    {
      drop_id: drop.id,
      kind: "drop",
      message: `Drop publicado en ${point.label} (${point.distance})`,
    },
  ]);

  return Response.json(drop);
}
