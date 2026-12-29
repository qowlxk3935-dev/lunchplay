// One host relays the world. Tabs on the same origin can also play offline.
const HOST = 'host';
const GUEST_PREFIX = 'lp-driver-';
const ID_PATTERN = /^[a-f0-9]{20}$/;
const MAX_PACKET = 16_384;
const MAX_PENDING = 64 * 1024;

function guestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('');
}

export function createNetwork({ onJoin, onLeave, onData, onStatus }) {
  const links = new Map();
  let self, channel, peer, heartbeat, probeTimeout, connectTimeout, reconnect;
  let closed = false;
  let signalStatus;
  let retries = 0;

  function status(code) {
    if (signalStatus === code) return;
    signalStatus = code;
    onStatus(code);
  }

  function write(id, packet, transient = false) {
    const link = links.get(id);
    if (!link) return;
    const conn = link.conn;
    if (!conn) {
      channel.postMessage({ from: self, to: id, packet });
      return;
    }
    // Don't queue old frames behind a slow connection. Reliable events still go through.
    const pending = conn.dataChannel?.bufferedAmount || 0;
    if (transient && pending > MAX_PENDING) return;
    if (!conn.open || pending > MAX_PENDING * 8) {
      disconnect(id);
      return;
    }
    conn.send(packet);
  }

  function send(id, data) {
    const packet = JSON.stringify(data);
    if (packet?.length <= MAX_PACKET) write(id, packet, data.type === 'drive' || data.type === 'frame');
  }

  function broadcast(data, recipients) {
    const packet = JSON.stringify(data);
    if (packet?.length > MAX_PACKET) return;
    for (const id of recipients) write(id, packet, data.type === 'frame');
  }

  function disconnect(id) {
    const link = links.get(id);
    if (!link) return;
    links.delete(id);
    if (link.conn) link.conn.close();
    else channel.postMessage({ from: self, to: id, packet: 'bye' });
    if (!closed) onLeave(id);
  }

  function receive(id, conn, packet) {
    const link = links.get(id);
    if (!link || link.conn !== conn || typeof packet !== 'string' || packet.length > MAX_PACKET) return;
    link.lastSeen = performance.now();
    if (packet === 'bye') return disconnect(id);
    if (packet === 'ping') return;
    let data;
    try {
      data = JSON.parse(packet);
    } catch {
      return;
    }
    if (data && typeof data === 'object' && !Array.isArray(data)) onData(id, data);
  }

  function attach(id, conn) {
    if (closed || links.has(id)) return conn?.close();
    links.set(id, { conn, lastSeen: performance.now() });
    if (id === HOST) {
      clearTimeout(connectTimeout);
      status('online');
    }
    onJoin(id);
  }

  function wire(conn, id) {
    const timeout = setTimeout(() => conn.close(), 20_000);
    const lost = () => {
      clearTimeout(timeout);
      if (links.get(id)?.conn === conn) disconnect(id);
    };
    conn.on('open', () => {
      clearTimeout(timeout);
      attach(id, conn);
    });
    conn.on('data', (packet) => receive(id, conn, packet));
    conn.on('close', lost);
    conn.on('error', lost);
  }

  function unavailable() {
    if (closed) return;
    if (self === HOST) {
      status('local');
    } else if (!links.has(HOST)) {
      close();
      status('failed');
    }
  }

  function signal(room) {
    if (closed) return;
    const hosting = self === HOST;
    try {
      peer = new Peer(hosting ? room : GUEST_PREFIX + self);
    } catch {
      return unavailable();
    }
    peer.on('open', () => {
      if (closed) return;
      clearTimeout(reconnect);
      if (hosting) {
        clearTimeout(connectTimeout);
        retries = 0;
        status('online');
      } else {
        const conn = peer.connect(room, { reliable: true, serialization: 'raw' });
        if (conn) wire(conn, HOST);
        else unavailable();
      }
    });
    peer.on('connection', (conn) => {
      const id = conn.peer.slice(GUEST_PREFIX.length);
      if (
        !hosting ||
        closed ||
        conn.serialization !== 'raw' ||
        !conn.peer.startsWith(GUEST_PREFIX) ||
        !ID_PATTERN.test(id)
      ) {
        conn.close();
        return;
      }
      wire(conn, id);
    });
    peer.on('error', () => {
      if (!peer.open || !hosting) unavailable();
    });
    peer.on('disconnected', () => {
      if (closed || !hosting) return;
      unavailable();
      clearTimeout(reconnect);
      if (retries >= 3) return;
      reconnect = setTimeout(
        () => {
          if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect();
        },
        2000 * 2 ** retries
      );
      retries++;
    });
  }

  function start(roomId, hosting) {
    if (closed || self) return;
    if (!ID_PATTERN.test(roomId)) return status('failed');
    self = hosting ? HOST : guestId();
    const room = 'lp-race-' + roomId;
    status('connecting');
    connectTimeout = setTimeout(unavailable, hosting ? 10_000 : 20_000);
    heartbeat = setInterval(() => {
      for (const [id, link] of links) {
        if (performance.now() - link.lastSeen > 15_000) disconnect(id);
        else write(id, 'ping');
      }
    }, 2000);

    // Probe before opening WebRTC, so the host never registers a driver twice.
    try {
      channel = new BroadcastChannel(room);
    } catch {
      return signal(room);
    }
    channel.onmessage = ({ data }) => {
      if (!channel || closed || data?.to !== self) return;
      const { from, packet } = data;
      if (hosting && ID_PATTERN.test(from)) {
        if (packet === 'probe') {
          channel.postMessage({ from: HOST, to: from, packet: 'offer' });
        } else if (packet === 'join') {
          attach(from, null);
        } else receive(from, null, packet);
      } else if (!hosting && from === HOST) {
        if (packet === 'offer' && !links.has(HOST)) {
          clearTimeout(probeTimeout);
          channel.postMessage({ from: self, to: HOST, packet: 'join' });
          attach(HOST, null);
        } else receive(HOST, null, packet);
      }
    };
    if (hosting) return signal(room);
    channel.postMessage({ from: self, to: HOST, packet: 'probe' });
    probeTimeout = setTimeout(() => {
      channel.close();
      channel = null;
      signal(room);
    }, 350);
  }

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(probeTimeout);
    clearTimeout(connectTimeout);
    clearTimeout(reconnect);
    clearInterval(heartbeat);
    for (const id of links.keys()) disconnect(id);
    channel?.close();
    peer?.destroy();
  }

  return {
    host: (id) => start(id, true),
    join: (id) => start(id, false),
    send,
    broadcast,
    disconnect,
    close,
  };
}
