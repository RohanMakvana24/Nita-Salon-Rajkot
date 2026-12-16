'use client';

import React, { useEffect, useRef } from 'react';
import styles from './SalonLoadingScreen.module.css';

interface SalonLoadingScreenProps {
  onRevealStart: () => void;
  onComplete: () => void;
}

const LOGO = '/assets/aistudio/image_c97f946c.png';

function strandPath(i: number) {
  return `M -40 ${620 + i * 9} C ${300 - i * 7} ${540 + i * 5}, ${-40 + i * 9} ${-210 + i * 15}, 780 ${-50 - i * 6}`;
}

function SilkStrands() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      className={styles.strands}
      fill="none"
    >
      <defs>
        <linearGradient id="salon-silk" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#7b653b" />
          <stop offset=".32" stopColor="#ffdf99" />
          <stop offset=".52" stopColor="#b7975e" />
          <stop offset="1" stopColor="#657d56" stopOpacity="0" />
        </linearGradient>
        <g id="salon-lock" stroke="url(#salon-silk)">
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              d={strandPath(i)}
              vectorEffect="non-scaling-stroke"
              strokeWidth={i % 10 === 0 ? 1.2 : 0.65}
              opacity={i % 10 === 0 ? 0.8 : 0.32}
            />
          ))}
        </g>
      </defs>
      <use href="#salon-lock" />
      <use href="#salon-lock" transform="rotate(180 500 500)" />
    </svg>
  );
}

export function SalonLoadingScreen({ onRevealStart, onComplete }: SalonLoadingScreenProps) {
  const screen = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onRevealStart, onComplete });
  callbacks.current = { onRevealStart, onComplete };
  const completed = useRef(false);

  function skip() {
    if (completed.current) return;
    completed.current = true;
    callbacks.current.onRevealStart();
    callbacks.current.onComplete();
  }

  useEffect(() => {
    // CSS starts at first paint. Hydration may arrive after the intro has ended.
    const exit = screen.current?.getAnimations?.()[0];
    if (!exit || exit.playState === 'finished') {
      skip();
      return;
    }
    const fallback = window.setTimeout(skip, 3500);
    exit.addEventListener('finish', skip);
    return () => {
      window.clearTimeout(fallback);
      exit.removeEventListener('finish', skip);
    };
  }, []);

  return (
    <div
      className={styles.screen}
      ref={screen}
      onClick={skip}
      onKeyDown={(event) => {
        if (event.key === 'Escape') skip();
      }}
    >
      <SilkStrands />
      <div className={styles.signature} role="status" aria-label="Loading Nita's Salon">
        <div className={styles.mirror} aria-hidden="true">
          <div className={styles.halo} />
          {Array.from({ length: 18 }, (_, index) => (
            <span
              key={index}
              className={styles.spark}
              style={{
                rotate: `${index * 137.5}deg`,
                height: `${110 + (index % 7) * 19}%`,
                animationDelay: `${index * 43}ms`,
              }}
            />
          ))}
          <div className={styles.orbit} />
          <div className={styles.emblem}>
            <img src={LOGO} alt="" />
          </div>
        </div>
        <div className={styles.wordmark}>
          <img src={LOGO} alt="Nita's Salon" />
        </div>
        <p>Hair · Skin · Bridal Atelier</p>
      </div>
      <button type="button" className={styles.skip}>
        Skip intro <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
