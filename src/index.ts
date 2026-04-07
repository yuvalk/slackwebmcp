#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SlackAuth } from "./auth.js";
import { SlackClient } from "./slack-client.js";
import { registerSearchTools } from "./tools/search.js";
import { registerMessagingTools } from "./tools/messaging.js";
import { registerChannelTools } from "./tools/channels.js";
import { registerUserTools } from "./tools/users.js";
import { registerCanvasTools } from "./tools/canvas.js";

const cookie = process.env.SLACK_COOKIE;
const workspace = process.env.SLACK_WORKSPACE;
const token = process.env.SLACK_XOXC_TOKEN;

if (!cookie || !workspace) {
  console.error("Required environment variables: SLACK_COOKIE (xoxd-...), SLACK_WORKSPACE (subdomain or full domain)");
  console.error("Optional: SLACK_XOXC_TOKEN (xoxc-...) to skip automatic token extraction");
  process.exit(1);
}

const auth = new SlackAuth(cookie, workspace, token);
const client = new SlackClient(auth);

const server = new McpServer({
  name: "slackwebmcp",
  version: "1.0.0",
});

registerSearchTools(server, client);
registerMessagingTools(server, client);
registerChannelTools(server, client);
registerUserTools(server, client);
registerCanvasTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
