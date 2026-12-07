import type { Bindings } from '../../env';

function setting(value: string | undefined, fallback: number, maximum: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}
export function conversationLimits(env: Bindings) {
  return {
    historyMessages: setting(env.CHAT_HISTORY_MESSAGES, 12, 40),
    contextTokens: setting(env.CHAT_CONTEXT_TOKENS, 16384, 65536),
    responseTokens: setting(env.CHAT_RESPONSE_TOKENS, 320, 1024),
  };
}
