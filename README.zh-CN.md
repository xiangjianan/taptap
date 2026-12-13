**English** | [简体中文](README.zh-CN.md)

<p align="center">
  <img src="https://img.shields.io/badge/🤖_100%25_AI_Developed-7C3AED?style=for-the-badge" alt="100% AI Developed" />
  <img src="https://img.shields.io/badge/✨_全程AI生成-00D4AA?style=for-the-badge" alt="全程AI生成" />
</p>

> **💡 本仓库 100% 由 AI 独立完成开发，从需求分析、代码编写到测试调试，全程由 AI 主导完成，无任何人工编写代码。**

# 数一数噻 (Find Numbers Game)

一款在微信里玩的找数字小游戏。从 1 开始，按顺序点击多边形里的数字。可以挑战倒计时，也可以试试记住位置后还能找到几个。

<div align="left"><img src="image/wechat.jpg" width="50%" alt="微信扫码体验游戏"></div>

## 🎮 游戏玩法

在首页选择模式，然后点击橙色按钮。每局都会生成新棋盘，点击和通关时有音效反馈。微信会在本地保存成绩。

| 模式 | 玩法 |
| --- | --- |
| 限时模式 | 初始 10 秒，默认点对加 5 秒、点错扣 5 秒。第一关找 10 个数，第二关找 100 个。 |
| 自由模式 | 同样的两关，没有倒计时。底部显示下一个目标，通关时可以看最高连击和失误次数。 |
| 记忆接力 | 先观察棋盘，点 1 后其余数字隐藏。凭记忆依次点出 2、3……每轮多一个数，从 4 个到 10 个，共 7 轮。 |

### 记忆接力

- 开局有 3 颗心。点错扣一颗，还有心时可以再看 1.5 秒，黄色格子标出接下来要找的数字。回看时点击不扣心。
- 一轮全对可以补回一颗心，最多 3 颗。技能和提示道具在接力中不生效。
- 全程共 49 个数。历史最高分单独保留接力前 10 名，找到的数字越多排名越高，数量相同时用时短的排在前面。观察和回看计时，暂停和轮间过渡不计时。

## 🛠️ 技术架构

### 项目结构

```
find100wx/
├── game.js                 # 游戏入口文件
├── game.json               # 游戏配置文件
├── project.config.json     # 项目配置文件
├── js/                     # JavaScript 源代码
│   ├── findGameMain.js     # 主游戏类
│   ├── gameManager.js      # 游戏管理器
│   ├── ui.js               # UI 管理器
│   ├── soundManager.js     # 音效管理器
│   ├── render.js           # 渲染相关
│   ├── polygon.js          # 多边形类
│   ├── bubbleGenerator.js  # 加权 Voronoi 棋盘生成器
│   ├── memoryRelay.js      # 记忆接力轮次和爱心规则
│   ├── audioGenerator.js   # 音效生成器
│   └── scoreManager.js     # 成绩和个人纪录
├── test/                   # 自动化测试
└── audio/                  # 音效资源
```

### 核心模块

#### FindGameMain

游戏主入口类，负责初始化游戏各模块、设置事件监听、启动游戏循环。

#### GameManager

游戏核心逻辑管理器，负责：

- 游戏状态管理（菜单、游戏中、完成）
- 数字点击判定
- 计时器管理
- 关卡进度控制

#### UI

用户界面管理器，负责：

- 菜单界面渲染
- 游戏界面渲染
- 按钮交互处理
- 模态框显示

#### SoundManager

音效管理器，支持：

- 预加载音频文件
- 程序生成音效
- 音量控制
- 音效播放

#### BubbleGenerator

用加权 Voronoi 图和 Lloyd 松弛生成多边形棋盘，三个模式共用同一个生成器。

### 技术栈

- **平台**：微信小游戏
- **语言**：JavaScript (ES6+)
- **渲染**：Canvas 2D
- **算法**：加权 Voronoi 图、Lloyd 松弛
- **音频**：Web Audio API / 微信音频 API

## 🚀 快速开始

### 环境要求

- 微信开发者工具
- 微信小程序/小游戏开发环境

### 安装步骤

1. 克隆或下载项目代码
2. 使用微信开发者工具打开项目目录
3. 点击"编译"按钮运行项目

### 本地开发

```bash
# 如果需要运行测试
for file in test/*.test.*; do node "$file" || break; done
```

## ⚙️ 配置说明

### game.json

```json
{
  "deviceOrientation": "portrait"
}
```

- `deviceOrientation`: 设备方向，"portrait" 为竖屏模式

### project.config.json

主要配置项：

- `appid`: 小游戏 AppID
- `projectname`: 项目名称
- `libVersion`: 基础库版本

## 🎨 自定义配置

### 修改关卡配置

在 `js/ui.js` 中修改 `levelConfig`：

```javascript
this.levelConfig = {
  1: { count: 10, name: '第一关' },
  2: { count: 100, name: '第二关' },
  // 添加更多关卡...
  3: { count: 50, name: '第三关' }
};
```

### 修改时间设置

在 `js/gameManager.js` 中修改时间参数：

```javascript
this.timeLeft = 10.0;      // 初始时间
this.initialTime = 10.0;    // 初始时间
this.timeBonus = 5.0;     // 时间奖励/惩罚
```

### 修改颜色方案

在 `js/constants/colors.js` 中修改 `COLOR_SCHEME`。记忆接力的遮盖色和目标色分别由 `MEMORY_COVER` 和 `MEMORY_TARGET` 控制。

## 📝 开发计划

- [ ] 添加更多关卡
- [ ] 实现排行榜功能
- [ ] 添加成就系统
- [ ] 支持自定义难度
- [ ] 添加主题切换功能
- [ ] 优化性能

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

## 👨‍💻 作者

- 项目名称：数一数噻 (Find Numbers Game)
- 作者：xiangjianan

## 🙏 致谢

- 微信小游戏团队提供的开发平台
- Voronoi 图算法的原始实现者

***

**祝你游戏愉快！🎉**
