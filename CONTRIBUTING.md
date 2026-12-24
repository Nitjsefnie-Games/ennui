# Contributing to Ennui

## Run and test

With Node 22.18 or newer:

```
npm ci          # install the pinned dependencies
npm run dev     # play locally
npm run check   # type check
npm test        # tests
npm run bored   # the boredom test
```

Some tests look at the pages in Chrome or Chromium. They take the one on the path,
or the one that `ENNUI_BROWSER` names, and are left out where there is none.

## Design

Read [`docs/DESIGN.md`](docs/DESIGN.md) before changing anything: its laws
bind every change. [`docs/PASTIMES.md`](docs/PASTIMES.md) covers the pastimes,
and [`docs/SPOILERS.md`](docs/SPOILERS.md) and the files it leads to hold the
content, a draft to improve on.

## Spoilers

Issue titles, pull request titles, commit subjects, release notes, the devlog
and screenshots reveal nothing a player would enjoy finding. Name a pastime by
its number. In the body, details go under a "Spoilers" heading in an issue, and
after a plain line "Spoilers:" under Changes in a pull request, whose check
takes only the headings of the template.

## Commit messages

Every commit message follows Conventional Commits: `type(scope)!: subject`, the
scope and `!` optional, the type one of `build`, `chore`, `ci`, `docs`, `feat`,
`fix`, `perf`, `refactor`, `revert`, `style` or `test`. A workflow's name is a
commit scope only with the `ci` type: `ci(claim)`, not `fix(claim)`.

A commit written with an LLM or coding agent names the model in a
`Co-Authored-By:` trailer.
