# A 750 ms tradeoff in the WebStorm debugger

[Try Second Swing](https://sam-uel-h.github.io/second-swing/) · [Ranking test](lab/match-cast.test.mjs) · [Browser test](lab/ui/match-cast.cjs) · [Matching code](docs/logic.js#L62)

The closest comparison looked excellent. Two replies on the same map and side were only **90 ms** apart. Just one problem for a coach trying to compare utility use. In only one round had a teammate cast an ability before first blood.

I used **desktop Codex** to build a three-round fictional fixture, write the tests and change the code. Codex also operated **WebStorm 2026.3.2**, where the Node.js debugger let me inspect which round the algorithm actually chose. The code edits happened outside the IDE.

## The first run looked good until the new test

[All 39 existing checks passed. Four of five new ones failed.](evidence/01-webstorm-baseline.jpg) The browser test also stopped at the missing matching control. A single small fixture made the algorithm easy to debug. The full browser test would catch a different mistake, where the right answer on the desk could still open the wrong video.

## Same request, same breakpoint, different answer

I needed to see three values together. Did the focus round have a prior cast? Did the selected comparison have one? How far apart were the replies? A temporary probe in `compare` exposed them in WebStorm.

| Strict match requested for R07 | Selected | Prior cast flags | Timing gap |
|---|---|---|---|
| [Before the filter](evidence/02-webstorm-before.jpg) | R12 | Yes / No | 90 ms |
| [After the filter](evidence/03-webstorm-after.jpg) | R01 | Yes / Yes | 840 ms |

The original matcher ignored the new constraint. Codex changed it to filter candidates by the selected flag before ranking by map, side and time. The browser now uses that same selection for the desk, the film and the blind reveal.

**The fix cost 750 ms of timing similarity.** That tradeoff belongs to the coach. I kept the closer match as the default and made utility matching optional. Matching flags tell us only that the activity was alike. Film still has to show what it covered.

![Turning on the cast constraint changes the selected comparison and the timing gap](evidence/match.png)

## A second surprise

We expected no matching round inside one second. The larger fixture still found a match on attack in another series. Only filtering to defense eliminated it. With no match the coach keeps the original clip and can relax the filter.

After the probe was removed, [the original WebStorm run](evidence/04-webstorm-verified.jpg) passed all 44 checks plus the browser, parser and video workflows. The useful part of AI assistance was carrying one coaching constraint through a small test, the ranking code, and three different views. The debugger gave me a way to challenge the proposed result.

## Check the final build

Open **Review desk → Review later deaths → Match prior cast**. Watch R12 change to R01. The [run instructions](README.md) reproduce the tests. The expanded WebStorm run below adds seven round-outcome checks and five offline preparation checks, bringing the total to **56**. The browser suite also tests the new engagement choice, local priority queue and three-rep counter. These checks use invented examples.

![Cropped WebStorm run output showing all four groups, browser checks and exit code zero](evidence/05-webstorm-coach.jpg)

[JetBrains](https://www.jetbrains.com/) screenshot credit under the [brand guidelines](https://www.jetbrains.com/company/brand/). Copyright © 2026 JetBrains s.r.o., used with permission. WebStorm and the WebStorm logo are trademarks of JetBrains s.r.o. The screenshots show an independent hackathon project.
