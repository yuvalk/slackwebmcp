import { describe, it, expect, beforeAll } from "vitest";
import { SlackAuth } from "../../src/auth.js";
import { SlackClient } from "../../src/slack-client.js";

const cookie = process.env.SLACK_COOKIE;
const workspace = process.env.SLACK_WORKSPACE;
const enabled = process.env.SLACK_E2E === "1" && cookie && workspace;

describe.skipIf(!enabled)("E2E: Slack Web API", () => {
  let client: SlackClient;

  beforeAll(async () => {
    const auth = new SlackAuth(cookie!, workspace!);
    client = new SlackClient(auth);
  });

  it("authenticates successfully", async () => {
    const data = await client.call("auth.test");
    expect(data.ok).toBe(true);
    expect(data.user_id).toBeTruthy();
    console.log("Authenticated as:", data.user);
  });

  it("searches messages", async () => {
    const data = await client.call("search.modules.messages", { query: "hello", count: "3" });
    expect(data.ok).toBe(true);
    console.log("Search returned items");
  });

  it("searches channels", async () => {
    const data = await client.call("search.modules.channels", { query: "general", count: "3" });
    expect(data.ok).toBe(true);
  });

  it("searches users", async () => {
    const data = await client.call("search.modules.people", { query: "a", count: "3" });
    expect(data.ok).toBe(true);
  });

  it("reads a channel (requires SLACK_TEST_CHANNEL)", async () => {
    const channel = process.env.SLACK_TEST_CHANNEL;
    if (!channel) {
      console.log("Skipping: set SLACK_TEST_CHANNEL to a channel ID");
      return;
    }
    const data = await client.call("conversations.history", { channel, limit: "5" });
    expect(data.ok).toBe(true);
    expect(data.messages).toBeDefined();
  });

  it("reads user profile", async () => {
    // Get own user ID from auth.test, then fetch profile
    const authData = await client.call("auth.test");
    const data = await client.call("users.profile.get", { user: authData.user_id as string });
    expect(data.ok).toBe(true);
    expect(data.profile).toBeDefined();
  });
});
