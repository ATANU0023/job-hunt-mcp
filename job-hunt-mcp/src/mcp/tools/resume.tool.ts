import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { createResumeService, ResumeServiceError } from "../../services/resume.service";
import type { AIProvider } from "../../providers/groq.provider";

export function registerResumeTools(server: McpServer, ai: AIProvider) {
	const resumeService = createResumeService(ai);

	server.registerTool(
		"improve_resume_bullet",
		{
			title: "Improve Resume Bullet",
			description:
				"Improve an existing resume bullet for a target job role without inventing experience, metrics, or achievements.",
			inputSchema: {
				originalBullet: z.string().min(10).max(1200).describe("The existing resume bullet"),
				targetRole: z.string().min(2).max(120).describe("The target job title"),
				jobDescription: z
					.string()
					.max(5000)
					.optional()
					.describe("Optional target job description"),
			},
		},
		async (args) => {
			try {
				const result = await resumeService.improveBullet(args);

				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify(result, null, 2),
						},
					],
				};
			} catch (error) {
				return {
					isError: true,
					content: [
						{
							type: "text" as const,
							text:
								error instanceof ResumeServiceError
									? error.message
									: "Unable to improve the resume bullet.",
						},
					],
				};
			}
		},
	);

	return resumeService;
}
