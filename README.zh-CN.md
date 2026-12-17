**English** | [简体中文](README.zh-CN.md)

<p align="center">
  <img src="https://img.shields.io/badge/🤖_100%25_AI_Developed-7C3AED?style=for-the-badge" alt="100% AI Developed" />
  <img src="https://img.shields.io/badge/✨_全程AI生成-00D4AA?style=for-the-badge" alt="全程AI生成" />
</p>

> **💡 本仓库 100% 由 AI 独立完成开发，从需求分析、代码编写到测试调试，全程由 AI 主导完成，无任何人工编写代码。**

# 数一数噻 (Find Numbers Game)

一款在微信里玩的找数字小游戏。跟着目标提示，点击多边形里的数字。可以挑战倒计时，也可以试试记住位置后还能找到几个。

<div align="left"><img src="image/wechat.jpg" width="50%" alt="微信扫码体验游戏"></div>

## 🎮 游戏玩法

首页可以直接挑战下一关，也可以从「闯关地图」重玩已通过的关卡。每局都会生成新棋盘，底部显示当前目标。进度、战绩、技能和库存保存在本机。

| 模式 | 玩法 |
| --- | --- |
| 限时模式 | 初始 15 秒。前四关点对加 5 秒，最多存 30 秒，后四关加 4 秒，最多存 25 秒。点错在前两关分别扣 3、4 秒，之后扣 5 秒。 |
| 自由模式 | 不限时。两种模式的闯关进度、星级、通关奖励和战绩各自独立，金币、技能和道具共用。 |
| 记忆接力 | 先观察棋盘，点 1 后其余数字隐藏。凭记忆依次点出 2、3……每轮多一个数，从 4 个到 10 个，共 7 轮。 |

### 闯关和奖励

- 前三关依次找 10、35、100 个数。第 4 关点过的格子会褪色，第 5 关从 100 倒数，第 6 关从两头交替找，第 7 关每找到 20 个数字就重新排列剩余数字，第 8 关组合交替和褪色规则。
- 通关得一星，零失误得两星，零失误且不用灯泡得三星。每张地图单独记录最高星级。首次获得第二、三颗星分别奖励 200、500 金币，集齐 24 颗星再得 2,000。重玩只发重玩奖励和新达成的奖励。
- 在「技能」中购买提示、解锁或关闭技能。前两关每局最多用 1、2 次提示，其余关卡最多 3 次。鹰眼在限时模式剩余 5 秒以内或自由模式卡住 10 秒后高亮目标数字，持续 2 秒，三档每局分别最多触发 1、3、5 次，不消耗提示。连击金币在通关时结算，首关不发，第二关最多发 1 次，百格关卡按等级最多发 3、5、10 次。时间奖励两档每局最多触发 2、3 次。
- 旧版百格通关记录归入第 3 关。未标注模式的老存档按上次选择的模式归档，无法判断时归入限时模式。原第 2 关的 50 格成绩保留在「战绩」的旧版标签里，通关星级保留，35 格用时单独记录。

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

### 关卡与技能

在 `js/levels.js` 中维护关卡顺序、规则、计时、提示次数和通关奖励。`js/levelMap.js` 负责绘制闯关地图。技能数值和道具价格分别在 `js/skillManager.js` 和 `js/shopManager.js` 中配置。

### 修改颜色方案

在 `js/constants/colors.js` 中修改 `COLOR_SCHEME`。记忆接力的遮盖色和目标色分别由 `MEMORY_COVER` 和 `MEMORY_TARGET` 控制。

## 📝 开发计划

- [x] 添加八关闯关地图
- [ ] 实现排行榜功能
- [x] 添加成就系统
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
