// The share payload carries only a room ID. Both seats always use the same trusted service.
export const COOP_ENDPOINT = 'wss://find100.helloxjn.com/find100/coop';

export function roomEndpoint() {
  if (typeof wx !== 'undefined') return wx.connectSocket ? COOP_ENDPOINT : '';
  if (typeof window === 'undefined' || !window.WebSocket) return '';
  if (window.find100Preview) {
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/coop';
  }
  return COOP_ENDPOINT;
}

export function invitation() {
  if (typeof wx !== 'undefined') return wx.getLaunchOptionsSync?.()?.query?.coop;
  if (typeof window !== 'undefined') return new URLSearchParams(location.hash.slice(1)).get('coop');
}

// A share link only carries the room ID. Seat credentials stay on the current device in memory.
export default class CoopClient {
  constructor(url, onMessage, onRetry) {
    this.url = url;
    this.onMessage = onMessage;
    this.onRetry = onRetry;
    this.wechat = typeof wx !== 'undefined';
    this.attempt = 0;
  }

  connect(request) {
    const retry = () => {
      if (!this.credentials || ++this.attempt > 8) {
        this.onMessage({ type: 'error', reason: 'network' });
        return;
      }
      this.retry = setTimeout(() => this.connect(this.credentials), Math.min(3000, this.attempt * 500));
      this.onRetry();
    };
    let socket;
    try {
      socket = this.wechat ? wx.connectSocket({ url: this.url, tcpNoDelay: true, complete() {} })
        : new WebSocket(this.url);
    } catch { retry(); return; }
    if (!socket || (this.wechat && !socket.onOpen)) { retry(); return; }
    this.socket = socket;
    const lost = () => {
      if (this.socket !== socket) return;
      this.disconnect();
      retry();
    };
    const watch = () => {
      clearTimeout(this.deadline);
      this.deadline = setTimeout(lost, 12000);
    };
    watch();
    const open = () => {
      if (this.socket !== socket) return;
      this.ready = true;
      this.send(request);
    };
    const receive = event => {
      if (this.socket !== socket) return;
      let m;
      try { m = JSON.parse(event.data); } catch { lost(); return; }
      watch();
      if (m.type === 'joined') {
        this.attempt = 0;
        this.credentials = { type: 'resume', role: m.role, room: m.room, key: m.key };
      }
      this.onMessage(m);
    };
    if (this.wechat) {
      socket.onOpen(open);
      socket.onMessage(receive);
      socket.onError(lost);
      socket.onClose(lost);
    } else {
      socket.onopen = open;
      socket.onmessage = receive;
      socket.onclose = socket.onerror = lost;
    }
  }

  send(msg) {
    if (!this.ready) return;
    const data = JSON.stringify(msg);
    try {
      this.socket.send(this.wechat ? { data } : data);
    } catch {
      // Close/error events and the liveness timeout handle recovery.
    }
  }

  disconnect() {
    clearTimeout(this.retry);
    clearTimeout(this.deadline);
    const socket = this.socket;
    this.socket = null;
    this.ready = false;
    if (socket) {
      try { socket.close(); } catch { /* already closed */ }
    }
  }

  leave() {
    this.send({ type: 'leave' });
    this.disconnect();
  }
}
