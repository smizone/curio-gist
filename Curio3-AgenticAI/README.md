# Curio 3.0.9 · Agentic AI for Chrome

Curio helps readers check a claim on a webpage and make time to read the source. Gemini chooses an action, Python runs a tool, and the result becomes part of the next request. The reader decides whether to save a proposed plan.

## Two live runs

| Agent and question | Python tools used successfully | Result and evidence |
| --- | --- | --- |
| **Learning** · How much did documented AI incidents increase? | `find_passage` → `read_context` → `check_change` | 233 in 2024 to 362 in 2025, up **55.365%**. Counts alone cannot establish a change in risk. [6 calls](logs/learning.md) · [JSON](logs/learning.json) |
| **Planning** · Can two Stanford readings fit around a meeting? | `read_queue` → `inspect_day` → `fit_sessions` | **20 minutes** proposed. The 2026 chapter starts at 18:00 and the 2025 chapter at 18:38. [4 calls](logs/planner.md) · [JSON](logs/planner.json) |

The first run includes two early calculation attempts. Python rejected both until Gemini retrieved the passage and read its context. [Inspect the complete sequence](logs/README.md), including the error messages and corrections.

## Run locally

1. From this folder, run `python3 server.py --live --check` with Python 3.9 or later. The helper uses the standard library. Enter a Gemini API key at the hidden prompt and keep Terminal open. The check and live calls may incur charges.
2. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the [extension](extension/) folder inside this assignment. Existing users can keep their working installation.
3. Open **Curio → Deep Read** or **Open Curio → Planner → Plan my day**. Enter the temporary pairing code from Terminal and choose **Run with Gemini**. **Agent activity → Export log** saves the latest run. Export before starting another run or refreshing.

## Try the examples

- **Learning.** Select the paragraph mentioning the AI Incident Database in Stanford’s [2026 Responsible AI chapter](https://hai.stanford.edu/ai-index/2026-ai-index-report/responsible-ai). Ask “Find the 2024 and 2025 figures. Read the surrounding context and calculate the percentage change in documented AI incidents. Does this prove AI became less safe?”
- **Planning.** Queue that chapter and [the 2025 chapter](https://hai.stanford.edu/ai-index/2025-ai-index-report/responsible-ai). Set their durations to 8 and 12 minutes respectively. On a future day add a 30-minute Curio meeting at 18:08. Select both readings, 18:00–19:00 and a 20-minute budget. Ask “Fit my entire reading queue around existing commitments.” Review the proposal before choosing **Approve and add to plan**.

Use public material. Live study sends the supplied text to Gemini. Planning can share selected reading metadata and free windows. Local Gist works without the Python helper.

## Verify without an API key

Run `python3 check.py` to test the Python tools and replay both saved conversations offline. With Node.js 20+ run `node --test extension/tests/*.test.cjs` for extension tests. Live replies can vary.

[Intent and requirements](spec.md) · [Agent roles and tools](agents.md) · [Architecture](design.md) · [Memory and privacy](memory.md)
