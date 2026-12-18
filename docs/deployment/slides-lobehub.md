# Personal Slides connector for LobeHub

## Klarc pilot

The personal connector **Slides** at `lobe.klarc.eu` points to `https://slides-mcp.klarc.eu/mcp`. It is a read-only pilot using a dedicated author in **Slides MCP Pilot**, not an identity with access to existing organisations. Native Slides permissions still apply, including the shared read scope for ordinary media uploads.

The pilot is a standalone Compose project at `/opt/slides-authoring-mcp` on `klarc`, using the existing Coolify Traefik ingress without publishing a host port. To stop it, disable the personal connector in LobeHub, then run `docker compose stop` from that directory. The pinned image revision is in the host's Compose file. Keep the mounted secret files on the server and out of Git.

For browser setup or use, see LobeHub’s [Custom MCP guide](https://lobehub.com/docs/usage/community/custom-mcp). In the desired chat or agent, open **Tools** or **Skills** and select the installed **Slides** connector.

## Benjamin's personal Klarc rollout

Benjamin's personal LobeHub account has a **Slides** connector (ID `2e07fc0b-53f2-4bb4-8c7c-5cc29e8e02c9`). It was installed in LobeHub's database as a personal custom HTTP connector, not attached to a workspace or agent. The bearer is stored with LobeHub's native encrypted credential format, and the tool catalogue was populated from authenticated MCP discovery. No browser JSON import is required. Prefer LobeHub's supported per-user registration API when a scoped personal key is available.

The dedicated Compose project is `/opt/slides-authoring-mcp-benjamin`, with ingress `https://slides-mcp-benjamin.klarc.eu/mcp`. It runs the standard image catalogue with writes enabled, with no per-user contract override: native Slides permissions of the bound author decide what each tool may do. Slides calls use a dedicated non-admin Klarc author account, not Benjamin's Slides login. This is not permission delegation: review or revoke the integration if Benjamin's Slides membership changes. Export links still require browser sign-in to Slides. Deletion tools only prepare a browser confirmation that the requesting account must approve, so Benjamin cannot complete a deletion from chat while the adapter is bound to the dedicated account. Deck deletion is admin-only in Slides either way.

Verified from the LobeHub container after reading back the encrypted credential: 32 live tools matching the image catalogue (17 writes), successful Klarc deck listing, denial of the pilot organisation's deck, and HTTP 401 without a bearer. A chat in Benjamin's own session is still needed for end-to-end acceptance of create, edit, and export. To roll back, disable the personal LobeHub connector and stop only this Compose project. Do not delete decks or change Benjamin's account credentials.

`SLIDES_UPLOAD_SOURCE_ORIGINS` is set to LobeHub and its file store (`https://lobe.klarc.eu https://s3-lobe.klarc.eu`) on this instance only, so a chat can pass the download link of an attached or device-uploaded file to `upload_media`. The read-only pilot keeps it unset.

### Updating a running connector

1. Deploy Slides first so Payload applies the additive `slides_user_api_keys` migration. Existing browser and password logins still work; the previous adapter can keep running during migration.
2. In Payload admin, issue a separate native user API key for each existing active connector account; keep its role and organisation unchanged. Put the key in that adapter's read-only secret mount and set `SLIDES_API_KEY_FILE`. Remove the old password variable and mount for that adapter after verifying the cutover. Keep the existing LobeHub ingress bearer unchanged; never store the Payload key in LobeHub or GitHub Actions.
3. Build the adapter from the same commit using the standard `mcp-adapter/Dockerfile`. Update the image pin in each standalone Compose project or in Chloé's Coolify service config. Verify authenticated MCP discovery and `list_decks` for each owner before refreshing LobeHub. Do not write to real decks as a smoke test.
4. From that checkout on the LobeHub device host, as an operator allowed to run `lh` in the three existing owners' login environments, run:

   ```sh
   uv run --project mcp-adapter --frozen --python 3.12 python scripts/check-slides-mcp.py --refresh
   ```

   Without `--refresh`, this only checks the cached catalogues. It compares tool names, descriptions and full input schemas, including same-count drift. Refresh is an explicit post-deploy step; GitHub Actions does not hold owner keys or deploy the personal adapters. Re-import the skill separately if `.agents/skills/slides` changed.

For rollback, restore the previous adapter image and its previous secret mount/config, then refresh that owner's LobeHub connector again. Revoke a key in Payload by clearing it on the user; changing membership away from active also invalidates it and requires issuing a new key after reactivation.

The `slides` skill is installed in the same personal account (ID `skl_ICFikcwUZYbc`). It is connector-only: every step goes through the **Slides** connector tools, with no repository or CLI workflow. LobeHub imports skills per account, so the operator account re-imports `.agents/skills/slides` from GitHub `main` through LobeHub's native import, and that row is then copied to Benjamin's account in one transaction. Skill files are stored once by content hash, so no file is duplicated. LobeHub's update merges the file list instead of replacing it, so a reference deleted from the repository stays listed after a re-import: remove that key from `agent_skills.resources` in the same transaction as the copy, then read back that both rows list exactly the files on `main`. To remove it, uninstall the skill from his LobeHub skill library.

Nothing has to be enabled per agent on the deployed LobeHub revision (`klarc-dev/lobehub@f44b917`). An agent in the default agent mode lists every installed skill and can activate any enabled personal connector on demand, whether or not the agent's tool list names it. This was checked from chat on 2026-12-01 with an agent that lists no tools: it loaded the `slides` skill, activated the connector through the activator and called `list_decks`, and the agent's tool list stayed empty. Pinning the connector on an agent instead sends all 32 tool schemas (about 144 kB) with every request of that agent. Agents with an exact toolset (`toolMode: custom`, such as the built-in verify agent) and agents in manual skill mode only get what they pin. Upstream LobeHub later made library skills opt-in per agent, so check this again after a LobeHub upgrade.

## Chloé’s personal Klarc rollout

Chloé’s **Slides** connector (`d90dbeac-04db-4511-94b2-d0b481cde58a`) runs on Coolify service `98puxujqjsa4vowld43ds3fd` at `https://slides-mcp-chloe.klarc.eu/mcp`. It uses a dedicated non-admin Slides author (`slides-mcp-chloe@connector.invalid`) scoped to Klarc only. The adapter uses the same image and 32-tool catalogue as Benjamin’s, with authoring enabled and separate secret files under `/opt/slides-authoring-mcp-chloe/secrets`. For rollback, disable Chloé’s connector and stop only this Coolify service; do not delete any decks.

## Private stdio clients (Hermes)

Run `uv --directory /absolute/path/to/mcp-adapter run --frozen python server.py` with the same `SLIDES_API_URL`, `SLIDES_API_KEY_FILE`, optional upload origins and write switch as HTTP. Use a private key file outside the repository, readable only by the owner. Stdio exposes no listener and needs no ingress token. Without personal credentials only discovery works; verify with `list_decks` before writing. Retired `DECK_API_KEY` credentials are not supported. Reload the client after configuration or contract changes.

## Build and configure

Use `pnpm generate:agent-skills` to regenerate `mcp-adapter/openapi.json` and the LobeHub reference packaged with the `slides` skill. `pnpm generate:agent-skills:check` checks both in CI. The registry is `scripts/slides-authoring.ts`; Payload fields, block specs and native request contracts supply the inputs. The pinned FastMCP adapter registers the explicit catalogue at startup. It is not the retired in-app MCP server.

For custom editors, distinguish hidden admin controls from server-managed fields. Mark required author inputs in the block spec even if the UI provides placeholder defaults. Test the generated MCP tool and the authenticated native write, including a rejected write that leaves the revision unchanged. After a schema change, roll out the matching adapter image to every owner and resync each LobeHub connector even if the tool names and count did not change. Refresh the installed skill reference as part of the same rollout.

```sh
docker build --target test mcp-adapter
docker build -t slides-authoring-mcp mcp-adapter
```

Deploy the matching Slides revision first. In Coolify, create a separate Dockerfile application with repository base/build context `/mcp-adapter`, Dockerfile `Dockerfile` relative to that context, and application port `8000`. Route only HTTPS to the container, preserve the public Host header, and do not publish the container port directly. Use an ingress-level liveness probe or an authenticated MCP initialize smoke; the adapter does not expose an unauthenticated health route.

| Runtime setting | Value |
| --- | --- |
| `SLIDES_API_URL` | Fixed HTTPS Slides origin, equal to `NEXT_PUBLIC_SERVER_URL`; no path, query or credentials |
| `SLIDES_API_KEY_FILE` | Mounted file containing the native Payload API key for this active Slides integration account |
| `SLIDES_MCP_TOKEN_FILE` | Path to a distinct random ingress bearer token, at least 32 characters |
| `SLIDES_MCP_ALLOWED_HOST` | Public connector hostname (port only if non-default and retained by ingress) |
| `SLIDES_ENABLE_WRITES` | `0` for initial discovery, then `1` only for the approved test or authoring scope |
| `SLIDES_UPLOAD_SOURCE_ORIGINS` | Optional. Space-separated HTTPS origins of the chat file store whose download links `upload_media` and `upload_knowledge_document` may fetch (for Klarc: the LobeHub origin and its S3 public domain). Unset: only base64 bytes are accepted |

Mount secrets read-only and readable by UID/GID `10001`. Never use an account shared across LobeHub users or a shared elevated credential. Each instance represents exactly one Slides identity, not the caller's LobeHub identity. Do not provision an admin connector just to make author acceptance pass. Deck deletion is admin-only in Slides; test it separately with a personally scoped eligible identity on an approved disposable fixture.

In a personal LobeHub workspace register the custom MCP as **Streamable HTTP**, URL `https://<connector-host>/mcp`, header `Authorization: Bearer <connector-token>`. Discover tools with writes disabled, then verify the role and organisation before enabling writes. Verify separate browser login to Slides: MCP authenticates tool calls, not artifact links or confirmations. For confirmation, follow the returned link in a browser independently signed into the same Slides account. Closing the page does not confirm anything. Use the browser's explicit cancel action if an issued link must be consumed without deleting.

For an API-based setup in self-hosted LobeHub, `GET /api/v1/mcp-servers` lists the caller’s connectors. Register with `POST /api/v1/mcp-servers` using the personal API key with `mcp:write`. The request includes `identifier`, `name`, `serverUrl`, `isEnabled: false`, and `credentials: { type: 'bearer', token }`. Send the token through a secret-aware client, not command-line arguments or a checked-in file. Call `POST /api/v1/mcp-servers/{id}/sync` to discover tools, then read `GET /api/v1/mcp-servers/{id}` to verify status and the tool list. With adapter writes disabled, compare the discovered tool names with `mcp-adapter/openapi.json` operations marked `x-slides-write: false` (15 at the pilot revision). Enable the connector with `PATCH /api/v1/mcp-servers/{id}` only after verifying its owner and Slides scope. Sync again after changing the adapter’s write setting. Discovery alone does not prove chat can invoke the connector or supply attachment bytes.

The adapter does not follow redirects, forward caller credentials, download arbitrary URLs, or automatically repeat writes. It sends `Authorization: users API-Key …` only to the fixed Slides origin; a rejected key is not retried. Uploads take either inline bytes, `{file:{filename,base64,contentType?},_payload:{...}}`, or a download link, `{file:{filename,url,contentType?},_payload:{...}}`. A link is fetched only when its origin is listed in `SLIDES_UPLOAD_SOURCE_ORIGINS`, over HTTPS and without Slides credentials. One redirect is followed, and only to another listed origin: LobeHub gives the agent a stable `https://<lobehub>/f/<fileId>` link that redirects to a two-hour presigned link on its S3 domain, so both origins must be listed. Chat models cannot move megabytes of base64 through a tool call, so without that setting figures and source files cannot reach Slides from a chat. A presigned link is a bearer capability: list only the file store of the same LobeHub instance.

When Slides refuses a request with 400, 409, 413, 422 or 423, the adapter returns the refusal's own summary, code and per-field reasons (bounded, allowlisted keys only), for example the visible-length limit a rich text field exceeded. Other statuses stay opaque. 502, 503 and 504 are reported as a restart: a Slides redeploy interrupts writes for about a minute. Limits are 8 MiB decoded per upload, 12 MiB inbound MCP request and 4 MiB upstream response. Never include request bodies, tokens, confirmation URLs, internal evidence or brief content in release logs.

## Role and action parity

`Member` means an authenticated user with native permission to read that resource. `Author` means an active author of the organisation, not a viewer or author of another organisation; admins follow their native role rules. The areas below are implementation mappings, **not production certification**.

| Action | Eligible role and denials | Native API and tool | Evidence to record |
| --- | --- | --- | --- |
| Create deck with typed pages; list/read/update metadata | Author writes; members read; viewers cannot write and external authors cannot read or write | `/api/presentations` and `/{id}`: `create_deck`, `list_decks`, `get_deck`, `update_deck` | Local Playwright verified typed create as author and denied viewer/foreign-organisation create; repeat filtered list, metadata update and invalid content in LobeHub |
| Delete deck | Admin only, with same-actor browser confirmation | `/api/deck-actions`: `request_deck_deletion` then protected browser form | Local Chromium/PostgreSQL verified admin cancel/confirm, wrong actor/session, stale target and replay; repeat in LobeHub with approved fixture |
| Build, status, variables, outputs | Author requests build; members read; anonymous/external users cannot open exports | `/api/presentations/{id}/build`, `/{id}/vars`, `/api/deck-outputs/{id}`: `rebuild_deck`, `get_deck_variables`, `get_deck_outputs` | Local Playwright opened a native PDF and SPA and denied anonymous access; separate PostgreSQL smoke admitted one of two concurrent rebuilds. Verify failure status and repeat in LobeHub |
| List, get, insert, patch, move, delete a slide | Member reads; author writes; browser confirmation for deletion | `/api/deck-slides`: `get_deck_slides`, `manage_deck_slides` | Local live MCP exercised CRUD, mismatched ID, concurrent stale refusal, viewer rejection and browser confirmation/replay; repeat in LobeHub |
| Preview, revise and choose layout | Member can preview an accessible deck; author can revise and change layouts | `/api/slide-preview`, `/api/revise-slide`, `/api/slide-layout`: `preview_slide`, `revise_slide`, `manage_slide_layout` | Open protected preview; preview/recommend do not save; revise does; apply and undo with stale token refusal |
| Templates, blocks, fonts, brand | Authenticated fonts; members read brand; author changes own brand | Generated schema references, `/api/google-fonts`, `/api/organisations`: `list_fonts`, `list_brands`, `update_brand` | Check constraints and same/foreign brand writes; verify style on built artifact and provider error handling |
| Upload, discover and reuse media | Author uploads; authenticated users may read ordinary uploads; deck-generated media follows deck access | `/api/media`: `upload_media`, `list_media`, then typed slide or brand fields | LobeHub file round trip and rendered asset; viewer upload denied, foreign generated media denied |
| Manage knowledge bases/documents and retry indexing | Members read; author writes, retries and confirms deletion | `/api/knowledge-bases`, `/api/knowledge-documents`, `/api/knowledge-deletion`: knowledge list/get/create/update/upload/retry/delete-preparation tools | Approved attachment indexed to ready; repeat failure/retry and cross-org refusals; confirm/cancel deletions |
| Select sources, start and supervise Mastra | Author starts or controls own deck; admin-only time travel; native run ownership and source readiness checks | `/api/agent-sources`, `/api/agent-draft`: `get_draft_sources`, `start_deck_draft`, `get_deck_draft`, `control_deck_draft` | One run, concurrent start refused, ready base accepted; wrong-org/unready sources denied; approval/resume and terminal build |

There is no deck publication toggle in Slides. The connector cannot transfer a deck to another organisation, expose public export links, or modify user roles, memberships, API accounts or worker jobs. Ordinary uploaded media are not private to an organisation. Do not use the connector to upload confidential files under that visibility model.

### Certification and rollback

1. Record the deployed Slides and connector commits, generated catalogue, connector registration and role used, separately from execution evidence. Use only approved non-sensitive fixtures and an approved model budget. Start with create → native build → open protected PDF and SPA before testing the remaining rows.
2. For each row record the allowed result and a denied-role or foreign-organisation result. For uncertain writes, read deck/run/indexing status first. Never repeat `create_deck` or `start_deck_draft` automatically; if draft start fails after create, keep the existing deck ID.
3. Verify file handling in the actual LobeHub client. API and adapter tests do not prove that the client can supply attachment bytes. When all applicable rows pass, reimport the skill from the same GitHub URL and verify discovery and the local workflow. A push does not sync an installed skill.
4. Roll back by disabling/removing the personal connector, stopping its Coolify application and rotating the ingress token. Revoke the Slides account credential and any active sessions if required. Do not delete decks during rollback.
