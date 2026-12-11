# Signoff review rules

The AI reviewer reads this file. The table says which categories it reports and what happens to each:
`fix` hands the finding to the named agent in `.claude/agents/`, which prepares a fix commit for you to apply;
`comment` leaves it as a line comment for you. Fixers only run when `signoff.aiReview.fixers` is on.

| Category | Action | Agent | What counts |
| --- | --- | --- | --- |
| style | fix | signoff-style-fixer | Naming, formatting, dead code, leftover logs, comments that restate the code |
| duplication | fix | signoff-refactor-fixer | Logic repeated in this change or already available as a helper in the repo |
| complexity | comment | | Deep nesting, long functions, a simpler way to express the same logic |
| bug | comment | | Wrong behaviour, missed edge cases, broken error handling, race conditions |
| security | comment | | Injection, secrets, unsafe input handling, permission mistakes |
| tests | comment | | A behaviour change without a test, a test that can't fail |

## Guidance

- Report only what is worth a reviewer's time. Say nothing about taste.
- Prefer fewer, concrete findings. Each one names the line and says what to do instead.
- Follow the repository's own conventions (CLAUDE.md, AGENTS.md) over general advice.
