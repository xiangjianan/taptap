import { LEVELS } from './levels.js';

export function installFriendRank(ui, scores) {
  if (typeof wx === 'undefined' || !wx.getOpenDataContext || !wx.authorize) return;
  ui.onFriends = (mode, level) => {
    const key = 'coop_' + mode + '_' + level;
    const title = (mode === 'timed' ? '限时' : '自由') + '第 ' + level + ' 关 · 双人好友榜';
    const best = scores.getHighScore(level, 'coop_' + mode);
    const canShare = best?.score === LEVELS[level - 1].count;
    const back = { id: 'back', text: '返回', action: () => ui.hideModalImmediate() };
    function error() {
      ui.showModalDialog('coopError', '暂时无法查看', '请检查网络及微信好友互动授权', [back]);
    }
    function show(ms) {
      const active = ui.modalButtons;
      wx.authorize({
        scope: 'scope.WxFriendInteraction',
        fail: () => { if (ui.showModal && active === ui.modalButtons) error(); },
        success() {
          if (!ui.showModal || ui.modalButtons !== active) return;
          try {
            const context = wx.getOpenDataContext();
            ui.rankCanvas = context.canvas;
            context.canvas.width = 640;
            context.canvas.height = 420;
            context.postMessage({ type: 'coopRank', key, ms });
            const remove = { id: 'removeRank', text: '撤下我的本关成绩', action: () => {
              ui.showModalDialog('coopRemove', '撤下双人成绩？', '只移除本关好友榜成绩，保留本地纪录', [
                back, { id: 'confirm', text: '确认撤下', action: () => {
                  const confirm = ui.modalButtons;
                  wx.removeUserCloudStorage({
                    keyList: [key], success() {
                      if (ui.showModal && ui.modalButtons === confirm) ui.hideModalImmediate();
                    },
                    fail() { if (ui.showModal && ui.modalButtons === confirm) error(); }
                  });
                } }
              ]);
            } };
            ui.showModalDialog('coopRank', title, '按双人通关用时排名 · 前 5 名', [back, remove]);
          } catch { error(); }
        }
      });
    }
    const buttons = [{ id: 'view', text: '授权并查看', action: () => show(null) }, back];
    if (canShare) buttons.splice(1, 0, { id: 'sync', text: '同步并查看',
      action: () => show(Math.round(best.timeSpent * 1000)) });
    ui.showModalDialog('coopConsent', title, canShare ? '同步后，微信好友可见你的本关双人最佳用时' : '授权后可查看同玩好友的双人通关用时', buttons);
  };
}
