import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { NexusState } from '@nexus/core';

/* Design grid: 996 x 560 */
const W = 996;
const H = 560;
const r = (x: number, y: number, w: number, h: number): CSSProperties =>
  ({
    '--x': `${(x / W) * 100}%`,
    '--y': `${(y / H) * 100}%`,
    '--w': `${(w / W) * 100}%`,
    '--h': `${(h / H) * 100}%`,
  }) as CSSProperties;

const rnd = (n: number) => Math.floor(Math.random() * n);
const CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789<>/{}[]=;:._-';
const rstr = (n: number) => Array.from({ length: n }, () => CHARS[rnd(CHARS.length)]).join('');
const bin = (n: number) => Array.from({ length: n }, () => rnd(2)).join('');

function targetAmp(state: NexusState): number {
  switch (state) {
    case 'speaking': return 1;
    case 'listening': return 0.9;
    case 'processing':
    case 'planning':
    case 'executing': return 0.55;
    case 'error':
    case 'emergency-stopped': return 0.05;
    default: return 0.12;
  }
}

function HudCanvas({ mode, step = 3, ampRef }: { mode: 'wave' | 'bars'; step?: number; ampRef: React.MutableRefObject<number> }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const fit = () => {
      canvas.width = Math.max(1, canvas.clientWidth * dpr);
      canvas.height = Math.max(1, canvas.clientHeight * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    let cur = 0.12;
    let raf = 0;
    const draw = (t: number) => {
      cur += (ampRef.current - cur) * 0.08;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#d9d9d9';
      ctx.fillStyle = '#d9d9d9';
      ctx.lineWidth = dpr;

      if (mode === 'wave') {
        ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const k = x / w;
          const y =
            h / 2 +
            Math.sin(k * 40 + t / 400) * h * 0.2 * cur * Math.sin(k * 7 + t / 900) +
            Math.sin(k * 110 + t / 200) * h * 0.1 * cur;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        const gap = step * dpr;
        for (let x = 0; x < w; x += gap) {
          const k = x / w;
          const env = 0.25 + 0.75 * Math.abs(Math.sin(k * 9 + t / 1200)) * Math.abs(Math.sin(k * 3.1 + t / 700));
          const hgt = Math.max(2 * dpr, env * cur * h * (0.6 + 0.4 * Math.sin(x * 12.9 + t / 160)));
          ctx.fillRect(x, (h - hgt) / 2, dpr, hgt);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [mode, step, ampRef]);

  return <canvas ref={ref} className="hud-canvas" />;
}

const NumRow = () => (
  <>
    <span>74</span>
    <span>63</span>
    <span>3376660607676</span>
    <span>◔</span>
    <span>74444</span>
  </>
);

const Icons = () => (
  <span className="hud-icons">
    <i>✦</i>
    <i>⌖</i>
    <i>◉</i>
  </span>
);

export default function HudFrame({ state, children }: { state: NexusState; children: ReactNode }) {
  const ampRef = useRef(targetAmp(state));
  ampRef.current = targetAmp(state);

  const [s, setS] = useState({ n1: 74, n2: 63, n4: 74444, p: 8, dial: '44/5', b1: '', b2: '', cols: '', load: 30 });
  const termLines = useMemo(() => Array.from({ length: 22 }, () => rstr(14 + rnd(28))), []);

  useEffect(() => {
    const tick = () =>
      setS((prev) => ({
        n1: 50 + rnd(50),
        n2: 40 + rnd(40),
        n4: 70000 + rnd(9999),
        p: 5 + rnd(60),
        dial: `${rnd(99)}/${rnd(9)}`,
        b1: Array.from({ length: 5 }, () => bin(20)).join('\n'),
        b2: Array.from({ length: 5 }, () => bin(20)).join('\n'),
        cols: Array.from({ length: 12 }, () => `${rstr(4)}   ${rnd(900)}  ${rnd(90)}  ${rstr(8)}`).join('\n'),
        load: (prev.load + 6) % 101,
      }));
    tick();
    const id = window.setInterval(tick, 1500);
    return () => window.clearInterval(id);
  }, []);

  const gaugeOn = Math.round(6 + targetAmp(state) * 28);

  return (
    <div className="hud-frame" data-state={state}>
      <div className="hud-abs hud-deco hud-topnums" style={r(6, 8, 520, 22)}>
        <Icons />
        <span>{s.n1}</span>
        <span>{s.n2}</span>
        <span>3376660607676</span>
        <span>◔</span>
        <span>{s.n4}</span>
      </div>
      <div className="hud-abs hud-deco hud-topprog" style={r(418, 12, 270, 12)}>
        <i style={{ width: `${s.p}%` }} />
      </div>

      <div className="hud-abs hud-deco hud-term" style={r(6, 32, 184, 140)}>
        <div className="hud-tiny">
          <div className="hud-scroll">
            {[...termLines, ...termLines].map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="hud-abs hud-deco hud-tbl" style={r(6, 198, 156, 100)}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={i === 2 ? 'hl' : ''}><span>jhjkkjk</span><span>565 56</span><span>jkjkjkjhkjhk</span></div>
        ))}
      </div>
      <div className="hud-abs hud-deco hud-tbl" style={r(6, 322, 156, 100)}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={i === 2 ? 'hl' : ''}><span>jhjkkjk</span><span>565 56</span><span>jkjkjkjhkjhk</span></div>
        ))}
      </div>
      <div className="hud-abs hud-deco hud-gauge" style={r(132, 198, 14, 220)}>
        {Array.from({ length: 40 }, (_, i) => (
          <i key={i} style={{ opacity: i < gaugeOn ? 1 : 0.08 }} />
        ))}
      </div>
      <div className="hud-abs hud-deco hud-ruler" style={r(166, 198, 8, 220)} />

      <div className="hud-abs hud-center" style={r(200, 32, 658, 375)}>
        <div className="hud-dots" />
        <svg className="hud-outline" viewBox="0 0 658 375" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            fill="none"
            stroke="#d9d9d9"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
            points="0,0 603,0 603,60 657,110 657,360 440,360 420,375 370,375 350,360 0,360 0,76 8,66 8,28 0,18"
          />
        </svg>
        <div className="hud-slot">{children}</div>
      </div>
      <div className="hud-abs hud-deco hud-dial" style={r(351, 400, 28, 28)}>49 %</div>

      <div className="hud-abs hud-deco hud-ring" style={r(824, 10, 124, 124)}>
        <svg viewBox="-60 -60 120 120" fill="none" stroke="#d9d9d9">
          <circle r="56" strokeWidth="7" strokeDasharray="40 9 12 5 70 7" />
          <circle r="46" strokeWidth="1" />
          <circle r="34" strokeWidth="2" strokeDasharray="3 3" />
          <g strokeWidth=".8">
            <line x1="0" y1="-30" x2="0" y2="30" /><line x1="-30" y1="0" x2="30" y2="0" />
            <line x1="-21" y1="-21" x2="21" y2="21" /><line x1="-21" y1="21" x2="21" y2="-21" />
          </g>
          <circle r="6" fill="#d9d9d9" />
        </svg>
      </div>
      <div className="hud-abs hud-deco hud-ring rev" style={r(876, 142, 80, 80)}>
        <svg viewBox="-40 -40 80 80" fill="none" stroke="#d9d9d9">
          <circle r="36" strokeWidth="6" strokeDasharray="6 2 14 3 4 3" />
          <circle r="26" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle r="16" strokeWidth="3" strokeDasharray="10 4" />
          <circle r="5" fill="#d9d9d9" />
        </svg>
      </div>
      <div className="hud-abs hud-deco hud-ruler" style={r(967, 14, 8, 205)} />
      <div className="hud-abs hud-deco hud-dial big" style={r(846, 255, 40, 40)}>{s.dial}</div>
      <div className="hud-abs hud-deco hud-tiny" style={r(905, 252, 90, 40)}>{s.b1}</div>
      <div className="hud-abs hud-deco hud-tiny" style={r(790, 300, 90, 44)}>{s.b2}</div>
      <div className="hud-abs hud-deco hud-tiny" style={r(878, 306, 100, 100)}>{s.cols}</div>
      <div className="hud-abs hud-deco hud-smallrate" style={r(741, 350, 122, 52)}>
        <div className="hud-tiny">Rate count</div>
        <div className="hud-smallrate-cv"><HudCanvas mode="bars" step={3} ampRef={ampRef} /></div>
      </div>

      <div className="hud-abs hud-deco hud-numsrow" style={r(180, 424, 360, 18)}><NumRow /></div>
      <div className="hud-abs hud-tab hud-keep" style={r(10, 428, 158, 16)}>AUDIO DATA LOADING · {state.toUpperCase()}</div>
      <div className="hud-abs hud-box hud-wave hud-keep" style={r(10, 446, 365, 79)}>
        <HudCanvas mode="wave" ampRef={ampRef} />
      </div>
      <div className="hud-abs hud-box hud-load hud-keep" style={r(10, 529, 365, 22)}>
        <div style={{ width: `${s.load}%` }} />
      </div>

      <div className="hud-abs hud-box hud-rate hud-keep" style={r(388, 446, 258, 104)}>
        <div className="hud-rate-title">Rate count</div>
        <div className="hud-dash" />
        <div className="hud-rate-cv"><HudCanvas mode="bars" step={3} ampRef={ampRef} /></div>
        <div className="hud-rate-nums"><NumRow /></div>
      </div>
      <div className="hud-abs hud-box hud-rate hud-keep" style={r(656, 418, 324, 132)}>
        <div className="hud-rate-title">Rate count</div>
        <div className="hud-dash" />
        <div className="hud-rate-cv"><HudCanvas mode="bars" step={4} ampRef={ampRef} /></div>
        <div className="hud-rate-nums"><NumRow /></div>
      </div>
    </div>
  );
}
