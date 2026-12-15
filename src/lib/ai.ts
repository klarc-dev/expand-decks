import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

/**
 * AI provider wired to CloudCLIProxy's OpenAI-compatible endpoint. The default
 * model is the proxy's stable deployment alias (configured through
 * `OPENAI_MODEL`, with `high` as the application fallback) rather than a
 * concrete model id. A pinned id can enter a days-long per-credential cooldown
 * upstream, which surfaces as a 429 naming the failing provider and takes
 * drafting down until someone edits an env var.
 *
 * Structured-output callers use tool calling instead of `json_schema`, which
 * keeps the contract portable across OpenAI-compatible proxies.
 */

const baseURL = process.env.CLIPROXYAPI_BASE_URL || '';
const apiKey = process.env.CLIPROXYAPI_KEY || '';

/** CloudCLIProxy model routing. Phase aliases can be evaluated independently. */
export type AgentModelTier = 'research' | 'draft' | 'judge' | 'visual';

export function modelForTier(_tier: AgentModelTier): string {
  return process.env.OPENAI_MODEL || 'high';
}

/** Models whose upstream refused a forced tool choice during this process. */
const autoToolChoiceModels = new Set<string>();
const FORCED_TOOL_CHOICE_REJECTED = /tool_choice.*not supported/is;

const forcesToolChoice = (body: Record<string, unknown>) =>
  body.tool_choice !== undefined && body.tool_choice !== 'auto' && body.tool_choice !== 'none';

/**
 * Wrap fetch to normalise requests for the gateway:
 *
 * Force `stream:false` when unset. The structured generation path expects one
 * JSON response and must not depend on a proxy's streaming default.
 *
 * Fall back to `tool_choice: "auto"` when the model behind an alias refuses a
 * forced tool choice. An alias can be repointed to such a model at any time
 * (seen with `ultra`: HTTP 400 `tool_choice: type "tool" and "any" are not
 * supported for this model`), which otherwise fails every draft, every source
 * search and the model verification at once. Callers already instruct the model
 * to call the tool and reject a response that does not, so the contract holds;
 * only the hard guarantee from the provider is lost. The refusal is remembered
 * per model so later calls do not pay for a rejected request first.
 */
export const forceNonStreamFetch: typeof fetch = async (input, init) => {
  let body: Record<string, unknown> | undefined;
  if (init?.body && typeof init.body === 'string') {
    try {
      body = JSON.parse(init.body) as Record<string, unknown>;
      let changed = false;
      if (body.stream === undefined) {
        body.stream = false;
        changed = true;
      }
      if (forcesToolChoice(body) && autoToolChoiceModels.has(String(body.model))) {
        body.tool_choice = 'auto';
        changed = true;
      }
      if (changed) init = { ...init, body: JSON.stringify(body) };
    } catch {
      // Non-JSON body (shouldn't happen for chat/completions) — leave untouched.
    }
  }
  const response = await fetch(input, init);
  if (response.status !== 400 || !body || !forcesToolChoice(body)) return response;
  if (!FORCED_TOOL_CHOICE_REJECTED.test(await response.clone().text())) return response;

  autoToolChoiceModels.add(String(body.model));
  return fetch(input, { ...init, body: JSON.stringify({ ...body, tool_choice: 'auto' }) });
};

export const cloudCLIProxy = createOpenAICompatible({
  name: 'cloudcliproxy',
  baseURL,
  apiKey,
  fetch: forceNonStreamFetch,
});
