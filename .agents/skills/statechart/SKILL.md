---
name: statechart
description: Visualize system flows, UI states, game turn phases, and formal model transitions as crisp Mermaid stateDiagram-v2 charts so humans can verify behavior at a glance. Adapted from Lauren Tan's pstack toolkit.
---

# Statechart (`pstack` — Visual State Verification)

Raw code and formal specifications hide bugs in transitions. This skill turns complex runtime behavior (turn engines, WebSocket rooms, UI modals, card resolution chains) into an inspectable **Mermaid `stateDiagram-v2`**.

## Procedure

1. **Identify states & events:** Read the actual source code or spec first (never invent states). List every legal state, trigger event, guard condition, and terminal state.
2. **Draw a clean `stateDiagram-v2`:**
   - Group related states with clear names (quote labels containing parentheses/brackets/Vietnamese symbols).
   - Mark `[*]` entry and exit transitions explicitly.
   - Label arrows with `event [guard] / action`.
   - Call out **missing guards, unreachable/orphan states, deadlocks, or unguarded race conditions** right below the diagram.
3. **Cross-check against reality:** Compare each transition line-by-line against actual UI behavior or server code, flagging every mismatch.

## When to Use in Loạn Biển
- Designing/auditing **turn phases**, **response chains** (`Bẻ Lái!`, `Hầm Giam`, `Mìn Biển`, `Quyết Đấu`, `Dying/Rượu Rum`).
- Mapping **Lobby / Room / Reconnect / Voice** lifecycle.
- Documenting **2.5D UI screen flows** before coding.

## Source Reference
- Lauren Tan (`pstack` `statechart` skill — rendering checked TLA+ / Lean 4 models & system flows as Mermaid state diagrams).
