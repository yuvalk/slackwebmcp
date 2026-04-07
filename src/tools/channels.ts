import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SlackClient } from "../slack-client.js";

export function registerChannelTools(server: McpServer, client: SlackClient) {
  server.registerTool("read_channel", {
    title: "Read Channel",
    description:
      "Read message history from a Slack channel. Returns messages in chronological order with pagination support.",
    inputSchema: {
      channel: z.string().describe("Channel ID"),
      limit: z.number().optional().describe("Number of messages to retrieve (default: 100, max: 1000)"),
      oldest: z.string().optional().describe("Only messages after this Unix timestamp"),
      latest: z.string().optional().describe("Only messages before this Unix timestamp"),
      cursor: z.string().optional().describe("Pagination cursor from previous response"),
    },
  }, async ({ channel, limit, oldest, latest, cursor }) => {
    const params: Record<string, string> = { channel };
    if (limit) params.limit = String(limit);
    if (oldest) params.oldest = oldest;
    if (latest) params.latest = latest;
    if (cursor) params.cursor = cursor;

    const data = await client.call("conversations.history", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("read_thread", {
    title: "Read Thread",
    description:
      "Read all messages in a Slack thread. Returns the parent message and all replies.",
    inputSchema: {
      channel: z.string().describe("Channel ID where the thread exists"),
      ts: z.string().describe("Timestamp of the thread's parent message"),
      limit: z.number().optional().describe("Number of replies to retrieve (default: 100)"),
      cursor: z.string().optional().describe("Pagination cursor from previous response"),
    },
  }, async ({ channel, ts, limit, cursor }) => {
    const params: Record<string, string> = { channel, ts };
    if (limit) params.limit = String(limit);
    if (cursor) params.cursor = cursor;

    const data = await client.call("conversations.replies", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });
}
