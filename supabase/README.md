# Recommendations backend

Supabase project: **j's portfolio** (`hqvqinussziedcbozvvr`, us-east-1, free plan) in JaysShadow's Org.

How it works:

1. A visitor fills in **Write a recommendation** on the site.
2. `submit-recommendation` saves it as `pending` and emails Jay a preview with **Approve** and **Reject** buttons.
3. The buttons open the portfolio itself (`?moderate=approve|reject&id=..&token=..`). The site shows the recommendation and a confirm button, then calls `moderate-recommendation`, which marks it `approved` or `rejected`. (Supabase serves function HTML as plain text, so the confirm screen lives on the site.)
4. The site reads `recommendations_public`, which holds approved rows only (no emails), and rotates them in the carousel.

## What is set up

- Database: `migrations/20261215000000_recommendations.sql` has been run. The table is locked to visitors; only the view is public.
- Functions: both deployed with JWT verification **off** (see `config.toml`). The site calls them with the publishable key, which is not a JWT. `submit-recommendation` validates and rate-limits input; `moderate-recommendation` checks the secret per-row token.
- Site: `REC_API` in `index.html` holds the project URL and publishable key. Both are safe to publish.
- Keep-awake: `.github/workflows/supabase-keepalive.yml` reads the public view twice a week, because free projects pause after 7 days without activity.

## Still to do (Jay)

1. Sign up at resend.com and create an API key. Until a domain is verified, Resend only sends to the signup address, which is fine because approval emails only go to Jay.
2. In Supabase → Edge Functions → Secrets, add:
   - `RESEND_API_KEY`: the Resend key
   - `OWNER_EMAIL`: the Resend signup address
   - `SITE_ORIGIN` is optional; it defaults to `https://jaysshadow.github.io`.

## Link to send to people

`https://jaysshadow.github.io/portfolio/?recommend#recommendations` opens the form straight away.
