import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

Chart.defaults.font.family = 'Manrope, system-ui, sans-serif';
Chart.defaults.color = '#5b6478';
Chart.defaults.borderColor = '#e9ecf5';
Object.assign(Chart.defaults.plugins.tooltip, { backgroundColor: '#1b1f3b', padding: 12, cornerRadius: 10, boxPadding: 4, usePointStyle: true });
Object.assign(Chart.defaults.plugins.legend.labels, { usePointStyle: true, boxHeight: 7, padding: 16 });

// Creates the chart once, then updates data in place so it animates smoothly.
export default function ChartBox({ type, data, options, plugins, height = 260, label }) {
  const canvas = useRef(), chart = useRef();
  useEffect(() => {
    chart.current = new Chart(canvas.current, { type, data, plugins, options: { responsive: true, maintainAspectRatio: false, ...options } });
    return () => chart.current.destroy();
  }, [type]);
  useEffect(() => {
    const c = chart.current;
    c.data.labels = data.labels;
    data.datasets.forEach((d, i) => {
      if (c.data.datasets[i]) Object.assign(c.data.datasets[i], d);
      else c.data.datasets[i] = { ...d };
    });
    c.data.datasets.length = data.datasets.length;
    c.update();
  }, [data]);
  return <div style={{ position: 'relative', height }}><canvas ref={canvas} role="img" aria-label={label} /></div>;
}
