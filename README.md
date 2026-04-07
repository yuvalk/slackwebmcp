# slackwebmcp

A Model Context Protocol (MCP) server for Slack that uses browser session cookies instead of bot/user OAuth tokens. This enables Slack integration on enterprise accounts where the official Slack MCP server cannot be installed.

## How it works

Instead of requiring a Slack app installation (which many enterprise admins restrict), this server authenticates using the same cookie your browser uses when you're logged into Slack. It extracts a session token (`xoxc-...`) from the workspace page using your `d` cookie (`xoxd-...`), then makes API calls as your user.

## Available tools

| Tool | Description |
|------|-------------|
| `search_messages` | Search messages by query, date range, user, and channel |
| `search_channels` | Search channels by name or description |
| `search_users` | Search users by name, email, or user ID |
| `send_message` | Send a message to any channel, DM, or thread |
| `draft_message` | Preview and format a message before sending |
| `read_channel` | Read message history from a channel |
| `read_thread` | Read all messages in a thread |
| `read_user_profile` | Get a user's complete profile info and status |
| `create_canvas` | Create a canvas (not yet implemented) |
| `update_canvas` | Update a canvas (not yet implemented) |
| `read_canvas` | Read a canvas (not yet implemented) |

## Prerequisites

- Node.js 22+
- A Slack workspace you can log into via browser

## Installation

```bash
git clone https://github.com/yuvalk/slackwebmcp.git
cd slackwebmcp
npm install
npm run build
```

## Getting your Slack cookie

1. Open your Slack workspace in a browser (e.g. `https://myworkspace.slack.com`)
2. Open Developer Tools (F12) -> Application -> Storage -> Cookies
3. Find the cookie named `d` — its value starts with `xoxd-`
4. Copy the full value

The cookie is valid for approximately one year, though enterprise admins may configure shorter lifetimes.

## Configuration

The server is configured via environment variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `SLACK_COOKIE` | Yes | Your `d` cookie value (starts with `xoxd-`) |
| `SLACK_WORKSPACE` | Yes | Your workspace subdomain (e.g. `mycompany` for `mycompany.slack.com`) |

## Usage with Claude Code

Add to your MCP settings (`~/.claude/claude_desktop_config.json` or project `.mcp.json`):

```json
{
  "mcpServers": {
    "slack": {
      "command": "node",
      "args": ["/path/to/slackwebmcp/dist/index.js"],
      "env": {
        "SLACK_COOKIE": "xoxd-your-cookie-here",
        "SLACK_WORKSPACE": "your-workspace"
      }
    }
  }
}
```

## Usage with other MCP clients

The server communicates over stdio, so it works with any MCP client:

```bash
SLACK_COOKIE="xoxd-..." SLACK_WORKSPACE="mycompany" node dist/index.js
```

## Development

```bash
npm install
npm run build        # Compile TypeScript
npm test             # Run unit + functional tests
npm run test:watch   # Run tests in watch mode
```

### Running E2E tests

E2E tests hit a real Slack workspace and require credentials:

```bash
SLACK_E2E=1 \
SLACK_COOKIE="xoxd-..." \
SLACK_WORKSPACE="mycompany" \
SLACK_TEST_CHANNEL="C01234ABCDE" \
npm run test:e2e
```

## Security

- The `d` cookie is a full session credential — treat it like a password
- Never commit your cookie to version control
- All actions are performed as your user — anything you can do in the Slack UI, this server can do
- The cookie value is never logged by the server

## License

ISC
