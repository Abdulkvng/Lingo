import React, { useEffect, useState } from 'react';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { AIFeedback } from '../types';
import { SKILLS } from '../utils/stats';
import { useReducedMotion } from '../hooks/motion';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip);

interface RadarChartProps {
  feedback: AIFeedback;
  tone?: 'dark' | 'light';
}

const LABELS = ['Grammar', 'Pronunciation', 'Fluency', 'Vocabulary', 'Clarity'];
const EMPTY = SKILLS.map(() => 0);

const RadarChart: React.FC<RadarChartProps> = ({ feedback, tone = 'dark' }) => {
  const reduced = useReducedMotion();
  const scores = SKILLS.map(s => feedback[s].score);
  // Start collapsed at the centre, then let Chart.js animate out to the real scores.
  const [values, setValues] = useState<number[]>(reduced ? scores : EMPTY);
  const key = scores.join(',');
  useEffect(() => {
    if (reduced) {
      setValues(scores);
      return;
    }
    const id = setTimeout(() => setValues(scores), 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);

  const dark = tone === 'dark';
  const line = dark ? 'rgba(242,238,230,0.12)' : '#DED8CB';
  const text = dark ? 'rgba(242,238,230,0.7)' : '#6F6A5E';

  const data = {
    labels: LABELS,
    datasets: [{
      label: 'Score',
      data: values,
      backgroundColor: 'rgba(255,77,31,0.22)',
      borderColor: '#FF4D1F',
      borderWidth: 2,
      pointBackgroundColor: '#FF4D1F',
      pointBorderColor: dark ? '#16150F' : '#FAF8F3',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduced ? false as const : { duration: 1300, easing: 'easeOutQuart' as const },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: dark ? '#F2EEE6' : '#16150F',
        titleColor: dark ? '#16150F' : '#F2EEE6',
        bodyColor: dark ? '#16150F' : '#F2EEE6',
        displayColors: false,
        callbacks: { label: (context: any) => `${context.raw} / 100` },
      },
    },
    scales: {
      r: {
        angleLines: { color: line },
        grid: { color: line },
        pointLabels: { font: { family: '"IBM Plex Mono", monospace', size: 11 }, color: text },
        ticks: { display: false, stepSize: 25 },
        suggestedMin: 0,
        suggestedMax: 100,
      },
    },
  };

  return <Radar data={data} options={options} />;
};

export default RadarChart;
