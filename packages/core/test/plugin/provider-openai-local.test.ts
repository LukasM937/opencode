import { Config } from "@opencode/core/config"
import { Model } from "@opencode/core/model"
import { Plugin } from "@opencode/core/plugin"
import { PluginHost } from "@opencode/core/plugin/host"
import { ProviderPlugins } from "@opencode/core/plugin/provider"
import { makeLlamaCpp, makeUnsloth } from "@opencode/core/plugin/provider/openai-local"
import { Provider } from "@opencode/core/provider"
import { describe, expect } from "bun:test"
import { Effect, Layer } from "effect"
import { eventually } from "../lib/eventually"
import { testEffect } from "../lib/effect"
import { PluginTestLayer } from "./fixture"

const it = testEffect(Layer.merge(PluginTestLayer, Config.testLayer()))

const serve = () =>
  Effect.sync(() =>
    Bun.serve({
      port: 0,
      fetch: (request) =>
        new URL(request.url).pathname === "/v1/models"
          ? Response.json({
              object: "list",
              data: [
                { id: "qwen3-coder.gguf", object: "model", owned_by: "llamacpp", meta: { n_ctx_train: 262_144 } },
                { id: "", object: "model", owned_by: "llamacpp" },
                { id: "gemma", object: "model", owned_by: "llamacpp" },
              ],
            })
          : new Response(null, { status: 404 }),
    }),
  )

describe("local OpenAI-compatible providers", () => {
  it.effect("are built in", () =>
    Effect.sync(() => {
      const ids = ProviderPlugins.map((item) => item.id)
      expect(ids).toContain("opencode.provider.llamacpp")
      expect(ids).toContain("opencode.provider.unsloth")
    }),
  )

  for (const [providerID, name, make] of [
    ["llamacpp", "llama.cpp", makeLlamaCpp],
    ["unsloth", "Unsloth", makeUnsloth],
  ] as const) {
    it.live(`discovers ${name} models from /v1/models`, () =>
      Effect.acquireUseRelease(
        serve(),
        (server) =>
          Effect.gen(function* () {
            const plugin = yield* Plugin.Service
            const providers = yield* Provider.Service
            const models = yield* Model.Service
            const host = yield* PluginHost.make(plugin, "test")
            yield* make(server.url.origin).effect(host)
            const model = yield* eventually(
              models.get(Provider.ID.make(providerID), Model.ID.make("qwen3-coder.gguf")),
              (item) => item !== undefined,
            )
            expect(model).toMatchObject({ capabilities: { tools: false }, limit: { context: 262_144 } })
            expect(yield* models.get(Provider.ID.make(providerID), Model.ID.make("gemma"))).toBeDefined()
            expect(yield* providers.get(Provider.ID.make(providerID))).toMatchObject({
              name,
              package: "@opencode/ai/providers/openai-compatible",
              settings: { baseURL: `${server.url.origin}/v1` },
            })
          }),
        (server) => Effect.promise(() => server.stop(true)),
      ),
    )
  }
})
