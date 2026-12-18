import { Effect, Schema } from "effect"
import { createLocalProviderPlugin } from "./local.js"

const RemoteModel = Schema.Struct({
  id: Schema.String,
  // llama.cpp's server reports the context the model was trained with.
  meta: Schema.Struct({ n_ctx_train: Schema.Int.pipe(Schema.optional) }).pipe(Schema.NullOr, Schema.optional),
})

const Response = Schema.Struct({ data: Schema.Array(RemoteModel) })

/** A local server that lists its models at the OpenAI-compatible `/v1/models`. */
function make(input: { readonly providerID: string; readonly name: string; readonly origin: string }) {
  return createLocalProviderPlugin({
    id: `opencode.provider.${input.providerID}`,
    providerID: input.providerID,
    name: input.name,
    origin: input.origin,
    discover: (client) =>
      client
        .getJson("/v1/models", Response)
        .pipe(
          Effect.map((response) =>
            response.data.filter((model) => model.id.length > 0).toSorted((a, b) => a.id.localeCompare(b.id)),
          ),
        ),
    // Tool calling depends on server flags (llama.cpp's --jinja) that model discovery does not report.
    model: (item) => ({ id: item.id, context: item.meta?.n_ctx_train }),
  })
}

export const makeLlamaCpp = make({ providerID: "llamacpp", name: "llama.cpp", origin: "http://127.0.0.1:8080" })
export const LlamaCppPlugin = makeLlamaCpp()

export const makeUnsloth = make({ providerID: "unsloth", name: "Unsloth", origin: "http://127.0.0.1:8888" })
export const UnslothPlugin = makeUnsloth()
