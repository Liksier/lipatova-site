import { useEffect, useState } from 'react';
import { schedule } from '../config/content';
import { Container, SectionHead } from './common';

const AXIS_FROM = 6;
const AXIS_TO = 22;

function moscowNow() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));
  return { day: (d.getDay() + 6) % 7, hour: d.getHours() + d.getMinutes() / 60 };
}

export function Schedule() {
  const [now, setNow] = useState(moscowNow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(moscowNow()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const open = now.hour >= schedule.open && now.hour < schedule.close;
  const span = AXIS_TO - AXIS_FROM;
  const left = ((schedule.open - AXIS_FROM) / span) * 100;
  const width = ((schedule.close - schedule.open) / span) * 100;
  const nowPos = Math.min(100, Math.max(0, ((now.hour - AXIS_FROM) / span) * 100));

  return (
    <section id="schedule" className="paper scroll-mt-16 py-20 md:py-28">
      <Container>
        <SectionHead
          light
          index="05"
          kicker="График"
          title={<>Без<br />выходных</>}
          lead={`Работаем каждый день с ${schedule.open}:00 до ${schedule.close}:00. Заявку через форму можно оставить в любое время.`}
        />
        <div className="rv mt-12 grid gap-2.5">
          {schedule.days.map((d, i) => {
            const today = i === now.day;
            return (
              <div key={d} className="grid grid-cols-[44px_1fr] items-center gap-4 md:grid-cols-[52px_1fr_120px]">
                <span className={`text-center font-display text-sm font-semibold uppercase ${today ? 'bg-hazard py-1 text-graphite-950' : 'text-graphite-300'}`}>{d}</span>
                <div className="relative h-7 overflow-hidden border border-white/12 bg-white/[0.04]">
                  <i className="absolute inset-y-0 bg-gradient-to-r from-hazard-deep to-hazard opacity-90" style={{ left: `${left}%`, width: `${width}%` }} />
                  {today && <i className="absolute inset-y-0 w-0.5 bg-signal shadow-[0_0_8px_var(--color-signal)]" style={{ left: `${nowPos}%` }} title="сейчас" />}
                </div>
                <span className="hidden font-display text-sm text-graphite-300 md:block">
                  {schedule.open}:00–{schedule.close}:00
                </span>
              </div>
            );
          })}
          <div className="grid grid-cols-[44px_1fr] gap-4 text-xs text-graphite-400 md:grid-cols-[52px_1fr_120px]">
            <span />
            <div className="flex justify-between">
              {[6, 10, 14, 18, 22].map((h) => (
                <span key={h}>{h}:00</span>
              ))}
            </div>
          </div>
        </div>
        <div className="rv mt-8 inline-flex items-center gap-3 border border-white/15 px-5 py-2.5 font-semibold text-white" role="status">
          <span className={`h-3 w-3 rounded-full ${open ? 'bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.25)]' : 'bg-graphite-400'}`} aria-hidden />
          {open ? `Сейчас открыто, работаем до ${schedule.close}:00` : `Сейчас закрыто, откроемся в ${schedule.open}:00`}
        </div>
      </Container>
    </section>
  );
}
