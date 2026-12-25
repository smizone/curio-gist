# The two Curio agents

Curio has two task-specific agents. They use the same [Python loop](agent.py) and the same Gemini model in the submitted runs. The selected mode determines the tool list, instructions and conditions for finishing. Neither agent delegates to the other.

## Learning Agent · Deep Read

**Purpose.** Help a reader distinguish a measured change from a broader claim. The agent receives the reader’s question and numbered source text. It chooses a search phrase and section, asks Python to check the numbers and explains the result with references.

| Tool and required arguments | Successful result | Example recovery |
| --- | --- | --- |
| `find_passage(phrase: string)` | Up to five literal, case-insensitive matches with section IDs and text. | Shorten a phrase with no matches or pass an empty string to sample the beginning. |
| `read_context(section: integer)` | The matched section and its immediate neighbours when available. | Use an ID from the most recent successful search. |
| `check_change(before: number, after: number)` | Percentage change rounded to three decimals, plus a caution about comparability. | Retrieve both measurements with `read_context`. Use a positive baseline and a non-negative new value. |

In the [Stanford run](logs/learning.md), the model saw both figures in its overview. Python still required a retrieved excerpt. Once the check passed, Python calculated `(362 − 233) / 233 × 100 = 55.365%` after rounding. The increased count leaves exposure, reporting rates and severity unresolved.

## Planning Agent · Plan my day

**Purpose.** Find time for selected readings without disrupting existing Curio plans. The reader chooses the day, window, budget and eligible items. The model can inspect the queue or the day first. It must complete both steps before requesting a fit.

| Tool and required arguments | Successful result | Example recovery |
| --- | --- | --- |
| `read_queue(query: string)` | Selected readings matching a title or category, each with a temporary ID and duration. | Use an empty string for the entire selection. |
| `inspect_day(day: string)` | Local free intervals and a count of untimed tasks. | Supply the selected date in YYYY-MM-DD format. |
| `fit_sessions(focus: string)` | A proposal with start times, whole readings, used and unused minutes. | Use `all` or `favourites` after checking the queue and day. If nothing fits, increase the budget or window. |

In the [Stanford run](logs/planner.md), the proposal used the full 20-minute budget. Only **Approve and add to plan** can turn that proposal into tasks. The browser checks the proposal again before writing it.

## Shared controls

- The [tool registry](tools_curio.py) defines all six schemas and disallows extra fields. Python checks tool access, arguments and prerequisites before accepting a result.
- Each reply requests one tool with a short purpose or supplies a final answer. Errors are visible observations and stay in the next request.
- Gist, local search, the scheduler algorithm, log export and browser approval are supporting features. Only the two workflows above run this agent loop.
