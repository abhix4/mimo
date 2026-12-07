import { describe, expect, it, vi } from 'vitest';
import { answer } from '../src/integrations/ai';
import type { Bindings } from '../src/env';

describe('reflection response generation', () => {
  it('uses the active model and preserves the response contract', async () => {
    const run = vi.fn().mockResolvedValue({ response: 'Hello from Mimo.' });
    const env = { AI: { run } } as unknown as Bindings;
    await expect(answer('Hello', '[]', env)).resolves.toEqual({ response: 'Hello from Mimo.' });
    expect(run.mock.calls[0][0]).toBe('@cf/meta/llama-3.1-8b-instruct-fast');
    expect(run.mock.calls[0][1].messages.at(-1).content).toContain('Hello');
  });

  it.each([{}, { response: '' }, { response: '   ' }])('rejects empty model output %j', async result => {
    const env = { AI: { run: vi.fn().mockResolvedValue(result) } } as unknown as Bindings;
    await expect(answer('Hello', '[]', env)).rejects.toThrow('empty response');
  });
});
