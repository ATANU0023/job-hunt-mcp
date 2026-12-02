import { z } from "zod";
import type { AIProvider } from "../providers/groq.provider";

export const GenerateInterviewQuestionsSchema = z.object({
	role: z.string().trim().min(2).max(120),
	skills: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
	experienceLevel: z.enum(["fresher", "junior", "mid", "senior"]),
	jobDescription: z.string().trim().max(5000).optional(),
	questionCount: z.number().int().min(5).max(20).default(10),
});

export class InterviewServiceError extends Error {
	constructor(
		message: string,
		public readonly code: string,
	) {
		super(message);
		this.name = "InterviewServiceError";
	}
}

export function createInterviewService(ai: AIProvider) {
	return {
		async generateQuestions(input: unknown) {
			const parsed = GenerateInterviewQuestionsSchema.safeParse(input);

			if (!parsed.success) {
				throw new InterviewServiceError(
					parsed.error.issues
						.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
						.join("; "),
					"VALIDATION_ERROR",
				);
			}

			const { role, skills, experienceLevel, jobDescription, questionCount } = parsed.data;

			const instructions = `
You are an experienced technical interviewer.
Generate realistic interview questions for the given role.
Requirements:
1. Match the questions to the requested experience level.
2. Cover the supplied skills.
3. Include a mix of conceptual, practical, and problem-solving questions.
4. Avoid repetitive questions.
5. Do not assume technologies that were not supplied.
6. Include a concise explanation of what each question evaluates.
7. Return valid JSON only, using this structure:
{
  "questions": [
    {
      "question": "Question text",
      "category": "Technical | Practical | Problem Solving | Behavioral",
      "difficulty": "Easy | Medium | Hard",
      "whatItEvaluates": "Short explanation"
    }
  ]
}
`.trim();

			const prompt = `
Role: ${role}
Experience level: ${experienceLevel}
Skills: ${skills.join(", ")}
Number of questions: ${questionCount}
Job description: ${jobDescription ?? "Not provided"}

Generate the interview questions.
`.trim();

			try {
				const output = await ai.generateText({
					instructions,
					input: prompt,
					maxOutputTokens: 2500,
				});

				const jsonStart = output.indexOf("{");
				const jsonEnd = output.lastIndexOf("}");

				if (jsonStart < 0 || jsonEnd <= jsonStart) {
					throw new Error("Invalid AI JSON response");
				}

				const parsedOutput = JSON.parse(output.slice(jsonStart, jsonEnd + 1));

				if (!parsedOutput || !Array.isArray(parsedOutput.questions)) {
					throw new Error("Missing questions in AI response");
				}

				const questions = parsedOutput.questions
					.filter(
						(item: unknown) =>
							typeof item === "object" &&
							item !== null &&
							typeof (item as { question?: unknown }).question === "string",
					)
					.slice(0, questionCount);

				if (questions.length === 0) {
					throw new Error("No valid questions generated");
				}

				return {
					role,
					experienceLevel,
					questions,
					count: questions.length,
				};
			} catch (error) {
				console.error("Interview generation error:", error);
				throw new InterviewServiceError(
					"Unable to generate interview questions right now.",
					"INTERVIEW_GENERATION_FAILED",
				);
			}
		},
	};
}
