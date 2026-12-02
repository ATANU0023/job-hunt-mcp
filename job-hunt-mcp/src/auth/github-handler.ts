import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

export interface GitHubOAuthEnv {
	OAUTH_KV: KVNamespace;
	OAUTH_PROVIDER: OAuthHelpers;
	GITHUB_CLIENT_ID: string;
	GITHUB_CLIENT_SECRET: string;
}

interface GitHubTokenResponse {
	access_token?: string;
	error?: string;
	error_description?: string;
}

interface GitHubUser {
	id: number;
	login: string;
	name?: string | null;
}

const STATE_KEY_PREFIX = "oauth_state:";
const STATE_TTL_SECONDS = 600;

export const githubAuthHandler: ExportedHandler<GitHubOAuthEnv> = {
	async fetch(request: Request, env: GitHubOAuthEnv): Promise<Response> {
		const url = new URL(request.url);

		if (request.method === "GET" && url.pathname === "/authorize") {
			if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
				return new Response("GitHub OAuth is not configured on this server.", {
					status: 500,
				});
			}

			const oauthReqInfo = await env.OAUTH_PROVIDER.parseAuthRequest(request);
			if (!oauthReqInfo.clientId) {
				return new Response("Invalid OAuth request.", { status: 400 });
			}

			const state = crypto.randomUUID();
			await env.OAUTH_KV.put(`${STATE_KEY_PREFIX}${state}`, JSON.stringify(oauthReqInfo), {
				expirationTtl: STATE_TTL_SECONDS,
			});

			const githubAuthUrl = new URL("https://github.com/login/oauth/authorize");
			githubAuthUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
			githubAuthUrl.searchParams.set(
				"redirect_uri",
				new URL("/callback", url.origin).toString(),
			);
			githubAuthUrl.searchParams.set("scope", "read:user");
			githubAuthUrl.searchParams.set("state", state);

			return Response.redirect(githubAuthUrl.toString(), 302);
		}

		if (request.method === "GET" && url.pathname === "/callback") {
			const code = url.searchParams.get("code");
			const state = url.searchParams.get("state");

			if (!code || !state) {
				return new Response("Missing code or state.", { status: 400 });
			}

			const stateKey = `${STATE_KEY_PREFIX}${state}`;
			const storedRequest = await env.OAUTH_KV.get(stateKey);
			await env.OAUTH_KV.delete(stateKey);

			if (!storedRequest) {
				return new Response("Invalid or expired OAuth state.", {
					status: 400,
				});
			}

			const oauthReqInfo = JSON.parse(storedRequest);

			const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
				method: "POST",
				headers: {
					Accept: "application/json",
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					client_id: env.GITHUB_CLIENT_ID,
					client_secret: env.GITHUB_CLIENT_SECRET,
					code,
					redirect_uri: new URL("/callback", url.origin).toString(),
				}),
			});

			if (!tokenRes.ok) {
				return new Response("Failed to exchange GitHub code.", {
					status: 502,
				});
			}

			const tokenData = (await tokenRes.json()) as GitHubTokenResponse;
			if (!tokenData.access_token) {
				return new Response(
					tokenData.error_description || "GitHub did not return an access token.",
					{ status: 400 },
				);
			}

			const userRes = await fetch("https://api.github.com/user", {
				headers: {
					Authorization: `Bearer ${tokenData.access_token}`,
					Accept: "application/vnd.github+json",
					"User-Agent": "job-hunt-mcp",
				},
			});

			if (!userRes.ok) {
				return new Response("Failed to fetch GitHub user profile.", {
					status: 502,
				});
			}

			const user = (await userRes.json()) as GitHubUser;
			const userId = `github-${user.id}`;

			const { redirectTo } = await env.OAUTH_PROVIDER.completeAuthorization({
				request: oauthReqInfo,
				userId,
				metadata: {
					label: user.login,
				},
				scope: oauthReqInfo.scope,
				props: {
					userId,
					login: user.login,
				},
			});

			return Response.redirect(redirectTo, 302);
		}

		if (url.pathname === "/") {
			return new Response(
				"Job Hunt MCP Server is running. Connect your MCP client to /mcp.",
				{ status: 200 },
			);
		}

		return new Response("Not Found", { status: 404 });
	},
};
