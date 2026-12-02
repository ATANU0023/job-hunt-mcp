import { z } from "zod";
import type { AIProvider } from "../providers/groq.provider";

export const ImproveResumeBulletSchema = z.object({
	originalBullet: z.string().trim().min(10).max(1200),
	targetRole: z.string().trim().min(2).max(120),
	jobDescription: z.string().trim().max(5000).optional(),
});

export class ResumeServiceError extends Error {
	constructor(
		message: string,
		public readonly code: string,
	) {
		super(message);
		this.name = "ResumeServiceError";
	}
}

export function createResumeService(ai: AIProvider) {
	return {
		async improveBullet(input: unknown) {
			const parsed = ImproveResumeBulletSchema.safeParse(input);

			if (!parsed.success) {
				throw new ResumeServiceError(
					parsed.error.issues
						.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
						.join("; "),
					"VALIDATION_ERROR",
				);
			}

			const { originalBullet, targetRole, jobDescription } = parsed.data;

			const instructions = `
You are an expert technical resume editor.
Improve the user's existing resume bullet for the target role.
Rules:
1. Preserve the original facts and meaning.
2. Never invent metrics, percentages, technologies, responsibilities, business impact, or achievements.
3. Use strong action verbs.
4. Make the bullet concise, professional, and ATS-friendly.
5. Include relevant keywords only when supported by the original content.
6. If a metric would improve the bullet but is missing, do not invent it.
7. Return only the improved resume bullet. Do not add explanations.
`.trim();

			const prompt = `
Target role: ${targetRole}
Job description: ${jobDescription || "Not provided"}
Original resume bullet: ${originalBullet}

Improve this bullet while preserving factual accuracy.
`.trim();

			try {
				const improvedBullet = await ai.generateText({
					instructions,
					input: prompt,
					maxOutputTokens: 350,
				});

				return {
					originalBullet,
					improvedBullet,
					targetRole,
				};
			} catch (error) {
				console.error("Resume improvement error:", error);
				throw new ResumeServiceError(
					"Unable to improve the resume bullet right now.",
					"AI_GENERATION_FAILED",
				);
			}
		},
	};
}
