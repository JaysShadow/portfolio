# Quiz question bank

`../host/bank.bin` holds every question. It is encrypted, because this repository is public. **Never commit questions or answers in plain text, and never commit the host code.**

The big screen picks 30 random questions it has not shown before (6 rounds of 5), so new questions only need to be added.

**Level: medium general knowledge that anyone can enjoy.** The players work in many fields, so nothing may need a job, a degree or special training to know: no programming, no accounting terms, no formulas, no full forms of technical words. Nothing a child would find obvious either.

One question per line:

`category|type|question|correct|wrong;wrong;wrong|short fact|expiry|media`

- **category**: movies, sport, history, canada, science, money, india, trend, facts, animals, food, body, space, world, brands, words, puzzle, firsts, culture, places, year, picture, tie. Players never see it. It only helps the game mix the questions.
- **type**: mcq (4 options), tf (True or False, leave the wrong options empty), odd (the correct answer is the odd one out), emo (the question is only emojis, the answer is a film), num (only for tie: a whole number from 0 to 999)
- **short fact**: one short sentence shown with the answer, 85 characters at most
- **media**: only for picture, `@/path/to/file.svg` with type `map`
- **expiry**: YYYY-MM-DD, only for facts that go out of date
- Question 110 characters at most, each option 34 at most. Do not use the | character.

Commands are at the top of `bank.mjs`.

## Host voice

`../host/v/` holds the recorded host voice, one encrypted file per line. After adding questions run `voice.py` (instructions at the top of the file). It records only what is missing and deletes what is no longer used. If a recording is missing, the browser voice reads that line instead.

## After a game

The big screen adds a row to `quiz_used` in Supabase with the ids of the questions a game used. A scheduled task then runs `bank.mjs retire` on them, writes as many new ones, and sets `done_at` on the row. Only the host's key can add rows, and nobody can read them through the API.
