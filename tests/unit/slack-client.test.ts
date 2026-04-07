import { describe, it, expect, vi, beforeEach } from "vitest";
import { SlackClient } from "../../src/slack-client.js";
import { SlackAuth } from "../../src/auth.js";

function makeAuth() {
  const auth = new SlackAuth("xoxd-test", "workspace");
  vi.spyOn(auth, "getToken").mockResolvedValue("xoxc-fake-token");
  vi.spyOn(auth, "getCookie").mockReturnValue("xoxd-test");
  vi.spyOn(auth, "getWorkspace").mockReturnValue("workspace");
  vi.spyOn(auth, "clearToken").mockImplementation(() => {});
  return auth;
}

describe("SlackClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("makes authenticated POST requests", async () => {
    const auth = makeAuth();
    const client = new SlackClient(auth);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: true, messages: [] }),
    }));

    const result = await client.call("conversations.history", { channel: "C123" });
    expect(result.ok).toBe(true);

    const [url, opts] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe("https://workspace.slack.com/api/conversations.history");
    expect(opts.method).toBe("POST");
    expect(opts.headers.Cookie).toBe("d=xoxd-test");
    expect(opts.body).toContain("token=xoxc-fake-token");
    expect(opts.body).toContain("channel=C123");
  });

  it("throws on Slack API error", async () => {
    const auth = makeAuth();
    const client = new SlackClient(auth);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: false, error: "channel_not_found" }),
    }));

    await expect(client.call("conversations.history", { channel: "C999" }))
      .rejects.toThrow("channel_not_found");
  });

  it("clears token on invalid_auth error", async () => {
    const auth = makeAuth();
    const client = new SlackClient(auth);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: false, error: "invalid_auth" }),
    }));

    await expect(client.call("auth.test")).rejects.toThrow("invalid_auth");
    expect(auth.clearToken).toHaveBeenCalled();
  });

  it("throws on HTTP error", async () => {
    const auth = makeAuth();
    const client = new SlackClient(auth);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }));

    await expect(client.call("auth.test")).rejects.toThrow("HTTP error: 500");
  });
});
