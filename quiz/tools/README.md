# Quiz question bank

`../host/bank.bin` holds every question. It is encrypted, because this repository is public. **Never commit questions or answers in plain text, and never commit the host code.**

The big screen picks 30 random questions it has not shown before (6 rounds of 5), so new questions only need to be added.

**Style: cheesy party pop culture from 2015 onwards. No school general knowledge.** The players are in their mid 20s, grew up in India and live in Halifax, Nova Scotia. Films, songs, TV serials, reality shows, web series, star couples, memes, cricket, cars, fashion, apps, simple share market gossip, food trends, Halifax and Canada life, and light neutral politics (viral moments only, nothing that takes sides). Never ask about history, science, capitals, paintings or full forms. No rumours, court cases, or remarks on looks. Check every fact with a web search.

One question per line:

`category|type|question|correct|wrong;wrong;wrong|short fact|expiry|media`

- **category**: films, songs, tv, series, stars, fashion, cars, tech, stocks, memes, cricket, brands, foodie, world, slang, desi (Halifax, Canada, Indians in Canada), netas (light politics), extra, tie. Players never see it. It only helps the game mix the questions.
- **type**: mcq (4 options), tf (True or False, leave the wrong options empty), odd (the correct answer is the odd one out), emo (the question is only emojis, the answer is a film), num (only for tie: a whole number from 0 to 999)
- **short fact**: one short sentence shown with the answer, 85 characters at most
- **media**: only with type `map` (a photo question): the exact file name on Wikimedia Commons, then `~author, licence`. Use only freely licensed photos of places, food, cars, animals or things, never of people. Look at the photo first: it must not show the answer as text. The big screen loads it from Commons and shows the credit. Every game uses up to 3 photos.
- **expiry**: YYYY-MM-DD, only for facts that go out of date
- Question 110 characters at most, each option 34 at most. Do not use the | character.

Commands are at the top of `bank.mjs`.

## Host voice

`../host/v/` holds the recorded host voice, one encrypted file per line. After adding questions run `voice.py` (instructions at the top of the file). It records only what is missing and deletes what is no longer used. If a recording is missing, the browser voice reads that line instead. When more than 300 are missing, another session is already recording and `voice.py` stops by itself.

## After a game

The big screen adds a row to `quiz_used` in Supabase with the ids of the questions a game used. A scheduled task then runs `bank.mjs retire` on them, writes as many new ones, and sets `done_at` on the row. Only the host's key can add rows, and nobody can read them through the API.
