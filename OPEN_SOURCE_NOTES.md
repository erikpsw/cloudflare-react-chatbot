Open-source adaptation notes

Scope
- This template focuses on a pure React frontend that can talk to an OpenAI-compatible Gemini endpoint
- MCP (Model Context Protocol) client support is included via a Cloudflare Pages Function proxy
- Qwen-related code paths and proprietary base URLs have been removed
- Optional Auth0 + Cloudflare D1 admin UI remains, but you can disable/remove it if not needed

Environment variables (.env)
- VITE_OPENAI_BASE_URL: OpenAI-compatible endpoint for Gemini (e.g., https://generativelanguage.googleapis.com/openai)
- VITE_PUBLIC_SITE_URL: Public site origin for generating links in messages
- VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID: Only needed if you keep Auth0 login and settings
- VITE_AUTH0_MANAGEMENT_CLIENT_ID, VITE_AUTH0_MANAGEMENT_CLIENT_SECRET: Not recommended on frontend; keep empty or handle in Workers

MCP usage
- Frontend connects to your MCP server via the proxy function at /api/mcp-proxy
- In the UI: open Agent page -> Tool sidebar -> connect MCP server URL
- The proxy exists at functions/api/mcp-proxy.js and uses @modelcontextprotocol/sdk

Base URL & API keys
- Chat and Agent use import.meta.env.VITE_OPENAI_BASE_URL and a user-provided Gemini API key stored with Auth0 user metadata (or stub)
- See src/components/ChatBot.jsx and src/components/Agent/AgentChat.jsx

Cloudflare D1
- Token/usage endpoints are implemented under functions/api/*.js and rely on wrangler.jsonc binding DB
- Replace wrangler.jsonc d1 database_id/name with your own and set up schema per README

Admin panel
- /manage/dashboard provides a basic admin UI for users and tokens (D1-backed)
- Token generator: /token-generator
- If you don’t plan to ship these, you can remove the routes or guard behind an env flag

Removed or sanitized
- Hard-coded domains *.erikpsw.works have been replaced with envs or removed
- Qwen model lists and default selection removed; default model is Gemini 2.0 Flash
- Stripe integration stubbed in src/components/StripePayment.jsx and removed from Settings UI

Next steps
- Copy .env.example to .env and set VITE_OPENAI_BASE_URL
- If keeping Auth0: set VITE_AUTH0_* values
- If deploying Cloudflare Pages: update wrangler.jsonc D1 section and run wrangler d1 create/migrate commands
- Start dev server: npm i && npm run dev

