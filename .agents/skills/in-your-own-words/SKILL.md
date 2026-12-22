---
name: in-your-own-words
description: Restate the user's goals, constraints, non-goals, and acceptance criteria in plain words before editing files or writing code, so intent mismatches are caught early. Adapted from Lauren Tan's pstack skill suite.
---

# In Your Own Words (`pstack` — Intent Alignment Checkpoint)

> *"I want it to repeat it back to me in its own words so I can confirm whether or not it actually understood my intent."* — Lauren Tan

Because modern coding agents generate code fast, **understanding and intent** are the real bottleneck. Running this skill *before* touching code catches hidden assumptions and wrong directions early.

## Procedure

1. **Clear assumptions first:** Discard stale guesses from earlier turns; anchor only on what the user actually asked plus verified facts in the codebase.
2. **Restate in your own words** (never parrot the prompt verbatim):
   - **Goal (Mục tiêu):** What problem we are solving and why it matters.
   - **Scope / Will do (Sẽ làm):** Concrete outputs or changes.
   - **Non-goals / Will NOT do (Không làm):** What stays untouched to avoid scope creep.
   - **Acceptance criteria (Tiêu chí xong):** Observable conditions that prove it works.
   - **Open assumptions / Questions:** Anything ambiguous that changes the design.
3. **Wait for confirmation** before making large, destructive, or design-heavy edits. Keep it crisp and scannable.
4. **In code/proof reviews:** When explaining an invariant, state transition, or tricky function, translate it into plain everyday language rather than dumping raw syntax.

## Source Reference
- Lauren Tan (`pstack` open-source agent skills / AI Engineer Code Summit interview with Ray Fernando).
