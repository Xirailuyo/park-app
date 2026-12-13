# Park day helper

A phone page for a Universal Orlando trip. It answers two questions: what's on today's plan, and what to do right now, from the clock, live waits, walking distance from where you are, and what you've already done.

Tabs: **Now** (where you are, the plan step for now, the best thing to do next, food on your list), **Plan** (the day's steps, tick as you go), **Search** (rides, shows and food in every park; mark done or undo), **Live** (checks the live wait feed for each park), **More** (every ride with ratings and usual waits, show times, settings).

Nothing personal is in this repository. Marks, ratings and names stay in the phone's storage; location is read only on request and never stored or sent.

## Files to edit

- `data/rides.js`: rides and shows, default ratings (0 Skip, 1 Maybe, 2 Like, 3 Must), ride minutes, closures, notes, and enjoyment ratings (`JOY`).
- `data/days.js`: trip days, default park per day, holiday crowd factors.
- `data/plan.js`: each day's steps (start hour, time label, what, linked ride/show/food keys, park).
- `data/places.js`: map positions for walking times, and the food list.
- `data/parks.js`: parks, lands in walking order, ThemeParks.wiki and Queue-Times ids.
- `data/typical.js`: typical waits by ride, hour and weekday. Rebuild with `tools/build_data.py`.
- `app.js`: the app itself. `styles.css`: the look.

After a change, bump `CACHE` in `sw.js`. Phones load the newest files whenever they have signal and fall back to the saved copy offline.

## Data sources

Typical waits: [Queue-Times.com](https://queue-times.com/) history. Live waits and show schedules: [ThemeParks.wiki](https://themeparks.wiki/). Enjoyment ratings: TouringPlans reader and author ratings, read December 2026.

## Private copy

`python3 tools/build_single.py out.html --claude` makes the one-file version used for the Claude page.
