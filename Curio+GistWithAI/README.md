# Curio  + Gist  with AI integration - A Personal Knowledge Companion with gemini (v3.0.6)

Curio captures and connects your discoveries; Gist summarizes web pages. This Session 2 upgrade is built on Curio+Gist plugin **with the planner scheduling fix**. It preserves the library, favorites, collections, reading queue, planner, serendipity suggestions and knowledge constellation. No build step or third-party JavaScript dependency is required.

## Session 2 — live evaluation results

My final live benchmark on v3.0.6 completed all 20 planned tasks (10 identical synthetic tasks per model).

| Model | Tasks passed | Task success | Valid JSON (first / final) | Mean latency | Mean TTFT | Estimated total cost |
|---|---:|---:|---:|---:|---:|---:|
| Gemini 3.5 Flash-Lite | 10/10 | 100% | 100% / 100% | 2.04s | 1.12s | $0.006628 |
| Gemini 3.1 Flash-Lite | 9/10 | 90% | 100% / 100% | 4.58s | 2.47s | $0.004088 |

The earlier run achieved 60% and 50% task success respectively. I improved the common prompt to retain important numbers, dates and other details, and added a bounded recovery retry for temporary service overload. The baseline and scoring were unchanged. The only remaining failure was T05 on 3.1 Flash-Lite: the expected value 65 appeared in a source quote but not explicitly in the summary or key point text, so the automated concept check failed. All 20 tasks returned schema-valid JSON on their first attempt; the live run therefore did not exercise validation retries. The separate mock demonstrates that recovery path.

The main lesson: valid JSON does not automatically mean the answer satisfies the task. This is a small synthetic benchmark used during development, not proof of perfect results on new inputs. Cost figures are estimates using paid list prices, not actual charges.

- [Latest complete benchmark report](results.md)
- [Earlier benchmark report](results-v3.0.5.md)

## 3.0.6 Coverage and service resilience

The original live results are preserved in `results-v3.0.5.md`: 3.5 Flash-Lite failed four tasks because of provider 503 overload; 3.1 Flash-Lite had 100% schema validity but five tasks did not match expected concepts. The exported old report does not contain full replies, so omissions and paraphrase/format mismatches cannot be distinguished. The shared prompt now requests preservation of material numeric quantities, dates, limits, caveats and contrasting definitions; brief passages receive a compact-source coverage instruction. No task IDs or expected answers are inserted into requests. The ten baseline fixtures and keyword-based pass criteria are unchanged.

One temporary provider 503 may trigger a separate retry of the same model after a 3–5 second randomized wait; one schema or grounding validation retry is still permitted with the validation error. Maximum three requests per task. Other API/transport errors do not automatically retry. Both retry categories, their costs and elapsed time are captured, including costs reported for failed attempts. New results include attempt history and validated responses for diagnosis. Both benchmark reports are real user-run exports. The latest completed live run is in [results.md](results.md); the earlier run is in [results-v3.0.5.md](results-v3.0.5.md). Mock tests are separate from live measurements. Because v3.0.6 was tuned using the original run, repeat the unchanged benchmark and evaluate fresh unseen inputs before claiming generalisation.

## 3.0.5 Alternative models and preflight
The 3.6 Flash timeout may be provider-, account-, or network-specific. Choose 3.1 Flash-Lite or 3.8 Flash in addition to the two original models. Benchmark defaults to 3.5 Flash-Lite and 3.1 Flash-Lite; choose any two distinct models. Use **Quick live check** (one synthetic generation per model, 45 seconds per attempt, not counted in benchmark totals) before running all ten fixtures. Each benchmark uses only the chosen pair, with no silent substitution. Stop after the current task if needed; exports label partial runs. The same validation and streaming client is used, with LOW thinking for 3.8 Flash because it does not support MINIMAL. New standard text prices checked 19 Dec 2026: 3.1 Flash-Lite $0.25 / $1.50; 3.8 Flash $0.75 / $3.75 through Dec 31, then $1.50 / $7.50 per million input/output tokens. Check https://ai.google.dev/gemini-api/docs/pricing. Mock tests do not guarantee availability on your API project.

