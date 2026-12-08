import { StrKey } from "@stellar/stellar-sdk";
import { isRole } from "@/lib/role";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { cavosUserId, role, name, stellarAddress } = await request.json();
  const isValid =
    typeof cavosUserId === "string" &&
    cavosUserId.length > 0 &&
    (role === null || isRole(role)) &&
    typeof name === "string" &&
    name.trim().length > 0 &&
    typeof stellarAddress === "string" &&
    StrKey.isValidEd25519PublicKey(stellarAddress);
  if (!isValid) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  const supabase = supabaseAdmin();
  const { data: existing } = await supabase
    .from("profiles")
    .select()
    .eq("cavos_user_id", cavosUserId)
    .maybeSingle();

  if (existing) {
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ stellar_address: stellarAddress, ...(role && { role }) })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(updated);
  }

  const { data: created, error } = await supabase
    .from("profiles")
    .insert({
      cavos_user_id: cavosUserId,
      role: role ?? "runner",
      name: name.trim(),
      stellar_address: stellarAddress,
    })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await supabase.from("events").insert({
    kind: "account",
    message: `Cuenta creada · ${created.name}`,
  });

  return Response.json(created);
}
