import { createRoot } from 'react-dom/client';
import './index.css';
import { OnlineHub } from './screens/OnlineHub';
import { StageCtx } from './ui/kit';
function T() {
  return <StageCtx.Provider value={{ w: innerWidth, h: innerHeight }}><div style={{ position: 'fixed', inset: 0 }}><OnlineHub onBack={() => {}} onStart={() => {}} /></div></StageCtx.Provider>;
}
createRoot(document.getElementById('root')!).render(<T />);
