# Quiz question bank

`../host/bank.bin` holds every question. It is encrypted, because this repository is public. **Never commit questions or answers in plain text, and never commit the host code.**

The big screen picks 30 random questions it has not shown before (6 rounds of 5), so new questions only need to be added.

## Style

The players are in their mid 20s, grew up in India and live in Halifax, Nova Scotia.

**The main rule: about 90% of them know the topic, but only about 10% are sure of the answer.** Judge this for Indian players. If most of them have no context for the topic, drop the question. If most of them know the answer at once, drop it too.

**Mix for every 10 new questions:** 6 or 7 regular, and 3 or 4 masala. When fewer than 10 are needed, keep roughly the same share.

**Regular questions**
- Ask for a number, a year, a score, seats, seasons, episodes, an age, or which of four came first.
- Topics: cricket, Bollywood, Indian TV serials, popular web series, elections, big sports events, famous apps and brands, Halifax and Canada. General knowledge is fine when everybody knows the topic, such as a famous statue or a World Cup.
- Put the context in the question: "How many seasons did popular series ___ run for?", not only the name.

**Masala questions**
- Memes, politics, controversies, celebrity fights, roasts and silly true facts, in the spirit of a comedy panel show. A cheeky line in the question is welcome.
- Of every 10 new questions, 1 at most may be about sex, kissing or condoms. Masala does not mean that.
- Politics: joke about things that happened in public, and roast all parties equally. Do not take sides.
- No rumours, court cases, or remarks on looks. If somebody only claimed something, say "claimed" in the question.

**Wrong options**
- Use real mix-ups from the same topic: the score of another player in that match, the seats of the alliance, the year of the next season. Players who half know should get caught.
- No joke options, and no options that are obviously wrong.

**The short fact**
- Explain the strongest mix-up when there is one ("X is the score of ..."). Otherwise tell the story behind the right answer. Do not explain options that need no explanation.

**Avoid**
- Celebrity poses and gestures, what a slang word means, everyday app features, easy odd one out questions, niche news, and foreign football clubs.
- Questions with more than one defensible answer, or with sources that disagree.

**Tie-breakers**
- Ask for a plain number or a date, and the closest guess wins: the height of a statue, seats won by a party, years since an event. Never "times 10" or any other sum.

Check every fact with a web search, including what the wrong options stand for. Give an expiry date to anything that can change, such as records and the number of seasons of a running show.

## Line format

One question per line:

`category|type|question|correct|wrong;wrong;wrong|short fact|expiry|media`

- **category**: films, songs, tv, series, stars, fashion, cars, tech, stocks, memes, cricket, brands, foodie, world, slang, desi (Halifax, Canada, Indians in Canada), netas (politics), extra (anything else), tie. Players never see it. It only helps the game mix the questions.
- **type**: mcq (4 options), tf (True or False, leave the wrong options empty), odd (the correct answer is the odd one out), emo (the question is only emojis, the answer is a film), num (only for tie: a whole number from 0 to 999999999, written without commas; the screens add Indian commas), date (only for tie: YYYY-MM-DD; players pick a date and the closest one wins by days). Use mostly mcq.
- **short fact**: the explanation shown with the answer, 300 characters at most. For tf and odd it is read aloud, so 85 at most
- **media**: only with type `map` (a photo question): the exact file name on Wikimedia Commons, then `~author, licence`. Use only freely licensed photos of places, food, cars, animals or things, never of people. Look at the photo first: it must not show the answer as text. The big screen loads it from Commons and shows the credit. Every game uses up to 3 photos.
- **expiry**: YYYY-MM-DD, only for facts that go out of date
- Question 110 characters at most, each option 34 at most. Do not use the | character.

Commands are at the top of `bank.mjs`.

## Host voice

`../host/v/` holds the recorded host voice, one encrypted file per line. After adding questions run `voice.py` (instructions at the top of the file). It records only what is missing and deletes what is no longer used. If a recording is missing, the browser voice reads that line instead. When more than 300 are missing, another session is already recording and `voice.py` stops by itself.

## After a game

The big screen adds a row to `quiz_used` in Supabase with the ids of the questions a game used. A scheduled task then runs `bank.mjs retire` on them, writes as many new ones, and sets `done_at` on the row. Only the host's key can add rows, and nobody can read them through the API.
