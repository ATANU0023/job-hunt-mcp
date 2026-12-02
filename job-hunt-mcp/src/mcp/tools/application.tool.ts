import { z } from "zod";

import {
	ApplicationServiceError,
	ApplicationStatusSchema,
	createApplicationService,
	type ApplicationRepository,
} from "../../services/application.service";

import type { McpServer } from "@modelcontextprotocol/server";

type ApplicationService = ReturnType<typeof createApplicationService>;

/**
 * Convert service errors into readable MCP tool responses.
 */
function handleToolError(error: unknown) {
	const message =
		error instanceof ApplicationServiceError
			? error.message
			: "An unexpected error occurred while processing your request.";

	return {
		isError: true,
		content: [{ type: "text" as const, text: message }],
	};
}

/**
 * Register all application-related MCP tools.
 */
export function registerApplicationTools(
	server: McpServer,
	repository: ApplicationRepository,
	userId: string | null = null,
): ApplicationService {
	const service = createApplicationService(repository);

	// 1. Add application
	server.registerTool(
		"add_application",
		{
			title: "Add Job Application",
			description: "Save a job application with company, role, location, URL and notes.",
			inputSchema: z.object({
				company: z.string().min(1).max(150),
				role: z.string().min(1).max(150),
				location: z.string().max(150).optional(),
				jobUrl: z.string().url().optional(),
				notes: z.string().max(5000).optional(),
				status: ApplicationStatusSchema.optional(),
			}),
		},
		async (input) => {
			try {
				const application = await service.create(input, userId);

				return {
					content: [
						{
							type: "text",
							text: `Application saved successfully.\n\n${JSON.stringify(
								application,
								null,
								2,
							)}`,
						},
					],
				};
			} catch (error) {
				return handleToolError(error);
			}
		},
	);

	// 2. List applications
	server.registerTool(
		"list_applications",
		{
			title: "List Job Applications",
			description: "List saved job applications, optionally filtered by status.",
			inputSchema: z.object({
				status: ApplicationStatusSchema.optional(),
				limit: z.number().int().min(1).max(100).optional(),
				offset: z.number().int().min(0).optional(),
			}),
		},
		async (input) => {
			try {
				const applications = await service.list(input, userId);

				return {
					content: [
						{
							type: "text",
							text: applications.length
								? JSON.stringify(applications, null, 2)
								: "No job applications found.",
						},
					],
				};
			} catch (error) {
				return handleToolError(error);
			}
		},
	);

	// 3. Get application by ID
	server.registerTool(
		"get_application",
		{
			title: "Get Job Application",
			description: "Retrieve one job application using its ID.",
			inputSchema: z.object({
				id: z.number().int().positive(),
			}),
		},
		async ({ id }) => {
			try {
				const application = await service.getById(id, userId);

				return {
					content: [
						{
							type: "text",
							text: JSON.stringify(application, null, 2),
						},
					],
				};
			} catch (error) {
				return handleToolError(error);
			}
		},
	);

	// 4. Update application status
	server.registerTool(
		"update_application_status",
		{
			title: "Update Application Status",
			description:
				"Change a job application's status to saved, applied, interview, offer or rejected.",
			inputSchema: z.object({
				id: z.number().int().positive(),
				status: ApplicationStatusSchema,
			}),
		},
		async ({ id, status }) => {
			try {
				const application = await service.updateStatus(id, status, userId);

				return {
					content: [
						{
							type: "text",
							text: `Application status updated successfully.\n\n${JSON.stringify(
								application,
								null,
								2,
							)}`,
						},
					],
				};
			} catch (error) {
				return handleToolError(error);
			}
		},
	);

	// 5. Delete application
	server.registerTool(
		"delete_application",
		{
			title: "Delete Job Application",
			description: "Permanently delete a job application by its ID.",
			inputSchema: z.object({
				id: z.number().int().positive(),
			}),
		},
		async ({ id }) => {
			try {
				await service.delete(id, userId);

				return {
					content: [
						{
							type: "text",
							text: `Application ${id} deleted successfully.`,
						},
					],
				};
			} catch (error) {
				return handleToolError(error);
			}
		},
	);

	return service;
}
