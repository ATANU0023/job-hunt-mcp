import type { McpServer } from "@modelcontextprotocol/server";
import { registerApplicationTools } from "./tools/application.tool";
import { registerJobSearchTools } from "./tools/job-search.tool";
import { registerResumeTools } from "./tools/resume.tool";
import { registerInterviewTools } from "./tools/interview.tool";
import type { ApplicationRepository } from "../services/application.service";
import type { JobSearchProvider } from "../providers/adzuna.provider";
import type { AIProvider } from "../providers/groq.provider";

interface ToolDependencies {
	applicationRepository: ApplicationRepository;
	jobSearchProvider: JobSearchProvider;
	aiProvider: AIProvider;
	userId: string;
}

export function registerAllTools(server: McpServer, dependencies: ToolDependencies) {
	registerApplicationTools(server, dependencies.applicationRepository, dependencies.userId);
	registerJobSearchTools(server, dependencies.jobSearchProvider);
	registerResumeTools(server, dependencies.aiProvider);
	registerInterviewTools(server, dependencies.aiProvider);
}
