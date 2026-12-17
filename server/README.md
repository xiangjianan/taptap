# 好友助力联机服务

## 本地体验

使用 Node.js 22.12 或更新版本。从仓库根目录启动。

```sh
npm --prefix server ci
npm --prefix server test
npm --prefix server run preview
```

打开 [本地试玩](http://127.0.0.1:4386/)，点击首页「开始闯关」「继续闯关」或地图中已解锁的关卡，选择「邀请好友」。选「打开好友端」可在同一台电脑上测试。用两个独立浏览器配置文件可以隔离本地存档。预览在启动时打包，修改前端代码后需重启。

两部手机在可信局域网测试时，可用 `HOST=局域网网卡地址 npm --prefix server run preview` 绑定对应网卡，从这台电脑的局域网地址打开预览。把生成的邀请链接复制给另一台手机。开发预览走明文 HTTP，勿暴露到公网。

## 微信小游戏

- 开发版、体验版、正式版和微信开发者工具均通过 [COOP_ENDPOINT](../js/coopClient.js) 连接 `wss://find100.helloxjn.com/find100/coop`。房主和好友都无需输入 IP。分享卡片只携带随机房间 ID，客户端不会采纳卡片指定的服务器。只有使用本仓库的浏览器预览命令时，网页才会优先连接本地服务。
- 微信公众平台的「开发设置 → 服务器域名 → socket 合法域名」需包含 `wss://find100.helloxjn.com`，不带路径、端口和结尾斜杠。上线前核对备案和证书状态，打开域名校验后用两台手机验证分享、切后台、断网恢复和授权拒绝。参考[微信网络使用说明](https://developers.weixin.qq.com/minigame/dev/guide/base-ability/network.html)和[转发接口](https://developers.weixin.qq.com/minigame/dev/api/share/wx.shareAppMessage.html)。
- 好友榜在「战绩」里按当前模式和关卡展示前五名。查看需微信好友互动授权。仅在点击「同步并查看」后才会将个人本关双人最佳通关用时写入微信托管数据。可通过「撤下我的本关成绩」删除。重置本机存档不会自动删除微信托管数据。好友昵称与成绩只在[微信开放数据域](https://developers.weixin.qq.com/minigame/dev/guide/open-ability/opendata/basic.html)绘制。上线前核对小游戏后台的隐私说明与授权配置。

## 公网部署

游戏进程 `find100-coop.service` 使用独立系统用户，仅监听 `127.0.0.1:4386`。Nginx 的 TLS 站点只把 `/find100/coop` 的 WebSocket 请求引到 `/coop`。握手限流配置放在 http 块，路由配置放在对应的 HTTPS server 块。模板见 [deploy](deploy/)。普通 HTTP GET 访问公网联机路径会收到 426，健康检查在服务器本机执行。

从仓库根目录运行以下命令构建并验证。公网测试会临时创建真实房间，不向好友发消息。

```sh
npm --prefix server ci
npm --prefix server test
node server/deploy/build.mjs
COOP_TEST_URL=wss://find100.helloxjn.com/find100/coop node --test --test-name-pattern='two sockets' server/test/rooms.test.mjs
```

更新服务时将 `dist/rooms.mjs` 与 `server/node_modules/ws/LICENSE` 部署至 `/opt/find100-coop/`，保留旧版本以便回滚。部署包包含服务端的运行时依赖，使用目标机器的 Node 运行。确认没有正在游戏的用户后再执行 `systemctl restart find100-coop`，通过 `curl -fsS http://127.0.0.1:4386/health` 检查。单独改客户端无需重启房间服务。当前复用站点证书，续期后需平滑重载该站点所在的 Nginx 实例。

## 运行边界

- 单进程、内存房间，最多 100 个房间、200 条连接。邀请 5 分钟失效，单房间最长 2 小时，结算后保留 45 秒供双方确认续关。进程重启会结束当前房间。
- 每房间限一位房主和一位好友。邀请链接持有者可占用空位，房主确认后开局。仅将链接发给要邀请的好友。重连使用独立的座位密钥，只保存在内存中，刷新页面或结束小游戏进程会失去密钥。房主掉线后房间暂停，保留 45 秒。好友掉线后房主可继续。
- 房间服务接收房主的归一化棋盘、局内状态、启用的技能编号和可用提示数量。服务复用 GameManager 判断点击、洗牌、共享计时和奖励，只发送游戏数据。客户端提交格子编号和当前版本，服务器丢弃过期点击。
- 目前适用于好友休闲协作。服务信任房主本地存档和中途快照，邀请链接未绑定微信身份，好友榜用时来自本机。面向公开竞技或有价值奖励时，还需要身份校验、可信存档和成绩校验。服务没有集群共享状态，扩容前需保证两端连接路由到同一房间。
