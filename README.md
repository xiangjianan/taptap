**English** | [简体中文](README.zh-CN.md)

<p align="center">
  <img src="https://img.shields.io/badge/🤖_100%25_AI_Developed-7C3AED?style=for-the-badge" alt="100% AI Developed" />
  <img src="https://img.shields.io/badge/✨_100%25_AI_Generated-00D4AA?style=for-the-badge" alt="100% AI Generated" />
</p>

> **💡 This repo was developed 100% independently by AI — from requirements analysis and coding to testing and debugging, AI led the entire process with no human-written code.**

# Find Numbers Game (数一数噻)

A WeChat Mini Game where you tap numbered polygons in order, starting with 1. Race the clock, play at your own pace, or try to remember where the numbers were.

<div align="left"><img src="image/wechat.jpg" width="50%" alt="Scan QR code with WeChat to play"></div>

## 🎮 How to Play

Choose a mode on the home screen and tap the orange button. Each game generates a fresh board. Listen for sounds on taps and level completion. WeChat saves your scores locally.

| Mode | Rules |
| --- | --- |
| Timed | Start with 10 seconds. By default, a correct tap adds 5 seconds and a mistake costs 5 seconds. Find 10 numbers in level 1 and 100 in level 2. |
| Free play | Play the same levels without a countdown. The footer shows your next target. Check your best combo and mistakes after each level. |
| Memory Relay | Study the board. Tap 1 to hide the other numbers, then tap 2, 3 and so on from memory. There are seven rounds, starting with four numbers and ending with ten. |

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

### Modify level configuration

Edit `levelConfig` in `js/ui.js`:

```javascript
this.levelConfig = {
  1: { count: 10, name: 'Level 1' },
  2: { count: 100, name: 'Level 2' },
  // add more levels...
  3: { count: 50, name: 'Level 3' }
};
```

### Modify time settings

Edit the time parameters in `js/gameManager.js`:

```javascript
this.timeLeft = 10.0;      // initial time
this.initialTime = 10.0;    // initial time
this.timeBonus = 5.0;     // time bonus/penalty
```

### Modify the color scheme

Edit `COLOR_SCHEME` in `js/constants/colors.js`. Use `MEMORY_COVER` and `MEMORY_TARGET` for hidden cells and visible targets in Memory Relay.

## 📝 Roadmap

- [ ] Add more levels
- [ ] Implement a leaderboard
- [ ] Add an achievement system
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
