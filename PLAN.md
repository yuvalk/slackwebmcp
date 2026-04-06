# Slack Web MCP Server — Implementation Plan

## Overview

An MCP server that replicates the official Slack MCP server's capabilities but uses browser session cookies (`xoxd`/`xoxc`) instead of bot/user OAuth tokens. This enables use on enterprise accounts where the official MCP server cannot be installed.

## Authentication Model

Slack's web client uses a **cookie-bound token** system:

1. **`d` cookie** (`xoxd-...`) — long-lived session cookie from the browser
2. **`xoxc-...` token** — session token extracted by loading the workspace page with the `d` cookie
3. API calls send the `xoxc` token in the request body + `d` cookie as an HTTP cookie

### Token Bootstrap Flow

```
User provides SLACK_COOKIE (xoxd-...) + SLACK_WORKSPACE
    → Server fetches https://<workspace>.slack.com with cookie
    → Extracts xoxc-... token from response
    → All subsequent API calls use both xoxd cookie + xoxc token
```

## Tools

### Ready to Implement

| # | Tool | Slack API Endpoint(s) | Description |
|---|------|----------------------|-------------|
| 1 | `search_messages` | `search.modules.messages` | Search messages with filters (date, user, content type) |
| 2 | `search_channels` | `search.modules.channels` or Edge `channels/search` | Search channels by name/description |
| 3 | `search_users` | `search.modules.people` or Edge `users/search` | Search users by name, email, user ID |
| 4 | `send_message` | `chat.postMessage` | Send a message to any conversation |
| 5 | `draft_message` | Local only | Format and preview a message before sending |
| 6 | `read_channel` | `conversations.history` | Read message history of a channel |
| 7 | `read_thread` | `conversations.replies` | Read a full threaded conversation |
| 8 | `read_user_profile` | `users.profile.get` or Edge `users/info` | Get complete user profile info and status |

### Deferred (Needs Browser Recording)

| # | Tool | Why Deferred |
|---|------|-------------|
| 9 | `create_canvas` | Uses Quip subsystem with separate OAuth + CRDT |
| 10 | `update_canvas` | Uses Quip subsystem with separate OAuth + CRDT |
| 11 | `read_canvas` | Uses `canvas/collab/controller-init` + Quip API |

Canvas tools use a completely separate Quip-based system (`slack-prod.onquip.com`) with its own OAuth tokens (12h TTL), CRDT state, and WebSocket connections. Browser network recordings are needed to reverse-engineer these flows.

## Architecture

```
slackwebmcp/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── auth.ts               # Cookie/token management (xoxd -> xoxc)
│   ├── slack-client.ts       # HTTP client wrapping Slack web APIs
│   └── tools/
│       ├── search.ts         # search_messages, search_channels, search_users
│       ├── messaging.ts      # send_message, draft_message
│       ├── channels.ts       # read_channel, read_thread
│       ├── users.ts          # read_user_profile
│       └── canvas.ts         # create/update/read canvas (stub)
├── package.json
├── tsconfig.json
└── README.md
```

**Tech stack:** TypeScript, `@modelcontextprotocol/sdk`, `node-fetch`

**Configuration (env vars):**
- `SLACK_COOKIE` — the `xoxd-...` value from browser
- `SLACK_WORKSPACE` — workspace subdomain (e.g. `mycompany`)

## API Details

### Authentication for All Requests

```
POST https://<workspace>.slack.com/api/<method>
Content-Type: multipart/form-data
Cookie: d=<xoxd-...>

token=<xoxc-...>&<other params>
```

### Endpoint Specifics

**search_messages** — `POST /api/search.modules.messages`
- Params: `query`, `sort` (timestamp/relevance), `page`, `count`
- Returns: messages with metadata, highlights, pagination

**search_channels** — `POST /api/search.modules.channels`
- Params: `query`, `count`
- Returns: channel list with metadata (name, topic, member count)

**search_users** — `POST /api/search.modules.people`
- Params: `query`, `count`
- Returns: user list with profile info and status

**send_message** — `POST /api/chat.postMessage`
- Params: `channel`, `text`, `blocks` (optional Block Kit), `thread_ts` (optional)
- Returns: message timestamp and channel

**read_channel** — `POST /api/conversations.history`
- Params: `channel`, `limit`, `oldest`, `latest`, `cursor`
- Returns: messages array with pagination cursor

**read_thread** — `POST /api/conversations.replies`
- Params: `channel`, `ts` (thread parent timestamp), `limit`, `cursor`
- Returns: threaded messages array

**read_user_profile** — `POST /api/users.profile.get`
- Params: `user` (user ID)
- Returns: profile fields, status, email, custom fields

## Implementation Order

1. **Auth module** (`auth.ts`) — cookie storage, xoxc token extraction, token refresh
2. **HTTP client** (`slack-client.ts`) — base request wrapper with auth, error handling
3. **Read tools** (`channels.ts`, `users.ts`) — read_channel, read_thread, read_user_profile
4. **Search tools** (`search.ts`) — search_messages, search_channels, search_users
5. **Messaging tools** (`messaging.ts`) — send_message, draft_message
6. **MCP server** (`index.ts`) — wire everything up as MCP tools
7. **Canvas stubs** (`canvas.ts`) — placeholder tools returning "not yet implemented"

## Security Considerations

- `SLACK_COOKIE` is a full session credential — treat it like a password
- Never log the cookie or token values
- The xoxc token should be refreshed if API calls return auth errors
- Cookie expiry is ~1 year (as of Dec 2025), but enterprise admins may shorten it

## Open Questions

1. **Workspace URL format** — `yourcompany.slack.com` vs `yourcompany.enterprise.slack.com`?
2. **Edge API vs Workspace API** — Edge API is faster for reads but needs enterprise ID
3. **Rate limiting** — Web client rate limits are undocumented; may need empirical testing
4. **Canvas recording** — User to provide browser network recordings when ready

## References

- [Retrieving and Using Slack Cookies for Authentication](https://www.papermtn.co.uk/retrieving-and-using-slack-cookies-for-authentication/)
- [Reverse-engineered Slack Web App System Design](https://gist.github.com/sshh12/4cca8d6698be3c80e9232b68586b7924)
- [Official Slack MCP Server Docs](https://docs.slack.dev/ai/slack-mcp-server/)
