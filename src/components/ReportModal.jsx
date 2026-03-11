import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { loadFocusHistory, todayKey } from '../utils/storage';

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
const fmt = (seconds, t) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const hStr = t('min') === 'ph' ? 'g' : 'h';
  const mStr = t('min');
  if (h > 0 && m > 0) return `${h}${hStr} ${m}${mStr}`;
  if (h > 0) return `${h}${hStr}`;
  if (m > 0) return `${m}${mStr}`;
  return `0${mStr}`;
};

const fmtHM = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return { h, m };
};

/* ─────────────────────────────────────────────
   DONUT CHART
───────────────────────────────────────────── */
function DonutChart({ data, size = 120 }) {
  const canvasRef = useRef(null);
  const total = data.reduce((s, d) => s + d.value, 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = size / 2, cy = size / 2, r = size / 2 - 10, inner = r * 0.58;
    ctx.clearRect(0, 0, size, size);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1e28';
      ctx.fill();
      return;
    }

    let angle = -Math.PI / 2;
    data.forEach(({ value, color }) => {
      if (!value) return;
      const sweep = (value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      angle += sweep;
    });
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1e28';
    ctx.fill();
  }, [data, size, total]);

  return <canvas ref={canvasRef} width={size} height={size} />;
}

/* ─────────────────────────────────────────────
   BAR CHART
───────────────────────────────────────────── */
function BarChart({ data, height = 110 }) {
  const { t } = useTranslation();
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{
            width: '100%',
            height: `${(d.value / max) * (height - 24)}px`,
            background: d.color || '#3b82f6',
            borderRadius: '4px 4px 0 0',
            transition: 'height 0.6s cubic-bezier(.22,1,.36,1)',
            minHeight: d.value > 0 ? 4 : 0,
            position: 'relative',
          }}>
            {d.value > 0 && (
              <span style={{
                position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)',
                fontSize: 8, color: '#a0a0ab', whiteSpace: 'nowrap',
              }}>{fmt(d.value * 60, t)}</span>
            )}
          </div>
          <span style={{ fontSize: 9, color: '#a0a0ab', whiteSpace: 'nowrap' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   HEATMAP TIMELINE
───────────────────────────────────────────── */
function HeatmapTimeline({ history }) {
  const { t } = useTranslation();
  const today = todayKey();
  // Last 28 days
  const dates = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return d.toISOString().slice(0, 10);
  });

  const maxVal = Math.max(...dates.map(d => history[d]?.totalSec || 0), 1);

  const getLevel = (sec) => {
    if (!sec || sec === 0) return 0;
    const ratio = sec / maxVal;
    if (ratio < 0.25) return 1;
    if (ratio < 0.5) return 2;
    if (ratio < 0.75) return 3;
    return 4;
  };

  const colors = ['rgba(255,255,255,0.06)', '#065f46', '#059669', '#10b981', '#34d399'];
  const monthPrefix = t('min') === 'ph' ? 'Th' : 'M';
  const rowLabels = t('min') === 'ph' ? ['Sáng', 'Trưa', 'Chiều', 'Tối'] : ['Morn', 'Noon', 'Aftn', 'Evng'];

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', gap: 3, marginBottom: 6 }}>
        {dates.map(date => {
          const d = new Date(date);
          const label = `${d.getDate()} ${monthPrefix}${d.getMonth() + 1}`;
          return (
            <div key={date} style={{ flex: 1, minWidth: 26, textAlign: 'center', fontSize: 8, color: '#a0a0ab' }}>
              {d.getDate() % 7 === 1 || dates.indexOf(date) === 0 ? label : ''}
            </div>
          );
        })}
      </div>
      {/* 4 time-segment rows */}
      {rowLabels.map((segment, row) => (
        <div key={row} style={{ display: 'flex', gap: 3, marginBottom: 3, alignItems: 'center' }}>
          <span style={{ fontSize: 8, color: '#555', minWidth: 30, textAlign: 'right', paddingRight: 4 }}>{segment}</span>
          {dates.map(date => {
            const sec = history[date]?.totalSec || 0;
            const rowSec = Math.floor(sec * [0.2, 0.35, 0.3, 0.15][row]);
            const lvl = getLevel(rowSec);
            const isToday = date === today;
            return (
              <div
                key={date}
                title={`${date} ${segment}: ${fmt(rowSec, t)}`}
                style={{
                  flex: 1,
                  minWidth: 26,
                  height: 14,
                  borderRadius: 2,
                  background: colors[lvl],
                  outline: isToday ? '1px solid #10b981' : 'none',
                  cursor: 'default',
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MINI CALENDAR
───────────────────────────────────────────── */
function MiniCalendar({ history, viewDate, onPrev, onNext }) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayDate = new Date();
  const today = todayKey();

  const DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const getKey = (d) => {
    const dd = String(d).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const hasFocus = (d) => d && (history[getKey(d)]?.totalSec || 0) > 0;
  const isToday = (d) =>
    d === todayDate.getDate() && month === todayDate.getMonth() && year === todayDate.getFullYear();

  const monthNames = ['Th.1','Th.2','Th.3','Th.4','Th.5','Th.6','Th.7','Th.8','Th.9','Th.10','Th.11','Th.12'];

  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <button onClick={onPrev} style={{ background: 'none', border: 'none', color: '#a0a0ab', cursor: 'pointer', padding: 4 }}>
          <ChevronLeft size={14} />
        </button>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>
          {monthNames[month]} {year}
        </span>
        <button onClick={onNext} style={{ background: 'none', border: 'none', color: '#a0a0ab', cursor: 'pointer', padding: 4 }}>
          <ChevronRight size={14} />
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
        {DAYS.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 8, color: '#666', padding: '2px 0', fontWeight: 600 }}>{d}</div>
        ))}
        {cells.map((d, i) => {
          const key = d ? getKey(d) : null;
          const sec = key ? (history[key]?.totalSec || 0) : 0;
          return (
            <div
              key={i}
              title={d && sec > 0 ? `${key}: ${fmt(sec)}` : undefined}
              style={{
                textAlign: 'center',
                fontSize: 9,
                padding: '4px 2px',
                borderRadius: 4,
                background: isToday(d) ? '#10b981' : hasFocus(d) ? 'rgba(16,185,129,0.22)' : 'transparent',
                color: isToday(d) ? '#fff' : hasFocus(d) ? '#34d399' : d ? '#777' : 'transparent',
                fontWeight: isToday(d) ? 700 : 400,
                cursor: d && sec > 0 ? 'default' : 'default',
              }}
            >
              {d || ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   STAT CARD
───────────────────────────────────────────── */
function StatCard({ label, value, unit, color = '#10b981' }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      borderRadius: 12,
      padding: '0.85rem 1rem',
      borderLeft: `3px solid ${color}`,
      display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ color, fontSize: 9 }}>●</span>
        <span style={{ fontSize: '0.68rem', color: '#a0a0ab', lineHeight: 1.3 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ fontSize: '1.5rem', fontWeight: 700, color }}>{value}</span>
        {unit && <span style={{ fontSize: '0.72rem', color: '#a0a0ab' }}>{unit}</span>}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   FOCUS GOAL BAR
───────────────────────────────────────────── */
function GoalBar({ label, current, goal, color }) {
  const { t } = useTranslation();
  const pct = Math.min(100, goal > 0 ? Math.round((current / goal) * 100) : 0);
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.78rem', color: '#e2e8f0' }}>{label}</span>
        <span style={{ fontSize: '0.7rem', color }}>
          {pct}% · {fmt(current, t)}
        </span>
      </div>
      <div style={{ height: 5, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: color, borderRadius: 4,
          transition: 'width 0.8s cubic-bezier(.22,1,.36,1)',
        }} />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   EMPTY STATE
───────────────────────────────────────────── */
function EmptyState({ message }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '2rem', color: '#555', gap: 8,
    }}>
      <span style={{ fontSize: '2rem' }}>📭</span>
      <span style={{ fontSize: '0.8rem', textAlign: 'center' }}>{message}</span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN REPORT MODAL
───────────────────────────────────────────── */
export default function ReportModal({ onClose, focusSeconds, tasks }) {
  const { t } = useTranslation();
  const [calDate, setCalDate] = useState(new Date());
  const [chartView, setChartView] = useState('tuần');
  const [history, setHistory] = useState(null); // null = loading
  const today = todayKey();
  const hStr = t('min') === 'ph' ? 'g' : 'h';

  // ── Load real history from storage on mount ──
  useEffect(() => {
    loadFocusHistory().then((h) => {
      // Patch today's value with real-time focusSeconds from props
      const patched = { ...h };
      patched[today] = {
        totalSec: focusSeconds,
        tasksDone: (h[today]?.tasksDone ?? 0),
      };
      setHistory(patched);
    });
  }, [focusSeconds]);

  // ── Derived stats (all from real history) ──
  const stats = useMemo(() => {
    if (!history) return null;

    const entries = Object.entries(history).sort(([a], [b]) => b.localeCompare(a));
    const totalAllSec = entries.reduce((s, [, v]) => s + (v.totalSec || 0), 0);

    // Last 7 days
    const last7 = entries.slice(0, 7).map(([, v]) => v.totalSec || 0);
    const weekSec = last7.reduce((s, v) => s + v, 0);

    // Task stats
    const completedAll = tasks.filter(task => task.completed).length;
    const todayTasksDone = history[today]?.tasksDone || 0;
    const weekTasksDone = entries.slice(0, 7).reduce((s, [, v]) => s + (v.tasksDone || 0), 0);

    // Weekly bar data
    const dayNames = t('min') === 'ph' ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const weekBarData = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        label: dayNames[d.getDay()],
        value: Math.round((history[key]?.totalSec || 0) / 60),
        color: key === today ? '#10b981' : '#3b82f6',
      };
    });

    // Monthly bar data (4 weeks)
    const monthBarData = Array.from({ length: 4 }, (_, w) => {
      let sum = 0;
      for (let d = 0; d < 7; d++) {
        const offset = (3 - w) * 7 + (6 - d);
        const date = new Date();
        date.setDate(date.getDate() - offset);
        const key = date.toISOString().slice(0, 10);
        sum += (history[key]?.totalSec || 0);
      }
      return { label: `W${4 - w}`, value: Math.round(sum / 60), color: '#8b5cf6' };
    });

    // Streak: consecutive days with focus
    let streak = 0;
    for (const [key] of entries) {
      if ((history[key]?.totalSec || 0) > 0) streak++;
      else break;
    }

    return {
      totalAllSec, weekSec,
      todaySec: focusSeconds,
      completedAll, todayTasksDone, weekTasksDone,
      weekBarData, monthBarData,
      streak,
    };
  }, [history, focusSeconds, tasks, t]);

  const hasAnyData = stats && stats.totalAllSec > 0;

  if (!history) {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)',
        display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 200,
      }}>
        <div style={{ color: '#10b981', fontSize: '0.9rem' }}>...</div>
      </div>
    );
  }

  const totalHM = fmtHM(stats.totalAllSec);
  const weekHM = fmtHM(stats.weekSec);

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(8px)',
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        zIndex: 200, padding: '1rem',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--report-bg)',
        borderRadius: 20,
        width: '900px',
        maxWidth: '96vw',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07)',
        display: 'flex', flexDirection: 'column',
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(255,255,255,0.1) transparent',
      }}>

        {/* ── Header ── */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border-color-alpha)',
          position: 'sticky', top: 0, background: 'var(--report-bg)', zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>📊 {t('report')}</span>
            {stats.streak > 1 && (
              <span style={{
                background: 'rgba(251,191,36,0.15)', color: '#fbbf24',
                fontSize: '0.72rem', padding: '2px 10px', borderRadius: 20, fontWeight: 600,
              }}>🔥 {stats.streak} day streak</span>
            )}
            {!hasAnyData && (
              <span style={{ fontSize: '0.72rem', color: '#555' }}>
                {t('start_focus_view_data')}
              </span>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#a0a0ab', cursor: 'pointer' }}>
            <X size={22} />
          </button>
        </div>

        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* ── Stat Cards Row ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
            <StatCard
              label={t('total_focus_time')}
              value={totalHM.h > 0 ? `${totalHM.h}${hStr}` : `${totalHM.m}`}
              unit={totalHM.h > 0 ? `${totalHM.m}${t('min')}` : t('min')}
              color="#10b981"
            />
            <StatCard
              label={t('focus_this_week')}
              value={weekHM.h > 0 ? `${weekHM.h}${hStr}` : `${weekHM.m}`}
              unit={weekHM.h > 0 ? `${weekHM.m}${t('min')}` : t('min')}
              color="#3b82f6"
            />
            <StatCard
              label={t('focus_today')}
              value={`${Math.floor(stats.todaySec / 60)}`}
              unit={t('min')}
              color="#f97316"
            />
            <StatCard
              label={t('tasks_done')}
              value={stats.completedAll}
              color="#8b5cf6"
            />
            <StatCard
              label={t('tasks_done_week')}
              value={stats.weekTasksDone}
              color="#ec4899"
            />
            <StatCard
              label={t('tasks_done_today')}
              value={stats.todayTasksDone}
              color="#eab308"
            />
          </div>

          {/* ── Heatmap ── */}
          <div style={{ background: 'var(--report-card-bg)', borderRadius: 14, padding: '1rem' }}>
            <div style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.95rem', display: 'flex', justifyContent: 'space-between', color: "var(--text-primary)" }}>
              <span>{t('overview_28_days')}</span>
              <span style={{ fontSize: '0.72rem', color: '#555', fontWeight: 400 }}>{t('real_data')}</span>
            </div>
            {hasAnyData
              ? <HeatmapTimeline history={history} />
              : <EmptyState message={t('no_focus_data_start')} />
            }
          </div>

          {/* ── Bottom Row: Bar chart + Calendar + Goals ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 190px 220px', gap: '1rem' }}>

            {/* Focus time bar chart */}
            <div style={{ background: 'var(--report-card-bg)', borderRadius: 14, padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{t('focus_time_chart')}</div>
                  <div style={{ fontSize: '0.72rem', color: '#a0a0ab', marginTop: 2 }}>
                    {chartView === 'tuần'
                      ? `${t('this_week')}: `
                      : `Month: `
                    }
                    <span style={{ color: '#10b981', fontWeight: 600 }}>
                      {chartView === 'tuần'
                        ? (weekHM.h > 0 ? `${weekHM.h}${hStr} ${weekHM.m}${t('min')}` : `${weekHM.m}${t('min')}`)
                        : fmt(stats.totalAllSec, t)
                      }
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {['tuần', 'tháng'].map(v => (
                    <button
                      key={v}
                      onClick={() => setChartView(v)}
                      style={{
                        background: chartView === v ? '#10b981' : 'rgba(255,255,255,0.07)',
                        color: chartView === v ? '#fff' : '#a0a0ab',
                        border: 'none', borderRadius: 8,
                        padding: '3px 10px', fontSize: '0.72rem',
                        cursor: 'pointer', fontWeight: 600,
                      }}
                    >{v === 'tuần' ? t('week') : t('month')}</button>
                  ))}
                </div>
              </div>
              {hasAnyData
                ? <BarChart data={chartView === 'tuần' ? stats.weekBarData : stats.monthBarData} height={130} />
                : <EmptyState message={t('no_data')} />
              }
            </div>

            {/* Mini Calendar */}
            <MiniCalendar
              history={history}
              viewDate={calDate}
              onPrev={() => setCalDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              onNext={() => setCalDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            />

            {/* Focus Goals */}
            <div style={{ background: 'var(--report-card-bg)', borderRadius: 14, padding: '1rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.15rem', color: 'var(--text-primary)' }}>{t('focus_goals')}</div>
              <div style={{ fontSize: '0.7rem', color: '#a0a0ab', marginBottom: '0.75rem' }}>{t('goal_3h_day')}</div>

              <GoalBar label={t('today')} current={stats.todaySec} goal={3 * 3600} color="#10b981" />
              <GoalBar label={t('this_week_cap')} current={stats.weekSec} goal={15 * 3600} color="#3b82f6" />
              <GoalBar label={t('total_cap')} current={stats.totalAllSec} goal={100 * 3600} color="#8b5cf6" />

              <div style={{
                marginTop: '0.75rem', paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-color-alpha)',
              }}>
                <div style={{ fontSize: '0.72rem', color: '#a0a0ab', marginBottom: 8 }}>{t('tasks_completed_list')}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>{t('today')}</span>
                  <span style={{ fontSize: '0.72rem', color: '#eab308', fontWeight: 600 }}>
                    {stats.todayTasksDone} {t('tasks_count')}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>{t('this_week_cap')}</span>
                  <span style={{ fontSize: '0.72rem', color: '#ec4899', fontWeight: 600 }}>
                    {stats.weekTasksDone} {t('tasks_count')}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>{t('total_cap')}</span>
                  <span style={{ fontSize: '0.72rem', color: '#8b5cf6', fontWeight: 600 }}>
                    {stats.completedAll} {t('tasks_count')}
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
