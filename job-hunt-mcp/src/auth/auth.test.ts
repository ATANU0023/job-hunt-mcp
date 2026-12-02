import { describe, it, expect } from "vitest";
import { authenticateRequest } from "./auth";

describe("authenticateRequest", () => {
	it("fails closed when no auth tokens are configured", () => {
		const req = new Request("http://localhost:8787/mcp", {
			method: "POST",
			headers: { Authorization: "Bearer anything" },
		});

		const result = authenticateRequest(req, {});
		expect(result).toEqual({
			ok: false,
			status: 500,
			message: "Server authentication is not configured.",
		});
	});

	it("rejects requests without an Authorization header", () => {
		const req = new Request("http://localhost:8787/mcp", {
			method: "POST",
		});

		const result = authenticateRequest(req, { MCP_API_KEY: "secret-123" });
		expect(result).toEqual({
			ok: false,
			status: 401,
			message: "Missing Authorization header.",
		});
	});

	it("rejects invalid Bearer tokens", () => {
		const req = new Request("http://localhost:8787/mcp", {
			method: "POST",
			headers: { Authorization: "Bearer wrong-token" },
		});

		const result = authenticateRequest(req, { MCP_API_KEY: "secret-123" });
		expect(result).toEqual({
			ok: false,
			status: 401,
			message: "Invalid or expired API token.",
		});
	});

	it("authenticates single-owner MCP_API_KEY", () => {
		const req = new Request("http://localhost:8787/mcp", {
			method: "POST",
			headers: { Authorization: "Bearer secret-123" },
		});

		const result = authenticateRequest(req, { MCP_API_KEY: "secret-123" });
		expect(result).toEqual({
			ok: true,
			userId: "owner",
		});
	});

	it("maps distinct tokens to distinct userIds via MCP_AUTH_TOKENS", () => {
		const env = {
			MCP_AUTH_TOKENS: JSON.stringify({
				"token-alice": "alice",
				"token-bob": "bob",
			}),
		};

		const aliceRes = authenticateRequest(
			new Request("http://localhost:8787/mcp", {
				headers: { Authorization: "Bearer token-alice" },
			}),
			env,
		);
		const bobRes = authenticateRequest(
			new Request("http://localhost:8787/mcp", {
				headers: { Authorization: "Bearer token-bob" },
			}),
			env,
		);

		expect(aliceRes).toEqual({ ok: true, userId: "alice" });
		expect(bobRes).toEqual({ ok: true, userId: "bob" });
	});
});
