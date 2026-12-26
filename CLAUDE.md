# Card Coach

Installable offline-first web app that teaches card games. Sections: Card Games, TCG, Card Prices.
The app must not call Claude or any online AI. Plain HTML, CSS and JavaScript, no build step.

## Ground rules
1. After every update, run `node tests/run.js`, `node tests/e2e.js` and `node tests/camera.js`, and check the Diagnostics screen. Fix failures before moving on.
2. Keep a clear visual hierarchy and clean layout (Material Design 3 as reference).
3. At the end of every phase, list the remaining phases and parts.

On each release, raise APP_VERSION in version.js so phones pick up the change.
Never commit passwords, keys or personal data.

## Phases
1 Foundation; 2 First game (Crazy Eights); 3 Camera; 4 Conversation;
5 Traditional games (5A Blackjack and Hold'em, 5B teach-a-game form, 5C rule packs, 5D online search, 5E more families);
6 TCG; 7 Prices and release.
