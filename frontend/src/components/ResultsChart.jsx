import { LineChart, lineClasses } from '@mui/x-charts/LineChart';

import { CHART_HEIGHT } from '../utils/chart';
import { formatDay, formatNumber } from '../utils/results';

// One number per day as a line. Loaded on demand by Results, because the chart library is large.
// days: [{ day, [name]: number }]. label: what the number is, for the tooltip.
export default function ResultsChart({ days, name, label, title }) {
  const empty = days.every((day) => day[name] === 0);

  return (
    <LineChart
      height={CHART_HEIGHT}
      title={title}
      series={[
        {
          data: days.map((day) => day[name]),
          label,
          color: 'var(--mui-palette-primary-main)',
          area: true,
          curve: 'linear',
          showMark: false,
          valueFormatter: formatNumber,
        },
      ]}
      xAxis={[
        {
          data: days.map(({ day }) => day),
          scaleType: 'point',
          valueFormatter: formatDay,
          disableLine: true,
          disableTicks: true,
        },
      ]}
      yAxis={[
        {
          min: 0,
          // Without results the line lies at the bottom
          max: empty ? 4 : undefined,
          tickMinStep: 1,
          tickNumber: 4,
          valueFormatter: formatNumber,
          width: 48,
          disableLine: true,
          disableTicks: true,
        },
      ]}
      grid={{ horizontal: true }}
      margin={{ left: 0, right: 28, top: 12, bottom: 0 }}
      hideLegend
      sx={{ [`& .${lineClasses.area}`]: { opacity: 0.1 } }}
    />
  );
}
