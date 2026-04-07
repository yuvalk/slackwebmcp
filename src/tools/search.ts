import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SlackClient } from "../slack-client.js";

export function registerSearchTools(server: McpServer, client: SlackClient) {
  server.registerTool("search_messages", {
    title: "Search Messages",
    description:
      "Search Slack messages. Filter by query text, date range, user, and channel. Returns matching messages with context.",
    inputSchema: {
      query: z.string().describe("Search query text (supports Slack search syntax: from:user, in:channel, before:date, after:date)"),
      sort: z.enum(["timestamp", "relevance"]).optional().describe("Sort order (default: relevance)"),
      sort_dir: z.enum(["asc", "desc"]).optional().describe("Sort direction (default: desc)"),
      count: z.number().optional().describe("Number of results per page (default: 20, max: 100)"),
      page: z.number().optional().describe("Page number (default: 1)"),
    },
  }, async ({ query, sort, sort_dir, count, page }) => {
    const params: Record<string, string> = { query };
    if (sort) params.sort = sort;
    if (sort_dir) params.sort_dir = sort_dir;
    if (count) params.count = String(count);
    if (page) params.page = String(page);

    const data = await client.call("search.messages", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("search_channels", {
    title: "Search Channels",
    description:
      "Search Slack channels by name or description. Returns channel metadata including name, topic, purpose, and member count.",
    inputSchema: {
      query: z.string().describe("Search query for channel name or description"),
      limit: z.number().optional().describe("Number of results (default: 20, max: 1000)"),
      cursor: z.string().optional().describe("Pagination cursor from previous response"),
    },
  }, async ({ query, limit, cursor }) => {
    const params: Record<string, string> = {};
    // conversations.list doesn't have a search param — filter client-side
    // Use search.messages with "in:" prefix as a workaround, or list all and filter
    // For now, use the undocumented but functional search.all scoped to channels
    params.query = query;
    if (limit) params.count = String(limit);
    if (cursor) params.cursor = cursor;

    const data = await client.call("search.all", params);
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });

  server.registerTool("search_users", {
    title: "Search Users",
    description:
      "Search Slack users by name, email, or user ID. Supports partial name matching. Returns user profiles and statuses.",
    inputSchema: {
      query: z.string().describe("Search query (name, email, or user ID)"),
      count: z.number().optional().describe("Number of results (default: 100, max: 1000)"),
      cursor: z.string().optional().describe("Pagination cursor from previous response"),
    },
  }, async ({ query, count, cursor }) => {
    // users.list + client-side filter, or users.lookupByEmail for exact email
    // For partial matching, use the internal users.search endpoint
    const params: Record<string, string> = { query };
    if (count) params.count = String(count);
    if (cursor) params.cursor = cursor;

    // Try users.search first (works with xoxc tokens), fall back to search.all
    try {
      const data = await client.call("users.search", params);
      return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
    } catch {
      const data = await client.call("search.all", { query: `from:${query}` });
      return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
    }
  });
}
