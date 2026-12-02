import { z } from "zod";

export const ApplicationStatusSchema = z.enum([
    "saved",
    "applied",
    "interview",
    "offer",
    "rejected"
]);

export type ApplicationStatus = z.infer<
    typeof ApplicationStatusSchema
>

const CreateApplicationSchema = z.object({
    company: z.string().trim().min(1).max(150),
    role: z.string().trim().min(1).max(150),
    location: z.string().trim().max(150).optional(),
    jobUrl: z.string().url().optional(),
    notes: z.string().trim().max(5000).optional(),
    status: ApplicationStatusSchema.default("saved")
})

export type CreateApplicationInput = z.input<
    typeof CreateApplicationSchema
>;

export type Application = {
    id: number;
    user_id: string | null;
    company: string;
    role: string;
    location: string | null;
    status: ApplicationStatus;
    job_url: string | null;
    notes: string | null;
    applied_at: string | null;
    created_at: string;
    updated_at: string;
};

export type ApplicationListFilters = {
    status?: ApplicationStatus;
    limit?: number;
    offset?: number;
};

/**
 * Repository contract.
 *
 * Your application.repository.ts must implement these methods.
 * SQL queries belong in the repository, not this service.
 */
export interface ApplicationRepository {
    create(data: {
        userId: string | null;
        company: string;
        role: string;
        location: string | null;
        status: ApplicationStatus;
        jobUrl: string | null;
        notes: string | null;
        appliedAt: string | null;
    }): Promise<Application>;

    findMany(filters: {
        userId: string | null;
        status?: ApplicationStatus;
        limit: number;
        offset: number;
    }): Promise<Application[]>;

    findById(
        id: number,
        userId: string | null
    ): Promise<Application | null>;

    updateStatus(
        id: number,
        userId: string | null,
        status: ApplicationStatus
    ): Promise<Application | null>;

    delete(
        id: number,
        userId: string | null
    ): Promise<boolean>;
}

/**
 * Application-specific errors.
 */
export class ApplicationServiceError extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = "ApplicationServiceError";
    }
}

/**
 * Business logic for job applications.
 */
export function createApplicationService(
    repository: ApplicationRepository
) {
    return {
        /**
         * Create a new job application.
         */
        async create(
            input: CreateApplicationInput,
            userId: string | null = null
        ): Promise<Application> {
            const parsed = CreateApplicationSchema.safeParse(input);

            if (!parsed.success) {
                throw new ApplicationServiceError(
                    parsed.error.issues
                        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                        .join("; "),
                    "VALIDATION_ERROR"
                );
            }

            const data = parsed.data;

            try {
                const isApplied = data.status === "applied";

                return await repository.create({
                    userId,
                    company: data.company,
                    role: data.role,
                    location: data.location || null,
                    status: data.status,
                    jobUrl: data.jobUrl || null,
                    notes: data.notes || null,
                    appliedAt: isApplied
                        ? new Date().toISOString()
                        : null,
                });
            } catch (error) {
                if (error instanceof z.ZodError) {
                    throw new ApplicationServiceError(
                        "Invalid application details.",
                        "VALIDATION_ERROR"
                    );
                }

                throw new ApplicationServiceError(
                    "Unable to create the job application.",
                    "CREATE_APPLICATION_FAILED"
                );
            }
        },

        /**
         * List applications with optional status filtering.
         */
        async list(
            filters: ApplicationListFilters = {},
            userId: string | null = null
        ): Promise<Application[]> {
            const limit = Math.min(
                Math.max(filters.limit ?? 20, 1),
                100
            );

            const offset = Math.max(filters.offset ?? 0, 0);

            if (
                filters.status &&
                !ApplicationStatusSchema.safeParse(filters.status).success
            ) {
                throw new ApplicationServiceError(
                    "Invalid application status.",
                    "INVALID_STATUS"
                );
            }

            try {
                return await repository.findMany({
                    userId,
                    status: filters.status,
                    limit,
                    offset,
                });
            } catch {
                throw new ApplicationServiceError(
                    "Unable to retrieve job applications.",
                    "LIST_APPLICATIONS_FAILED"
                );
            }
        },

        /**
         * Get a single application.
         */
        async getById(
            id: number,
            userId: string | null = null
        ): Promise<Application> {
            if (!Number.isInteger(id) || id <= 0) {
                throw new ApplicationServiceError(
                    "Application ID must be a positive integer.",
                    "INVALID_APPLICATION_ID"
                );
            }

            try {
                const application = await repository.findById(
                    id,
                    userId
                );

                if (!application) {
                    throw new ApplicationServiceError(
                        "Job application not found.",
                        "APPLICATION_NOT_FOUND"
                    );
                }

                return application;
            } catch (error) {
                if (error instanceof ApplicationServiceError) {
                    throw error;
                }

                throw new ApplicationServiceError(
                    "Unable to retrieve the job application.",
                    "GET_APPLICATION_FAILED"
                );
            }
        },

        /**
         * Update application status.
         */
        async updateStatus(
            id: number,
            status: ApplicationStatus,
            userId: string | null = null
        ): Promise<Application> {
            if (!Number.isInteger(id) || id <= 0) {
                throw new ApplicationServiceError(
                    "Invalid application ID.",
                    "INVALID_APPLICATION_ID"
                );
            }

            const parsedStatus =
                ApplicationStatusSchema.safeParse(status);

            if (!parsedStatus.success) {
                throw new ApplicationServiceError(
                    "Invalid application status.",
                    "INVALID_STATUS"
                );
            }

            try {
                const updated = await repository.updateStatus(
                    id,
                    userId,
                    parsedStatus.data
                );

                if (!updated) {
                    throw new ApplicationServiceError(
                        "Job application not found.",
                        "APPLICATION_NOT_FOUND"
                    );
                }

                return updated;
            } catch (error) {
                if (error instanceof ApplicationServiceError) {
                    throw error;
                }

                throw new ApplicationServiceError(
                    "Unable to update application status.",
                    "UPDATE_APPLICATION_FAILED"
                );
            }
        },

        /**
         * Delete an application.
         */
        async delete(
            id: number,
            userId: string | null = null
        ): Promise<void> {
            if (!Number.isInteger(id) || id <= 0) {
                throw new ApplicationServiceError(
                    "Invalid application ID.",
                    "INVALID_APPLICATION_ID"
                );
            }

            try {
                const deleted = await repository.delete(id, userId);

                if (!deleted) {
                    throw new ApplicationServiceError(
                        "Job application not found.",
                        "APPLICATION_NOT_FOUND"
                    );
                }
            } catch (error) {
                if (error instanceof ApplicationServiceError) {
                    throw error;
                }

                throw new ApplicationServiceError(
                    "Unable to delete the job application.",
                    "DELETE_APPLICATION_FAILED"
                );
            }
        },
    };
}