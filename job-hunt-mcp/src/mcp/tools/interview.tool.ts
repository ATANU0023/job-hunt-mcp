import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { createInterviewService, InterviewServiceError } from "../../services/interview.service";
import type { AIProvider } from "../../providers/groq.provider";

export function registerInterviewTools(server: McpServer, ai: AIProvider) {
	const interviewService = createInterviewService(ai);

	server.registerTool(
		"generate_interview_questions",
		{
			title: "Generate Interview Questions",
			description:
				"Generate technical, practical, problem-solving and behavioral interview questions for a job role.",
			inputSchema: {
				role: z.string().min(2).max(120),
				skills: z.array(z.string().min(1).max(60)).min(1).max(20),
				experienceLevel: z.enum(["fresher", "junior", "mid", "senior"]),
				jobDescription: z.string().max(5000).optional(),
				questionCount: z.number().int().min(5).max(20).default(10),
			},
		},
		async (args) => {
			try {
				const result = await interviewService.generateQuestions(args);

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
								error instanceof InterviewServiceError
									? error.message
									: "Unable to generate interview questions.",
						},
					],
				};
			}
		},
	);

	return interviewService;
}
