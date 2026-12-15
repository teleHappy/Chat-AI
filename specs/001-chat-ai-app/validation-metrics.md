# Validation Metrics — Chat AI

## Prompt Timing (SC-001)

The fixture suite measured from Submit activation to the first animation frame that
contained both the prompt and waiting indicator. All 20 samples displayed those states
before response text and within 250 ms. The slowest sample was 107 ms.

| Browser engine | Samples (ms) |
| --- | --- |
| chromium | 89, 12, 9, 17, 14, 13, 10 |
| firefox | 28, 22, 19, 19, 12, 17, 10 |
| webkit | 107, 18, 13, 15, 19, 16 |

## First-Attempt Task (SC-005)

Pending a session with five first-time participants. No participant results are recorded.
Use the task and success threshold in the [quickstart](quickstart.md#acceptance-runs-and-expected-outcomes).
