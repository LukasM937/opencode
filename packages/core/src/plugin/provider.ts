import { ClaudeContextCapsPlugin } from "./provider/claude-context-caps.js"
import { LMStudioPlugin } from "./provider/lmstudio.js"
import { OllamaPlugin } from "./provider/ollama.js"
import { OpenAIPersistentRemindersPlugin } from "./provider/openai.js"
import { OpenAIContextCapsPlugin } from "./provider/openai-context-caps.js"
import { LlamaCppPlugin, UnslothPlugin } from "./provider/openai-local.js"
import { PromptCacheKeyPlugin } from "./provider/prompt-cache-key.js"
import { VLLMPlugin } from "./provider/vllm.js"
import type { PluginInternal } from "./internal.js"

// Only providers that run on the user's own machines are built in. Hosted providers are added through config
// (`providers.<id>`), which takes its models from the bundled catalog or the config itself.
export const ProviderPlugins: PluginInternal.InternalPlugin[] = [
  LlamaCppPlugin,
  LMStudioPlugin,
  OllamaPlugin,
  UnslothPlugin,
  VLLMPlugin,
  // Request shaping for configured providers; these make no requests of their own.
  OpenAIPersistentRemindersPlugin,
  OpenAIContextCapsPlugin,
  PromptCacheKeyPlugin,
  ClaudeContextCapsPlugin,
]
