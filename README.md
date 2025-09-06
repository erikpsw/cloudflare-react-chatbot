Cloudflare + React Chatbot (Open-source)

Features
- Pure React chat UI with streaming
- Gemini via OpenAI-compatible API (configurable base URL)
- MCP client via Cloudflare Pages Function proxy
- Optional Auth0 login and Cloudflare D1-based admin/usage

Quick start
1) Install
- npm install

2) Configure env
- cp .env.example .env
- Set VITE_OPENAI_BASE_URL (e.g., https://generativelanguage.googleapis.com/openai)
- Optionally set VITE_PUBLIC_SITE_URL
- If using Auth0, set VITE_AUTH0_* values

3) Dev
- npm run dev

MCP (Model Context Protocol)
- Proxy: functions/api/mcp-proxy.js (uses @modelcontextprotocol/sdk)
- Client manager: src/utils/mcpToolManager.js
- UI: Agent page -> Tool Sidebar (connect to your MCP server URL, then list/call tools)

Cloudflare D1 and admin (optional)
- API routes in functions/api/*.js (tokens, usage, users)
- Update wrangler.jsonc with your D1 database
- See README.md for schema commands to create tables
- Admin UI at /manage/dashboard, token generator at /token-generator

Base URL & models
- Default model: gemini-2.0-flash
- You can change model via the dropdown (Gemini family kept only)
- ChatBot.jsx and Agent/AgentChat.jsx read VITE_OPENAI_BASE_URL

Security & privacy
- Do not commit .env; use .env.example for template values
- Avoid placing Auth0 Management secrets on the frontend; prefer Worker-side

License
- Add your preferred open-source license (e.g., MIT) as LICENSE file.



Deploy to Cloudflare Pages
- Prerequisites: `npm i -g wrangler`, Cloudflare account, created D1 database (optional)
- Configure wrangler.jsonc:
  - name: your project name
  - pages_build_output_dir: ./dist (default)
  - d1_databases: set your binding name/ID if using admin backend
- Build and preview:
  - npm run build
  - npx wrangler pages dev
- Deploy:
  - npx wrangler pages deploy ./dist
- Set Pages project environment variables (Production):
  - VITE_OPENAI_BASE_URL
  - VITE_PUBLIC_SITE_URL (optional)
  - VITE_AUTH0_* (if you enable Auth0)