## 3.0.4 Export validated JSON

After a successful validation, use **Copy JSON** or **Download JSON** in the Gist popup. The downloaded file is a pretty-printed version of the schema-validated reply, without the API key or extra metadata. Export is available only for the validated result, not the raw stream or a failed result. Chrome closes popups when focus moves elsewhere; export before leaving. No auto-save or extra permissions are added.

## 3.0.3 Gemini streaming diagnostics

If Gemini returns an error inside its stream, Gist now displays the provider's error code, status and a bounded, redacted explanation when available. HTTP failures also include the provider's explanation. API keys are removed from displayed errors. At the time of 3.0.3, provider errors did not trigger a validation retry because no completed JSON reply had been received; v3.0.6 adds a separate bounded 503 retry. The schema, model choices, streaming, benchmark and original Curio dashboard are unchanged.

## 3.0.2 Gemini timeout and connectivity fix

Cloud Gist defaults to Gemini 3.5 Flash-Lite; both models remain available and the benchmark uses both. Requests use minimal thinking, omit deprecated sampling parameters, limit the submitted source to 20,000 characters and allow up to 120 seconds per attempt. The source extraction and local summary are unchanged. Use **Check connection** to retrieve model metadata with the selected key without submitting webpage text or generating tokens. A successful check establishes API connectivity and metadata access, not generation availability or quota. The cloud panel reports whether a request is connecting, waiting for the first visible JSON chunk, or streaming.

If a request still times out, try Flash-Lite with a small selected passage (at least 300 characters), check API key/project access, quota and the network. Timeout/network errors are reported and are not automatically retried. Output-validation failures still retry once. Google may charge for partially completed requests, so the estimated cost remains unknown without usage metadata.

## 3.0.1 compatibility fix

Chrome on-device Gist declares English output and English shared context, and uses Chrome's supported `tldr` type for Short mode. The Gemini integration, benchmark and Curio dashboard are unchanged.

## What's new

- Optional Gemini cloud mode (choose from four Gemini Flash/Flash-Lite models), using streaming Server-Sent Events via the REST API.
- Displays the response incrementally as **unverified live JSON**. After completion, the JSON is parsed and checked against a schema, and each source quote is checked against the submitted text. Only validated responses become clickable Gist points.
- If output validation fails, retry **once**, with the validation error in the next prompt. A second invalid response is rejected. Network/HTTP errors are surfaced instead of being presented as a valid output. A local fallback is available.
- Collects end-to-end latency, time to first text, first-pass and final schema-valid rates, usage, and estimated cost including retries. Benchmark runs the identical 10 synthetic tasks on both models.
- Downloads a Markdown results table and per-task results.

## Install

Follow [QUICKSTART.md](QUICKSTART.md) for Mac-friendly click-by-click instructions.

1. Export your current Curio library backup from the dashboard before changing anything. Keep the old extension installed until you verify the new version and import your backup.
2. Extract the ZIP, then open Chrome and navigate to `chrome://extensions`.
3. Enable Developer mode, click **Load unpacked**, select the extracted **curio** folder containing `manifest.json`, and pin it using Chrome's Extensions (puzzle) menu.
4. If both versions are installed, disable the old one temporarily to avoid toolbar/shortcut confusion. Do not remove it until your data is safely imported in the new version.
5. Visit an ordinary public article and click the Curio icon. The original local Gist still works.
6. Expand **Cloud AI · Gemini**, choose Short/Key points/Detailed, select a model, enter your API key, and click **Generate with Gemini**. Keep the popup open while the stream runs.

## API key and privacy

Get your own restricted/auth key at https://aistudio.google.com/apikey. The key is entered as a password field each time the popup/benchmark tab opens. It is not saved in the source, localStorage, exported results, or library backup. The extension sends it in the request header to Google using HTTPS. The key is still held in the browser while the field is populated: **this is a local coursework prototype, not a production secret-management solution**. For public distribution, use a server-side proxy with server-held secrets rather than a client-side key. Never share the real key, commit it, or reveal it during screen recording. Delete/revoke a key if exposed.

