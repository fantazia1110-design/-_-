/* =========================================================================
   طبقة الشبكة للأونلاين — Multiplayer transport
   -------------------------------------------------------------------------
   ملاحظة صريحة: GitHub Pages استضافة ثابتة (static hosting) ولا يمكنها
   تشغيل خادم مباريات. لذلك هذا الملف لا "ي pretending" وجود اتصال:
   - إذا لم يتم ضبط `VITE_MULTIPLAYER_URL` فالاتصال غير متاح فعليًا،
     والواجهة تعرض حالة "الخادم غير مكوّن" ولا تسمح ببدء المباراة.
   - عند ضبط المتغير، يتم إنشاء WebSocket حقيقي بالبروتوكول الموضّح أدناه،
     وأي فشل اتصال يظهر كخطأ حقيقي، لا كنجاح وهمي.
   ========================================================================= */

import type { CharId } from '../game/data';

/* ------------------------------- البروتوكول ------------------------------- */
/** رسائل العميل → الخادم */
export type ClientMessage =
  | { t: 'create_room'; name: string; charId: CharId }
  | { t: 'join_room'; code: string; name: string; charId: CharId }
  | { t: 'ready'; ready: boolean }
  | { t: 'add_bot'; charId: CharId; level: 'easy' | 'medium' | 'hard' }
  | { t: 'remove_player'; id: string }
  | { t: 'start' }
  | { t: 'action'; action: 'roll' | 'buy' | 'install' | 'auction' | 'build'; payload?: unknown }
  | { t: 'leave' };

/** رسائل الخادم → العميل */
export type ServerMessage =
  | { t: 'room'; room: RoomSnapshot; youId: string }
  | { t: 'error'; message: string }
  | { t: 'game_start'; seed: number; settings: unknown }
  | { t: 'state'; state: unknown };

export interface RemotePlayer {
  id: string;
  name: string;
  charId: CharId;
  ready: boolean;
  isHost: boolean;
  isBot: boolean;
}

export interface RoomSnapshot {
  code: string;
  hostId: string;
  maxPlayers: number;
  players: RemotePlayer[];
  status: 'lobby' | 'playing' | 'finished';
}

export type ConnectionState = 'unconfigured' | 'idle' | 'connecting' | 'connected' | 'error';

/* ------------------------------- الإعدادات ------------------------------- */

/** ضع رابط خادم الـ WebSocket في متغير البيئة VITE_MULTIPLAYER_URL */
const RAW_URL = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MULTIPLAYER_URL;
export const MULTIPLAYER_URL: string = (RAW_URL ?? '').trim();

/** هل يوجد خادم مباريات حقيقي مكوَّن؟ */
export const isMultiplayerConfigured = () => MULTIPLAYER_URL.length > 0;

/* -------------------------------- العميل -------------------------------- */

export interface MultiplayerClient {
  readonly state: ConnectionState;
  createRoom(name: string, charId: CharId): void;
  joinRoom(code: string, name: string, charId: CharId): void;
  setReady(ready: boolean): void;
  addBot(charId: CharId, level: 'easy' | 'medium' | 'hard'): void;
  start(): void;
  leave(): void;
  onSnapshot(cb: (room: RoomSnapshot, youId: string) => void): () => void;
  onError(cb: (message: string) => void): () => void;
  onState(cb: (state: ConnectionState) => void): () => void;
}

class WebSocketClient implements MultiplayerClient {
  state: ConnectionState = 'idle';
  private ws: WebSocket | null = null;
  private snapCbs = new Set<(room: RoomSnapshot, youId: string) => void>();
  private errCbs = new Set<(message: string) => void>();
  private stateCbs = new Set<(s: ConnectionState) => void>();

  constructor(private url: string) {}

  private setState(s: ConnectionState) {
    this.state = s;
    this.stateCbs.forEach((f) => f(s));
  }

  private connect(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return Promise.resolve(this.ws);
    this.setState('connecting');
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onopen = () => { this.setState('connected'); resolve(ws); };
      ws.onerror = () => {
        this.setState('error');
        this.errCbs.forEach((f) => f('تعذّر الاتصال بخادم المباريات. تأكد من تشغيل الخادم وأن الرابط صحيح.'));
        reject(new Error('ws error'));
      };
      ws.onclose = () => { if (this.state !== 'error') this.setState('idle'); };
      ws.onmessage = (ev) => {
        let msg: ServerMessage;
        try { msg = JSON.parse(String(ev.data)) as ServerMessage; } catch { return; }
        if (msg.t === 'room') this.snapCbs.forEach((f) => f(msg.room, msg.youId));
        else if (msg.t === 'error') this.errCbs.forEach((f) => f(msg.message));
      };
    });
  }

  private send(msg: ClientMessage) {
    void this.connect().then((ws) => ws.send(JSON.stringify(msg))).catch(() => { /* الخطأ ظهر بالفعل */ });
  }

  createRoom(name: string, charId: CharId) { this.send({ t: 'create_room', name, charId }); }
  joinRoom(code: string, name: string, charId: CharId) { this.send({ t: 'join_room', code, name, charId }); }
  setReady(ready: boolean) { this.send({ t: 'ready', ready }); }
  addBot(charId: CharId, level: 'easy' | 'medium' | 'hard') { this.send({ t: 'add_bot', charId, level }); }
  start() { this.send({ t: 'start' }); }
  leave() { if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: 'leave' })); this.ws?.close(); this.ws = null; this.setState('idle'); }

  onSnapshot(cb: (room: RoomSnapshot, youId: string) => void) { this.snapCbs.add(cb); return () => this.snapCbs.delete(cb); }
  onError(cb: (message: string) => void) { this.errCbs.add(cb); return () => this.errCbs.delete(cb); }
  onState(cb: (s: ConnectionState) => void) { this.stateCbs.add(cb); return () => this.stateCbs.delete(cb); }
}

/**
 * يُرجع عميل حقيقي فقط لو كان `VITE_MULTIPLAYER_URL` مضبوطًا.
 * غير ذلك يُرجع null — وبالتالي الواجهة لا تعرض أي حالة اتصال ناجحة.
 */
export function createMultiplayerClient(): MultiplayerClient | null {
  if (!isMultiplayerConfigured()) return null;
  return new WebSocketClient(MULTIPLAYER_URL);
}
