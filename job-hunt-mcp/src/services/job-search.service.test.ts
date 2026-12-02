import { describe, it, expect, vi } from "vitest";
import { createJobSearchService, JobSearchServiceError } from "./job-search.service";
import type { JobSearchProvider, JobSearchResult } from "../providers/adzuna.provider";

const mockResult: JobSearchResult = {
	jobs: [
		{
			id: "123",
			title: "Backend Engineer",
			company: "Example Technologies",
			location: "Kolkata",
			description: "Node.js and TypeScript development",
			url: "https://example.com/job/123",
			createdAt: "2026-12-01T10:00:00Z",
			salaryMin: null,
			salaryMax: null,
			category: "IT Jobs",
			contractType: "permanent",
		},
	],
	totalResults: 1,
	page: 1,
	resultsPerPage: 10,
};

describe("Job Search Service", () => {
	const provider: JobSearchProvider = {
		search: vi.fn().mockResolvedValue(mockResult),
	};
	const service = createJobSearchService(provider);

	it("should search jobs successfully", async () => {
		const result = await service.search({
			query: "Backend Engineer",
		});

		expect(result.jobs).toHaveLength(1);
		expect(result.jobs[0].title).toBe("Backend Engineer");
	});

	it("should default page and result limit", async () => {
		await service.search({ query: "Node.js Developer" });

		expect(provider.search).toHaveBeenCalledWith(
			expect.objectContaining({
				page: 1,
				resultsPerPage: 10,
				country: "in",
			}),
		);
	});

	it("should reject an invalid search query", async () => {
		await expect(service.search({ query: "a" })).rejects.toBeInstanceOf(JobSearchServiceError);
	});

	it("should reject an excessive page size", async () => {
		await expect(
			service.search({
				query: "Developer",
				resultsPerPage: 100,
			}),
		).rejects.toBeInstanceOf(JobSearchServiceError);
	});

	it("should handle provider errors safely", async () => {
		const failingProvider: JobSearchProvider = {
			search: vi.fn().mockRejectedValue(new Error("Sensitive provider error")),
		};
		const failingService = createJobSearchService(failingProvider);

		await expect(failingService.search({ query: "Node Developer" })).rejects.toMatchObject({
			code: "JOB_SEARCH_FAILED",
			message: "Unable to search jobs right now. Please try again later.",
		});
	});
});
