import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SlackClient } from "../slack-client.js";

export function registerUserTools(server: McpServer, client: SlackClient) {
  server.registerTool("read_user_profile", {
    title: "Read User Profile",
    description:
      "Get a user's complete profile information including display name, email, status, title, and custom profile fields.",
    inputSchema: {
      user: z.string().describe("User ID (e.g. U01234ABCDE)"),
    },
  }, async ({ user }) => {
    const data = await client.call("users.profile.get", { user });
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  });
}
