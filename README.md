# Bird Cards

A simple, mobile-friendly bird flashcard web app you can host on GitHub Pages.

## Features

- **Multiple decks**: create, rename, select, and delete named decks
- **Build view**: search iNaturalist (filtered to birds), add birds to the selected deck, and browse them listed alphabetically by name. Click a bird to edit its details; use the X icon to remove it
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

## Notes

- Bird search and photos come from [iNaturalist](https://www.inaturalist.org/). Photo attribution and license belong to the original creators.
- Measurements come from [BirdFYI](https://birdfyi.com/) and may be unavailable for some species.
- All saved decks live in browser storage on the device where they were created (no backend or account).
- Existing single-deck saved data is automatically migrated into a deck named “My Birds”.

## Project structure

- `index.html` – app markup (Build and Quiz views)
- `styles.css` – mobile-first styling
- `app.js` – deck management, search, iNaturalist/BirdFYI enrichment, local storage, and flashcard interactions
