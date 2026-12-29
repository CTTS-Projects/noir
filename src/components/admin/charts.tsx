"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { count, fullDay, number, shortDay, type Count } from "@/lib/admin";

const HEIGHT = 260;
const PAD = { top: 16, right: 12, bottom: 28, left: 40 };

/** Clean axis steps: 1, 2 or 5 times a power of ten, whole numbers only. */
function ticks(max: number) {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!);
  const top = Math.ceil(Math.max(max, 1) / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

export function DayChart({ title, days, unit }: { title: string; days: { at: number; value: number }[]; unit: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [table]);

  const scale = ticks(Math.max(...days.map((d) => d.value)));
  const top = scale[scale.length - 1];
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days.length > 1 ? (i / (days.length - 1)) * plotW : plotW / 2);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const line = days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join("");
  const area = `${line}L${x(days.length - 1).toFixed(1)} ${y(0)}L${x(0).toFixed(1)} ${y(0)}Z`;

  const labels = Math.max(2, Math.min(days.length, Math.floor(plotW / 96)));
  const labelled = new Set(Array.from({ length: labels }, (_, i) => Math.round((i / (labels - 1)) * (days.length - 1))));
  const here = at === null ? null : days[at];

  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left;
    setAt(Math.max(0, Math.min(days.length - 1, Math.round((px / plotW) * (days.length - 1)))));
  };
  const key = (e: React.KeyboardEvent) => {
    const last = days.length - 1;
    const now = at ?? last;
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[e.key];
    if (e.key === "Escape") return setAt(null);
    if (next === undefined) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(last, next)));
  };

  return (
    <section className="panel" aria-labelledby={id}>
      <div className="panel-head">
        <h2 id={id}>{title}</h2>
        <Button variant="ghost" size="sm" label={table ? "Show the chart" : "Show as a table"} onClick={() => setTable(!table)} />
      </div>
      {table ? (
        <div className="day-table" tabIndex={0} role="region" aria-labelledby={id}>
          <table>
            <thead><tr><th scope="col">Day</th><th scope="col">Visitors</th></tr></thead>
            <tbody>{[...days].reverse().map((d) => <tr key={d.at}><td>{fullDay(d.at)}</td><td>{number(d.value)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="chart" ref={box} style={{ height: HEIGHT }}>
          {width > 0 && (
            <svg
              width={width} height={HEIGHT} role="slider" tabIndex={0} aria-label={`${title}. Use the arrow keys to read each day.`}
              aria-valuemin={0} aria-valuemax={days.length - 1} aria-valuenow={at ?? days.length - 1}
              aria-valuetext={(() => { const d = here ?? days[days.length - 1]; return `${fullDay(d.at)}: ${count(d.value, unit)}`; })()}
              onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)}
              onKeyDown={key} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAt(days.length - 1)} onBlur={() => setAt(null)}
            >
              {scale.map((t) => (
                <g key={t}>
                  <line className={t ? "grid" : "base"} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
                  <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end">{number(t)}</text>
                </g>
              ))}
              {days.map((d, i) => labelled.has(i) && (
                <text key={d.at} x={x(i)} y={HEIGHT - 6} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}>{shortDay(d.at)}</text>
              ))}
              <path className="area" d={area} />
              <path className="line" d={line} />
              {here && at !== null && (
                <g>
                  <line className="cross" x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} />
                  <circle className="dot" cx={x(at)} cy={y(here.value)} r={5} />
                </g>
              )}
            </svg>
          )}
          {here && at !== null && (
            <div className="tip" style={x(at) > width / 2 ? { right: width - x(at) + 14, top: PAD.top } : { left: x(at) + 14, top: PAD.top }}>
              <strong>{count(here.value, unit)}</strong>
              <span>{fullDay(here.at)}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Horizontal bars, one hue. The value sits at the end of each bar, so nothing is hidden behind a hover. */
export function Bars({ title, note, items, of, empty }: { title: string; note?: string; items: Count[]; of?: number; empty: string }) {
  const max = of ?? Math.max(1, ...items.map((i) => i.value));
  const id = useId();
  return (
    <section className="panel" aria-labelledby={id}>
      <div className="panel-head"><h2 id={id}>{title}</h2></div>
      {note && <p className="note">{note}</p>}
      {items.some((i) => i.value > 0) ? (
        <ul className="bars">
          {items.map((i) => (
            <li key={i.label}>
              <span className="bar-label">{i.label}</span>
              <span className="bar-track">
                <span className="bar" style={{ width: `calc((100% - 6rem) * ${i.value / Math.max(max, 1)})` }} />
                <span className="bar-value">{number(i.value)}{of ? <small> {Math.round((i.value / Math.max(of, 1)) * 100)}%</small> : null}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="note">{empty}</p>}
    </section>
  );
}
