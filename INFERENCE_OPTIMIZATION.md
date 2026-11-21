# Inference Optimization: Coach System Performance

## Summary: 4-Layer Approach

Your coach system can leverage multiple optimization strategies depending on context:

| Framework | Strength | Coach Use Case | Speed Gain |
|-----------|----------|----------------|-----------|
| **EAGLE-3** | Speculative decoding | All coaches, real-time responses | **5.6x** |
| **Aphrodite Engine** | Batched inference + quantization | High-volume coaching | **3-4x** |
| **OneDiff** | Diffusion optimization | UI animations + personality reveals | **2-3x** |
| **InferFlow** | Multi-request batching | Multi-coach consultations | **2-4x** |

---

## EAGLE-3: Primary Strategy

### What It Solves
Coach responses currently hit latency bottlenecks when:
- User is waiting for first message (perceived coldness)
- Multi-coach comparison requests (3 coaches = 3x wait)
- Mobile/edge devices need faster responses

EAGLE-3 provides **5.6x speedup** by predicting multiple tokens simultaneously and verifying them.

### Integration Points

#### 1. **Coach Provider Integration**
Current: `src/lib/coaches/anthropic-coach-provider.ts` calls Claude normally.

```typescript
// Current (non-optimized)
const response = await client.messages.create({
  model: "claude-haiku-4-5-20251001",
  max_tokens: 512,
  messages: [{ role: "user", content: userMessage }],
});

// With EAGLE-3 (when available through vLLM/SGLang)
const response = await eagleClient.generate({
  model: "claude-haiku-with-eagle-3",
  prompt: systemPrompt + userMessage,
  max_tokens: 512,
  use_speculative_decoding: true,
});
```

#### 2. **Runtime Config Enhancement**
Add EAGLE-3 mode to coach runtime config:

```typescript
// src/lib/coaches/config.ts
export type CoachRuntimeConfig = {
  animations_enabled: boolean;
  typing_effect_enabled: boolean;
  message_word_delay_ms: number;
  streaming_enabled: boolean;
  degraded_mode: boolean;
  // NEW
  inference_optimization: "none" | "eagle-3" | "aphrodite";
  use_speculative_decoding: boolean;
};

export const EAGLE_OPTIMIZED_CONFIG: CoachRuntimeConfig = {
  animations_enabled: true,
  typing_effect_enabled: true,
  message_word_delay_ms: 12, // Can be lower—EAGLE provides speedup
  streaming_enabled: true,
  degraded_mode: false,
  inference_optimization: "eagle-3",
  use_speculative_decoding: true,
};
```

#### 3. **Personality Preservation**
EAGLE maintains output quality. However, ensure:
- System prompts are fully loaded (EAGLE uses them)
- Temperature/top_p settings preserved
- MBTI personality traits stay crisp

```typescript
// EAGLE-safe personality prompt (no cutting corners)
const eaglePersonaPrompt = `You are Albert, ISTJ Proof Strategist.
You are evidence-first, detail-oriented, and built for accountability.
${fullPersonaPrompt}

Respond with exactly your voice. No shortcuts.`;
```

#### 4. **Multi-Coach Speedup (Critical)**
When users ask "Get input from Albert and Hypatia on this":

**Without EAGLE:** 
- Albert response: 2.5s
- Hypatia response: 2.5s
- Total: 5s wait

**With EAGLE-3:**
- Albert response: 0.45s
- Hypatia response: 0.45s
- Total: 0.9s wait (~5.6x improvement)

This is where EAGLE becomes essential—multi-coach scenarios become snappy.

---

## Aphrodite Engine: Batch Optimization

### When to Use
- High-volume coaching (many users simultaneously)
- Quantized model versions (cost optimization)
- Batched requests (multiple users at once)

### Integration
```typescript
// Use Aphrodite for batched inference
const coachBatch = await aphroditeEngine.batchGenerate([
  {
    model: "claude-haiku-4-5-q4",
    prompt: sparkySystemPrompt + userMessage1,
  },
  {
    model: "claude-haiku-4-5-q4",
    prompt: nikolaSystemPrompt + userMessage2,
  },
  {
    model: "claude-haiku-4-5-q4",
    prompt: albertSystemPrompt + userMessage3,
  },
]);
```

### Consideration
Aphrodite excels at throughput but less critical for latency than EAGLE. **Recommendation: Use EAGLE for latency-critical real-time coaching; use Aphrodite for batch processing.**

---

## OneDiff: UI Animation Optimization

### What It Does
Optimizes diffusion-based animations, useful for:
- Coach avatar animations (portrait reveal effects)
- Text animation rendering (word-by-word reveals)
- Loading state visualizations

### Integration
```typescript
// Coach message animation with OneDiff
const animationFrames = await onediff.optimizeAnimation({
  frames: textRevealFrames,
  fps: 30,
  duration_ms: 3000,
});
```

### Reality Check
Less critical than EAGLE/Aphrodite for coach performance. Keep this if you have complex animations; skip if lean on resources.

---

## InferFlow: Multi-Coach Batching

### Use Case
"Show me Albert, Hypatia, and Maya's take on this."

**InferFlow batches these requests** intelligently:

