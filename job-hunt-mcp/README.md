# Job Hunt MCP

A remote Model Context Protocol (MCP) server built with TypeScript on **Cloudflare Workers** and **Cloudflare D1** to help manage job hunting—searching job listings, tracking applications, improving resume bullets, and generating interview questions.

## Features & Tools

The server exposes 8 MCP tools over Streamable HTTP (`/mcp`):

| Tool | Description |
| --- | --- |
| `search_jobs` | Search job listings (via Adzuna) by role/skills, location, page, and results per page. |
| `add_application` | Save a job application (`company`, `role`, `location`, `jobUrl`, `notes`, `status`). |
| `list_applications` | List saved job applications with optional `status`, `limit`, and `offset` filters. |
| `get_application` | Retrieve a single job application by `id`. |
| `update_application_status` | Update status to `saved`, `applied`, `interview`, `offer`, or `rejected`. |
| `delete_application` | Permanently delete a job application by `id`. |
| `improve_resume_bullet` | Rewrite a resume bullet for a target role without inventing metrics or experience. |
| `generate_interview_questions` | Generate categorized interview questions (`fresher`, `junior`, `mid`, `senior`) for a role and skill set. |

## Tech Stack

- **Runtime:** Cloudflare Workers (`wrangler`, `agents/mcp`, `@modelcontextprotocol/server`)
- **Database:** Cloudflare D1 (`migrations/0001_create_applications.sql`)
- **Job Search API:** Adzuna Jobs API (`src/providers/adzuna.provider.ts`)
- **AI Provider:** Groq Chat Completions API (`src/providers/groq.provider.ts`)
- **Validation & Testing:** Zod v4, Vitest, TypeScript, oxlint, oxfmt

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Configure local environment variables
Create `.dev.vars` in the project root (already ignored by `.gitignore`):

```env
ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GITHUB_CLIENT_ID=your_github_oauth_app_client_id
GITHUB_CLIENT_SECRET=your_github_oauth_app_client_secret
```

For GitHub OAuth, create a **GitHub OAuth App** with Authorization callback URL:
- Local: `http://localhost:8787/callback`
- Production: `https://job-hunt-mcp.atenix.workers.dev/callback`

### 3. Apply local D1 migrations
```bash
npx wrangler d1 migrations apply job-hunt-db --local
```

### 4. Start the local server
```bash
npm run dev
```
The MCP endpoint will be available at `http://localhost:8787/mcp`.

### 5. Test with MCP Inspector
In a separate terminal:
```bash
npx @modelcontextprotocol/inspector
```
Connect using **Transport Type:** `Streamable HTTP` and **URL:** `http://localhost:8787/mcp`.

## Checks & Tests

```bash
npm run type-check
npm test
npx oxlint
```

## Deploy to Cloudflare (Step 33)

1. Set production secrets on your Worker:
   ```bash
   npx wrangler secret put ADZUNA_APP_ID
   npx wrangler secret put ADZUNA_APP_KEY
   npx wrangler secret put GROQ_API_KEY
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   ```
2. Apply D1 migrations to the remote database:
   ```bash
   npx wrangler d1 migrations apply job-hunt-db --remote
   ```
3. Deploy the Worker:
   ```bash
   npm run deploy
   ```
   Your production MCP endpoint will be `https://job-hunt-mcp.<your-subdomain>.workers.dev/mcp`.

## Connect Clients (Step 34)

### Claude Desktop
Edit your Claude Desktop config (`%APPDATA%\Claude\claude_desktop_config.json` on Windows, `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "job-hunt-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://job-hunt-mcp.atenix.workers.dev/mcp"
      ]
    }
  }
}
```
Restart Claude Desktop after saving.

### Cursor / Streamable HTTP Clients
Add to `.cursor/mcp.json` (or paste `https://job-hunt-mcp.atenix.workers.dev/mcp` in the Streamable HTTP URL field):

```json
{
  "mcpServers": {
    "job-hunt-mcp": {
      "url": "https://job-hunt-mcp.atenix.workers.dev/mcp"
    }
  }
}
```
*(If your Cursor version requires a stdio bridge, use the same `npx -y mcp-remote` configuration shown for Claude Desktop.)*

## Demo Prompts

Once connected in Claude Desktop or Cursor, try prompts like:
- *"Search for Backend Node.js Developer jobs in Kolkata and save the top 2 matches as `saved`."*
- *"Improve this resume bullet for a Backend Engineer role: 'Built REST APIs with Node.js and Express and integrated AI features.'"*
- *"Generate 8 junior-level interview questions for a Backend Engineer skilled in Node.js, TypeScript, and SQL."*
- *"List all my saved job applications and update application 1 to `applied`."*
