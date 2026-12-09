<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application structure
- Keep public and authenticated screens in TanStack file routes and domain behavior in feature modules and `src/lib/*.functions.ts`; this preserves routing and server boundaries.
- Privileged actions must verify database roles before using the server-only admin client; browser navigation is not authorization.
- Enforce tenant ownership, plan quotas and atomic enquiry history in database triggers; direct API requests must obey the same rules as the UI.
- Keep generated pilot imagery and accounts separate from production claims, and never activate a paid plan without a verified provider transaction.
- Keep credential-bearing user manuals in private Files, never in public app assets or source control.
- Superadmins sign in only at `/console` (separate operator page, noindex); `/admin` redirects there unless the database role check passes, keeping operator access off the public sign-in.

- Keep remote MCP tools in `src/lib/mcp/`, protected by delegated OAuth and caller-scoped RLS clients; never use admin credentials there. Start integrations with read-only capabilities.
- Preserve validated local consent return paths through password, registration and social sign-in; social callbacks return via the public auth page before navigating.
- Register browser-local tools only in their owning screen, using `use-webmcp-tool` and static-name telemetry, so unmounting removes access.
