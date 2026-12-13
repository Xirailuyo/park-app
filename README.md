# Park day helper

A phone page for a Universal Orlando trip: it compares posted waits with typical January waits, suggests what to do next, and keeps show times and a day plan.

## Files to edit

- `data/rides.js`: rides and shows, default ratings (0 Skip, 1 Maybe, 2 Like, 3 Must), ride minutes, closures, notes, and enjoyment ratings (`JOY`).
- `data/days.js`: trip days, default park per day, starter day plans, holiday crowd factors.
- `data/parks.js`: parks, lands in walking order, ThemeParks.wiki and Queue-Times ids.
- `data/typical.js`: typical waits by ride, hour and weekday. Rebuild with `tools/build_data.py`.
- `app.js`: the app itself. `styles.css`: the look.

After a change, bump `CACHE` in `sw.js` so phones pick up the new version on their next open.

## Data sources

Typical waits: [Queue-Times.com](https://queue-times.com/) history. Live waits and show schedules: [ThemeParks.wiki](https://themeparks.wiki/). Enjoyment ratings: TouringPlans reader and author ratings, read December 2026.

## Private copy

`python3 tools/build_single.py out.html --claude` makes the one-file version used for the Claude page.
