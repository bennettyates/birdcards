# Bird Cards

A simple, mobile-friendly bird flashcard web app you can host on GitHub Pages.

## Features

- **Multiple decks**: tap a deck pill to select it (each pill shows the bird count on the left, then the deck name and a pencil icon), or tap its pencil icon to open the **Edit deck** dialog to rename or delete it. Tap the **+** pill at the end of the list to open the **Add a deck** dialog, which offers **New deck**, **Featured decks** (one-tap add from `decks/` in the repo), and **From file**
- **Export / import decks**: export the selected deck (bird details, measurements, ID marks, and custom photos) to a JSON file using the download icon at the top right of the bird list. Importing (featured or from file) adds a new deck without overwriting existing decks (name collisions get an "(imported)" suffix)
- **Build view**: **Birds in deck** starts with its bird list collapsed so **Start quiz** is immediately reachable; tap the eye show/hide icon in the controls row on the right to show or hide the list of birds (alphabetical by name). Tap the **+** icon in that same right-hand group (next to the export download icon) to open the **Add a bird** dialog, which searches iNaturalist (filtered to birds) and lets you add birds to the selected deck. With the list shown, click a bird to edit its details or use the X icon to remove it
- **Edit bird**: in Build mode, click a bird to open an editor for its common name, scientific name, length/wingspan/weight measurements, ID marks, and photo (change via a web image URL with optional preview or an uploaded file, with optional photo credit, or restore the original iNaturalist photo). Changes save together when you press **Save changes**
- **Start quiz**: press the **Start quiz** button in the Build view to begin a quiz
- **Quiz view**: full-screen photo card with tap-to-flip, swipe left to mark correct and advance, swipe right to go back to the previous bird, a stacked-cards overlay to return to deck building, and a card counter (e.g. `3/4`) in the top right. Each quiz run shuffles the whole deck and shows every bird once. Card data is not editable during a quiz
- **Self-reported scoring**: swiping left (or pressing Right arrow) counts as correct and advances; swiping right (or pressing Left arrow) goes back to the previous bird without recording a result; on the answer side, tap `Miss` (or press Down arrow) to record a miss
- **Score page**: after the last bird in the run, a full-screen score summary with your percentage, a fun birder rank, confetti, missed birds, a Play again button that reshuffles the full deck, and Back to decks to return to the Build view
- When you add a bird, the app fetches and saves:
  - iNaturalist photo URL, attribution, license, and source link
  - Length, wingspan, and weight from BirdFYI (when available)
- **ID marks**: write your own field-mark notes in the Build-mode bird editor; they are displayed read-only on the card back during a quiz
- Everything is stored locally on your device (`localStorage`) until you remove a bird or delete its deck

## Run locally

Because this is a static site, you can run it with any simple local web server.

From this folder:

```bash
python3 -m http.server 8000
```

Then open:

- `http://localhost:8000`

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. In GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**:
   - **Source**: Deploy from a branch
   - **Branch**: `main` (or your default branch) and `/ (root)`
4. Save. GitHub will publish the site at your Pages URL. No manual cache-busting or version strings are needed — `index.html` fetches `app.js` fresh from the server on each load, and `app.js` safely handles older cached markup.

## Adding featured decks

Featured decks appear under **Featured decks** in the **Add a deck** dialog (opened via the **+** pill at the end of the deck list) and are fetched from the `decks/` folder in this repository.

1. Build a deck in the app (its photos, attributions, measurements, and ID marks are saved with it) and tap the download icon at the top right of the bird list to export it as JSON.
2. Put the exported `.json` file in `decks/` (use lowercase hyphenated filenames, e.g. `decks/warblers.json`). Prefer iNaturalist/web photo URLs over large uploaded photos so files and browser storage stay small.
3. Add an entry to `decks/index.json`:

   ```json
   {
     "decks": [
       {
         "file": "warblers.json",
         "name": "Warblers",
         "description": "Short description shown under the deck name.",
         "count": 10
       }
     ]
   }
   ```

   `file` is required and must be a path relative to `decks/`. `name`, `description`, and `count` (bird count displayed next to the title) are optional; `name` falls back to the filename if omitted.
4. Commit and push. The **Add a deck** dialog fetches `decks/index.json` and each deck file with `cache: "no-cache"`, so new decks show up the next time you open the dialog without waiting for GitHub Pages' 10-minute cache.

## Notes

- Bird search and photos come from [iNaturalist](https://www.inaturalist.org/). Photo attribution and license belong to the original creators.
- Measurements come from [BirdFYI](https://birdfyi.com/) and may be unavailable for some species.
- All saved decks live in browser storage on the device where they were created (no backend or account).
- Existing single-deck saved data is automatically migrated into a deck named “My Birds”.

## Project structure

- `index.html` – app markup (Build and Quiz views)
- `styles.css` – mobile-first styling
- `app.js` – deck management, search, iNaturalist/BirdFYI enrichment, local storage, and flashcard interactions
- `decks/` – featured deck JSON files plus the `index.json` manifest shown in the Add a deck dialog
