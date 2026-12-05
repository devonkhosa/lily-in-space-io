# Lily In Space

Lily In Space is a browser arcade game inspired by Flappy Bird and built with Node.js, Express, and HTML5 Canvas. Fly Lily Dog through a pixel-art space station, collect treats and fuel, and see how far you can travel.

[Play Lily In Space](https://devonkhosa.github.io/lily-in-space-io/)

## Run locally

Clone the project and serve its root with a static HTTP server. No packages or build step are needed.

```sh
git clone https://github.com/devonkhosa/lily-in-space-io.git
cd lily-in-space-io
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://localhost:8000](http://localhost:8000) in a desktop or mobile browser.

## How to play

- Guide Lily through the gaps. Each cleared gap earns one point. Obstacles speed up and the gaps narrow as your score rises.
- Pick up treat bags to increase **Treat Treat’s**. At Game Over, **Total** combines your gap score with your remaining treats.
- Each flap uses two percentage points of fuel. Red tanks restore up to 40 percentage points. The fuel bar, warning text, and audio tell you when fuel is low or empty.
- Spend five treats with the **Warp** button to cycle between Space Highway and Milky Way Highway. Each jump puts four fuel tanks ahead and briefly clears the obstacles. Mile markers keep counting your distance across both maps.
- Enter a username and choose **Save run** at Game Over to join the local leaderboard. The leaderboard, personal bests, username, and mute preference are saved in this browser using localStorage.

## Controls

| Action | Controls |
| --- | --- |
| Start or replay | Start flight, Play again, Space, Up Arrow, or tap the playfield |
| Flap | Space, Up Arrow, click, or tap |
| Pause or resume | Pause, P, or Esc |
| Warp | Tap or click the glowing **Warp** button when available |
| Audio | Mute or Unmute |
| Fullscreen | Fullscreen button beside Mute |

The game pauses when you switch away from its tab. On browsers that restrict native fullscreen, the game expands to fill the available viewport.

## Features

- Two scrolling routes with animated spacecraft, highway signs, and lunar-rock obstacles on Milky Way Highway.
- All eight Solar System planets, with direction signs showing their order from the Sun.
- Treat pickups, fuel management, and repeatable warp transitions with synthesized sound effects.
- Desktop and touch controls, personal records, and a local leaderboard.

## GitHub Pages edition

GitHub Pages serves the root of the `main` branch over HTTPS. The game runs entirely in the browser. The original game’s Express leaderboard requires a server, so this edition stores rankings on this device. Scores from the original server or other devices do not transfer automatically.

## Tests

```sh
node --test
```

Node.js 18 or later is needed only for these tests. The suite covers flight physics, collisions, scoring, pickups, obstacle generation, map cycling, and mile-marker continuity.

## Credits

Music is “Journey in Space” by TeknoAXE. The bundled track has reduced gain for the game mix. [Original track](https://teknoaxe.com/Link_Code_3.php?q=2060) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Star Jedi and Star Jedi Hollow are by Boba Fonts. [Original font package and guide](fonts/star-jedi-original.zip)
