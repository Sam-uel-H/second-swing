# Second Swing

**Cloud9 × JetBrains 2026 · Category 1 · VALORANT Game Changers**

[Open the team brief](https://sam-uel-h.github.io/second-swing/) · [WebStorm workflow](AI_SHOWCASE.md) · [Method](METHODOLOGY.md) · [Walkthrough and privacy](https://sam-uel-h.github.io/second-swing/review.html)

**Whose footage should the coach request first?** Across nine Game Changers series, opponents answered 50 of Cloud9’s 232 opening kills with the very next kill within three seconds. Cloud9 won 7/20 when a teammate died second and 21/30 when the opener did. This gives a reason to investigate. Map, buy and opposition could contribute to the difference.

In three of the 33 quick replies where the opener died in that window, a different teammate fell first. Request both perspectives and comms from two seconds before first blood. Check whether the players were even in the same fight before changing a call.

## Try it in 30 seconds

Open [docs/index.html](docs/index.html) directly in a recent browser with the rest of the docs folder intact. No account, server or installation is needed. Chrome was used for testing.

Choose **Compare both views**. Both fictional takes have identical kills. At first blood B has already left cover on the left. On the right, use **600 ms** to see where the observation becomes uncertain. Choose **Need another view** if the evidence is missing, **Separate fights** for independent review, or **Same fight → Call before contact** to record three practice attempts. Return to **Team brief** to start over. The historical figures are fixed and no real footage is shown.

## Explore the fictional examples

1. Select **Try blind review → Second angle → Reveal both rounds**. The score reaches 4v4 at +1.60s in both. A dies second in round 4. In round 8 B dies second, then A dies at +2.83s.
2. Change **3s → 2s → 3s**. Only the later death drops out and returns. The second victims stay fixed.
3. Choose **Test the hold call → First blood**. The two fictional takes of R08 have identical kills. B has crossed the edge of cover in only one. Test **250 ms → 600 ms → 900 ms**. Watch the second verdict move from before the exit to uncertain to after it. Try **Same fight → Call before contact** and **Copy note**.
4. Open **Review desk → Review later deaths → Match prior cast**. The 34 fictional openings are separate from the team findings. R07’s comparison switches from R12 to R01. The timing gap changes from 90 ms to 840 ms.
5. Select **1s**. Two replies killed the opener second. One matches the cast flag, but that clip is on attack. Choose **Try 2s** to recover a comparison on defense. The original round and cast setting stay in place. **Queue** returns to the selected round.

**Optional local hosting** — serve only the docs directory. Run the command below and open [the loopback address](http://127.0.0.1:8765).

    python -m http.server 8765 --bind 127.0.0.1 --directory docs

## Try your own review

**Load practice file** on the team brief opens the seven-round fictional example without a file picker. Return to **Team brief → View practice queue** to see only the priority cases in that file. With an authorized file loaded, **View local queue** uses its own count. A coach can use the app without Node. Analysts converting original feeds can use the single command below.

    node lab/prepare.mjs

Use Node 26. Paste the full path to an authorized, unsynced directory outside the project with only the supported original event files. The [converter](lab/prepare.mjs) checks the roster recount and map scores, then creates a new review.private.json alongside the inputs. It does not overwrite previous output. It works with the Cloud9 event format described below. Keep inputs and output private.

Choose **Open local review** and select [docs/example.json](docs/example.json) for a separate, seven-round synthetic feed example. A valid swing-1 file includes whole-file counts and one row per eligible team opening. The reader checks basic consistency, unique round references, roles, offsets and types. It cannot verify provenance. The limit is 6 MB and 20,000 openings.

For a fully invented calibration exercise, choose **Review later deaths → Upper · R02 video → Open local video**. Load [canyon-r02.mp4](docs/canyon-r02.mp4). The clip starts two seconds before first blood. Pause at 0:02 on the player and mark first blood. Use the fine slider below the video to find approximately −0.70s and choose **Mark in cover**, then −0.20s and **Mark exposed**. With those exact marks, a 250 ms call would arrive at least 450 ms after the exit. The **Full controls** button restores the player's normal controls.

From any selected queue row choose a video button. Open an authorized local MP4 or WebM, locate that game's round, pause at the opening kill and **Mark first blood here**. Jump to the reply and any later opener loss in the selected window. Edited footage, pauses and playback changes can shift the alignment. Verify each cue visually. Closing releases the local video. Use **Reset** to clear an imported review. Clipboard output contains only a generic drill. If copying is blocked, select the provided text manually.

Use a trusted local copy for private work. No remote data service, account lookup, live game connection, telemetry upload or persistent history. Keep recordings, event feeds and real review files outside this repository.

## How it works

- [The reader](lab/extract.mjs) streams Zstandard-compressed events, checks session order and reconciles completed rounds to scores per map. It targets a specific Cloud9 event format. [The roster audit](lab/audit.mjs) recomputes the split from round-start membership. Both use the same source.
- [The shared evaluator](docs/logic.js) identifies who got the first kill and the exact next victim. A friendly follow-up blocks an immediate reply. Thresholds are inclusive. A later opener death has its own offset. The time-only comparison uses only the immediate-reply cohort. This custom event-order measure cannot determine a trade's tactical intent.
- [The desk](docs/board.js) ranks opposite outcomes by map match, side match and smallest absolute reply-time difference, in that order. When requested, it first filters on equal prior-cast flags, including two false flags. A missing match leaves the selected round and its video available. Mismatches in map or side stay visible. A prior cast is another teammate's ability use during the two seconds before first blood. A Boolean cannot show placement, effect, vision or fault.
- [Video review](docs/film.js) maps offsets to a manually chosen anchor. The built-in drill uses [two original takes](lab/two-takes.html). The [timing check](docs/call.js) compares a hypothetical call with two observations around one continuous exit. Neither timing nor an event feed proves that a player could stop. A copied exercise is a hypothesis to test on video.
- [Method and limitations](METHODOLOGY.md) explain edge cases and denominators. The historical rates are descriptive. Coaching benefit and time savings are unmeasured.

## Reproduce the checks

Node.js 26.15.1 with built-in Zstandard was used. The following core checks use only Node. Run from the repository root.

    node --test lab/test.mjs lab/review.test.mjs lab/stream.test.mjs lab/film.test.mjs lab/audit.test.mjs lab/call.test.mjs lab/match-cast.test.mjs lab/support.test.mjs lab/widen.test.mjs lab/outcomes.test.mjs lab/prepare.test.mjs
    node lab/check-example.mjs
    node lab/check-decisions.mjs

The first command runs 67 automated tests. The [boundary check](lab/check-decisions.mjs) in the third command exercises 60 invented exchanges at four time windows, including replies a millisecond before, at and after each boundary. It checks rule behavior only. Coaching benefit has not been measured.

The second command builds an invented stream, verifies the roster split at four thresholds and checks the importable JSON against the parser. See [fixture source](lab/synthetic.mjs) and the [two practice sets](lab/fixtures/).

For browser checks, install the pinned development dependency with npm and have Google Chrome installed.

    npm ci --ignore-scripts
    npm run test:browser

For the WebStorm workflow, open this folder with Node.js configured and run **03 - Full verification** after installing the dependency. The same checks run with `node lab/session.cjs --full`. For a breakpoint, choose **02 - Debug cast matching** and pause in `comparisonSupport` in `docs/logic.js`. Desktop Codex built the comparison counts and operated WebStorm. In JetBrains Air, Junie Lite implemented the optional search for a wider window and wrote its first five tests. See the [case study](AI_SHOWCASE.md) for the prompt, a failed review check and the fix.

Tests open the page offline. They cover blind state, keyboard and reduced motion, viewport fit, filters, clipboard success and refusal using a test double, invalid files, cue positioning, media cleanup and two manual answer keys. No microphone or live recording is required.

To rebuild the optional animation and [Canyon clip](lab/illustration.html), use Chrome, the same development dependency and FFmpeg with libx264 on PATH. [render.cjs](lab/render.cjs) writes a new file and rejects an existing destination.

    node lab/render.cjs canyon-r02.mp4
    node lab/render.cjs hold-call.mp4 --pair

## Data and rights

The original project code is available under the [MIT License](LICENSE). The project license does not cover third-party tools, trademarks, IDE imagery or event data. Their respective terms apply.

The [event starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) has [separate terms](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md). No event feeds or real round records are distributed. Use only data and video you are authorized to review. No endorsement or affiliation is implied.

### Reproduce the team review locally

For authorized hackathon evaluators during the permitted period only. Skip this section to use the fictional examples. No downloads or API calls happen automatically.

1. In the [pinned official catalog](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/af2355877299e99b27e247951415e6fb5a40fc82/val/series.csv), filter `event` to exactly `Game Changers NA - Split 2 2026` and `teams` to entries containing `Cloud9`. Take every matching file exactly once at that revision. Put the original compressed files in a new private, unsynced folder outside the checkout. Keep the source filenames.
2. From this project root, use Node 26 and replace PRIVATE_FOLDER with that folder's full path. The roster audit must finish with zero disagreements. Stop if any command fails. All three programs read the same source. The middle command checks the hosted comparison using the included offline copy. It reads only local files and returns a pass or fail. The last command creates a new file and refuses to overwrite it.

       node lab/audit.mjs "PRIVATE_FOLDER"
       node lab/verify-brief.mjs "PRIVATE_FOLDER"
       node lab/extract.mjs "PRIVATE_FOLDER" --review

3. Open the local copy of [the app](docs/index.html). Choose **Open local review** and select `review.private.json` beside the feeds. Check the **Private file** badge, both sides, all maps and 3s. Compare the number of replies where the opener fell within the window with those where the opener was the second victim. The difference is the first set of clips to request.
4. Choose **Review later deaths**, then **Match prior cast**. Check map, side and timing gap before using the contrast. Look for the last frame in cover and compare it with communications if authorized footage exists. Without footage, request both views. Switch the window to test sensitivity. Use **Reset** to discard the imported view.

Keep inputs, local results and console output private. Follow the event terms on use, sharing and expiration. The blind tutorial always uses invented rounds, even after an import.
