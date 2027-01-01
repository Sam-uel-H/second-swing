# Would you trade 750 milliseconds for a better comparison?

[Try the live review desk](https://sam-uel-h.github.io/second-swing/) · [Test the ranking](lab/match-cast.test.mjs) · [Inspect the implemented filter](docs/logic.js#L62)

A coach reviewing a lost second angle asks for a round where the opener fell instead. Second Swing finds one just **90 ms** away. There’s a catch. Before first blood, a teammate cast an ability in only one of the two rounds.

![The coach switches on matching. The gap changes from 90 to 840 ms.](evidence/match.png)

## Turning a coaching question into a failing test

I used desktop Codex to build a [three-round test](lab/match-cast.test.mjs) and a [browser test](lab/ui/match-cast.cjs) with different jobs. The small test made the ranking decision easy to isolate. The browser test checked whether the same round actually reached the video player and blind reveal.

Codex operated **WebStorm 2026.3.2** on the local project. The [first IDE run](evidence/01-webstorm-baseline.jpg) passed all 39 existing checks and just one of five new checks. The browser found the original comparison and stopped at the missing control.

## One breakpoint, two answers

A temporary breakpoint inside [compare](docs/logic.js) let us inspect the selected row in WebStorm’s Node.js debugger. The same strict request gave these results on the fictional fixture.

| Debugger run | Focus | Selected | Prior teammate casts | Timing gap |
| --- | --- | --- | --- | --- |
| [Before](evidence/02-webstorm-before.jpg) | R07 | R12 | Yes / No | 90 ms |
| [After](evidence/03-webstorm-after.jpg) | R07 | R01 | Yes / Yes | 840 ms |

The original function ignored the extra constraint. Codex changed the source to filter by flag **before** ranking by map, side and time. Matching stays optional. A shared selection function keeps the [review, video and reveal](docs/board.js) consistent. The screen shows the cost of the choice. Equal flags say nothing about the ability’s type, placement or effect.

## The full log corrected our assumption

We expected no match inside one second. Running the wider test found another R07, in a different series, on attack. Only filtering to Defense eliminated the last candidate. The coach can still review the original video and relax the constraint.

The AI contribution I valued most was connecting the same example across the algorithm, keyboard controls, video and blind review. The debugger made that work auditable. After removing the temporary probe, [WebStorm verified all 44 checks plus the browser, parser and video workflows](evidence/04-webstorm-verified.jpg).

**Where the AI needed checking.** A plausible ranking and a green result on the original tests still left a coaching constraint unenforced. The failing fixture isolated the wrong selection. WebStorm exposed the two values that disagreed, and the larger browser test checked that the same correction reached the film and blind pair. The screenshots document that development session. The seven later round-outcome checks are separate. No private match records were used in the AI prompts for this comparison.

**Try it** · Open [Second Swing](docs/index.html) locally. Choose **Review desk → Review later deaths → Match prior cast**. To reproduce the checks, see the [run instructions](README.md). The cast comparison and all debugger examples are fictional. The separate team brief uses historical team aggregates.

[JetBrains](https://www.jetbrains.com/) screenshot credit under the [brand guidelines](https://www.jetbrains.com/company/brand/). Copyright © 2026 JetBrains s.r.o., used with permission. WebStorm and the WebStorm logo are trademarks of JetBrains s.r.o. The screenshots show an independent hackathon project.
