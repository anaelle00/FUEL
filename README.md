
<div align="center">

<!-- [SCREENSHOT: app logo]
     Use your FUEL logo (the italic F with speed lines) on the warm-charcoal background.
     Export it as a PNG around 200x200px. File suggestion: assets/readme/logo.png -->
<img src="assets/readme/logo.png" width="120" alt="FUEL logo" />

# FUEL

**A nutrition-first food discovery app for restaurant chains.**
Search real menu items by calories, protein, sugar, category and tags across multiple chains at once then head out or order. Note : FUEL doesn't handle orders: it's the *decision layer* that comes before Uber Eats.

Built by [Anaelle Mathé](https://anaelle-mathe.vercel.app/fr) · [LinkedIn](https://www.linkedin.com/in/anaelle-math%C3%A9/) 

</div>

---

## Why I built this

I'm a software development student, and I'd started to feel like everything I made was just asking AI tools to do the work for me. I wanted to rebuild the habit of *understanding what I build* : designing the data model myself, reasoning about trade-offs, and writing the parts that actually teach you something by hand.

FUEL is that exercise. It's a working mobile app (not published), but more importantly it's a record of decisions I made and understood: how to model a many-to-many relationship, how to use databases, when to use `OR` vs `AND` filtering logic, why an AI agent must never promise data the database can't deliver, and how to keep an API key off a mobile device.

The idea itself answers a real gap: plenty of apps *track* what you've eaten, but almost none help you decide **what you can eat right now, near you, under your macro budget**. Chains publish full nutrition data, so a nutrition-first search engine over that data is genuinely useful, and buildable by one person.

---

## What it does

- **Filter by what matters:** max calories, min protein, max sugar (live sliders).
- **Multi-select categories & brands** (burger, sushi, drink… / McDonald's, Starbucks, Subway, Sushi Shop) with **OR** logic.
- **Cumulative tags** (high-protein, low-sugar, spicy, chicken…) with **AND** logic.
- **Natural-language AI agent:** describe a craving ("something spicy under 500 calories from McDonald's") and the filters apply themselves.
- **Real menu data:** ~600 dishes across 4 chains, with official nutrition values and transparent product images.
- **Favorites** with secure per-user access, **email/password auth**, persistent sessions.
- **Detail screen** with big macros and outbound links (Uber Eats / Maps) — FUEL decides, it doesn't transact.

<!-- [SCREENSHOT: main discover screen]
     The Discover tab with the list of dishes, sliders and filter chips visible.
     Make sure a "high protein" dish shows its protein value in lime green.
     Portrait, clean status bar (full battery, no notifications — enable Do Not Disturb).
     File suggestion: assets/readme/discover.png -->
<p align="center"><img src="assets/readme/discover.png" width="260" alt="Discover screen" /></p>

---

## Tech stack

| Layer | Tech |
|---|---|
| **Frontend** | React Native (Expo, SDK 54), TypeScript, Expo Router |
| **Backend / DB** | Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions, Secrets) |
| **AI agent** | Anthropic API (Claude Haiku) via a Supabase Edge Function |
| **Images** | Chain CDNs (transparent PNG/WebP) with category-based SVG fallback icons |
| **Storage** | AsyncStorage (session + first-launch state) |

---

## Architecture at a glance

```
Mobile app (React Native / Expo)
        │
        │  1. user types "spicy chicken under 500 cal"
        ▼
Supabase Edge Function  ──►  Anthropic API (Claude Haiku)
  (holds the API key,          returns structured JSON:
   never the app)              {tags:[spicy,chicken], calories_max:500}
        │
        │  2. JSON parsed, names mapped to IDs,
        │     merged additively with current filters
        ▼
Supabase Postgres  ──►  filtered dishes  ──►  list updates
```

The key idea: **the agent only ever produces the same filters the manual controls do.** It's a translator in front of an existing search engine, not a second system. And the API key lives server-side in the Edge Function, so it's never shipped inside the app.

<!-- [SCREENSHOT: the AI agent bubble open]
     Show the floating agent bubble expanded, with a craving typed in
     (e.g. "something spicy under 500 calories") — ideally mid-result so the
     list behind it is already filtered. File suggestion: assets/readme/agent.png -->
<p align="center"><img src="assets/readme/agent.png" width="260" alt="AI agent" /></p>

---

## Data model

Five core tables, designed from scratch:

- `brands` : the chains (one-to-many to dishes)
- `categories` :  dish *form* (burger, sushi…) — one per dish
- `dishes` :  the heart: name, calories, protein, sugar, `brand_id`, `category_id`, `image_url`
- `tags` : cumulative properties (high_protein, spicy…)
- `dish_tags` : junction table for the **many-to-many** between dishes and tags (composite primary key `(dish_id, tag_id)`)
- `favorites` :  per-user saved dishes, protected by Row Level Security

A design rule I kept returning to: **category is what a dish *is* (exactly one → foreign key on the row); tags are properties it *has* (several → junction table).** That single distinction drove the whole schema, and later the `OR` vs `AND` filter logic.

<!-- [SCREENSHOT: database schema]
     Optional but great to include. A simple diagram of the 5 tables and their
     relationships (you can screenshot the Supabase schema view, or draw it).
     File suggestion: assets/readme/schema.png -->

---

## Things I learned the hard way

These are real problems I hit and reasoned through — not a tutorial I followed:

- **Data integrity over speed.** I caught a bad value in my scraped Subway data (a tuna "sandwich" at 720 cal was actually a Power Bowl) by cross-checking the official PDF. Lesson: never trust a scraped source blindly; verify against the official one when a number looks off.
- **Foreign keys constrain deletion order.** Deleting dishes failed while `dish_tags` still referenced them. I learned to delete in dependency order — and why `ON DELETE CASCADE` exists.
- **Idempotent SQL.** Re-running tag inserts threw duplicate-key errors until I used `ON CONFLICT DO NOTHING`. Now I write inserts to be safely re-runnable.
- **RLS is a two-way tool.** I first met Row Level Security as "why do my queries return nothing?", then used it deliberately to make sure a user can only ever read their own favorites.
- **An agent must never outsmart its data.** The AI happily returned a `vegetarian` tag that doesn't exist in my database; which would return zero results... The fix was to constrain the agent to *only* the tags that are actually populated. The agent reflects the data; it never exceeds it.
- **Keep secrets off the client.** A mobile app can be inspected, so the Anthropic API key lives in a Supabase Edge Function, never in the app bundle.
- **Data reconciliation is the real work.** Matching image URLs to dishes across sources with different naming conventions (official PDF vs website) went from a 50% match to 100% by building a rules-based normalizer instead of hand-mapping — with a guard against ambiguous matches so I never linked the wrong image.

---

## Running it locally

> Note: this is a personal learning project. To run it you'd need your own Supabase project and Anthropic API key.

```bash
# 1. Install dependencies
npm install

# 2. Add your environment variables (see .env.example)
#    EXPO_PUBLIC_SUPABASE_URL=...
#    EXPO_PUBLIC_SUPABASE_ANON_KEY=...

# 3. Start the Expo dev server
npx expo start
```

Scan the QR code with **Expo Go** on your phone.
The AI agent additionally requires a deployed Supabase Edge Function (`search-filters`) with an `ANTHROPIC_API_KEY` secret set.

<!-- Make sure you ship a .env.example (with empty values) and NOT your real .env -->

---

## Status & roadmap

FUEL is fully functional across discovery, auth, favorites and the AI agent.
Ideas I may explore next:

- Geolocation ("near me") with PostGIS
- More chains (the collection pipeline is reusable)
- A designed coach character for the AI agent
- Neon glow polish on the nutrition figures

---

<div align="center">

<img src="assets/readme/FUEL_demo.gif" width="280" alt="FUEL demo" />

Built with care by [Anaelle Mathé](https://anaelle-mathe.vercel.app/fr)

</div>
