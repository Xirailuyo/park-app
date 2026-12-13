# Park day helper

A phone page for a Universal Orlando trip. It answers two questions: what's on today's plan, and what to do right now, from the clock, live waits, walking distance from where you are, and what you've already done.

Tabs: **Now** (where you are, the plan step for now, and a ranked list of options for the next hour, with sliders for how much you want it, how soon, how close and better now than later, a filter for rides, shows, food or things to see, and Show more), **Plan** (the day's steps, tick as you go), **Search** (rides, shows and food in every park; mark done or undo; anything marked done on a park day stays out of the options for the rest of the trip), **Live** (checks the live wait feed for each park, and compares each ride with its usual wait now, across the day and on each park day, with a guess for an hour from now), **More** (every ride with how much you want it and usual waits, show times, settings).

Nothing personal is in this repository. Marks and ratings changed in the app stay in the phone's storage; location is read only on request and never stored or sent.

## Files to edit

- `data/rides.js`: rides and shows, old default ratings (0 Skip to 3 Must, used only to keep unrated plain coasters low), ride minutes, closures, notes, enjoyment ratings (`JOY`), and `CATOF`, which links each ride or show to its ratings-page entry.
- `data/catalog.js`: descriptions, ride facts, what people say, and how much you want each thing (1 to 5). Made by `python3 tools/build_catalog.py tools/catalog-source.json tools/ratings.json > data/catalog.js`; update `tools/ratings.json` from the ratings page and rebuild. Only averaged ratings go in, with no names.
- `data/days.js`: trip days, default park per day, holiday crowd factors.
- `data/plan.js`: each day's steps (start hour, time label, what, linked ride/show/food keys, park).
- `data/places.js`: map positions for walking times, the food list (meal or snack), and walk-arounds.
- `data/parks.js`: parks, lands in walking order, ThemeParks.wiki and Queue-Times ids.
- `data/typical.js`: typical waits by ride, hour and weekday. Rebuild with `tools/build_data.py`.
- `app.js`: the app itself. `styles.css`: the look.

After a change, bump `CACHE` in `sw.js`. Phones load the newest files whenever they have signal and fall back to the saved copy offline.

## Data sources

Typical waits: [Queue-Times.com](https://queue-times.com/) history. Live waits and show schedules: [ThemeParks.wiki](https://themeparks.wiki/). Enjoyment ratings: TouringPlans reader and author ratings, read December 2026. Descriptions and ride facts: the trip's ratings page, gathered December 2026.

## Private copy

`python3 tools/build_single.py out.html --claude` makes the one-file version used for the Claude page.
