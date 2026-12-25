# Curio + Gist — A Personal Knowledge Companion

**Don't just browse. Connect the dots.**

Curio combines a personal knowledge library with **Gist**, a one-click, privacy-first page summarizer. When a page deserves a closer look, **Deep Read** helps you check a claim against the source. **Planner** helps you find time to come back to it.

[Install Curio](#install-in-chrome) · [Explore Curio 3.0](Curio3-AgenticAI/README.md) · [See both agents in action](Curio3-AgenticAI/logs/README.md)

## Why I built Curio

I often find myself opening multiple browser tabs, bookmarking interesting articles and saving ideas that I rarely revisit. Sometimes, all I need is a quick understanding of an article before deciding whether it deserves a deeper read.

That's where Gist started. I wanted to read a few key points and click straight through to the passage that caught my attention. Curio gave me a place to save that passage alongside my own notes and connect it to something I'd read before.

As my reading queue grew, I kept coming back to two questions. *Does the article actually support that claim?* And *when am I going to read the rest of it?* Those questions led me to build the Learning Agent and the Planning Agent.

I wanted something I would genuinely use in my everyday life. Curio is also part of my hands-on journey into AI-assisted software development.

## What's included

### Gist — TL;DR for any page

Open Gist from the Curio toolbar icon or press **Alt + Shift + G**. Select at least 300 characters first to summarise just that passage. Otherwise, Gist uses the readable text on the page.

- **Offline mode** ranks sentences from the original text, removes near-duplicates and presents the selected sentences in reading order. It works without an AI model.
- **On-device AI** uses Chrome's built-in `Summarizer` when available. If Chrome offers a model download, you can start it from Gist.
- **Cloud AI · Gemini** is optional. Curio checks the structure of the response and matches each supporting quote against the submitted text. You can copy or download the validated JSON.

Choose **Short**, **Key points** or **Detailed**. Click a summary point to locate and highlight the closest matching passage. You can also compare reading times, see which engine produced the summary and select **Copy Gist**.

### Curio — Personal knowledge companion

- Save a page, selected text and a personal note in one click.
- Search your library, organise discoveries into **Collections** and mark **Favourites**.
- Explore related ideas through keyword-based categories, **Knowledge Constellation** and serendipity suggestions.
- Keep a **Reading Queue** and schedule time for today or a future date in **Planner**.
- Revisit **One Idea to Explore** and your personal curiosity note in the **Classic dashboard**.
- Export your library as JSON and import it when moving between installations.

### Deep Read — Learning Agent

Bring in an article, a selected post or a timestamped video transcript. Review the text, then choose how you want to study it.

| Study format | What you can ask |
| --- | --- |
| **Unsaid** | Which claims does the source support? What information is missing? |
| **Quick Revision** | What should I remember, and can I answer a few questions about it? |
| **Deep Learning** | Can you explain the ideas in depth, with examples and a self-check? |

Open **Source excerpts** to compare the answer with the original passage. Use **Print / Save PDF** to keep the notes for later.

### Planner — Planning Agent

Use **Queue & plan** to save a page and schedule it yourself. When several readings are competing for your time, open **Planner → Plan my day**. Select the readings, check their durations and set a date, time window and reading budget.

Curio checks existing timed commitments in your Curio planner and proposes whole reading sessions that fit the gaps. You can review the start times and durations before selecting **Approve and add to plan**. Existing meetings stay in place.

## How I use Curio

While reading Stanford's [2026 AI Index chapter on Responsible AI](https://hai.stanford.edu/ai-index/2026-ai-index-report/responsible-ai), I came across a rise in documented AI incidents. The count went from **233 in 2024** to **362 in 2025**. I wanted to know how large the increase was and whether it meant AI had become less safe.

Python rejected two early calculation attempts until the Learning Agent retrieved the relevant excerpt. The recorded count rose by **55.365%**, calculated as `(362 − 233) / 233 × 100`. To understand whether the risk changed, I'd also want to know how widely AI was used and how incidents were reported.

I wanted to compare the two reports, so I added [the 2025 chapter](https://hai.stanford.edu/ai-index/2025-ai-index-report/responsible-ai) to my queue alongside the 2026 chapter. I asked Curio to fit **20 minutes of reading** around a meeting. Here's what it proposed.

| Time | Plan | Duration |
| --- | --- | --- |
| 18:00–18:08 | Read the 2026 chapter | 8 min |
| 18:08–18:38 | Existing meeting | 30 min |
| 18:38–18:50 | Read the 2025 chapter | 12 min |

Both readings fit, and I still had ten minutes free before 19:00. The exported log ends at the proposal. Approval happens separately in Curio.

### How the agents work

Each agent uses three custom Python tools. Open **Agent activity** to see each action’s stated purpose, the arguments Gemini supplied and what Python returned.

| Agent | Tools used in the example | Live conversation |
| --- | --- | --- |
| **Learning** | `find_passage` locates the claim, `read_context` retrieves the excerpt and `check_change` calculates the percentage. | [6 calls](Curio3-AgenticAI/logs/learning.md) · [JSON](Curio3-AgenticAI/logs/learning.json) |
| **Planning** | `read_queue` retrieves the selected readings, `inspect_day` finds free time and `fit_sessions` proposes a schedule. | [4 calls](Curio3-AgenticAI/logs/planner.md) · [JSON](Curio3-AgenticAI/logs/planner.json) |

Gemini requests one action at a time. Python validates the arguments and returns a result or a correction. Each new request includes the original question, every previous model reply and every tool result, including errors. The loop ends with a final answer or stops after ten model calls.

## Privacy and permissions

Curio uses `activeTab` and `scripting` to read the current page when you open the extension or choose a capture action. It does not run a content script on every site. The current extension also requests access to the Gemini API and a local Python helper at `127.0.0.1`.

- **Local Gist** processes page text in the browser. Chrome may download its optional on-device model.
- **Your library** lives in the extension's `localStorage`. Saved discoveries can include selections, notes and source text captured for Deep Read.
- **Cloud Gist and live Deep Read** send text to Gemini. Deep Read can send the entire supplied passage or transcript, up to 90,000 characters. Review it before running the agent.
- **Live planning** can share selected titles, categories, favourites, durations and free time windows with Gemini. Curio uses its own planner and has no connection to an external calendar.

Keep library backups private. Review exported conversations for source text and personal details before sharing them.

## Install in Chrome

**For Curio 3.0.9, select [Curio3-AgenticAI/extension](Curio3-AgenticAI/extension/) when loading the extension.** The repository root contains the original local version. The [Gemini summarizer](Curio+GistWithAI/README.md) is also available separately.

1. If you already use Curio, choose **Export library** in your existing dashboard and keep the JSON backup safe.
2. Download and extract the release ZIP, or clone this repository.
3. Open `chrome://extensions` and turn on **Developer mode**.
4. Choose **Load unpacked**, select `Curio3-AgenticAI/extension` and pin Curio to the toolbar.
5. If you're moving to a new installation, open **Classic dashboard → Import backup**. Check your discoveries, collections and plans before removing the old installation.

Local Gist and the library work without a Gemini key or Python server.

## Use Gist

Open a public article, select a passage if you like and click the Curio icon. Choose a summary length. Click a point to return to its source, choose **Save to Curio** to keep a note or open **Deep Read** to ask a question.

For an optional cloud summary, expand **Cloud AI · Gemini**, choose a model, enter your API key in the popup and select **Generate with Gemini**.

### Run the learning and planning agents

1. Open Terminal in `Curio3-AgenticAI`. With Python 3.9 or later, run `python3 server.py --live --check`.
2. Enter your Gemini API key at the hidden Terminal prompt. Keep the helper running. The connection check and live requests may incur charges.
3. Open **Deep Read** or **Planner → Plan my day**. Enter the temporary **pairing code** shown in Terminal and select **Run with Gemini**.
4. Choose **Agent activity → Export log** before refreshing the tab or starting another run. Press **Control + C** in Terminal when you're finished.

## Files

| Where to look | What you'll find |
| --- | --- |
| [Chrome extension](Curio3-AgenticAI/extension/) | `manifest.json` defines permissions. The popup handles Gist and quick capture. `page.js` extracts text and highlights passages. |
| [Workspace](Curio3-AgenticAI/extension/studio.js) | Library, collections, reading queue, Deep Read, Planner, approval and activity logs. |
| [Classic dashboard](Curio3-AgenticAI/extension/dashboard.js) | Library management, backups and reflections. |
| [Python helper](Curio3-AgenticAI/server.py) | Local pairing and communication between Chrome and Python. |
| [Agent loop](Curio3-AgenticAI/agent.py) · [Tool definitions](Curio3-AgenticAI/tools_curio.py) | Gemini requests, conversation history, six tool schemas, validation and error recovery. |
| [Product brief](Curio3-AgenticAI/spec.md) · [Agents](Curio3-AgenticAI/agents.md) · [Design](Curio3-AgenticAI/design.md) · [Memory](Curio3-AgenticAI/memory.md) | Product decisions, architecture and how Curio handles saved data and conversations. |

## Important implementation notes

- Gist falls back to offline summarisation when Chrome's on-device model is unavailable. Chrome blocks access to internal pages and the Chrome Web Store. Some pages have too little readable text to summarise.
- **A valid response can still miss a detail.** In the [Gemini benchmark](Curio+GistWithAI/results.md), both models returned valid JSON for all ten tasks. One summary correctly reported a 25-second improvement but left the final time of 65 seconds in the supporting quote. The benchmark expected that figure in the summary or key points. It's a good reason to keep the source within reach.
- **Offline checks** cover 26 Python tests and 34 extension tests, including [replays of both conversations](Curio3-AgenticAI/tests/test_live_evidence.py). From `Curio3-AgenticAI`, run `python3 check.py` and, with Node.js 20 or later, `node --test extension/tests/*.test.cjs`.

## Author

I am a technology and engineering leader exploring AI, software development and the intersection of technology and personal productivity. Curio is a personal learning project built around a problem I experience in my everyday life.

Feedback, ideas and suggestions are welcome.
