import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SlackClient } from "../slack-client.js";

export function registerSearchTools(server: McpServer, client: SlackClient) {
  server.registerTool("search_messages", {
    title: "Search Messages",
    description:
      "Search Slack messages. Filter by query text, date range, user, and channel. Returns matching messages with context.",
    inputSchema: {
      query: z.string().describe("Search query text"),
      sort: z.enum(["timestamp", "relevance"]).optional().describe("Sort order (default: relevance)"),
      count: z.number().optional().describe("Number of results per page (default: 20)"),
      page: z.number().optional().describe("Page number (default: 1)"),
    },
  }, async ({ query, sort, count, page }) => {
    const params: Record<string, string> = { query };
    if (sort) params.sort = sort;
    if (count) params.count = String(count);
    if (page) params.page = String(page);

    const data = await client.call("search.modules.messages", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("search_channels", {
    title: "Search Channels",
    description:
      "Search Slack channels by name or description. Returns channel metadata including name, topic, purpose, and member count.",
    inputSchema: {
      query: z.string().describe("Search query for channel name or description"),
      count: z.number().optional().describe("Number of results (default: 20)"),
    },
  }, async ({ query, count }) => {
    const params: Record<string, string> = { query };
    if (count) params.count = String(count);

    const data = await client.call("search.modules.channels", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("search_users", {
    title: "Search Users",
    description:
      "Search Slack users by name, email, or user ID. Supports partial name matching. Returns user profiles and statuses.",
    inputSchema: {
      query: z.string().describe("Search query (name, email, or user ID)"),
      count: z.number().optional().describe("Number of results (default: 20)"),
    },
  }, async ({ query, count }) => {
    const params: Record<string, string> = { query };
    if (count) params.count = String(count);

    const data = await client.call("search.modules.people", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });
}
