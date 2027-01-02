# Method • measuring the next kill

**Question.** When our side gets the opening kill and the opponent gets the next one, does the opener die second or does another teammate die first? A search for any opener death within a window answers a different question. A coach can send the first group to exit review and the second to angle review, then watch film before assigning an exercise.

## From events to a comparison

1. Stream the event envelopes in sequence order. Start the round at the end of freeze time. Match kills to the current map and round. Keep finished maps, require round results and compare each completed map's round count with its final score. Flag mixed sessions, relevant corrections, duplicate rounds, backward kill times and unfinished feeds.
2. Identify the first and second standard kills by actor and victim. Separate rounds without a kill, opponent openings and ambiguous first sequences. Examples include tied first or second events, a relevant self-death or revive, a team kill, and the first victim getting the next kill posthumously. Those sequences can be legitimate. The current question assumes ordered, ordinary eliminations.
3. For each eligible team opening, label the very next kill within the inclusive window. A friendly kill is a follow-up. An opponent kill is a reply. No second kill by the cutoff is quiet. A reply at 3,000 ms counts for 3s. At 3,001 ms it does not. The maximum retained offset is five seconds.
4. Compare the reply victim ID with the opener's ID. For teammate-first replies record the opener's subsequent opposing death separately, if observed within five seconds. Changing the window can hide a marker. It cannot change the identity of an included victim. The time-only count is immediate opener deaths plus these later deaths, restricted to the same replies.
5. Compute reply frequency as replies divided by team openings. Compute the teammate share as teammate-first replies divided by replies. Use counts and empty states for sparse or missing groups. The small-sample label means fewer than ten replies. It is a display warning, not a statistical test.
6. The utility split uses a single flag for another teammate's cast from −2,000 ms inclusive to first blood exclusive. It says nothing about the type, exact time, destination or outcome. Within each group show both the opening denominator and the reply denominator. No causal comparison is implied.
7. Compare against the opposite reply type under the current filters. With Match prior cast enabled, first require equal flags, including two absent casts. Leave the comparison empty when that eliminates all candidates. Prefer a matching map, then side, then nearest reply delay. Stable input order breaks exact ties. A single eligible type yields an unpaired review. This is a search heuristic. Agent, economy, patch and sightlines may differ.
8. A second implementation uses rosters at barrier drop and checks observed rows, kill delays, later deaths, cast flags and outcomes at 1, 2, 3 and 5 seconds. The audit shares the source and timestamps. Disagreement warrants investigation. Agreement alone cannot verify a broadcast or a coaching recommendation.

### Reading the comparison counts

Each number narrows the preceding set. Start with the opposite second victim in the selected map, side and time filters. If cast matching is on, keep equal flags. Then count candidates matching both the selected round’s map and side. A priority queue limits the starting rounds a coach sees. The comparison search still needs both victim types, so it draws on the full filtered set.

When that last count is zero, the desk checks the remaining windows in ascending order (1, 2, 3, 5 seconds) under the same constraints. It offers the first one that restores a match. Accepting the suggestion updates the comparison, clears old practice decisions and keeps the original focus. Shorter windows that exclude the selected reply are disabled. Counts describe the available rounds. They provide no statistical confidence level or guarantee of comparable fights.

## Demonstration and limits

The lesson, 34-opening desk and compressed seven-round example are separate invented datasets. The lesson aligns at first blood. Both replies happen at +1.60s. The lower round also loses A at +2.83s. The illustrated clip starts two seconds before first blood. Its 30 fps frame clock rounds the later cue to the first frame at or after that marker. A selected file instead uses a user-supplied first-blood anchor. Cuts and pauses can break alignment.

In the fictional desk at three seconds, 11/34 openings draw a reply. Five of those 11 hit another teammate. Seven openers die by three seconds among the replies, six die second. The extra round is the first one to watch. Check whether a second angle was already exposed. Choose a pre-contact call, an exit rehearsal or more footage. Nothing here establishes fault, predicts a match, measures human time saved or reports a real team's performance.

## A second question • would a call arrive before the exit?

The kill clock measures the result of a duel. The coaching decision depends on when a player left cover. The two synchronized illustrations use identical R08 kills and two possible movements. They are deliberately authored alternatives. They never enter team counts or stand in for footage.

On a continuous clip, mark first blood, then one frame where B is still in cover and another where B is beyond the edge. Use the same reference point on B in both. Use one exit only. Let L and U be the two playhead offsets in milliseconds relative to first blood, with −2000 ≤ L < U ≤ the immediate reply time. Choose a hypothetical delay D at which a hold instruction is heard.

| Observation | Display | Interpretation |
|---|---|---|
| D < L | At least L − D ms before exit | B was still covered after the hypothetical call. |
| L ≤ D ≤ U | Uncertain | The available observations cannot order the call and crossing safely. |
| U < D < reply | At least D − U ms after exit | A call under that assumption misses the observed crossing. |
| D ≥ reply | At or after the reply | Too late for this event. |
| Missing, reversed or invalid observations | Request valid marks | Withhold the timing result. |

In the fictional lesson the intervals are −500 through −300 ms and +500 through +700 ms. At 250 ms the same kill clock permits opposite conclusions. At 600 ms the second interval is inconclusive. At 900 ms the hypothetical call follows both exits. These are scenario assumptions and manual observations. No speech is measured. The intervals are bounds conditional on accurate anchoring, one continuous crossing and correct marking. Real video frame rate, observer judgment and edits limit precision. A player may already be committed before leaving cover. Actual communications and both perspectives matter more than the numerical gap.

## Round outcomes in the historical brief

[Winner checks](lab/outcomes.mjs) require exactly one winner for each finished round, including rounds excluded from the opening sample. Both team scores must match the recorded map result. Each eligible opening joins by game and round. The time split includes exactly one second in the early group. The result chart uses each victim group as its own denominator. Side and prior casts use separate partitions of the same openings.

[Reproduction](lab/verify-brief.mjs) uses the pinned input selection in the README. It checks the totals, victim counts, wins, timing and context against the static summary in docs/board.js without executing that file. It checks direction separately for attack and defense and after omitting each series in turn. The subsets overlap. Neither this comparison nor the drill establishes a causal effect or adjusts for economy, map, or opponent. No raw matches or individual examples are supplied. The manual observations in the practice exercise are fictional.

## What changes a coaching decision?

A time filter catches any opener loss in the immediate-reply cohort. It cannot establish who died second. In the historical brief, three of the 33 quick replies where the opener died within three seconds also had an earlier teammate death. The output is a request for two perspectives, starting before first blood. It does not tell us that the two fights were related.

The coach chooses whether the events were part of the same engagement. Separate fights produce an independent review note. Missing evidence produces a footage request. A shared fight permits a rehearsal. Record the second player’s holds and early swings in three attempts. The counter measures only what a reviewer enters in the current session. It resets with a new comparison. The official summary never changes.

### Reproduce the counterexample offline

Run `node lab/check-decisions.mjs` from the project root. The [boundary check](lab/check-decisions.mjs) deliberately puts replies one millisecond before, exactly at and one millisecond after each of four thresholds. It varies who falls next, a friendly follow-up, and whether the opener dies later in the window after a teammate falls. It checks 60 invented exchanges at 1, 2, 3 and 5 seconds against their constructed labels.

For example, at three seconds, 20 constructed exchanges include an opener death among quick replies. Only eight have the opener as the second victim. The other 12 put a teammate first. These deliberately oversampled edge cases test the rule. They do not estimate how common the pattern is, how much time a coach saves or whether the drill works.
