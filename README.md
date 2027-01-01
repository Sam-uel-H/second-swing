# Second Swing

[Open the coaching tool](https://sam-uel-h.github.io/second-swing/) · [Walkthrough and privacy](https://sam-uel-h.github.io/second-swing/review.html)

After first blood, who actually fell next? Second Swing helps a coach decide whose footage to review before assigning a practice drill.

## Try it

On the team brief, compare **Timing**, **Side**, **Utility** and **Result**. Switch denominators to separate how often an opening gets punished from who dies when it does. Choose **Plan a drill** for the footage checklist and a three-rep practice note.

Open **Try blind review**, choose **Second angle** and reveal both rounds. Then choose **Test the hold call**, freeze at first blood and set the delay to 600 ms. Compare the two exits before choosing a drill. No account or download is required. For offline use, download this repository and open `docs/index.html` in a modern desktop browser.

## Evidence and limitations

The event demonstration includes a single team summary from the [official hackathon starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) for Cloud9 Game Changers, NA Split 2 2026. The three-second window starts at the first kill. We count an immediate reply only when the other team scores the very next kill inside that window, including its endpoint. The local audit reconciled completed rounds to map scores and compared two counting methods on the same feed. The timing split uses the first second inclusive. Side and prior teammate cast are separate breakdowns. A prior cast is any other teammate’s ability event from two seconds before the opener up to, but excluding, first blood. Round wins come from team winner events matched by game and round and reconciled with both team scores on every map. Differences are descriptive and unadjusted for economy or map. Event order cannot establish whether the fights were related or whether a hold call was possible.

Every included per-round example and video is fictional. There are no bundled match feeds, real round records or player identifiers. The optional file reader works locally. Do not post private data or files in issues.

## License

The original software is available under the [MIT license](LICENSE). Event data and outputs remain subject to the [separate event terms](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md). This project is independent and has no official endorsement.
