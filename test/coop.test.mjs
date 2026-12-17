import CoopController from '../js/coopController.js';
import { COOP_ENDPOINT, roomEndpoint } from '../js/coopClient.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import Campaign, { LEVELS } from '../js/levels.js';
import UI from '../js/ui.js';
import { mapLayout } from '../js/levelMap.js';
import { installFriendRank } from '../js/coopRank.js';
import ScoreManager from '../js/scoreManager.js';

const campaign = new Campaign();
const stats = { errors: 0, hintsUsed: 0, maxCombo: 7, time: 11, coop: true };
assert.equal(campaign.complete(1, 'timed', stats).first, true);
assert.equal(campaign.timed.records[1].bestTime, undefined);
assert.equal(campaign.complete(1, 'timed', { ...stats, time: 28, coop: false }).first, false);
assert.equal(campaign.timed.records[1].bestTime, 28);
assert.equal(campaign.timed.records[1].coop.bestTime, 11);
assert.equal(campaign.untimed.next, 1);
const ui = new UI(320, 568, { top: 64, bottom: 0 });
ui.setGameMode('timed');
ui.campaign = campaign;
ui.initMenu();
ui.openMap();
ui.mapDetail = LEVELS[1];
assert.equal(mapLayout(ui).invite, null);
let choice;
ui.onInvite = level => { choice = level; };
const { enter, invite } = mapLayout(ui);
assert.ok(enter.x + enter.width < invite.x && invite.height >= 44);
ui.handleMapClick(invite.x + 10, invite.y + 10);
assert.equal(choice, 2);
ui.mapDetail = LEVELS[2];
assert.ok(!mapLayout(ui).buttons.some(b => b.id === 'invite'));
console.log('Co-op: level gating, single first-clear bonus, separate best times passed');

const scores = new ScoreManager();
scores.recordScore(1, 10, 12.34, 'coop_timed');
assert.equal(scores.getHighScore(1, 'timed'), null);
assert.equal(scores.getHighScore(1, 'coop_untimed'), null);
let listener, granted = false, authorizations = 0, reads = 0, writes = 0;
const labels = [], records = new Map();
const canvas = { getContext: () => ({ clearRect() { labels.length = 0; }, fillText(value) { labels.push(value); } }) };
const user = (nickname, value) => ({ nickname, KVDataList: [{ key: 'coop_timed_1', value }] });
globalThis.wx = {
  authorize({ scope, success, fail }) {
    assert.equal(scope, 'scope.WxFriendInteraction');
    authorizations++;
    if (granted) success();
    else fail();
  },
  getOpenDataContext: () => ({ canvas, postMessage: msg => listener(msg) }),
  onMessage(fn) { listener = fn; },
  getSharedCanvas: () => canvas,
  getFriendCloudStorage({ success }) {
    reads++;
    success({ data: [user('B', '5550'), user('X', 'bad'), user('A', '2300')] });
  },
  getUserCloudStorage({ keyList, success }) {
    success({ KVDataList: [{ key: keyList[0], value: records.get(keyList[0]) }] });
  },
  setUserCloudStorage({ KVDataList, success }) {
    writes++;
    for (const { key, value } of KVDataList) records.set(key, value);
    success();
  },
  removeUserCloudStorage({ keyList, success }) {
    records.delete(keyList[0]);
    success();
  }
};
runInNewContext(readFileSync(new URL('../openDataContext/index.js', import.meta.url), 'utf8'), { wx });
installFriendRank(ui, scores);
const click = id => ui.modalButtons.find(b => b.id === id).action();
ui.onFriends('timed', 1);
assert.equal(authorizations, 0);
click('view');
assert.equal(reads, 0);
granted = true;
ui.onFriends('timed', 1);
click('view');
assert.equal(writes, 0);
assert.deepEqual(labels, ['1    A', '2.30 秒', '2    B', '5.55 秒']);
ui.onFriends('timed', 1);
click('sync');
assert.equal(records.get('coop_timed_1'), '12340');
records.set('coop_timed_1', '10000');
ui.onFriends('timed', 1);
click('sync');
assert.equal(writes, 1);
click('removeRank');
click('confirm');
assert.equal(records.size, 0);
delete globalThis.wx;
console.log('Co-op friend rank: explicit consent, read-only, faster time retained and withdrawal passed');

const room = 'a'.repeat(48);
assert.equal(COOP_ENDPOINT, 'wss://find100.helloxjn.com/find100/coop');
for (const version of ['develop', 'trial', 'release']) {
  globalThis.wx = {
    getDeviceInfo: () => ({ platform: 'ios' }),
    getAccountInfoSync: () => ({ miniProgram: { envVersion: version } }),
    connectSocket() {}, shareAppMessage() {},
    showModal: () => assert.fail('Invites must never prompt for an IP address')
  };
  const phone = new UI(393, 852);
  phone.setGameMode('timed');
  phone.campaign = campaign;
  phone.initMenu();
  let started = 0;
  const controller = new CoopController({
    ui: phone, campaign, gameManager: { pauseTimer() {} },
    startGame(count, level) {
      assert.deepEqual([count, level], [35, 2]);
      started++;
      phone.initGame();
    }
  });
  let hosted = 0;
  controller.host = () => { hosted++; };
  assert.equal(controller.endpoint, COOP_ENDPOINT);
  phone.buttons.find(b => b.id === 'start').action();
  assert.equal(started, 0);
  assert.equal(hosted, 0);
  const entry = mapLayout(phone).buttons.find(b => b.id === 'invite');
  phone.beginHomePress(entry.x + 10, entry.y + 10);
  phone.releaseHomePress(entry.x + 10, entry.y + 10);
  assert.equal(started, 1);
  assert.equal(hosted, 1);
  assert.equal(phone.mapDetail, null);
  phone.onInvite();
  assert.equal(hosted, 2);
  assert.equal(started, 1, 'An invitation from pause must keep the current board');
  const guestUI = new UI(375, 812);
  const guestController = new CoopController({ ui: guestUI, gameManager: {}, backToMenu() {} });
  let joined;
  guestController.open = (role, request) => { joined = { role, request }; };
  wx.getLaunchOptionsSync = () => ({ query: { coop: room, server: 'ws://example.invalid' } });
  guestController.launch();
  guestUI.modalButtons[0].action();
  assert.equal(guestController.endpoint, COOP_ENDPOINT);
  assert.deepEqual(joined, { role: 'guest', request: { type: 'join', room } });
  wx.getDeviceInfo = () => ({ platform: 'devtools' });
  assert.equal(roomEndpoint(), COOP_ENDPOINT);
  delete globalThis.wx;
}
console.log('WeChat invitations: automatic trusted WSS endpoint for host and guest, including pause');
