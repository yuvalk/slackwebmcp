import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SlackClient } from "../slack-client.js";

export function registerMessagingTools(server: McpServer, client: SlackClient) {
  server.registerTool("send_message", {
    title: "Send Message",
    description:
      "Send a message to a Slack channel, DM, or thread. Supports plain text and Block Kit formatting.",
    inputSchema: {
      channel: z.string().describe("Channel ID, DM ID, or conversation ID"),
      text: z.string().describe("Message text (used as fallback if blocks are provided)"),
      thread_ts: z.string().optional().describe("Thread timestamp to reply in a thread"),
    },
  }, async ({ channel, text, thread_ts }) => {
    const params: Record<string, string> = { channel, text };
    if (thread_ts) params.thread_ts = thread_ts;

    const data = await client.call("chat.postMessage", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("draft_message", {
    title: "Draft Message",
    description:
      "Preview and format a message before sending. Returns the formatted message for review — does not send it.",
    inputSchema: {
      channel: z.string().describe("Target channel ID (for context)"),
      text: z.string().describe("Message text to preview"),
      thread_ts: z.string().optional().describe("Thread timestamp if replying to a thread"),
    },
  }, async ({ channel, text, thread_ts }) => {
    const preview = {
      action: "draft_preview",
      channel,
      text,
      thread_ts: thread_ts ?? null,
      note: "This is a preview. Use send_message to actually send it.",
    };
    return { content: [{ type: "text" as const, text: JSON.stringify(preview, null, 2) }] };
  });
}
