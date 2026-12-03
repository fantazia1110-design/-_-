import type { Engine, Player } from './engine';

/** هل اللاعب ده «أنا» على الجهاز ده؟ أونلاين: مقعدي بس (الخصم البشري مش «أنا»). محلي: أي لاعب بشري زي ما كان. */
export function isMine(engine: Engine, p: Player | undefined | null): boolean {
  if (!p) return false;
  return engine.mode === 'online' ? p.idx === engine.human.idx : !!p.human;
}
