import React, { useEffect, useMemo, useRef, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

const buildWave = (x: number, y: number, a: number, n = 11, h = 90) => {
  let d = `Q${x - h / 2} ${y + 2 * a} ${x - h} ${y}`;
  for (let i = 1; i < n; i++) {
    d += `T${x - h * (i + 1)} ${y}`;
  }
  return d;
};

const buildLeafPath = (t: number, y: number, a: number) =>
  `M150 ${t}H1105C1145 ${t} 1160 ${t + 25} 1148 ${t + 48}L1120 ${y}${buildWave(1120, y, a)}L106 ${t + 48}C96 ${t + 25} 110 ${t} 150 ${t}Z`;

interface PieceState {
  el: SVGGElement;
  i: number;
  state: 0 | 1 | 2;
  t: number;
  y: number;
  vy: number;
  s: number;
  q: number;
  qv: number;
  r: number;
  rv: number;
  done?: boolean;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [showText, setShowText] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pieceRefs = useRef<Array<SVGGElement | null>>([]);
  const dismissedRef = useRef(false);

  const topLettucePath = useMemo(() => buildLeafPath(637, 728, 24), []);
  const bottomLettucePath = useMemo(() => buildLeafPath(845, 946, 18), []);

  const triggerDismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      onFinish();
    }, 360);
  };

  useEffect(() => {
    document.getElementById('pre-splash')?.remove();
    const svg = svgRef.current;
    const pieces = pieceRefs.current.filter((el): el is SVGGElement => el !== null);
    if (!svg || pieces.length === 0) {
      onFinish();
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const timers: number[] = [];

    if (reducedMotion) {
      pieces.forEach((el) => {
        el.style.visibility = 'visible';
        el.style.transform = 'none';
      });
      setShowText(true);
      timers.push(window.setTimeout(triggerDismiss, 900));
    } else {
      const k = Math.max(0.1, svg.clientWidth / 1085);
      const G = 5500 / k;
      const STAG = 180;
      const BLANK = 400;
      const top = svg.getBoundingClientRect().top / k;

      const states: PieceState[] = pieces.map((el, i) => {
        const b = Number(el.dataset.b || 800);
        return {
          el,
          i,
          state: 0,
          t: BLANK + i * STAG,
          y: -(top + b - 95) - 40,
          vy: 0,
          s: 0,
          q: 0,
          qv: 0,
          r: (i % 2 ? 1 : -1) * (4 + ((i * 1.7) % 3)),
          rv: 0,
        };
      });

      const draw = (p: PieceState) => {
        p.el.style.transform = `translateY(${p.y}px) rotate(${p.r}deg) scale(${1 - p.s * 0.5 + p.q * 0.5},${1 + p.s - p.q})`;
      };
      states.forEach(draw);

      const land = (p: PieceState) => {
        const v = p.vy;
        p.y = 0;
        if (v * k > 180) {
          p.vy = -v * 0.32;
        } else {
          p.vy = 0;
          p.state = 2;
        }
        const imp = v * k * 0.0013;
        p.qv += imp;
        p.rv += (Math.random() - 0.5) * v * k * 0.02;
        for (let j = p.i - 1, f = 0.55; j >= 0; j--, f *= 0.55) {
          states[j].qv += imp * f;
        }
        if (p.i === states.length - 1 && !p.done) {
          p.done = true;
          timers.push(
            window.setTimeout(() => {
              setShowText(true);
              timers.push(window.setTimeout(triggerDismiss, 1300));
            }, 120)
          );
        }
      };

      const t0 = performance.now();
      let last = t0;

      const frame = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.033);
        last = now;

        for (const p of states) {
          if (p.state === 0 && now - t0 >= p.t) {
            p.state = 1;
            p.el.style.visibility = 'visible';
          }
          if (!p.state) continue;
          if (p.state === 1) {
            p.vy += G * dt;
            p.y += p.vy * dt;
            if (p.y >= 0) land(p);
          }
          const target = Math.min((Math.abs(p.vy) * k) / 7000, 0.1) * (p.state === 1 ? 1 : 0);
          p.s += (target - p.s) * Math.min(1, dt * 20);
          p.qv += (-260 * p.q - 14 * p.qv) * dt;
          p.q += p.qv * dt;
          p.rv += (-90 * p.r - 9 * p.rv) * dt;
          p.r += p.rv * dt;
          draw(p);
        }

        const allSettled = states.every(
          (p) =>
            p.state === 2 &&
            Math.abs(p.q) + Math.abs(p.qv) + Math.abs(p.r) + Math.abs(p.rv) < 0.01
        );

        if (allSettled) {
          states.forEach((p) => {
            p.el.style.transform = 'none';
          });
          return;
        }
        rafId = window.requestAnimationFrame(frame);
      };

      rafId = window.requestAnimationFrame(frame);
      // Hard safety timeout so splash never blocks indefinitely even on throttled tabs
      timers.push(window.setTimeout(triggerDismiss, 4000));
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pieceMeta = [
    { b: 1102, key: 'bottom-bun' },
    { b: 964, key: 'bottom-lettuce' },
    { b: 815, key: 'patty' },
    { b: 908, key: 'cheese' },
    { b: 752, key: 'top-lettuce' },
    { b: 768, key: 'sauce' },
    { b: 525, key: 'top-bun' },
  ];

  const pieceStyle: React.CSSProperties = {
    visibility: 'hidden',
    transformBox: 'fill-box',
    transformOrigin: '50% 100%',
  };

  return (
    <div
      data-testid="splash-screen"
      onClick={triggerDismiss}
      style={{
        transition: 'opacity 360ms ease',
        opacity: fadingOut ? 0 : 1,
        fontFamily: 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui, sans-serif',
      }}
      className="fixed inset-0 z-[100] bg-black grid place-items-center overflow-hidden select-none cursor-pointer"
      aria-label="Tramonto AI launch screen"
    >
      <main className="flex flex-col items-center text-center px-6">
        <svg
          ref={svgRef}
          viewBox="85 95 1085 1020"
          aria-label="Tramonto AI burger emblem"
          style={{
            width: 'min(64vw, 44vh, 360px)',
            height: 'auto',
            display: 'block',
            overflow: 'visible',
            stroke: '#000',
            strokeWidth: 30,
            strokeLinejoin: 'round',
            strokeLinecap: 'round',
            paintOrder: 'stroke',
          }}
        >
          <defs>
            <linearGradient id="splash-bun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffc700" />
              <stop offset=".45" stopColor="#ffa00a" />
              <stop offset="1" stopColor="#ff8400" />
            </linearGradient>
            <linearGradient id="splash-let" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4aee44" />
              <stop offset="1" stopColor="#76fa70" />
            </linearGradient>
            <linearGradient id="splash-pat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f21f45" />
              <stop offset="1" stopColor="#d70f36" />
            </linearGradient>
            <linearGradient id="splash-che" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff08a" />
              <stop offset="1" stopColor="#ffd54a" />
            </linearGradient>
          </defs>

          <g
            ref={(el) => {
              pieceRefs.current[0] = el;
            }}
            data-b={pieceMeta[0].b}
            style={pieceStyle}
          >
            <path
              fill="url(#splash-bun)"
              d="M122 925H1135L1135 950C1130 1050 1062 1100 940 1102H320C200 1100 126 1050 122 950Z"
            />
            <rect
              x="175"
              y="992"
              width="905"
              height="80"
              rx="40"
              fill="#ffb629"
              opacity=".55"
              stroke="none"
            />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[1] = el;
            }}
            data-b={pieceMeta[1].b}
            style={pieceStyle}
          >
            <path fill="url(#splash-let)" d={bottomLettucePath} />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[2] = el;
            }}
            data-b={pieceMeta[2].b}
            style={pieceStyle}
          >
            <rect x="123" y="700" width="1005" height="115" rx="42" fill="url(#splash-pat)" />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[3] = el;
            }}
            data-b={pieceMeta[3].b}
            style={pieceStyle}
          >
            <path fill="url(#splash-che)" d="M399 700H853L626 908Z" />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[4] = el;
            }}
            data-b={pieceMeta[4].b}
            style={pieceStyle}
          >
            <path fill="url(#splash-let)" d={topLettucePath} />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[5] = el;
            }}
            data-b={pieceMeta[5].b}
            style={pieceStyle}
          >
            <path
              fill="#ff2d3d"
              d="M161 558H1086A24 24 0 0 1 1086 606H272V745A20 20 0 0 1 232 745V606H161A24 24 0 0 1 161 558Z"
            />
          </g>

          <g
            ref={(el) => {
              pieceRefs.current[6] = el;
            }}
            data-b={pieceMeta[6].b}
            style={pieceStyle}
          >
            <path
              fill="url(#splash-bun)"
              d="M100 478C112 300 265 150 430 128C500 118 560 122 640 122C900 122 1125 255 1155 478C1157 506 1134 525 1105 525H146C120 525 99 506 100 478Z"
            />
            <path
              d="M150 440C175 320 270 215 400 168"
              fill="none"
              stroke="#ffd34d"
              strokeWidth="22"
              opacity=".55"
            />
            <path
              d="M325 305L368 267M600 305L643 267M875 305L915 267M465 383L505 423M745 383L785 423"
              fill="none"
              strokeWidth="34"
            />
          </g>
        </svg>

        <h1
          style={{
            marginTop: 'clamp(14px, 3vh, 28px)',
            fontSize: 'clamp(30px, 7.5vmin, 56px)',
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: '-0.01em',
            color: '#ffffff',
            opacity: showText ? 1 : 0,
            transform: showText ? 'none' : 'translateY(12px)',
            transition: 'opacity 500ms ease, transform 500ms cubic-bezier(.2,.8,.2,1)',
          }}
        >
          Tramonto{' '}
          <span
            style={{
              background: 'linear-gradient(180deg, #ffc800, #ff8a00)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            AI
          </span>
        </h1>
        <p
          style={{
            marginTop: '12px',
            fontSize: 'clamp(12px, 2.4vmin, 16px)',
            letterSpacing: '0.06em',
            color: '#8a8a8a',
            opacity: showText ? 1 : 0,
            transform: showText ? 'none' : 'translateY(12px)',
            transition: 'opacity 500ms ease 150ms, transform 500ms cubic-bezier(.2,.8,.2,1) 150ms',
          }}
        >
          Made by Jon Ramadani
        </p>
      </main>
    </div>
  );
}
