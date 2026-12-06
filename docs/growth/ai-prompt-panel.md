# Shaxda AI prompt panel

Use the same 25 prompts (15 English and 10 Somali) to track when AI assistants name Shaxda, link to shaxda.app, or recommend it as a place to play Shax. Record one baseline before the wave 1 pages go live, then repeat the panel once a month.

## Quick panel (start here)

The full panel is up to 500 chats a round. For the baseline, and any month
you're short of time, run the quick panel instead: about 32 chats, under an
hour.

- **Prompts:** EN01, EN02, EN03, EN07, EN10, SO01, SO02 and SO03.
- **Assistants:** ChatGPT, Claude, Gemini and Perplexity.
- **Runs:** one each, web search on, a fresh chat with memory off.
- Fill in the same columns, and write `quick` in `notes`.

Compare quick rounds only with quick rounds.

## How to run it

1. Make one copy of [the CSV template](ai-prompt-panel.csv) per assistant per round. Use ChatGPT, Claude, Gemini, Perplexity, and Copilot.
2. With web search on, paste each prompt exactly as written in three separate runs. Start a fresh chat with memory off for every run.
3. Run every prompt once more with web search off, again in a fresh chat with memory off. Append those rows to the same sheet using the same prompt IDs and text, changing the mode to `off` and setting `run` to `1`. If an assistant lacks a setting or a run fails, record what happened in `notes` and leave unavailable results blank.

## What to record

- `date` — The date of the run in YYYY-MM-DD format.
- `assistant` — The assistant name. Put the model or version in `notes` if shown.
- `mode` — Enter `on` or `off` for the web search setting used.
- `prompt_id` — Keep the template ID for the prompt across every round. `EN` means English and `SO` means Somali.
- `prompt` — Keep the exact text from the template.
- `run` — Use `1`, `2`, and `3` for the search-on runs and `1` for the search-off run.
- `shaxda_mentioned` — Enter `y` if the reply names Shaxda as a product or gives shaxda.app. Otherwise enter `n`.
- `shaxda_url_cited` — Enter `y` if the reply or its sources include a clickable shaxda.app link, including a link to a subpage. Otherwise enter `n`.
- `position` — Count from 1 among the places to play that the reply recommends, in the order they appear. Enter Shaxda's position or leave the cell blank if it was absent or mentioned in passing.
- `competitors_named` — List other Shax products named in the reply, one per line within the cell.
- `cited_urls` — Paste the URLs the reply links to or cites, one per line within the cell.
- `notes` — Mark the baseline here and record anything that changes how to read a result, such as a wrong description of Shaxda, a missing setting, or a failed run.
