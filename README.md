# WordleBot

A Wordle **solver** that tells you the optimal next guess. Live at
[villelothen2.github.io](https://villelothen2.github.io/).

## How it works

1. Play a guess in the real Wordle (a strong opener like `SLATE` or `RAISE`).
2. Type that guess into the bot.
3. **Tap each tile** to cycle its color so it matches the result you got:
   gray (absent), yellow (present), green (correct).
4. Press **Enter**. The bot:
   - filters the list of ~2,300 possible answer words down to those
     consistent with every clue so far, and
   - ranks candidate guesses by **information gain** (Shannon entropy over
     the resulting feedback patterns) and recommends the one that, on
     average, eliminates the most possibilities.

Tap any suggested word to drop it straight into the current row.

## Tech

Pure static site — HTML, CSS, and vanilla JavaScript, no build step or
dependencies.

- `index.html` — markup
- `styles.css` — styling, light/dark themes
- `script.js` — solver + entropy engine and UI
- `words.js` — curated answer list (2,315) and full valid-guess set (14,855)
