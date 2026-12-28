# Retrieval evaluation

18 notes, 18 labelled questions, 6 off-topic ones.

| Method | hit@1 | hit@3 | MRR |
|---|---|---|---|
| Shared words | 0.44 | 0.56 | 0.53 |
| Gemini embeddings | 0.94 | 1.00 | 0.97 |

## Threshold

| MIN_SIMILARITY | Right note kept | Off-topic given notes |
|---|---|---|
| 0.45 | 1.00 | 1.00 |
| 0.5 | 1.00 | 1.00 |
| 0.55 | 1.00 | 0.17 |
| 0.6 | 1.00 | 0.00 |
| 0.65 | 1.00 | 0.00 |
| 0.7 | 0.89 | 0.00 |
| 0.75 | 0.83 | 0.00 |

Right note similarity: 0.69 to 0.84. Off-topic best: 0.52 to 0.56.
