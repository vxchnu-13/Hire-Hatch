# Job match evaluation

6 job posts, 51 hand-labelled skills, made-up resumes.

## Choosing the threshold (tuning half)

| Setting | Precision | Recall | F1 | Score error (points) |
|---|---|---|---|---|
| 0.3 | 0.74 | 0.93 | 0.82 | 14.8 |
| 0.35 | 0.81 | 0.87 | 0.84 | 11.1 |
| 0.4 | 0.93 | 0.87 | 0.90 | 11.1 |
| 0.45 | 1.00 | 0.67 | 0.80 | 18.5 |
| 0.5 | 1.00 | 0.60 | 0.75 | 22.2 |
| 0.55 | 1.00 | 0.53 | 0.70 | 25.9 |
| 0.6 | 1.00 | 0.53 | 0.70 | 25.9 |
| 0.65 | 1.00 | 0.47 | 0.64 | 29.6 |
| 0.7 | 1.00 | 0.40 | 0.57 | 33.3 |

## Test half (not used for choosing). Best threshold: 0.4

| Setting | Precision | Recall | F1 | Score error (points) |
|---|---|---|---|---|
| chosen 0.4 | 1.00 | 0.67 | 0.80 | 16.7 |
| current 0.45 | 1.00 | 0.50 | 0.67 | 25.0 |

Wrong at the chosen threshold: troubleshooting (missed); REST APIs (missed); NoSQL databases (missed); machine learning (missed)

## Skills Gemini reads from the post

| Post | Found | Extra |
|---|---|---|
| Python Developer Intern | 9/9 | - |
| Network Support Trainee | 8/8 | - |
| Frontend Developer Intern | 9/9 | - |
| Backend Developer Intern | 8/8 | - |
| Data Analyst Intern | 9/9 | - |
| Machine Learning Intern | 8/8 | - |
