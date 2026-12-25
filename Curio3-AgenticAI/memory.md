# What Curio remembers

Curio separates the reader’s saved library from each agent conversation. This distinction matters when checking whether every Gemini call received the full history.

| Scope | Data | Lifetime |
| --- | --- | --- |
| Chrome extension | `localStorage.curioData` holds discoveries, saved text, collections, favourites, queue state and planner tasks. Approved reading sessions reference their discovery IDs. | Survives refreshes for the same extension and browser profile. Export a private backup before changing installations. |
| Workspace tab | Latest agent events, draft, temporary selection mapping, pending proposal and pairing input. | Export before refreshing, closing the tab or starting another run. A saved plan survives the loss of its activity view. |
| Python run | Ordered messages, search matches, excerpts, completed actions, available intervals and proposed sessions. | Recreated for each request to the local helper. Earlier runs are not appended to a new conversation. |
| Python process | Agent API key and random pairing code. | Restarting the helper changes the code. The agent key stays out of the browser export. |
| Exported files | Conversation text, system instruction, tool schemas, arguments, results, errors and final answer. | Remain wherever the reader saves or publishes them. Treat exports as private until reviewed. |

## How to verify full history

Open [learning.json](logs/learning.json). Query 1 uses the first message of `transcript`. Query 2 uses the first three messages, including the rejected calculation and the reason for it. Query 6 uses the first eleven. The final model response is message twelve.

Each request event stores the newest message and a count. The [replay test](tests/test_live_evidence.py) checks every message passed to the model against that length of the exported transcript. This avoids storing duplicate copies of the same conversation for every turn.

## Sharing boundaries

Live study can include the full selected text. Planning can reveal reading titles, categories, favourites, durations and free time. Use public examples and review the actual JSON before sharing. Local storage lifetimes say nothing about a cloud provider’s retention policy.

A library backup contains the reader’s saved data. A run export contains one conversation. Importing a library cannot recover an earlier activity log.
