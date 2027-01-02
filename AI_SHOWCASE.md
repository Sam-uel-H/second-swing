# The closer clip was on the wrong side

[Try Second Swing](https://sam-uel-h.github.io/second-swing/) · [Matching logic](docs/logic.js#L62) · [Junie’s tests and two review cases](lab/widen.test.mjs) · [Browser check](lab/ui/match-cast.cjs)

A coach reviewing defense gets a clip just **280 ms** away from the target timing. There’s a catch. It shows attack. Should the tool quietly change the search to get a better match?

**I kept that decision with the coach.** The desk shows how many rounds survived each filter and offers the smallest wider window that restores a match on the same map and side.

![Fictional review with two contrasting replies, one matching cast flag and zero on the same map and side. Try 2s is optional.](evidence/10-comparison.png)

## How the debugger changed the question

Desktop Codex helped build the desk and operated WebStorm. In an earlier [failing test](evidence/01-webstorm-baseline.jpg), the closest clip ignored the request to match a teammate’s prior cast. WebStorm’s Node.js debugger showed exactly which round slipped through. Filtering before ranking fixed it, at a cost of **750 ms** of timing similarity. That is why the cast filter is optional.

| Fictional review of Demo 1 R07 | Comparison | Timing gap | What changed |
|---|---|---:|---|
| [3s before the fix](evidence/02-webstorm-before.jpg) | Defense R12 | 90 ms | Different cast flags |
| [3s after the fix](evidence/03-webstorm-after.jpg) | Defense R01 | 840 ms | Both flags match |
| 1s with cast matching | Attack R07 | 280 ms | No defense match remains |
| Coach chooses **Try 2s** | Defense R01 | 840 ms | One defense match returns |

## What Junie built in JetBrains Air

Codex operated Air in WebStorm with a separate fictional project. I wanted the coach to see exactly what widening the search would buy. The task gave Junie Lite the existing counting function and one constraint that mattered most. **Never change the filters automatically.**

![Actual prompt in JetBrains Air with Junie Lite selected](evidence/06-air-prompt.jpg)

[Junie wrote the window search and five tests](evidence/07-junie-change.jpg). Having it reuse the existing matcher kept the suggestion and the actual video selection on the same rules. It also covered exact cutoffs and the easily missed case of two absent cast flags.

## What the first five tests missed

All five passed. Two independent checks from desktop Codex went further. One confirmed the attack clip stays selected until the coach opts in. The other [failed in WebStorm](evidence/08-webstorm-rejected.jpg). A zero-millisecond reply still produced a two-second suggestion. The file importer already blocks that input, but the helper accepted it when called directly.

The follow-up in Air asked Junie to reject nonpositive or fractional delays and leave the tests alone. Its one-line change passed [all 16 focused WebStorm tests](evidence/09-webstorm-verified.jpg). The integrated suite has 67 Node tests, plus offline browser checks that follow the selected clip into video and check that blind review hides the answer.

**Reproduce it** in **Review desk → Review later deaths → Match prior cast → 1s → Try 2s**. The comparison switches sides. The original round stays put. The counts measure available footage candidates. They cannot establish whether both fights were tactically alike.

[Earlier WebStorm runs with 44 checks](evidence/04-webstorm-verified.jpg) and [56 checks](evidence/05-webstorm-coach.jpg) document prior milestones. All examples in this case study are fictional.

[JetBrains](https://www.jetbrains.com/) screenshot credit under the [brand guidelines](https://www.jetbrains.com/company/brand/). Copyright © 2026 JetBrains s.r.o., used with permission. WebStorm and the WebStorm logo are trademarks of JetBrains s.r.o. The screenshots show an independent hackathon project.
