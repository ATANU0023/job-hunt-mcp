export interface JobSearchInput {
	query: string;
	location?: string;
	country: string;
	page: number;
	resultsPerPage: number;
}

export interface JobListing {
	id: string;
	title: string;
	company: string;
	location: string;
	description: string;
	url: string;
	createdAt: string | null;
	salaryMin: number | null;
	salaryMax: number | null;
	category: string | null;
	contractType: string | null;
}

export interface JobSearchResult {
	jobs: JobListing[];
	totalResults: number;
	page: number;
	resultsPerPage: number;
}

export interface JobSearchProvider {
	search(input: JobSearchInput): Promise<JobSearchResult>;
}

interface AdzunaJob {
	id: string | number;
	title?: string;
	company?: { display_name?: string };
	location?: { display_name?: string };
	description?: string;
	redirect_url?: string;
	created?: string;
	salary_min?: number;
	salary_max?: number;
	category?: { label?: string };
	contract_type?: string;
}

interface AdzunaResponse {
	count?: number;
	results?: AdzunaJob[];
}

interface AdzunaConfig {
	appId: string;
	appKey: string;
	country?: string;
}

export class AdzunaProvider implements JobSearchProvider {
	private readonly appId: string;
	private readonly appKey: string;
	private readonly country: string;

	constructor(config: AdzunaConfig) {
		this.appId = config.appId;
		this.appKey = config.appKey;
		this.country = config.country ?? "in";
	}

	async search(input: JobSearchInput): Promise<JobSearchResult> {
		if (!this.appId || !this.appKey) {
			throw new Error("Adzuna API credentials are missing");
		}
		const page = Math.max(1, input.page);
		const resultsPerPage = Math.min(50, Math.max(1, input.resultsPerPage));

		const url = new URL(`https://api.adzuna.com/v1/api/jobs/${this.country}/search/${page}`);

		url.searchParams.set("app_id", this.appId);
		url.searchParams.set("app_key", this.appKey);
		url.searchParams.set("what", input.query);
		url.searchParams.set("results_per_page", String(resultsPerPage));
		url.searchParams.set("content-type", "application/json");

		if (input.location) {
			url.searchParams.set("where", input.location);
		}

		const response = await fetch(url.toString(), {
			method: "GET",
			headers: {
				Accept: "application/json",
			},
			signal: AbortSignal.timeout(12_000),
		});

		if (!response.ok) {
			// Do not include the URL: it contains API credentials.
			throw new Error(`Adzuna API request failed with status ${response.status}`);
		}

		const data = (await response.json()) as AdzunaResponse;
		const results = Array.isArray(data.results) ? data.results : [];

		const jobs: JobListing[] = results.map((job) => ({
			id: String(job.id),
			title: job.title ?? "Untitled role",
			company: job.company?.display_name ?? "Unknown company",
			location: job.location?.display_name ?? "Not specified",
			description: job.description ?? "",
			url: job.redirect_url ?? "",
			createdAt: job.created ?? null,
			salaryMin: job.salary_min ?? null,
			salaryMax: job.salary_max ?? null,
			category: job.category?.label ?? null,
			contractType: job.contract_type ?? null,
		}));

		return {
			jobs,
			totalResults: data.count ?? jobs.length,
			page,
			resultsPerPage,
		};
	}
}
