import { lazy, Suspense, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import ErrorState from './ErrorState';
import { CHART_HEIGHT } from '../utils/chart';
import { formatDollars } from '../utils/money';
import { formatDay, formatNumber, formatRate, sum } from '../utils/results';

const ResultsChart = lazy(() => import('./ResultsChart'));

const NUMBERS = [
  { name: 'views', label: 'Views', format: formatNumber },
  { name: 'clicks', label: 'Link clicks', format: formatNumber, rate: 'click rate' },
  { name: 'likes', label: 'Likes', format: formatNumber, rate: 'like rate' },
  { name: 'spent', label: 'Spent', format: formatDollars },
];

// The totals of a period, and a graph of the one that's chosen. query: from useResults.
export default function Results({ query }) {
  const [name, setName] = useState('views');
  const [showTable, setShowTable] = useState(false);

  if (query.isPending) {
    return (
      <Skeleton variant="rounded" height={420} role="status" aria-label="Loading your results" />
    );
  }
  if (query.isError) {
    return (
      <Card>
        <ErrorState title="Couldn't load your results" query={query} />
      </Card>
    );
  }

  const { days } = query.data;
  const views = sum(days, 'views');
  const { label, format } = NUMBERS.find((number) => number.name === name);
  const title = `${label} per day`;

  return (
    <Card
      component="section"
      aria-label="Results"
      aria-busy={query.isPlaceholderData}
      // Fainter while the numbers of another period or ad load
      sx={{ opacity: query.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}
    >
      <Box
        role="group"
        aria-label="Shown in the graph"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {NUMBERS.map((number) => {
          const total = sum(days, number.name);
          return (
            <NumberTile
              key={number.name}
              label={number.label}
              value={number.format(total)}
              note={number.rate && `${formatRate(total, views)} ${number.rate}`}
              selected={number.name === name}
              onClick={() => setName(number.name)}
            />
          );
        })}
      </Box>
      <Box sx={{ p: 2 }}>
        <Box
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}
        >
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
          <Button size="small" onClick={() => setShowTable((shown) => !shown)}>
            {showTable ? 'Show graph' : 'Show table'}
          </Button>
        </Box>
        {showTable ? (
          <ResultsTable days={days} />
        ) : (
          <Suspense fallback={<Skeleton variant="rounded" height={CHART_HEIGHT} />}>
            <ResultsChart days={days} name={name} label={label} format={format} title={title} />
          </Suspense>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Views and clicks count once per person per day. Days are in UTC.
        </Typography>
      </Box>
    </Card>
  );
}

function NumberTile({ label, value, note, selected, onClick }) {
  return (
    <ButtonBase
      aria-pressed={selected}
      onClick={onClick}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        textAlign: 'left',
        px: { xs: 1.5, sm: 2.5 },
        py: 2,
        borderBottom: 3,
        borderColor: selected ? 'primary.main' : 'transparent',
        '&:hover': { bgcolor: 'action.hover' },
        '&.Mui-focusVisible': { bgcolor: 'action.focus' },
      }}
    >
      <Typography variant="body2" component="span" color="text.secondary">
        {label}
      </Typography>
      <Typography
        component="span"
        sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 700, lineHeight: 1.2 }}
      >
        {value}
      </Typography>
      {note && (
        <Typography variant="body2" component="span" color="text.secondary">
          {note}
        </Typography>
      )}
    </ButtonBase>
  );
}

// The same numbers as text, newest first
function ResultsTable({ days }) {
  return (
    <Box
      // Can be scrolled with the keyboard too
      tabIndex={0}
      role="region"
      aria-label="Results per day"
      sx={{ height: CHART_HEIGHT, overflow: 'auto' }}
    >
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Day</TableCell>
            {NUMBERS.map(({ name, label }) => (
              <TableCell key={name} align="right">
                {label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {days.toReversed().map((day) => (
            <TableRow key={day.day}>
              <TableCell component="th" scope="row">
                {formatDay(day.day)}
              </TableCell>
              {NUMBERS.map(({ name, format }) => (
                <TableCell key={name} align="right">
                  {format(day[name])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
