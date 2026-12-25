# Curio 3.0.9 · Intent brief

## Problem

A reader sees a striking number, saves the page and moves on. Two questions remain. Does the source support the conclusion? When will the reader get back to it?

Curio brings those decisions into Chrome. A learner can inspect the evidence for a numerical claim, then turn saved pages into a reading plan that respects existing commitments.

## What success looks like

A reviewer can reproduce the calculation from the cited passage, trace every tool result to the next model request and decline a proposed schedule without changing a single task. The reader can do this without copying their library into a chat.

## Requirements and acceptance checks

| Reader need | Behaviour | How to check |
| --- | --- | --- |
| Save a page without losing context | Capture a selection or page, allow edits in Deep Read and preserve the source link when captured. | Select a paragraph on a public page and compare it with Deep Read. |
| Organise the library | Keep Gist, collections, Constellation, favourites, queue, manual planning, backups and the classic dashboard accessible. | Queue a page, favourite it and reopen it from the library. |
| Check a numerical claim | Search the supplied text, read the matched context and calculate percentage change in Python. Ask for section references and limitations. | In the [learning run](logs/learning.md), both premature calculations fail. The verified calculation gives 55.365%. |
| Plan a realistic day | Select 1–40 eligible readings, today or a future date, a same-day time window and a minute budget. Protect timed Curio commitments. | The [planning run](logs/planner.md) fits 8 and 12 minutes on either side of a 30-minute block. |
| Stay in control | Show the proposal before saving. Recheck the library and conflicts on approval. | Close without approving and verify no tasks were added. Run again, approve, refresh and check the two sessions. |
| Understand the result | Show the question, action purpose, tool arguments, output, corrections and final response in Agent activity. | Expand a failed call and inspect how the next request handles it. Export the log. |

## Assignment coverage

| Requirement | Implementation and evidence |
| --- | --- |
| Work beyond a standalone model | Python checks values against supplied excerpts, computes a percentage, reads selected local data and fits whole sessions into free time. |
| Repeated calls with complete history | [The loop](agent.py) sends every preceding message on each turn. [Replay tests](tests/test_live_evidence.py) compare each history prefix and all events with two live exports. |
| Visible actions and results | [Agent activity](extension/studio.js) renders the same events saved in the [logs](logs/README.md). |
| At least three described custom tools | [Six tools](tools_curio.py) have typed parameters, descriptions and validation messages. Each agent uses three. |
| Simple setup | One Chrome extension, one local Python process and one model provider. No separate database or package install. |

## Scope and limits

- A source check establishes what the supplied text says. Independent verification across the web is outside this version.
- A reading session is a whole item. Curio cannot move meetings, write to an external calendar or schedule unattended.
- The loop stops after ten model calls. A missing passage, an empty schedule or a rejected action must remain visible to the reader.
- Examples live in logs and tests. A new library starts without preloaded lessons.

## Release checks

Run the offline tests, review the two exports for sensitive data and try the approval checks above in Chrome. For a stale-plan check, change a reading’s duration in a second tab after a proposal appears. The original tab should require a fresh proposal.
