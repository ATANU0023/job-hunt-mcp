
import { z } from "zod";
import {
    type JobSearchProvider,
    type JobSearchResult,
} from "../providers/adzuna.provider";

export const JobSearchSchema = z.object({
    query: z.string().trim().min(2).max(120),
    location: z.string().trim().max(100).optional(),
    page: z.number().int().min(1).max(50).default(1),
    resultsPerPage: z.number().int().min(1).max(50).default(10),
});

export type JobSearchInput = z.infer<typeof JobSearchSchema>;

export class JobSearchServiceError extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = "JobSearchServiceError";
    }
}

export function createJobSearchService(
    provider: JobSearchProvider
) {
    return {
        async search(input: unknown): Promise<JobSearchResult> {
            const parsed = JobSearchSchema.safeParse(input);

            if (!parsed.success) {
                throw new JobSearchServiceError(
                    parsed.error.issues
                        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                        .join("; "),
                    "VALIDATION_ERROR"
                );
            }

            try {
                return await provider.search({
                    ...parsed.data,
                    country: "in",
                });
            } catch (error) {
                if (error instanceof JobSearchServiceError) {
                    throw error;
                }

                console.error("Job search error:", error);

                throw new JobSearchServiceError(
                    "Unable to search jobs right now. Please try again later.",
                    "JOB_SEARCH_FAILED"
                );
            }
        },
    };
}
