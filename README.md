# Bird Cards

A simple, mobile-friendly bird flashcard web app you can host on GitHub Pages.

## Features

- **Multiple decks**: create, rename, select, and delete named decks
- **Build view**: search iNaturalist (prefers birds), add birds to the selected deck, and reorder birds with the up/down arrows (quiz order follows this order)
- **Quiz view**: full-screen photo card with tap-to-flip, swipe to mark correct and advance, a stacked-cards overlay to return to deck building, and a card counter (e.g. `3/4`) in the top right
- **Self-reported scoring**: any swipe counts as correct; on the answer side, tap `Miss` to record a miss; results are saved locally
- **Score page**: after the last bird, a full-screen score summary with your percentage, a fun birder rank, confetti, missed birds to revisit, and a Play again button
- When you add a bird, the app fetches and saves:
  - iNaturalist photo URL, attribution, license, and source link
  - Length, wingspan, and weight from BirdFYI (when available)
- **Custom photos**: replace any bird's photo with an image URL from the web or your own photo from your device, with an option to restore the original iNaturalist photo. Use the photo icon button in the deck list or `Change photo` on a flashcard
- Write your own **ID marks** for each bird on the card back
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
4. Save. GitHub will publish the site at your Pages URL.

## Notes

- Bird search and photos come from [iNaturalist](https://www.inaturalist.org/). Photo attribution and license belong to the original creators.
- Measurements come from [BirdFYI](https://birdfyi.com/) and may be unavailable for some species.
- All saved decks live in browser storage on the device where they were created (no backend or account).
- Existing single-deck saved data is automatically migrated into a deck named “My Birds”.

## Project structure

- `index.html` – app markup (Build and Quiz views)
- `styles.css` – mobile-first styling
- `app.js` – deck management, search, iNaturalist/BirdFYI enrichment, local storage, and flashcard interactions
