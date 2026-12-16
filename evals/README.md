# Lingo scoring evals

Lingo scores a learner's spoken answer from 1 to 100. It runs on free AI tiers and falls back from
Gemini to Groq when Gemini is out of requests, so the same answer should get about the same score
from either provider. These evals check that, and check that each score lands where a fair examiner
would put it.

**Latest two-provider run (`v4-counts-local`, 2026-12-11):** Gemini put 70% of clips in their expected band, Groq put 60% of clips in their expected band, and the two providers were 1.9 points apart on the same clip on average. Groq on `fr-simple-beginner` and Groq on `en-fluent-career` got no score because Groq's free daily quota ran out mid-run; those count as misses.

![Score per clip against its expected band](report/latest-clips.svg)

![Scoring eval runs over time](report/runs.svg)

## How it works

1. [`clips.json`](clips.json) holds 15 scripted answers: fluent, beginner, grammar mistakes, half English,
   off topic, word salad, one word, silence, and answers in the wrong language. Each has an expected
   score band and a note on why.
2. [`make-clips.mjs`](make-clips.mjs) turns each script into audio with the macOS `say` voices. The audio is
   synthetic speech, so pronunciation scores say little about real learners.
3. [`run.mjs`](run.mjs) sends every clip to Lingo's scoring API several times per provider, using the owner
   token to pick one provider per request.
4. It records three numbers: **band accuracy** (share of clips whose mean score lands in the band),
   **spread** (max minus min across repeats of one clip), and **gap** (difference between the Gemini and
   Groq means on one clip).
5. [`report.mjs`](report.mjs) turns the saved runs into the charts and tables on this page.

| provider | transcription | scoring |
|---|---|---|
| Gemini | gemini-3.1-flash-lite | gemini-3.1-flash-lite |
| Groq | whisper-large-v3 | openai/gpt-oss-120b |

Both run at temperature 0. Runs labelled `local` hit a local copy of the API ([`local-server.mjs`](local-server.mjs))
with the scoring changes under test; the baseline ran against the live site.

## Runs

| run | date | clips | repeats | Gemini band accuracy | Groq band accuracy | Gemini spread | Groq spread | gap | details |
|---|---|---|---|---|---|---|---|---|---|
| baseline | 2026-12-10 | 15 | 3 | 66.7% | 86.7% | 0 | 2.5 | 14.3 | [md](results/2026-12-10T06-25-23-baseline.md) · [json](results/2026-12-10T06-25-23-baseline.json) |
| groq-v1-local | 2026-12-10 | 15 | 3 | – | 80% | – | 2.9 | – | [md](results/2026-12-10T06-39-22-groq-v1-local.md) · [json](results/2026-12-10T06-39-22-groq-v1-local.json) |
| groq-v2-subset | 2026-12-10 | 5 | 3 | – | 100% | – | 4 | – | [md](results/2026-12-10T06-44-33-groq-v2-subset.md) · [json](results/2026-12-10T06-44-33-groq-v2-subset.json) |
| v2-both-local | 2026-12-11 | 15 | 2 | 73.3% | 93.3% | 0 | 0.8 | 8.1 | [md](results/2026-12-11T01-21-23-v2-both-local.md) · [json](results/2026-12-11T01-21-23-v2-both-local.json) |
| v3-deduction-local | 2026-12-11 | 10 | 2 | 70% | 70% | 0 | 3.9 | 3.3 | [md](results/2026-12-11T01-28-43-v3-deduction-local.md) · [json](results/2026-12-11T01-28-43-v3-deduction-local.json) |
| v4-counts-local | 2026-12-11 | 10 | 2 | 70% | 60% | 0 | 0.6 | 1.9 | [md](results/2026-12-11T01-55-32-v4-counts-local.md) · [json](results/2026-12-11T01-55-32-v4-counts-local.json) |

`2026-12-10-v1-live-partial` has only a [raw log](results/2026-12-10-v1-live-partial.md): Groq ran out of free requests during it.

## Latest run, clip by clip

| clip | expected | Gemini scores | Groq scores | Gemini mean | Groq mean | gap |
|---|---|---|---|---|---|---|
| `es-fluent-food` | 85–100 | 100, 100 | 98, 98 | 100 | 98 | 2 |
| `es-fluent-weekend-expert` | 80–100 | 100, 100 | 98, 98 | 100 | 98 | 2 |
| `es-simple-beginner` | 70–92 | 100, 100 | 100, 100 | 100 ✗ | 100 ✗ | 0 |
| `es-grammar-errors` | 40–72 | 84, 84 | 88, 83 | 84 ✗ | 85.5 ✗ | 1.5 |
| `es-half-english` | 25–58 | 41, 41 | 35, 35 | 41 | 35 | 6 |
| `es-off-prompt` | 10–49 | 49, 49 | 49, 49 | 49 | 49 | 0 |
| `fr-fluent-movie` | 85–100 | 100, 100 | 98 | 100 | 98 | 2 |
| `fr-simple-beginner` | 70–92 | 97, 97 | – | 97 ✗ | no score (2 err) | – |
| `en-fluent-career` | 85–100 | 100, 100 | – | 100 | no score (2 err) | – |
| `es-word-salad` | 5–40 | 28, 28 | 30 | 28 | 30 | 2 |

✗ = mean outside the expected band.

## Running it

```sh
node evals/make-clips.mjs                                    # once, makes evals/audio/
node evals/run.mjs --repeats 2 --clips es-grammar-errors,es-simple-beginner --label my-change
node evals/report.mjs                                        # rebuilds this page
```

Evals share the free Gemini and Groq allowance with real users. A full run of all clips on both
providers with 3 repeats is about 90 requests and has used up Groq's daily limit before, so run only
the clips a change affects, and at quiet hours.
