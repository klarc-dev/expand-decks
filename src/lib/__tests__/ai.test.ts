import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

import { forceNonStreamFetch, modelForTier } from '../ai';

describe('model routing', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('routes every phase through the deployment-wide model alias', () => {
    vi.stubEnv('OPENAI_MODEL', '');
    for (const tier of ['research', 'draft', 'judge', 'visual'] as const) {
      expect(modelForTier(tier)).toBe('high');
    }
    vi.stubEnv('OPENAI_MODEL', 'custom-default');
    expect(modelForTier('research')).toBe('custom-default');
    expect(modelForTier('draft')).toBe('custom-default');
  });
});

describe('CloudCLIProxy configuration', () => {
  it('supports the same CLIPROXYAPI ckey environment used by Hermes', async () => {
    vi.resetModules();
    vi.stubEnv('CLIPROXYAPI_BASE_URL', 'https://proxy.example/v1');
    vi.stubEnv('CLIPROXYAPI_KEY', 'shared-ckey');
    const { cloudCLIProxy } = await import('../ai');
    const model = cloudCLIProxy('high') as unknown as {
      config: {
        url: (options: { path: string; modelId: string }) => string;
        headers: () => Record<string, string>;
      };
    };

    expect(model.config.url({ path: '/chat/completions', modelId: 'high' })).toBe(
      'https://proxy.example/v1/chat/completions',
    );
    const headers = model.config.headers();
    expect(headers.authorization ?? headers.Authorization).toBe('Bearer shared-ckey');

    vi.unstubAllEnvs();
    vi.resetModules();
  });
});

describe('forceNonStreamFetch()', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchSpy = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const capturedBody = () => fetchSpy.mock.calls[0][1]?.body as string;

  it('injects stream:false into a JSON body that omits the key', async () => {
    await forceNonStreamFetch('https://x/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model: 'high', messages: [] }),
    });

    expect(JSON.parse(capturedBody())).toEqual({ model: 'high', messages: [], stream: false });
  });

  it('leaves a JSON body that already sets stream untouched', async () => {
    const body = JSON.stringify({ model: 'high', stream: true });
    await forceNonStreamFetch('https://x/v1/chat/completions', { method: 'POST', body });

    expect(capturedBody()).toBe(body);
    expect(JSON.parse(capturedBody())).toEqual({ model: 'high', stream: true });
  });

  it('does not add provider-specific fields when tools are present', async () => {
    await forceNonStreamFetch('https://x/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model: 'high', tools: [{ type: 'function' }] }),
    });

    expect(JSON.parse(capturedBody())).toEqual({
      model: 'high',
      stream: false,
      tools: [{ type: 'function' }],
    });
  });

  it('retries with an automatic tool choice when the model refuses a forced one', async () => {
    const refusal = JSON.stringify({
      error: { message: 'tool_choice: type "tool" and "any" are not supported for this model.' },
    });
    fetchSpy
      .mockResolvedValueOnce(new Response(refusal, { status: 400 }))
      .mockResolvedValue(new Response('{"ok":true}'));
    const request = (model: string) =>
      forceNonStreamFetch('https://x/v1/chat/completions', {
        method: 'POST',
        body: JSON.stringify({ model, tools: [{ type: 'function' }], tool_choice: 'required' }),
      });

    const response = await request('no-forced-tools');

    expect(await response.json()).toEqual({ ok: true });
    const sent = () => fetchSpy.mock.calls.map((call) => JSON.parse(call[1].body).tool_choice);
    expect(sent()).toEqual(['required', 'auto']);

    // The refusal is remembered for that model only.
    await request('no-forced-tools');
    await request('other-model');
    expect(sent()).toEqual(['required', 'auto', 'auto', 'required']);
  });

  it('returns other client errors untouched', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response('{"error":{"message":"unknown model"}}', { status: 400 }),
    );

    const response = await forceNonStreamFetch('https://x/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model: 'missing', tool_choice: 'required' }),
    });

    expect(response.status).toBe(400);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('passes a non-JSON body through unchanged', async () => {
    await forceNonStreamFetch('https://x/v1/chat/completions', { method: 'POST', body: 'hello' });

    expect(capturedBody()).toBe('hello');
  });
});
