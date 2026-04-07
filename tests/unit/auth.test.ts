import { describe, it, expect, vi, beforeEach } from "vitest";
import { SlackAuth } from "../../src/auth.js";

describe("SlackAuth", () => {
  it("rejects cookies that don't start with xoxd-", () => {
    expect(() => new SlackAuth("bad-cookie", "workspace")).toThrow("must start with xoxd-");
  });

  it("stores cookie and workspace", () => {
    const auth = new SlackAuth("xoxd-test123", "myworkspace");
    expect(auth.getCookie()).toBe("xoxd-test123");
    expect(auth.getWorkspace()).toBe("myworkspace");
  });

  it("extracts xoxc token from workspace page", async () => {
    const mockHtml = `<html><script>var boot_data = {"api_token":"xoxc-abc123-def456"};</script></html>`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockHtml),
    }));

    const auth = new SlackAuth("xoxd-test123", "myworkspace");
    const token = await auth.getToken();
    expect(token).toBe("xoxc-abc123-def456");

    // Second call returns cached token
    const token2 = await auth.getToken();
    expect(token2).toBe("xoxc-abc123-def456");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("throws when no token found in page", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve("<html>no token here</html>"),
    }));

    const auth = new SlackAuth("xoxd-test123", "myworkspace");
    await expect(auth.getToken()).rejects.toThrow("Could not extract xoxc token");
  });

  it("throws on HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
    }));

    const auth = new SlackAuth("xoxd-test123", "myworkspace");
    await expect(auth.getToken()).rejects.toThrow("Failed to load workspace page: 403");
  });

  it("clearToken forces re-extraction on next getToken", async () => {
    const mockHtml = `<html>xoxc-token-one</html>`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockHtml),
    }));

    const auth = new SlackAuth("xoxd-test123", "myworkspace");
    await auth.getToken();
    auth.clearToken();
    await auth.getToken();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });
});
