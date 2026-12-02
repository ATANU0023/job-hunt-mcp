import { OAuthProvider, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp";
import { githubAuthHandler } from "./auth/github-handler";
import { createApplicationRepository } from "./db/application.repository";
import { registerAllTools } from "./mcp/register-tools";
import { AdzunaProvider } from "./providers/adzuna.provider";
import { GroqProvider } from "./providers/groq.provider";

export interface Env {
	job_hunt_db: D1Database;
	OAUTH_KV: KVNamespace;
	OAUTH_PROVIDER: OAuthHelpers;
	ADZUNA_APP_ID: string;
	ADZUNA_APP_KEY: string;
	GROQ_API_KEY: string;
	GROQ_MODEL?: string;
	GITHUB_CLIENT_ID: string;
	GITHUB_CLIENT_SECRET: string;
}

const mcpApiHandler = {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const props = ctx.props as { userId?: string; login?: string } | undefined;
		const userId = props?.userId ?? "";
		if (!userId) {
			return Response.json(
				{
					jsonrpc: "2.0",
					error: {
						code: -32001,
						message: "Unauthorized: missing user identity.",
					},
					id: null,
				},
				{ status: 401 },
			);
		}

		const handler = createMcpHandler(
			() => {
				const server = new McpServer({
					name: "job-hunt-mcp",
					version: "0.0.0",
				});

				const applicationRepository = createApplicationRepository(env.job_hunt_db);
				const adzunaProvider = new AdzunaProvider({
					appId: env.ADZUNA_APP_ID,
					appKey: env.ADZUNA_APP_KEY,
					country: "in",
				});
				const aiProvider = new GroqProvider({
					apiKey: env.GROQ_API_KEY,
					model: env.GROQ_MODEL || "openai/gpt-oss-120b",
				});

				registerAllTools(server, {
					applicationRepository,
					jobSearchProvider: adzunaProvider,
					aiProvider,
					userId,
				});

				return server;
			},
			{
				onerror: (error) => {
					console.error("MCP handler error:", error);
				},
			},
		);

		return handler(request, env, ctx);
	},
};

export default new OAuthProvider<Env>({
	apiRoute: "/mcp",
	apiHandler: mcpApiHandler,
	defaultHandler: githubAuthHandler,
	authorizeEndpoint: "/authorize",
	tokenEndpoint: "/token",
	clientRegistrationEndpoint: "/register",
	resourceMetadata: {
		resource: "https://job-hunt-mcp.atenix.workers.dev/mcp",
	},
});
