# Contributing

Bug reports, corrections by people who live there, new monuments, faster shaders: open an issue or a pull request.

- **A place looks wrong?** Press "Copy link" in the [explorer](https://orbitaloop.github.io/barcelona-3d/) and paste the address in the issue: it opens the exact view.
- **Wrong map data** (a street, a bench, a tree) is best corrected in [OpenStreetMap](https://www.openstreetmap.org), where everybody benefits. It arrives here at the next rebuild.
- **Code**: `npm run typecheck`, `npm test` and `npm run build` must pass. Add a screenshot for a visual change, and the frame time before and after for a change of speed.
- **Data files** are never edited by hand: change the pipeline, rebuild, then `npm run pack`.
- **Sources** must allow reuse. No photographs, scans or models without a clear open licence, nothing copied from commercial maps. Write the source in `docs/credits/`.
- Your code is published under the MIT licence.

`src/core` and `src/world` are shared with the game [MALPARIT!](https://github.com/orbitaloop/malparit-bcn). Keep them free of the rules of any game: put those in your own project.
