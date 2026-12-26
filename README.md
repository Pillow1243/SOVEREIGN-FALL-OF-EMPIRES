# SOVEREIGN: Fall of Empires

A 2D real-time tactical strategy game that runs entirely in the browser — no backend, no accounts, no downloads. Two armies, one continent, no mercy.

**Play now:** https://pillow1243.github.io/SOVEREIGN-FALL-OF-EMPIRES/

## The Game

Command one of five rival empires in real-time lane battles across 7 battlefields. Deploy units, capture points for income and morale, issue stance/formation/lane-focus orders mid-battle, and unleash commander abilities to turn the tide. Destroy the enemy citadel — or win by controlling the field when the timer falls.

- **5 factions** — Imperial Legion, Wildborn Clans, Frost Covenant, Ashen Dynasty, Veiled Court — each with 6 distinct units (infantry, heavy, ranged, cavalry, defensive, support, siege, elite) and 2 commanders with unique abilities
- **7 AI personalities** (Conqueror, Fortress Keeper, Counterattacker, Siege Specialist, Resource Controller, Flanking Commander, Balanced General) across **5 difficulty levels** (Recruit → Warlord) driven by decision quality — reaction speed, counter-picking, ability timing — not stat inflation
- **7 battlefields** with real terrain effects: frost slows, ash burns, forests blunt cavalry, mud weakens archers, ruins/fortresses reward defenders; weather includes snow, rain, ash and fog
- **Modes:** Quick Battle (full customisation), Campaign *"The Fall of the Crowns"* (8 linked missions with briefings and escalating rivals), Tournament (5-round bracket), Survival (endless waves), Siege (attack or defend a fortress), Challenge (4 special scenarios), Sandbox (unlimited gold experiments)
- **Systems:** gold economy, capture points, morale, stances (Advance/Hold/Defend/Retreat), formations (Line/Wedge/Shieldwall), lane focus, commander abilities with cooldowns, towers and citadel siege
- **Progression:** persistent campaign unlocks, tournament record, challenge completions, faction records, match history and 8 achievements — all saved locally in your browser
- **Art & audio:** layered canvas-rendered battlefields (parallax mountains, animated banners, damage smoke, weather particles), role-based unit animation with walk/attack/hit states, and a fully procedural WebAudio soundtrack and sound effects — no external assets
- **Controls:** mouse, keyboard (1–6 deploy, Q/W abilities, Esc pause, M mute) and touch. Works on desktop and mobile, fully offline after first load.

## Run locally

No build step. Open `index.html` in any modern browser, or serve the folder statically (e.g. `python3 -m http.server`). All assets are local; the game has zero runtime dependencies.

## Project structure

```
index.html      UI shell: all screens (menu, campaign, config, codex, battle HUD…)
css/style.css   Dark-medieval parchment & iron theme, responsive HUD
js/data.js      Factions, 30 units, 10 commanders, AI profiles, 7 maps, campaign
js/audio.js     Procedural WebAudio music & SFX
js/engine.js    Battle simulation: combat, morale, terrain, abilities, AI
js/render.js    Canvas renderer: scenery, units, effects, weather
js/ui.js        Screens, HUD, results, localStorage progression
js/main.js      Bootstrap, navigation, main loop, input
```

Deployed automatically via GitHub Pages from the `main` branch root.
