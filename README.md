# Spotter gym tracker

No build step. These files are the whole app.

## Put it live
1. Keep a copy of the old `index.html`.
2. Upload every file in this folder to the top level of the GitHub repository, replacing `index.html`.
3. GitHub Pages updates in a minute or two. Existing accounts and workouts carry over.

## In Supabase
- **Password reset:** Authentication > URL Configuration. Add the app's full web address to Redirect URLs, or reset links won't come back to the app.
- **Account deletion, blocking and reporting:** run `database-upgrade.sql` once in the SQL Editor. Until then the app hides those buttons. Take a backup first.

## Files
- `core.js`: units, records, saving, sync, import and export
- `app.js`: every screen and button
- `data.js`: exercises and programmes. Add one line to add an exercise.
- `app.css`: the look
- `sw.js`: offline support. Raise the number in `CACHE` if you add or rename files.

## Try it
Add `#demo` to the address to open it with sample data.
