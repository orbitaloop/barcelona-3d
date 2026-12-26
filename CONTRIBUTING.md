# Contributing

Bug reports, corrections by people who live there, new monuments, truer facades, faster shaders: open an issue or a pull request. What would help most is a more realistic city: [the list](README.md#what-could-be-better).

- **A place looks wrong?** Press "Copy link" in the [explorer](https://orbitaloop.github.io/barcelona-3d/) and paste the address in the issue: it opens the exact view.
- **Wrong map data** (a street, a bench, a tree) is best corrected in [OpenStreetMap](https://www.openstreetmap.org), where everybody benefits. It arrives here at the next rebuild.
- **Code**: `npm run typecheck`, `npm test` and `npm run build` must pass. Add a screenshot for a visual change, and the frame time before and after for a change of speed.
- **One improvement per pull request**, and an issue first for a big change. AI is welcome: say which one you used, test the result yourself in the city, and be able to answer questions about it.
- **Data files** are never edited by hand: change the pipeline, rebuild, then `npm run pack`.
- **Sources** must allow reuse. No photographs, scans or models without a clear open licence, nothing copied from commercial maps. Write the source in `docs/credits/`.
- Your code is published under the MIT licence.

`src/core` and `src/world` are shared with the game [MALPARIT!](https://github.com/orbitaloop/malparit-bcn): what you improve here is copied there. Improvements of the game itself (riding, people, police, insults) go [to its own repository](https://github.com/orbitaloop/malparit-bcn/blob/main/CONTRIBUTING.md). Keep them free of the rules of any game: put those in your own project.
