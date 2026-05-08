import type { InferenceProvider } from "./types";
import { localProvider } from "./local";

export const PROVIDER_REGISTRY: Readonly<Record<string, InferenceProvider>> = Object.freeze({
  local: localProvider,
  openai: localProvider,
  custom: localProvider,
  anthropic: localProvider,
  gemini: localProvider,
  groq: localProvider,
  bedrock: localProvider,
  azure: localProvider,
  vertex: localProvider,
  openwhispr: localProvider,
  lan: localProvider,
});

export type { InferenceProvider, ProviderContext, ProviderCallParams } from "./types";
