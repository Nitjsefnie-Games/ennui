# Ennui

An idle browser game whose enemy is boredom. Read [`docs/DESIGN.md`](docs/DESIGN.md) before changing anything: its
laws bind every change, and the boredom test is a required check. [`docs/SPOILERS.md`](docs/SPOILERS.md) leads to
the content, a file for each pastime and for each thing they share: read those you change, and improve on them.
[`docs/PASTIMES.md`](docs/PASTIMES.md) says how to build a pastime.

- **Spoilers:** issue titles, pull request titles, commit subjects, release notes, the devlog and screenshots
  reveal nothing a player would enjoy finding. Name a pastime by its number. In the body, details
  go under a "Spoilers" heading in an issue, and after a plain line "Spoilers:" under Changes in a pull request, whose
  check takes only the headings of the template.
- **The core stays pure:** no clock, DOM, randomness outside the seeded generator, or pastime name in it.
- **A pastime lives in its own folder** and touches the core only through the contract. A change to the contract is
  its own pull request.
- **Saves:** a change to saved state ships with its migration and a test that loads a save from before it.
- **Performance budgets are tests:** the time-away limit and the boredom test's own running time.
- This repository is public. It names nothing outside itself: no local path, host, account or private project.
