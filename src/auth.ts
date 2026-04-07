const TOKEN_REGEX = /xoxc-[a-zA-Z0-9-]+/;

export class SlackAuth {
  private cookie: string;
  private workspace: string;
  private token: string | null = null;

  constructor(cookie: string, workspace: string, token?: string) {
    if (!cookie.startsWith("xoxd-")) {
      throw new Error("SLACK_COOKIE must start with xoxd-");
    }
    this.cookie = cookie;
    this.workspace = workspace;
    if (token) this.token = token;
  }

  async getToken(): Promise<string> {
    if (this.token) return this.token;
    this.token = await this.extractToken();
    return this.token;
  }

  getCookie(): string {
    return this.cookie;
  }

  getWorkspace(): string {
    return this.workspace;
  }

  clearToken(): void {
    this.token = null;
  }

  private async extractToken(): Promise<string> {
    // Try multiple URL formats — enterprise workspaces may use different patterns
    const urls = [
      `https://${this.workspace}.slack.com`,
      `https://${this.workspace}.enterprise.slack.com`,
      `https://app.slack.com`,
    ];

    let lastError: Error | null = null;

    for (const url of urls) {
      try {
        const resp = await fetch(url, {
          headers: { Cookie: `d=${this.cookie}` },
          redirect: "manual",
        });

        // Follow redirects manually to preserve the cookie header
        if (resp.status >= 300 && resp.status < 400) {
          const location = resp.headers.get("location");
          if (location) {
            const redirectResp = await fetch(location, {
              headers: { Cookie: `d=${this.cookie}` },
              redirect: "manual",
            });
            const body = await redirectResp.text();
            const match = body.match(TOKEN_REGEX);
            if (match) return match[0];
          }
          continue;
        }

        if (!resp.ok) {
          lastError = new Error(`HTTP ${resp.status} from ${url}`);
          continue;
        }

        const body = await resp.text();
        const match = body.match(TOKEN_REGEX);
        if (match) return match[0];
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }

    throw new Error(
      `Could not extract xoxc token. Tried: ${urls.join(", ")}. ` +
      `Last error: ${lastError?.message ?? "no token found in response"}. ` +
      `Check that SLACK_COOKIE is valid and SLACK_WORKSPACE is correct.`
    );
  }
}
