import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";

import { createJobSearchService, JobSearchServiceError } from "../../services/job-search.service";

import type { JobSearchProvider } from "../../providers/adzuna.provider";

export function registerJobSearchTools(server: McpServer, provider: JobSearchProvider) {
	const jobSearchService = createJobSearchService(provider);

	server.registerTool(
		"search_jobs",
		{
			title: "Search Jobs",
			description:
				"Search job listings by role, skills, and location. Returns job titles, companies, locations, descriptions, salary details when available, and application links.",
			inputSchema: {
				query: z
					.string()
					.min(2)
					.max(120)
					.describe("Job title or skills, e.g. Backend Engineer Node.js"),
				location: z
					.string()
					.max(100)
					.optional()
					.describe("Location, e.g. Kolkata or Remote"),
				page: z.number().int().min(1).max(50).default(1).describe("Page number"),
				resultsPerPage: z
					.number()
					.int()
					.min(1)
					.max(50)
					.default(10)
					.describe("Number of jobs to return"),
			},
		},
		async (args) => {
			try {
				const result = await jobSearchService.search(args);

				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify(result, null, 2),
						},
					],
				};
			} catch (error) {
				const message =
					error instanceof JobSearchServiceError
						? error.message
						: "An unexpected error occurred while searching jobs.";

				return {
					isError: true,
					content: [
						{
							type: "text" as const,
							text: message,
						},
					],
				};
			}
		},
	);

	return jobSearchService;
}
