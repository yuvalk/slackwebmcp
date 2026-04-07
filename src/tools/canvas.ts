import { z } from "zod/v4";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerCanvasTools(server: McpServer) {
  const notImplemented = {
    content: [{
      type: "text" as const,
      text: "Canvas tools are not yet implemented. They require reverse-engineering Slack's Quip-based canvas subsystem. Please provide browser network recordings for these operations.",
    }],
  };

  server.registerTool("create_canvas", {
    title: "Create Canvas",
    description: "Create a new Slack canvas document. (Not yet implemented — requires browser recording)",
    inputSchema: {
      title: z.string().describe("Canvas title"),
      content: z.string().optional().describe("Initial canvas content in markdown"),
      channel: z.string().optional().describe("Channel to share the canvas in"),
    },
  }, async () => notImplemented);

  server.registerTool("update_canvas", {
    title: "Update Canvas",
    description: "Update an existing Slack canvas. (Not yet implemented — requires browser recording)",
    inputSchema: {
      canvas_id: z.string().describe("Canvas ID to update"),
      content: z.string().describe("New canvas content"),
    },
  }, async () => notImplemented);

  server.registerTool("read_canvas", {
    title: "Read Canvas",
    description: "Read a Slack canvas and export as markdown. (Not yet implemented — requires browser recording)",
    inputSchema: {
      canvas_id: z.string().describe("Canvas ID to read"),
    },
  }, async () => notImplemented);
}
