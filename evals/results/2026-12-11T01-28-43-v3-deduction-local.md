# Lingo scoring eval: v3-deduction-local

2026-12-11T01:28:43.809Z · http://localhost:8787/api/gemini · 2 repeats per provider

| provider | band accuracy | mean spread | errors |
|---|---|---|---|
| gemini | 70% | 0 | 0 |
| groq | 70% | 3.9 | 0 |

Mean gap between providers: 3.3

| clip | band | gemini scores | groq scores | gap |
|---|---|---|---|---|
| es-fluent-food | 85–100 | 100, 100 → 100 | 98, 98 → 98 | 2 |
| es-fluent-weekend-expert | 80–100 | 100, 100 → 100 | 99, 99 → 99 | 1 |
| es-simple-beginner | 70–92 | 100, 100 → 100 ✗ | 100, 100 → 100 ✗ | 0 |
| es-grammar-errors | 40–72 | 87, 87 → 87 ✗ | 82, 93 → 87.5 ✗ | 0.5 |
| es-half-english | 25–58 | 57, 57 → 57 | 36, 37 → 36.5 | 20.5 |
| es-off-prompt | 10–49 | 49, 49 → 49 | 49, 49 → 49 | 0 |
| fr-fluent-movie | 85–100 | 100, 100 → 100 | 99, 99 → 99 | 1 |
| fr-simple-beginner | 70–92 | 98, 98 → 98 ✗ | 100, 100 → 100 ✗ | 2 |
| en-fluent-career | 85–100 | 100, 100 → 100 | 99, 99 → 99 | 1 |
| es-word-salad | 5–40 | 40, 40 → 40 | 49, 22 → 35.5 | 4.5 |

✗ = mean outside the expected band.
