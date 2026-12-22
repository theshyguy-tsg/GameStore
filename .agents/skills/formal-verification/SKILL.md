---
name: formal-verification
description: Apply rigorous invariant modeling, exhaustive edge-case analysis, and shortest counterexample traces (TLA+ / Lean 4 mindset) to critical logic, concurrency, economy, and card-game rules. Adapted from Lauren Tan's pstack toolkit.
---

# Formal Verification (`pstack` — Proof & Invariant Checking)

> *"`It compiles` is not evidence."* — `pstack` engineering principle.
> *"It can guarantee that it follows some intent, but is that intent correct?"* — Lauren Tan.

## Core Principles

1. **State the invariants first:** Write down properties that must **never** be violated (e.g., *a dead player never takes a turn*, *deck + discard + hands + equipped = 80 cards in base game*, *guest cannot edit `@handle` or upload avatar*, *wallet balance never goes negative*).
2. **Model transitions exhaustively:** Enumerate state variables, legal actions, preconditions, and concurrent/reordered events (disconnect mid-turn, double-click submit, simultaneous death/win).
3. **Check for counterexamples:**
   - When TLA+ / TLC or Lean 4 is available, encode the model and run the checker.
   - Otherwise, write a deterministic **property/invariant script** (e.g., Node/Python exhaustive simulation / fuzzing over `gameEngine.js` or `hubStore.js`) and print the **shortest failing trace** for any broken invariant.
4. **Separate proof from intent:** Explicitly report:
   - What the check **proves** (code obeys stated invariants).
   - What **humans must still verify** (whether the stated rule/intent itself is what the designer wanted).

## Source Reference
- Lauren Tan (`pstack` `create-formal-verification-skill` — TLA+ / TLC model checking & Lean 4 proofs for complex state logic).
