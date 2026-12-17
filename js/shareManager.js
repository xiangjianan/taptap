export default class ShareManager {
  constructor() {
    this.shareTitles = [
      '来数一数噻，咱俩比比眼力！',
      '从1点到100，你要用多久？',
      '先别急着找1，你第一眼看到的是几？'
    ];
    this.shareImages = [
      'https://mmocgame.qpic.cn/wechatgame/oNibPNEq5rtKBlcsmibWvNzqPhU83mYulQ3crEd6jaOjl8P8fXWzYrvsPMS7LTb1HI/0',
      'https://mmocgame.qpic.cn/wechatgame/oNibPNEq5rtKN3el2LCuxYUEzDLsDtx7Dggs4pLCvibuibFabHYefhQUA8quMSjCmrS/0',
      'https://mmocgame.qpic.cn/wechatgame/oNibPNEq5rtJG469vm1wcdibv1EgoAQ7dLBbgleKbBQrvTouHhBCBqDLHj64vL2oiaF/0'
    ];
  }

  init() {
    this._setupShareMenu();
    this._setupShareAppMessage();
    this._setupShareTimeline();
  }

  _setupShareMenu() {
    if (typeof wx === 'undefined' || !wx.showShareMenu) return;
    wx.showShareMenu({
      menus: ['shareAppMessage', 'shareTimeline'],
      success: () => {},
      fail: () => {}
    });
  }

  _setupShareAppMessage() {
    if (typeof wx === 'undefined' || !wx.onShareAppMessage) return;
    wx.onShareAppMessage(() => ({
      title: this._getRandomTitle(),
      imageUrl: this._getRandomImage()
    }));
  }

  _setupShareTimeline() {
    if (typeof wx === 'undefined' || !wx.onShareTimeline) return;
    wx.onShareTimeline(() => ({
      title: this._getRandomTitle(),
      imageUrl: this._getRandomImage()
    }));
  }

  inviteFriend(room, level, found, total) {
    const query = 'coop=' + room;
    if (typeof wx !== 'undefined') {
      wx.shareAppMessage({
        title: found ? '已经找到 ' + found + '/' + total + ' 个数字，快来帮我！'
          : '一起挑战第 ' + level + ' 关，看看咱俩的默契！',
        query, toCurrentGroup: false, imageUrl: this._getRandomImage()
      });
      return;
    }
    const link = location.origin + location.pathname + '#' + query;
    const manual = () => window.prompt('复制链接发给好友', link);
    if (!navigator.clipboard?.writeText) return manual();
    return navigator.clipboard.writeText(link).then(() => true, manual);
  }

  shareAppMessage(title) {
    if (typeof wx === 'undefined' || !wx.shareAppMessage) return;
    wx.shareAppMessage({
      title: title || this._getRandomTitle(),
      imageUrl: this._getRandomImage()
    });
  }

  _getRandomTitle() {
    return this.shareTitles[Math.floor(Math.random() * this.shareTitles.length)];
  }

  _getRandomImage() {
    return this.shareImages[Math.floor(Math.random() * this.shareImages.length)];
  }
}
