// WeChat open data context. Friend records stay here; only pixels reach the game.
const canvas = wx.getSharedCanvas();
const ctx = canvas.getContext('2d');
let current;

function paint(rows, message) {
  const w = canvas.width;
  const h = canvas.height / 5;
  ctx.clearRect(0, 0, w, canvas.height);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#15172C';
  ctx.textAlign = 'center';
  ctx.font = 'bold ' + Math.round(h * 0.37) + 'px sans-serif';
  if (message) ctx.fillText(message, w / 2, canvas.height / 2, w - 24);
  rows.forEach((row, index) => {
    const y = (index + 0.5) * h;
    ctx.fillStyle = index ? '#15172C' : '#354BFF';
    ctx.textAlign = 'left';
    ctx.fillText(index + 1 + '    ' + row.name, w * 0.04, y, w * 0.56);
    ctx.textAlign = 'right';
    ctx.fillText((row.ms / 1000).toFixed(2) + ' 秒', w * 0.96, y, w * 0.32);
  });
}

wx.onMessage(request => {
  if (request.type !== 'coopRank' || !/^coop_(timed|untimed)_[1-8]$/.test(request.key)) return;
  current = request;
  const { key, ms } = request;
  const keyList = [key];
  const time = user => Number((user.KVDataList || []).find(item => item.key === key)?.value);
  const fail = () => {
    if (current === request) paint([], '操作失败，请检查网络和好友授权');
  };
  const list = () => wx.getFriendCloudStorage({
    keyList, fail,
    success({ data }) {
      if (current !== request) return;
      const rows = data.map(user => ({ name: user.nickname || '微信好友', ms: time(user) }))
        .filter(row => Number.isSafeInteger(row.ms) && row.ms > 0)
        .sort((a, b) => a.ms - b.ms).slice(0, 5);
      paint(rows, rows.length ? '' : '还没有好友同步本关双人成绩');
    }
  });
  paint([], '正在读取双人成绩…');
  if (!ms) return list();
  wx.getUserCloudStorage({
    keyList, fail,
    success(user) {
      if (current !== request) return;
      if (time(user) > 0 && time(user) <= ms) return list();
      wx.setUserCloudStorage({ KVDataList: [{ key, value: String(ms) }], success: list, fail });
    }
  });
});
