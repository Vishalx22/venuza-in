import { describe, expect, it } from "vitest";
import { oauthReturnPath } from "@/lib/oauth-return-path";
describe("safe consent return paths", () => {
  it("preserves local queries and fragments", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc#review")).toBe("/.lovable/oauth/consent?authorization_id=abc#review");
  });
  it.each(["//outside.invalid", "/\\outside.invalid", "https://outside.invalid", "/\ninvalid", null])("rejects unsafe return target %s", (value) => {
    expect(oauthReturnPath(value)).toBe("/");
  });
});
