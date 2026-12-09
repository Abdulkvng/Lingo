import React, { useMemo } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Recording, Screen } from '../types';
import Header, { Page, Card, Eyebrow, BUTTON, Arrow, delay } from './Header';
import { averageScores, dailyStreak, totalXp, formatDay, SKILLS } from '../utils/stats';
import { useCountUp, useReducedMotion } from '../hooks/motion';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

interface DashboardScreenProps {
  recordings: Recording[];
  onNavigate: (screen: Screen) => void;
  onOpenRecording: (rec: Recording) => void;
}

const Stat: React.FC<{ label: string; value: number; suffix?: string; index: number }> = ({ label, value, suffix, index }) => {
  const shown = useCountUp(value, 1100, index * 80);
  return (
    <Card className="rise p-5" style={delay(index + 2)}>
      <Eyebrow>{label}</Eyebrow>
      <p className="mt-2 font-display text-4xl lg:text-5xl font-extrabold tracking-[-0.04em] tabular-nums">
        {shown}{suffix && <span className="ml-1 font-mono text-sm font-normal text-muted tracking-normal">{suffix}</span>}
      </p>
    </Card>
  );
};

const DashboardScreen: React.FC<DashboardScreenProps> = ({ recordings, onNavigate, onOpenRecording }) => {
  const reduced = useReducedMotion();
  const averages = useMemo(() => averageScores(recordings), [recordings]);
  const chronological = useMemo(() => [...recordings].reverse(), [recordings]);

  const chartData = {
    labels: chronological.map(rec => formatDay(rec.id)),
    datasets: [{
      label: 'Overall',
      data: chronological.map(rec => Math.round(rec.feedback.overallScore)),
      borderColor: '#16150F',
      borderWidth: 2,
      pointBackgroundColor: '#FF4D1F',
      pointBorderColor: '#FAF8F3',
      pointBorderWidth: 2,
      pointRadius: 5,
      pointHoverRadius: 7,
      tension: 0.35,
      fill: true,
      backgroundColor: (ctx: any) => {
        const { chartArea, ctx: c } = ctx.chart;
        if (!chartArea) return 'rgba(255,77,31,0.1)';
        const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
        g.addColorStop(0, 'rgba(255,77,31,0.22)');
        g.addColorStop(1, 'rgba(255,77,31,0)');
        return g;
      },
    }],
  };

  const axisFont = { family: '"IBM Plex Mono", monospace', size: 11 };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduced ? false as const : { duration: 1200, easing: 'easeOutQuart' as const },
    interaction: { mode: 'index' as const, intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#16150F', displayColors: false, titleFont: axisFont, bodyFont: axisFont },
    },
    scales: {
      y: { min: 0, max: 100, ticks: { color: '#6F6A5E', font: axisFont, stepSize: 25 }, grid: { color: '#E6E1D6' }, border: { display: false } },
      x: { ticks: { color: '#6F6A5E', font: axisFont }, grid: { display: false }, border: { color: '#DED8CB' } },
    },
  };

  if (recordings.length === 0) {
    return (
      <Page>
        <Header eyebrow="Progress" title="Nothing to chart yet." />
        <Card className="rise p-8 max-w-xl" style={delay(2)}>
          <p className="text-muted">Finish your first practice session and your scores, streak and XP will show up here.</p>
          <button onClick={() => onNavigate(Screen.Prompt)} className={`${BUTTON.primary} mt-6`}>Start practicing <Arrow /></button>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <Header eyebrow="Progress" title={`${recordings.length} session${recordings.length === 1 ? '' : 's'} in.`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
        <Stat label="Average" value={averages.overall} suffix="/100" index={0} />
        <Stat label="Day streak" value={dailyStreak(recordings)} index={1} />
        <Stat label="Total xp" value={totalXp(recordings)} index={2} />
        <Stat label="Sessions" value={recordings.length} index={3} />
      </div>

      <div className="mt-3 lg:mt-5 grid gap-3 lg:gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="rise p-5 sm:p-6" style={delay(6)}>
          <div className="flex items-center justify-between">
            <Eyebrow>Overall score</Eyebrow>
            <span className="font-mono text-xs text-muted">last {recordings.length}</span>
          </div>
          <div className="mt-4 h-64 lg:h-72">
            {recordings.length > 1
              ? <Line options={chartOptions} data={chartData} />
              : <p className="h-full grid place-items-center text-center text-sm text-muted">One more session and your trend line appears.</p>}
          </div>
        </Card>

        <Card className="rise p-5 sm:p-6" style={delay(7)}>
          <Eyebrow>Skill averages</Eyebrow>
          <ul className="mt-5 space-y-4">
            {SKILLS.map((skill, i) => (
              <li key={skill}>
                <div className="flex justify-between text-sm">
                  <span className="capitalize font-medium">{skill}</span>
                  <span className="font-mono tabular-nums">{averages[skill]}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-paper-line overflow-hidden">
                  <div className={`bar-grow h-full rounded-full ${averages[skill] < 60 ? 'bg-signal' : 'bg-ink'}`} style={{ width: `${averages[skill]}%`, ...delay(i + 4) }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="rise mt-8 lg:mt-10" style={delay(8)}>
        <div className="flex items-center justify-between mb-3">
          <Eyebrow>Recent sessions</Eyebrow>
          <button onClick={() => onNavigate(Screen.History)} className="btn group inline-flex items-center gap-1.5 text-sm font-semibold">See all <Arrow /></button>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {recordings.slice(0, 3).map(rec => (
            <button key={rec.id} onClick={() => onOpenRecording(rec)} className="btn text-left rounded-2xl border border-paper-line bg-paper-raised p-5 hover:border-ink">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-xs text-muted">{formatDay(rec.id)} · {rec.targetLanguage}</span>
                <span className="font-display text-2xl font-extrabold tracking-tight">{Math.round(rec.feedback.overallScore)}</span>
              </div>
              <p className="mt-3 font-medium line-clamp-2">{rec.prompt}</p>
            </button>
          ))}
        </div>
      </div>
    </Page>
  );
};

export default DashboardScreen;
