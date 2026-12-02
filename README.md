# job-hunt-mcp

## Connect & Use Job Hunt MCP

**MCP Server URL:** `https://job-hunt-mcp.atenix.workers.dev/mcp`  
**Authentication:** GitHub OAuth 2.1 (opens automatically in your browser on first connect—no manual API keys required; each user's saved applications are isolated by their GitHub account).

---

### 1. Claude Desktop (Free & Paid)

1. Open your Claude Desktop config file:
   - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
   - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
2. Add the server:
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
3. Restart Claude Desktop and authorize with GitHub when prompted in your browser.

---

### 2. Claude Web (claude.ai)

1. Go to **Settings → Connectors → Add custom connector**.
2. Enter:
   - **Name:** `Job Hunt MCP`
   - **Remote MCP server URL:** `https://job-hunt-mcp.atenix.workers.dev/mcp`
3. Click **Add** / **Connect** and complete the GitHub login prompt.

---

### 3. Cursor

1. Open `.cursor/mcp.json` in your project (or `~/.cursor/mcp.json` globally).
2. Add:
   ```json
   {
     "mcpServers": {
       "job-hunt-mcp": {
         "url": "https://job-hunt-mcp.atenix.workers.dev/mcp"
       }
     }
   }
   ```
3. Save the file, click **Connect** / **Needs authentication** in Cursor's MCP settings, and authorize with GitHub.

---

### 4. ChatGPT (Plus / Pro / Team / Enterprise)

> Note: Custom MCP connectors require Developer Mode, which is available on paid ChatGPT plans.

1. Open **Settings → Apps & Connectors** (enable **Developer mode** under Advanced settings if needed).
2. Click **Create** and enter:
   - **Name:** `Job Hunt MCP`
   - **MCP Server URL:** `https://job-hunt-mcp.atenix.workers.dev/mcp`
   - **Authentication:** `OAuth`
3. Save and complete the GitHub login flow.

---

### 5. VS Code (GitHub Copilot MCP)

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "job-hunt-mcp": {
      "type": "http",
      "url": "https://job-hunt-mcp.atenix.workers.dev/mcp"
    }
  }
}
```

---

### 6. MCP Inspector (Testing / Debugging)

```bash
npx @modelcontextprotocol/inspector
```

- **Transport Type:** `Streamable HTTP`
- **URL:** `https://job-hunt-mcp.atenix.workers.dev/mcp`
- Click **Connect** and complete the GitHub OAuth prompt.

---

### Example Prompts

- **Search jobs:** *"Search for Backend Node.js Developer jobs in Kolkata."*
- **Track applications:** *"Save the top 2 jobs as `saved`, then list all my applications."*
- **Update status:** *"Update application 1 status to `applied`."*
- **Improve resume bullet:** *"Improve this resume bullet for a Backend Engineer role: 'Built REST APIs using Node.js and Express and integrated AI features.'"*
- **Interview prep:** *"Generate 5 junior-level interview questions for a Backend Engineer skilled in Node.js, TypeScript, and SQL."*
