export interface GenerateTextInput {
	instructions: string;
	input: string;
	maxOutputTokens?: number;
}

export interface AIProvider {
	generateText(params: GenerateTextInput): Promise<string>;
}

interface GroqConfig {
	apiKey: string;
	model: string;
}

interface GroqChatCompletionResponse {
	choices?: Array<{
		message?: {
			content?: string | null;
		};
	}>;
}

export class GroqProvider implements AIProvider {
	constructor(private readonly config: GroqConfig) {}

	async generateText(params: GenerateTextInput): Promise<string> {
		if (!this.config.apiKey) {
			throw new Error("Groq API key is missing");
		}

		if (!this.config.model) {
			throw new Error("Groq model is missing");
		}

		const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${this.config.apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model: this.config.model,
				messages: [
					{ role: "system", content: params.instructions },
					{ role: "user", content: params.input },
				],
				max_tokens: params.maxOutputTokens ?? 700,
			}),
			signal: AbortSignal.timeout(30_000),
		});

		if (!response.ok) {
			const errorBody = await response.text().catch(() => "");
			throw new Error(`Groq request failed with status ${response.status}: ${errorBody}`);
		}

		const data = (await response.json()) as GroqChatCompletionResponse;
		const text = data.choices?.[0]?.message?.content?.trim() ?? "";

		if (!text) {
			throw new Error("AI provider returned an empty response");
		}

		return text;
	}
}