Local mode is the default and makes no remote AI requests. Cloud mode only sends extracted text (maximum 20,000 characters) after explicitly clicking Generate. Use public or synthetic texts only; do **not** use internal work pages, personal email, customer data or confidential documents. Google's free-tier data usage terms can differ from the paid tier. Read https://ai.google.dev/gemini-api/terms and https://ai.google.dev/gemini-api/docs/pricing. The manifest host access is limited to the Gemini API domain (Chrome manifest host permission); existing page extraction still uses activeTab/scripting on user action. Curio's personal library remains local and is not part of the cloud prompt.

## Baseline and measurements

In the popup expand Cloud AI and click **Run benchmark**. Enter the API key on the benchmark tab, select two different models, use **Quick live check**, then click **Run both models**, confirm the 20 planned tasks (up to 60 calls including validation and 503 retries), then keep the tab open. The benchmark uses the same client, schema, lowest supported thinking settings, retry policy and identical inputs for both models. The synthetic task fixtures are defined in `baseline.js`; if the course gave you a specific prior baseline, replace the fixtures with that set and adjust progress max to twice the number of tasks. Download `results.md` when the run finishes. The live report from the completed assignment run is already included; save any new runs separately to preserve the submitted evidence.

- **Success:** final response passes schema and source-quote validation and contains the expected concepts in the summary/key point text. This simple automated quality proxy is not full factual accuracy; manually review the outputs too.
- **Valid JSON:** first-pass and final rates count successful schema validation over all completed planned tasks; quote/fact checks are separate.
- **Mean latency:** total time from initial request to finished result (including validation and 503 recovery retries, if any).
- **TTFT:** time until the first visible text chunk on the first attempt, averaged over tasks where measured.
- **Estimated cost:** provider-reported input and generated output tokens, including thinking tokens and retry attempts, multiplied by published standard paid text rates. If usage is missing on an attempt, the task cost is unknown and aggregate cost is unknown. This is a list-price estimate, not an invoice; actual free-tier charges may be zero. No caching or tool charges are modeled.
- Rates configured on 18 Dec 2026: Gemini 3.6 Flash $0.75 input / $3.75 output per million tokens through Dec 31, 2026; $1.50 / $7.50 from Jan 1, 2027. Gemini 3.5 Flash-Lite $0.30 / $2.50. Check availability, rates and limits on https://ai.google.dev/gemini-api/docs/pricing before running; these may change.

A local mock retry button demonstrates retry/error propagation without any live requests. **Mock results are not live model metrics.** Real results will be generated only when you use your own API key.

## Project files

- `manifest.json` — extension metadata and restricted Gemini host permission.
- `popup.html`, `popup.css`, `popup.js` — original Gist plus cloud control and live response.
- `ai.js` — model choices, streaming API, schema, quote check, retry and cost calculations.
- `baseline.js`, `benchmark.html`, `benchmark.css`, `benchmark.js` — repeatable test tasks, comparison dashboard and results export.
- `page.js`, `lib.js` — extraction and local summarization; source jump prioritizes a matching verbatim quote.
- `dashboard.html`, `dashboard.js`, `styles.css` — unchanged Curio dashboard and scheduling fix.
- `tests/ai.test.cjs` — deterministic unit tests and benchmark controller smoke test (optional: Node 20+; run `node --test tests/*.test.cjs`).
- `results.md` — completed v3.0.6 live benchmark report, with task-level results and response history.
- `results-v3.0.5.md` — earlier live run for comparison.
- `QUICKSTART.md` — installation, testing, repository submission and video steps.

## References

- Gemini REST API: https://ai.google.dev/api/generate-content
- Schema output: https://ai.google.dev/gemini-api/docs/structured-output
- Models: https://ai.google.dev/gemini-api/docs/models
- API keys: https://ai.google.dev/gemini-api/docs/api-key
- Pricing: https://ai.google.dev/gemini-api/docs/pricing