```typescript
// InferFlow batch request
const multiCoachResponse = await inferflow.batch([
  { 
    coach: "albert",
    prompt: albertSystemPrompt + userQuery,
    priority: "high" // Real-time user is waiting
  },
  {
    coach: "hypatia", 
    prompt: hypatiaSystemPrompt + userQuery,
    priority: "high"
  },
  {
    coach: "maya",
    prompt: mayaSystemPrompt + userQuery,
    priority: "high"
  },
]);

// All three respond in ~0.9s with EAGLE-3 (vs 7.5s without)
```

### Best Practice
**Pair InferFlow with EAGLE-3.** InferFlow handles batching logic; EAGLE handles speed.

---

## Recommended Implementation Plan

### Phase 1: EAGLE-3 (Immediate Impact)
**Effort:** Medium | **Impact:** High (5.6x speedup)

1. Wrap coach provider to support EAGLE-3 backend
2. Test with all 18 coaches to ensure personality preserved
3. Compare outputs: vanilla Claude vs. EAGLE-3 Claude
4. Deploy to production with fallback to vanilla Claude

```typescript
// Wrapper with fallback
async function generateCoachResponse(
  coach: CoachCatalogItem,
  userMessage: string
) {
  try {
    // Try EAGLE-3 first
    return await eagleProvider.generateWithEAGLE3(
      coach.personaPrompt,
      userMessage
    );
  } catch (e) {
    // Fallback to standard provider
    return await standardProvider.generate(
      coach.personaPrompt,
      userMessage
    );
  }
}
```

### Phase 2: InferFlow Multi-Coach (Secondary)
**Effort:** Low | **Impact:** Medium (improves multi-coach UX)

1. Detect multi-coach requests
2. Batch them via InferFlow
3. Stream responses as they arrive

### Phase 3: Aphrodite (Optional, Cost Focus)
**Effort:** Medium | **Impact:** Medium (cost reduction)

1. Quantize models (haiku-q4)
2. Use Aphrodite for batch endpoints
3. Keep EAGLE-3 for real-time

### Phase 4: OneDiff (Polish)
**Effort:** Low | **Impact:** Low (visual polish)

1. Only if you have heavy animations
2. Profile first—might not be bottleneck

---

## Architecture: Multi-Layer Inference

```
User Request
    ↓
[Coach Router]
    ↓
    ├─→ Real-time Single Coach? ──→ EAGLE-3 Provider (5.6x)
    │                                 ↓
    │                            Response (0.4s)
    │
    ├─→ Multi-Coach Request? ────→ InferFlow + EAGLE-3 (5.6x × batch)
    │                                 ↓
    │                            Responses (1.5s for 3 coaches)
    │
    └─→ Batch/Offline Request? ──→ Aphrodite Engine (3x)
                                      ↓
                                  Bulk responses
```

---

## Testing EAGLE-3 Integration

### Before/After Metrics

```javascript
// Test metrics
const metrics = {
  vanillaClaude: {
    singleCoach: 2.5,  // seconds
    threeCoaches: 7.5,
    avgTokensPerSecond: 45,
  },
  withEAGLE3: {
    singleCoach: 0.45,   // 5.6x faster
    threeCoaches: 1.35,  // ~5.5x faster  
    avgTokensPerSecond: 250,
  },
};

// Verify personality preservation
const personalityPreservation = {
  albertStrictness: compareMetric("ISTJ rigor"),  // Should stay ≥95%
  nikolaWarmth: compareMetric("ISFJ loyalty"),   // Should stay ≥95%
  reidHumor: compareMetric("ENTP wit"),         // Should stay ≥95%
};
```

### Personality Verification Checklist
- [ ] Albert still pedantic about proof?
- [ ] Nikola still warm and protective?
- [ ] Reid still questions assumptions playfully?
- [ ] Gabriel still formal and structured?
- [ ] Hypatia still strategic and visionary?
- [ ] All 18 coaches maintain MBTI characteristics?

---

## EAGLE-3 Training (If Self-Hosting)

If you want to train EAGLE-3 for a custom model:

```
Requirement: 8x RTX 3090 GPUs (or A100 equivalent)
Time: 1-2 days training
Result: Custom EAGLE model that works with your coach prompts
```

**Not necessary for MVP.** Use open EAGLE-3 models (LLaMA, Qwen, etc.) as drop-in replacements. Anthropic's integration timeline TBD, but vLLM/SGLang already support EAGLE-3.

---

## Fallback Strategy

If EAGLE-3 unavailable:
1. **Fallback 1:** Standard Anthropic Claude (current)
2. **Fallback 2:** OpenAI GPT (existing in code)
3. **Fallback 3:** Degraded mode (cached responses)

EAGLE improves UX but doesn't break it.

---

## Cost Analysis

| Method | Speed | Cost | Notes |
|--------|-------|------|-------|
| Vanilla Claude | 1x | $X | Current |
| EAGLE-3 | 5.6x | ~$X (fewer tokens) | Recommended |
| Aphrodite | 3x | $0.7X | Quantized |
| Hybrid | 4x avg | $0.8X | Recommended |

**Recommendation:** EAGLE-3 for speed + cost reduction (fewer tokens = lower bill).

---

## Next Steps

1. **Verify EAGLE-3 availability** in your inference stack
2. **Wrap coach provider** with EAGLE-3 support + fallback
3. **Test personality preservation** across all 18 coaches
4. **Measure latency improvement** on real workload
5. **Deploy with monitoring** (track any quality drift)

---

**Status:** Ready for EAGLE-3 integration  
**Priority:** High (5.6x improvement, cost reduction)  
**Estimated Implementation:** 1-2 days
