# Curio 3.0.9 · Design and architecture

## Interaction design

The popup is for quick actions on the current page. **Deep Read** opens a larger workspace where readers can edit the captured text and ask a question. **Queue & plan** adds the item to the queue and opens manual scheduling. **Plan my day** in Planner starts the Planning Agent.

The workspace keeps the source, library and schedule in one navigation rail. **Agent activity** shows the answer first, then expandable requests, responses and tool results. A schedule has a separate approval control. This keeps the decision to save in the same place as the proposed times.

## Components

```mermaid
flowchart TD
    Page[Active page] --> Popup[Chrome popup]
    Popup --> Studio[Curio workspace]
    Popup <--> Store[(Extension storage)]
    Studio <--> Store
    Studio -->|Paired local request| Server[Python HTTP helper]
    Server --> Loop[Agent loop]
    Loop <-->|History and one reply| Gemini[Gemini]
    Loop <-->|Validated action and result| Tools[Python tools]
    Loop -->|Events| Server
    Server -->|Newline-delimited JSON| Studio
```

| File | Responsibility |
| --- | --- |
| [manifest.json](extension/manifest.json) | Chrome Manifest V3, popup, workspace, active-tab access and host permissions. |
| [handoff.js](extension/handoff.js) | On a user action, capture the selection, available YouTube transcript or readable page text and open the matching workspace view. |
| [studio.js](extension/studio.js) | Library, study, planning, event display, approval checks and export. |
| [explore.js](extension/explore.js) | Collection and Constellation views. |
| [server.py](server.py) | Process-local credentials, loopback HTTP boundary and event streaming. |
| [agent.py](agent.py) | Gemini requests, one-action protocol, recovery messages and stop conditions. |
| [tools_curio.py](tools_curio.py) | Schemas, validation, source retrieval, arithmetic and scheduling. |

## One run

1. The workspace posts JSON to `http://127.0.0.1:8765/run`. The server checks the host, path, Chrome extension origin format and `X-Curio` pairing code. It accepts a JSON body up to 900,000 bytes and requires live mode. The origin pattern accepts Chrome extension IDs generally, so keep the code private.
2. Python creates a fresh tool instance. The system instruction includes only the selected mode’s schemas. The first user message holds the task plus source overview or planning constraints.
3. Every Gemini request includes that system instruction and the full ordered message history. The reply proposes one JSON action with a short purpose or gives a final answer.
4. Python appends the reply. A tool result or recoverable error becomes the next user-role observation, including guidance for the next step. Results stream to Chrome as they arrive.
5. A valid final answer ends the loop. A missing prerequisite causes another observation. Ten calls is the hard limit. Transport or provider failures surface as an error.
6. Chrome renders the result and can export the conversation. For a proposed plan, Chrome waits for approval before adding tasks.

## Where the work happens

### Source and calculation

Python splits non-empty lines into numbered sections of at most 580 characters. A literal search identifies candidates. Reading context adds evidence to a run-local collection. The calculation tool looks for both numeric values there and requires a baseline above zero and values no greater than one trillion.

For requests recognised as percentage-change questions, Python blocks the final answer until a calculation succeeds. Number presence cannot establish that units, labels or years were paired correctly. Readers can inspect the quoted sections and compare them with the original.

### Planning and approval

The browser selects unfinished queue entries with durations and excludes those with an open session today or later. It maps each selection to a run-local ID. Existing commitments contribute dates, times and durations. Untimed tasks are counted and flagged for review.

Python sorts the timed intervals and subtracts them from the requested window. For each free interval, a 0/1 knapsack calculation fills as many minutes as possible within the remaining budget. Ties favour more favourites. Selected items leave the pool. Processing gaps chronologically can miss a better combination across multiple gaps.

The proposal is structured data from Python. Approval maps temporary IDs back to saved items and checks for stale storage, duration changes and overlaps. If a check fails, the reader must replan. A successful save adds linked tasks to Curio and preserves existing plans.

## Boundaries and testing

- Live study can send up to 90,000 characters of supplied text to Gemini. Planner shares selected metadata and availability through tool results. The separate optional cloud Gist path uses its own browser integration.
- The Chrome extension holds the saved library. The Python process uses the standard library and needs no database. See [memory.md](memory.md) for data lifetimes.
- `python3 check.py` covers tool behaviour, validation, errors, exports and offline replay. `node --test extension/tests/*.test.cjs` covers extension logic. Neither suite requires a live key. The [manual checks](spec.md) cover approval and persistence in Chrome.
