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
    const token = await this.auth.getToken();
    const workspace = this.auth.getWorkspace();
    const url = `https://${workspace}.slack.com/api/${method}`;

    const form = new URLSearchParams();
    form.set("token", token);
    for (const [key, value] of Object.entries(params)) {
      form.set(key, value);
    }

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Cookie: `d=${this.auth.getCookie()}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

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
