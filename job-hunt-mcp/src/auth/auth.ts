export interface AuthEnv {
	MCP_API_KEY?: string;
	MCP_AUTH_TOKENS?: string;
}

export type AuthResult =
	| { ok: true; userId: string }
	| { ok: false; status: number; message: string };

/**
 * Constant-time string comparison to avoid timing side-channels on tokens.
 */
function timingSafeEqual(a: string, b: string): boolean {
	const encoder = new TextEncoder();
	const aBytes = encoder.encode(a);
	const bBytes = encoder.encode(b);

	const maxLen = Math.max(aBytes.length, bBytes.length);
	let diff = aBytes.length ^ bBytes.length;

	for (let i = 0; i < maxLen; i++) {
		diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
	}

	return diff === 0;
}

function parseTokenMap(env: AuthEnv): Map<string, string> {
	const map = new Map<string, string>();

	if (env.MCP_AUTH_TOKENS) {
		try {
			const parsed = JSON.parse(env.MCP_AUTH_TOKENS) as unknown;
			if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
				for (const [token, userId] of Object.entries(parsed)) {
					if (
						typeof token === "string" &&
						token.length > 0 &&
						typeof userId === "string" &&
						userId.trim().length > 0
					) {
						map.set(token, userId.trim());
					}
				}
			}
		} catch {
			// Invalid JSON in MCP_AUTH_TOKENS; ignore so it fails closed below.
		}
	}

	if (env.MCP_API_KEY && env.MCP_API_KEY.length > 0) {
		if (!map.has(env.MCP_API_KEY)) {
			map.set(env.MCP_API_KEY, "owner");
		}
	}

	return map;
}

/**
 * Authenticate an incoming HTTP request using `Authorization: Bearer <token>`.
 * Fails closed if no tokens are configured.
 */
export function authenticateRequest(request: Request, env: AuthEnv): AuthResult {
	const tokenMap = parseTokenMap(env);
	if (tokenMap.size === 0) {
		return {
			ok: false,
			status: 500,
			message: "Server authentication is not configured.",
		};
	}

	const authHeader = request.headers.get("Authorization");
	if (!authHeader) {
		return {
			ok: false,
			status: 401,
			message: "Missing Authorization header.",
		};
	}

	const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
	const providedToken = match?.[1]?.trim();

	if (!providedToken) {
		return {
			ok: false,
			status: 401,
			message: "Invalid Authorization header format.",
		};
	}

	let matchedUserId: string | null = null;
	for (const [expectedToken, userId] of tokenMap.entries()) {
		if (timingSafeEqual(providedToken, expectedToken)) {
			matchedUserId = userId;
		}
	}

	if (!matchedUserId) {
		return {
			ok: false,
			status: 401,
			message: "Invalid or expired API token.",
		};
	}

	return { ok: true, userId: matchedUserId };
}
