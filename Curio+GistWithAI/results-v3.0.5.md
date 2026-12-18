# Curio Gist — Gemini baseline results

Run date: 2026-12-18T19:07:43.160Z

**Run status:** Complete (20/20 planned tasks completed).

| Model | Tasks | Success | Valid JSON (first / final) | Mean latency | Mean TTFT | Estimated total cost (USD) |
|---|---:|---:|---:|---:|---:|---:|
| Gemini 3.5 Flash-Lite | 10/10 | 60% | 60% / 60% | 5.32s | 5.33s | Unknown |
| Gemini 3.1 Flash-Lite | 10/10 | 50% | 100% / 100% | 1.20s | 0.71s | $0.003309 |

**Method:** Identical synthetic passages and length settings for both models. Success = schema-valid, source-quote-validated response plus expected concepts. Valid JSON = schema pass, including unsuccessful quality checks. First pass and final pass rates use all completed tasks as denominator. Latency is end-to-end including retry; TTFT is first visible text on attempt one (where available). Cost is estimated using published standard paid text token rates, including thinking tokens and retry attempts; missing usage yields Unknown. Free tier may have no bill; estimates ignore cache discounts/tax. This is a small automated screening test, not complete factual-accuracy evaluation.

## Task-level results

| Model | Task | Success | First JSON | Final JSON | Attempts | Latency | Est. USD | Missing concepts | Error |
|---|---|---|---|---|---:|---:|---:|---|---|
| Gemini 3.5 Flash-Lite | T01 | No | No | No | 1 | 30.48s | $0.000283 | 48, 10% | Gemini streaming error 503 (UNAVAILABLE): This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. Gemini is temporarily overloaded. Try again later or select Flash-Lite. |
| Gemini 3.1 Flash-Lite | T01 | No | Yes | Yes | 1 | 1.08s | $0.000255 | 48, 10% | — |
| Gemini 3.5 Flash-Lite | T02 | No | No | No | 1 | 3.31s | $0.000386 | 12,000, production | Gemini streaming error 503 (UNAVAILABLE): This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. Gemini is temporarily overloaded. Try again later or select Flash-Lite. |
| Gemini 3.1 Flash-Lite | T02 | Yes | Yes | Yes | 1 | 1.16s | $0.000330 | — | — |
| Gemini 3.5 Flash-Lite | T03 | No | No | No | 1 | 1.68s | Unknown | 30, project | Gemini HTTP error 503 (UNAVAILABLE): This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. Gemini is temporarily overloaded. Try again later or select Flash-Lite. |
| Gemini 3.1 Flash-Lite | T03 | Yes | Yes | Yes | 1 | 1.19s | $0.000328 | — | — |
| Gemini 3.5 Flash-Lite | T04 | Yes | Yes | Yes | 1 | 1.09s | $0.000589 | — | — |
| Gemini 3.1 Flash-Lite | T04 | Yes | Yes | Yes | 1 | 1.00s | $0.000362 | — | — |
| Gemini 3.5 Flash-Lite | T05 | No | No | No | 1 | 5.77s | $0.000261 | 65, 50, mobile | Gemini streaming error 503 (UNAVAILABLE): This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. Gemini is temporarily overloaded. Try again later or select Flash-Lite. |
| Gemini 3.1 Flash-Lite | T05 | No | Yes | Yes | 1 | 1.44s | $0.000469 | 65 | — |
| Gemini 3.5 Flash-Lite | T06 | Yes | Yes | Yes | 1 | 1.51s | $0.000648 | — | — |
| Gemini 3.1 Flash-Lite | T06 | No | Yes | Yes | 1 | 1.70s | $0.000368 | 5,000 or 5000 | — |
| Gemini 3.5 Flash-Lite | T07 | Yes | Yes | Yes | 1 | 2.43s | $0.000476 | — | — |
| Gemini 3.1 Flash-Lite | T07 | No | Yes | Yes | 1 | 1.11s | $0.000224 | Thursday, Friday | — |
| Gemini 3.5 Flash-Lite | T08 | Yes | Yes | Yes | 1 | 1.40s | $0.000393 | — | — |
| Gemini 3.1 Flash-Lite | T08 | No | Yes | Yes | 1 | 1.04s | $0.000299 | signed, invoiced | — |
| Gemini 3.5 Flash-Lite | T09 | Yes | Yes | Yes | 1 | 2.56s | $0.000506 | — | — |
| Gemini 3.1 Flash-Lite | T09 | Yes | Yes | Yes | 1 | 1.11s | $0.000345 | — | — |
| Gemini 3.5 Flash-Lite | T10 | Yes | Yes | Yes | 1 | 2.98s | $0.000363 | — | — |
| Gemini 3.1 Flash-Lite | T10 | Yes | Yes | Yes | 1 | 1.16s | $0.000330 | — | — |

Pricing source: https://ai.google.dev/gemini-api/docs/pricing (rates configured 19 Dec 2026).
