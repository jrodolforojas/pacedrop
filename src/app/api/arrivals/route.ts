import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { dropId, runnerAddress } = await request.json();
  if (typeof dropId !== "string" || typeof runnerAddress !== "string") {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  const supabase = supabaseAdmin();
  const [{ data: drop }, { data: runner }] = await Promise.all([
    supabase.from("drops").select().eq("id", dropId).maybeSingle(),
    supabase
      .from("profiles")
      .select()
      .eq("stellar_address", runnerAddress)
      .eq("role", "runner")
      .maybeSingle(),
  ]);
  if (!runner) return Response.json({ error: "runner_not_found" }, { status: 404 });
  if (drop?.status !== "published") {
    return Response.json({ error: "drop_closed" }, { status: 409 });
  }

  const { data: existing } = await supabase
    .from("arrivals")
    .select()
    .eq("drop_id", dropId)
    .eq("runner_id", runner.id)
    .maybeSingle();
  if (existing) return Response.json(existing);

  const { data: arrival, error } = await supabase
    .from("arrivals")
    .insert({ drop_id: dropId, runner_id: runner.id })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await supabase.from("events").insert({
    drop_id: dropId,
    kind: "arrival",
    message: `${runner.name} pasó por el drop`,
  });

  return Response.json(arrival);
}
