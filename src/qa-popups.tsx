import { createRoot } from 'react-dom/client';
import './design/tokens.css';
import './index.css';
import './themes/themes.css';
import { StageCtx } from './ui/kit';
import { Engine } from './game/engine';
import type { Settings } from './game/engine';
import { CARDS } from './game/data';
import { BuyDialog, BuildDialog, AuctionDialog, InspectDialog, ResultsDialog, CardDialog, JailDialog, TradeDialog, BankDialog, TradeOfferDialog } from './ui/Popups';

const q = new URLSearchParams(location.search);
const which = q.get('p') || 'buy';
const W = +(q.get('w') || 1024), H = +(q.get('h') || 576);

const mk = () => {
  const settings: Settings = { humanId: 'youssef', rounds: 30, installments: true, auctions: true, startCash: 12_000_000, countryId: 'eg' };
  const e = new Engine(settings);
  e.s.players.forEach((p, i) => { p.money = [12_000_000, 8_450_000, 5_200_000, 3_100_000][i] ?? 2_000_000; p.pos = [0, 7, 14, 21][i] ?? 0; });
  const props = Object.keys(e.s.props).map(Number);
  props.slice(0, 6).forEach((t, i) => { e.s.props[t].owner = i % 4; e.s.props[t].level = (i % 3) as 0 | 1 | 2; });
  e.s.round = 12; e.s.turn = 0; e.s.phase = 'decision';
  e.s.ranking = [1, 0, 2, 3];
  return { e, props };
};

const { e, props } = mk();
const owned = props.filter((t) => e.s.props[t].owner === 0);
let node: React.ReactNode = null;
if (which === 'buy') { e.s.popup = { type: 'buy', tile: props[6], deadline: Date.now() + 40000 }; node = <BuyDialog engine={e} />; }
if (which === 'build') { e.s.popup = { type: 'build', tile: owned[0] }; node = <BuildDialog engine={e} />; }
if (which === 'auction') { e.s.phase = 'auction'; e.s.auction = { tile: props[7], trigger: 1, start: 1_200_000, bid: 1_650_000, bidder: 1, withdrawn: [false, false, false, false], timeLeft: 11, maxTime: 15, status: 'live', message: 'مزايدة', bids: 4 }; node = <AuctionDialog engine={e} />; }
if (which === 'inspect') { node = <InspectDialog engine={e} tile={props[2]} onClose={() => {}} onBank={() => {}} />; }
if (which === 'results') { e.s.phase = 'over'; node = <ResultsDialog engine={e} onExit={() => {}} onRestart={() => {}} />; }
if (which === 'card') { e.s.card = { card: CARDS[2], id: 1 }; node = <CardDialog engine={e} />; }
if (which === 'jail') { e.s.popup = { type: 'jail', tries: 1, fee: 500_000, canPay: true, hasCard: false }; node = <JailDialog engine={e} onManage={() => {}} />; }
if (which === 'trade') { node = <TradeDialog engine={e} onClose={() => {}} />; }
if (which === 'tradeoffer') { e.s.popup = { type: 'trade', offer: { from: 1, to: 0, give: [props[4]], want: [props[0]], giveCash: 300_000, wantCash: 0 } }; node = <TradeOfferDialog engine={e} />; }
if (which === 'bank') { node = <BankDialog engine={e} focus={props[3]} onClose={() => {}} />; }

createRoot(document.getElementById('qa')!).render(
  <StageCtx.Provider value={{ w: W, h: H }}>
    <div dir="rtl" className="relative h-full w-full bg-[#14101d]">{node}</div>
  </StageCtx.Provider>,
);
