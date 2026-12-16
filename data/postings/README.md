# Offline posting archive for role-guide refreshes

The career guide is static JSON at runtime. It does not call an AI model or job board. The source archive and aggregation script are an offline workflow for administrators who later choose to research and refresh role guides.

## Refresh procedure

1. Collect **10–15 public job postings per role** from permitted sources, respecting each site's terms and access rules. Keep the public URL, company, title and capture date.
2. Extract skills offline, then have a person review the extraction. Do not upload private or personal data.
3. Add the records to `postings.json` using `template.json`. Each record needs `company`, `title`, `url` and `skills`; `board` and `posted_at` are optional.
4. Run `node scripts/aggregate-role-postings.mjs data/postings/postings.json --date YYYY-MM`.
5. Review the generated `data/roles.json`, verify every source and commit the update. The script classifies skills appearing in **at least 60%** of reviewed postings as `must_have`, and skills appearing in **at least 20% but less than 60%** as `good_to_have`. It records source URLs and frequencies so the result can be audited.

## Current status

No posting archive has been supplied or collected for this project. The bundled role data contains draft, static study-guide suggestions only; it has no verified posting counts, source list or frequency classifications. Do not present the draft skill lists as job-market research. Add and review source records before publishing any frequency-based claims.

The app does not scrape job boards or guess live. A refresh every two to three months is a suggested maintenance cadence, not a claim that a refresh has already occurred.
