// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { describe, it, expect } from "vitest";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
describe.skipIf(!url || !key)("Live pilot tenant isolation", () => {
  async function owner() {
    if (!url || !key) throw new Error("Backend configuration required");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const password = process.env["VENUZA_TEST_OWNER_PASSWORD"];
    if (!password) throw new Error("VENUZA_TEST_OWNER_PASSWORD required for integration tests");
    const auth = await client.auth.signInWithPassword({ email: "owner.baner@venuza.in", password });
    if (auth.error || !auth.data.user) throw new Error("Test account sign-in failed");
    return { client, user: auth.data.user };
  }
  it("denies self-enrolment into another business", async () => {
    const { client, user } = await owner();
    const other = await client.from("businesses").select("id").eq("slug", "sahyadri-courtyard-wakad").single();
    if (!other.data) throw new Error("Other pilot tenant missing");
    const result = await client.from("business_members").insert({ business_id: other.data.id, user_id: user.id, member_role: "owner" });
    expect(result.error).not.toBeNull();
  });
  it("does not expose another business's private enquiries", async () => {
    const { client } = await owner();
    const other = await client.from("businesses").select("id").eq("slug", "sahyadri-courtyard-wakad").single();
    if (!other.data) throw new Error("Other pilot tenant missing");
    const result = await client.from("enquiries").select("id").eq("business_id", other.data.id);
    expect(result.error).toBeNull();
    expect(result.data).toEqual([]);
  });
  it("rejects owner publication without Superadmin moderation", async () => {
    const { client } = await owner();
    const venue = await client.from("venues").select("id").eq("slug", "grand-baner-ballroom").single();
    if (!venue.data) throw new Error("Own pilot venue missing");
    const result = await client.from("venues").update({ moderation_notes: "unauthorized override" }).eq("id", venue.data.id);
    expect(result.error).not.toBeNull();
  });
});