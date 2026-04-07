const TOKEN_REGEX = /xoxc-[a-zA-Z0-9-]+/;

export class SlackAuth {
  private cookie: string;
  private workspace: string;
  private token: string | null = null;

  constructor(cookie: string, workspace: string) {
    if (!cookie.startsWith("xoxd-")) {
      throw new Error("SLACK_COOKIE must start with xoxd-");
    }
    this.cookie = cookie;
    this.workspace = workspace;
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
    const url = `https://${this.workspace}.slack.com`;
    const resp = await fetch(url, {
      headers: { Cookie: `d=${this.cookie}` },
      redirect: "follow",
    });

    if (!resp.ok) {
      throw new Error(`Failed to load workspace page: ${resp.status} ${resp.statusText}`);
    }

    const body = await resp.text();
    const match = body.match(TOKEN_REGEX);
    if (!match) {
      throw new Error(
        "Could not extract xoxc token from workspace page. Check that SLACK_COOKIE is valid and not expired."
      );
    }

    return match[0];
  }
}
