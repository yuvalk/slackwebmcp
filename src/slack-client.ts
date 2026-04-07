import { SlackAuth } from "./auth.js";

export interface SlackApiResponse {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
}

export class SlackClient {
  private auth: SlackAuth;

  constructor(auth: SlackAuth) {
    this.auth = auth;
  }

  async call(method: string, params: Record<string, string> = {}): Promise<SlackApiResponse> {
    let token: string;
    try {
      token = await this.auth.getToken();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Auth failed before calling ${method}: ${msg}`);
    }

    const workspace = this.auth.getWorkspace();
    const host = workspace.includes(".") ? workspace : `${workspace}.slack.com`;
    const url = `https://${host}/api/${method}`;

    const form = new URLSearchParams();
    form.set("token", token);
    for (const [key, value] of Object.entries(params)) {
      form.set(key, value);
    }

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "POST",
        headers: {
          Cookie: `d=${this.auth.getCookie()}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Slack API ${method} network error (${url}): ${msg}`);
    }

    if (!resp.ok) {
      throw new Error(`Slack API ${method} HTTP error: ${resp.status}`);
    }

    const data = (await resp.json()) as SlackApiResponse;

    if (!data.ok) {
      // Token may have expired — clear and let next call re-extract
      if (data.error === "invalid_auth" || data.error === "token_expired") {
        this.auth.clearToken();
      }
      throw new Error(`Slack API ${method} error: ${data.error}`);
    }

    return data;
  }
}
