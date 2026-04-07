import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { SlackAuth } from "../../src/auth.js";
import { SlackClient } from "../../src/slack-client.js";
import { registerSearchTools } from "../../src/tools/search.js";
import { registerMessagingTools } from "../../src/tools/messaging.js";
import { registerChannelTools } from "../../src/tools/channels.js";
import { registerUserTools } from "../../src/tools/users.js";
import { registerCanvasTools } from "../../src/tools/canvas.js";

function setup() {
  const auth = new SlackAuth("xoxd-test", "workspace");
  vi.spyOn(auth, "getToken").mockResolvedValue("xoxc-fake");
  vi.spyOn(auth, "getCookie").mockReturnValue("xoxd-test");
  vi.spyOn(auth, "getWorkspace").mockReturnValue("workspace");

  const slackClient = new SlackClient(auth);
  const callSpy = vi.spyOn(slackClient, "call");

  const server = new McpServer({ name: "test", version: "0.0.1" });
  registerSearchTools(server, slackClient);
  registerMessagingTools(server, slackClient);
  registerChannelTools(server, slackClient);
  registerUserTools(server, slackClient);
  registerCanvasTools(server);

  return { server, callSpy };
}

async function connectClient(server: McpServer) {
  const client = new Client({ name: "test-client", version: "0.0.1" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);
  return client;
}

describe("MCP Tools (functional)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("lists all 11 tools", async () => {
    const { server } = setup();
    const client = await connectClient(server);
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "create_canvas",
      "draft_message",
      "read_canvas",
      "read_channel",
      "read_thread",
      "read_user_profile",
      "search_channels",
      "search_messages",
      "search_users",
      "send_message",
      "update_canvas",
    ]);
  });

  it("search_messages passes params and returns result", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, items: [{ text: "hello" }] });
    const client = await connectClient(server);

    const result = await client.callTool({ name: "search_messages", arguments: { query: "hello", sort: "timestamp" } });
    expect(callSpy).toHaveBeenCalledWith("search.modules.messages", { query: "hello", sort: "timestamp" });
    const content = result.content as Array<{ type: string; text: string }>;
    expect(content[0].type).toBe("text");
    const parsed = JSON.parse(content[0].text);
    expect(parsed.ok).toBe(true);
    expect(parsed.items).toHaveLength(1);
  });

  it("search_channels calls correct endpoint", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, channels: [] });
    const client = await connectClient(server);

    await client.callTool({ name: "search_channels", arguments: { query: "general" } });
    expect(callSpy).toHaveBeenCalledWith("search.modules.channels", { query: "general" });
  });

  it("search_users calls correct endpoint", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, users: [] });
    const client = await connectClient(server);

    await client.callTool({ name: "search_users", arguments: { query: "john" } });
    expect(callSpy).toHaveBeenCalledWith("search.modules.people", { query: "john" });
  });

  it("send_message posts to channel", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, ts: "1234.5678" });
    const client = await connectClient(server);

    await client.callTool({ name: "send_message", arguments: { channel: "C123", text: "hi" } });
    expect(callSpy).toHaveBeenCalledWith("chat.postMessage", { channel: "C123", text: "hi" });
  });

  it("send_message includes thread_ts when provided", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, ts: "1234.5678" });
    const client = await connectClient(server);

    await client.callTool({ name: "send_message", arguments: { channel: "C123", text: "reply", thread_ts: "1111.2222" } });
    expect(callSpy).toHaveBeenCalledWith("chat.postMessage", { channel: "C123", text: "reply", thread_ts: "1111.2222" });
  });

  it("draft_message returns preview without calling Slack", async () => {
    const { server, callSpy } = setup();
    const client = await connectClient(server);

    const result = await client.callTool({ name: "draft_message", arguments: { channel: "C123", text: "draft text" } });
    expect(callSpy).not.toHaveBeenCalled();
    const content = result.content as Array<{ type: string; text: string }>;
    const parsed = JSON.parse(content[0].text);
    expect(parsed.action).toBe("draft_preview");
    expect(parsed.text).toBe("draft text");
  });

  it("read_channel retrieves history", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, messages: [{ text: "msg1" }] });
    const client = await connectClient(server);

    await client.callTool({ name: "read_channel", arguments: { channel: "C123", limit: 50 } });
    expect(callSpy).toHaveBeenCalledWith("conversations.history", { channel: "C123", limit: "50" });
  });

  it("read_thread retrieves replies", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, messages: [] });
    const client = await connectClient(server);

    await client.callTool({ name: "read_thread", arguments: { channel: "C123", ts: "1111.0000" } });
    expect(callSpy).toHaveBeenCalledWith("conversations.replies", { channel: "C123", ts: "1111.0000" });
  });

  it("read_user_profile fetches profile", async () => {
    const { server, callSpy } = setup();
    callSpy.mockResolvedValue({ ok: true, profile: { real_name: "John" } });
    const client = await connectClient(server);

    await client.callTool({ name: "read_user_profile", arguments: { user: "U123" } });
    expect(callSpy).toHaveBeenCalledWith("users.profile.get", { user: "U123" });
  });

  it("canvas tools return not-implemented message", async () => {
    const { server } = setup();
    const client = await connectClient(server);

    for (const tool of ["create_canvas", "update_canvas", "read_canvas"]) {
      const args = tool === "create_canvas" ? { title: "t" }
        : tool === "update_canvas" ? { canvas_id: "x", content: "y" }
        : { canvas_id: "x" };
      const result = await client.callTool({ name: tool, arguments: args });
      const content = result.content as Array<{ type: string; text: string }>;
      expect(content[0].text).toContain("not yet implemented");
    }
  });
});
