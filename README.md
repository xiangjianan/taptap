**English** | [简体中文](README.zh-CN.md)

<p align="center">
  <img src="https://img.shields.io/badge/🤖_100%25_AI_Developed-7C3AED?style=for-the-badge" alt="100% AI Developed" />
  <img src="https://img.shields.io/badge/✨_100%25_AI_Generated-00D4AA?style=for-the-badge" alt="100% AI Generated" />
</p>

> **💡 This repo was developed 100% independently by AI — from requirements analysis and coding to testing and debugging, AI led the entire process with no human-written code.**

# Find Numbers Game (数一数噻)

A WeChat Mini Game where you find target numbers on a board of polygons. Race the clock, play at your own pace, or try to remember where the numbers were.

<div align="left"><img src="image/wechat.jpg" width="50%" alt="Scan QR code with WeChat to play"></div>

## 🎮 How to Play

Open the next level from the home screen or choose an unlocked level on the map. Both show the rules and let you play solo or invite a friend. Every run generates a fresh board. The footer shows the next target. Progress, records, skills and inventory are stored on the device.

| Mode | Rules |
| --- | --- |
| Timed | Start with 15 seconds. Each correct tap adds 5 seconds up to 30 in levels 1–4, then 4 seconds up to 25 in levels 5–8. Mistakes cost 3 seconds in level 1, 4 in level 2 and 5 thereafter. |
| Free play | No countdown. Each mode has its own map, unlocks, stars, clear rewards and scores. Coins, skills and inventory are shared. |
| Memory Relay | Study the board. Tap 1 to hide the other numbers, then tap 2, 3 and so on from memory. There are seven rounds, starting with four numbers and ending with ten. |

### Levels and rewards

- Find 10, 35 and 100 numbers in the first three levels. Cleared marks fade in level 4. Count backwards in level 5 and alternate from both ends in level 6. Level 7 shuffles the remaining numbers after every 20 finds. Level 8 combines alternating targets with fading marks.
- Clear a level for one star, make no mistakes for two, and do both without manual hints for three. Each map displays its own best rating. The second and third stars pay 200 and 500 coins once. Collecting all 24 pays another 2,000.
- Buy hints or unlock and toggle skills under Skills. Use up to one hint in level 1, two in level 2 and three thereafter. Eagle Eye highlights the target for 2 seconds when 5 seconds or less remain in timed mode or after 10 seconds without a correct tap in free mode, up to 1, 3 or 5 times per game depending on tier, without spending hints. Combo coins are paid on completion, with none in level 1, one award in level 2 and up to 3, 5 or 10 awards on 100-cell boards by tier. Time Reward triggers at most 2 or 3 times per game by tier.
- Previous 100-number clears unlock level 4. Unmarked clears go to the last selected mode, defaulting to Timed. Previous 50-cell scores are archived separately. Their stars carry over, while the 35-cell board has its own records.

### Friend co-op

Invite a friend from an unlocked level or the pause dialog. Play all eight levels in Timed or Free mode on a shared board. The host controls hints and receives map progress. Both players can tap, build a combo, earn co-op badges and opt into the next round. First clears are shared with solo play, while best times are tracked separately.

Run `npm --prefix server ci` and `npm --prefix server run preview` with Node.js 22.12+ for a two-window preview. See [server setup](server/README.md) for WebSocket deployment and the opt-in WeChat friend leaderboard. Both players use the same public WSS service automatically. Only local browser previews use the local service.

### Memory Relay

- Start with three hearts. A mistake costs one heart. If you have hearts left, the numbers reappear for 1.5 seconds and the next target is highlighted in yellow. Taps during this peek have no effect.
- A perfect round restores one heart, up to three. Skills and hint items are disabled in this mode.
- Find 49 numbers to finish the relay. Its own top ten ranks runs by numbers found, then by fastest time. Study time and peeks count toward your time. Pauses and transitions between rounds are excluded.

## 🛠️ Technical Architecture

### Project Structure

```
find100wx/
├── game.js                 # game entry file
├── game.json               # game config file
├── project.config.json     # project config file
├── js/                     # JavaScript source code
│   ├── findGameMain.js     # main game class
│   ├── gameManager.js      # game manager
│   ├── ui.js               # UI manager
│   ├── soundManager.js     # sound manager
│   ├── render.js           # rendering
│   ├── polygon.js          # polygon class
│   ├── bubbleGenerator.js  # weighted Voronoi board generator
│   ├── memoryRelay.js      # relay rounds and hearts
│   ├── audioGenerator.js   # audio generator
│   └── scoreManager.js     # scores and personal records
├── test/                   # automated tests
└── audio/                  # sound effects
```

### Core Modules

#### FindGameMain

The main game entry class, responsible for initializing game modules, setting up event listeners, and starting the game loop.

#### GameManager

The core game logic manager, responsible for:

- Game state management (menu, playing, complete)
- Tap validation
- Timer management
- Level progression control

#### UI

The user interface manager, responsible for:

- Menu screen rendering
- Game screen rendering
- Button interaction handling
- Modal display

#### SoundManager

The sound manager, supporting:

- Preloading audio files
- Procedurally generated sound effects
- Volume control
- Sound playback

#### BubbleGenerator

Generates the polygon boards for all three modes using weighted Voronoi diagrams and Lloyd relaxation.

### Tech Stack

- **Platform**: WeChat Mini Game
- **Language**: JavaScript (ES6+)
- **Rendering**: Canvas 2D
- **Algorithms**: weighted Voronoi diagrams and Lloyd relaxation
- **Audio**: Web Audio API / WeChat audio API

## 🚀 Quick Start

### Requirements

- WeChat DevTools
- WeChat Mini Program / Mini Game development environment

### Installation

1. Clone or download the project code
2. Open the project directory in WeChat DevTools
3. Click the "Compile" button to run the project

### Local Development

```bash
# Run tests if needed
for file in test/*.test.*; do node "$file" || break; done
```

## ⚙️ Configuration

### game.json

```json
{
  "deviceOrientation": "portrait"
}
```

- `deviceOrientation`: device orientation; "portrait" means portrait mode

### project.config.json

Main configuration items:

- `appid`: the Mini Game AppID
- `projectname`: project name
- `libVersion`: base library version

## 🎨 Customization

### Levels and skills

Edit `js/levels.js` for progression, rules, timers, hint limits and payouts. The map is drawn by `js/levelMap.js`. Edit `js/skillManager.js` and `js/shopManager.js` for skills and item prices.

### Modify the color scheme

Edit `COLOR_SCHEME` in `js/constants/colors.js`. Use `MEMORY_COVER` and `MEMORY_TARGET` for hidden cells and visible targets in Memory Relay.

## 📝 Roadmap

- [x] Add an eight-level campaign map
- [ ] Implement a leaderboard
- [x] Add an achievement system
- [ ] Support custom difficulty
- [ ] Add theme switching
- [ ] Performance optimization

## 🤝 Contributing

Issues and Pull Requests are welcome!

1. Fork the project
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details

## 👨‍💻 Author

- Project name: Find Numbers Game (数一数噻)
- Author: xiangjianan

## 🙏 Acknowledgements

- The WeChat Mini Game team for the development platform
- The original implementers of the Voronoi diagram algorithm

***

**Enjoy the game! 🎉**
