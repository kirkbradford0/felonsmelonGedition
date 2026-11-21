# FM Agent Runtime Dual Gate

## Purpose

FM needs model flexibility without letting provider output control product truth. The dual-gate runtime keeps three representations separate:

1. **Canonical internal truth**: FM-owned state, user message, consent flags, risk/state labels, and internal metadata. This is the record of what FM actually knows.
2. **Outbound projection**: A vendor-safe prompt/context built from canonical truth by summarizing, redacting, pseudonymizing, canonicalizing, compressing, shaping tone/format, adding metadata, and converting to a structured JSON request.
3. **Inbound accepted output**: Provider response after validation, rejection checks, normalization, and FM-native shaping. Raw provider text never enters FM logic unchanged.

These controls are not falsification. They are runtime boundaries that protect user privacy, proof integrity, and deployment safety.

## Live Provider Rule

The live path uses exactly one active provider/model per run:

```text
FM / Sparky
  -> Gate 1 outbound controller
  -> provider router
  -> one active external provider
  -> Gate 2 inbound controller
  -> accepted FM-native output
  -> persistence / replay queue / developer audit
```

The router builds one `AgentProviderRequest` and sends it through one `AgentProviderAdapter`. It does not fan out to multiple models in live user flow.

## Replay Rule

Replay later should use saved canonical inputs and saved outbound projections from `AgentRuntimeRecord`. That lets FM test alternative models offline or in developer evaluation without paying multiple providers during real user interactions.

The storage model preserves:

- `canonical_input_json`
- `outbound_projection_json`
- `provider_request_json`
- `provider_raw_response_json`
- `accepted_output_json`
- `redaction_log_json`
- `transform_log_json`
- `provider`
- `model`
- `route_key`
- `latency_ms`
- `token_usage_json`
- `created_at`

## Where Provider Calls Go

Provider-specific transport must be wired behind `AgentProviderAdapter.generate()` in:

```text
src/lib/agents/runtime/provider-router.ts
```

The concrete provider adapter should live outside UI code and return `AgentProviderRawResponse`. The runtime controller then passes that raw response into Gate 2 before anything is accepted.

## Sparky Control

`src/lib/agents/runtime/sparky-agent.ts` builds FM-native canonical input and task instructions. Sparky should be treated as FM's inbound interaction layer: the front-facing guide and translator. Sparky receives first user input, reduces friction, stabilizes tone, extracts structured signal, and routes the user into the correct FM subsystem.

This means Sparky should not be treated as the entire intelligence layer. Existing inference outputs can be supplied as `fmContext`, but provider responses cannot replace FM's inference engine or mutate score-driving truth directly.

The working product principle is:

> Users arrive emotionally and cognitively unstructured. Sparky exists to make first contact feel safe, clear, and useful.

## Future Model Swapping

Model swapping is controlled by `AgentModelConfig` and `AgentProviderAdapter`. UI surfaces should not know provider details. To swap models, change runtime config and adapter wiring, then evaluate saved runs through replay before promoting a new live provider.

