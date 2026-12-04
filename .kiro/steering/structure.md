---
inclusion: always
---

# Structure

```
enough/
├── index.html                  single-file clickable prototype (no build step)
├── README.md
├── .github/workflows/
│   ├── mobile.yml              tests, typecheck, bundles, screenshots
│   └── pages.yml               web preview to GitHub Pages
├── .kiro/
│   ├── steering/               product, tech, structure, design
│   ├── specs/open-plans/       requirements, design, tasks
│   └── hooks/                  check on save, bug log on stop
└── mobile/                     the Expo app
    ├── app.json, eas.json, package.json, tsconfig.json
    ├── AGENTS.md               Expo rules for coding agents
    ├── bugsandfixes.md         every bug, its cause and its fix
    ├── assets/
    │   ├── people/             real face photos (ada.jpg … tunde.jpg)
    │   └── photos/             real job photos (barber1.jpg …)
    ├── scripts/shots.mjs       Playwright screenshots of each screen
    └── src/
        ├── app/                Expo Router routes (each file is a screen)
        │   ├── _layout.tsx     Stack + bottom TabBar
        │   ├── index.tsx       Home
        │   ├── search.tsx      Search
        │   ├── crews.tsx       Crews
        │   ├── start.tsx       Start something (I want / I need / I've got)
        │   ├── got.tsx         What have you got
        │   ├── plan/[slug].tsx Join plan page
        │   ├── happening.tsx   It's happening (Join, or a crew via ?crew=)
        │   ├── place.tsx       Your place
        │   ├── crew/[id].tsx   Crew plan
        │   ├── id.tsx          ID check
        │   ├── room/[id].tsx   Crew room
        │   ├── handover/[id].tsx
        │   ├── vouch/[id].tsx
        │   └── you/            You page and its sub-pages ([k].tsx)
        ├── components/         Header, TabBar, You, Sentence, PlanCard, Icon, ui
        ├── lib/
        │   ├── match.ts        the engine
        │   ├── match.test.ts   Join matcher tests
        │   ├── plan.test.ts    shared Plan model tests
        │   ├── store.tsx       in-memory store (swap point for Neon)
        │   ├── demo.ts         Join seeds, demo clock, word and money helpers
        │   └── crews.ts        crew seeds, people, roles, haves
        ├── assets.ts           image map
        └── theme.tsx           light, dark and night palettes
```

## Where things go

- A new screen is a new file in `src/app/`. Non-route code stays out of `src/app/`.
- Matching and plan rules go in `src/lib/match.ts`, with tests beside it.
- Demo data goes in `demo.ts` or `crews.ts`, never inside a screen.
- Sentence-first UI pieces (`Say`, `Tok`, `Face`, `Pic`, `Tile`, `Cal`) live in `src/components/Sentence.tsx`.
