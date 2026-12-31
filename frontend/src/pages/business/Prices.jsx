import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useCompany } from '../../queries/company';
import { useOwnPrice, usePrices } from '../../queries/prices';
import { COMPANY_TYPES } from '../../utils/companyTypes';
import { formatDate } from '../../utils/formatDate';
import { formatDollars } from '../../utils/money';
import { formatRate } from '../../utils/results';

const getLabel = (type) => COMPANY_TYPES.find(({ value }) => value === type)?.label ?? type;

// What ads cost for each type of company, and why
export default function Prices() {
  usePageTitle('Prices');
  const query = usePrices();

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>
        Prices
      </Typography>
      <Stack spacing={3}>
        <OwnPrice />
        <Card component="section" aria-labelledby="price-rules" sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography id="price-rules" variant="h6" component="h2" sx={{ mb: 1 }}>
            How prices work
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5, '& > li + li': { mt: 0.5 } }}>
            <li>
              The more people here post about your topic, the less you pay. A topic that&apos;s four
              times as popular costs half as much, between $2.50 and $10.00 per 1,000 views.
            </li>
            <li>You pay when someone sees your ad, at most once per person per day.</li>
            <li>We update prices every week. An ad keeps the price it was created with.</li>
            <li>An ad stops when its budget is used up. It never costs more than that.</li>
            <li>For now payments are simulated: no real money is charged.</li>
          </Box>
        </Card>
        <Card component="section" aria-labelledby="all-prices">
          <Typography id="all-prices" variant="h6" component="h2" sx={{ px: 2, pt: 2 }}>
            All prices
          </Typography>
          <PriceTable query={query} />
        </Card>
      </Stack>
    </>
  );
}

function OwnPrice() {
  const { data: company } = useCompany();
  const { data: prices } = usePrices();
  const price = useOwnPrice();
  if (price === undefined) return null;

  const type = company.company_type;
  const share = prices.find((row) => row.company_type === type)?.share ?? null;

  return (
    <Card component="section" aria-labelledby="own-price" sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography id="own-price" variant="body2" component="h2" color="text.secondary">
        Your price for new ads
      </Typography>
      <Typography sx={{ fontSize: 30, fontWeight: 700, lineHeight: 1.3 }}>
        {formatDollars(price)}{' '}
        <Typography component="span" color="text.secondary">
          per 1,000 views
        </Typography>
      </Typography>
      <Typography sx={{ mt: 0.5 }}>
        {share === null
          ? 'This is the average price.'
          : `${formatRate(share, 1)} of what people post about here is about ${getLabel(type).toLowerCase()}.`}
      </Typography>
    </Card>
  );
}

function PriceTable({ query }) {
  const { data: company } = useCompany();

  if (query.isPending) {
    return (
      <Skeleton
        variant="rounded"
        height={320}
        role="status"
        aria-label="Loading prices"
        sx={{ m: 2 }}
      />
    );
  }
  if (query.isError) return <ErrorState title="Couldn't load the prices" query={query} />;
  if (query.data.length === 0) {
    return (
      <EmptyState
        title="No prices yet"
        description="Until we've worked them out, every ad costs $5.00 per 1,000 views."
      />
    );
  }

  const highest = Math.max(...query.data.map((row) => row.share ?? 0));

  return (
    <>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Company type</TableCell>
            <TableCell>Share of posts&apos; topics</TableCell>
            <TableCell align="right">Per 1,000 views</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.data.map(({ company_type: type, price, share }) => {
            const own = type === company?.company_type;
            return (
              <TableRow key={type} selected={own}>
                <TableCell component="th" scope="row" sx={{ fontWeight: own ? 700 : 400 }}>
                  {getLabel(type)}
                  {own && ' (you)'}
                </TableCell>
                <TableCell sx={{ width: '45%' }}>
                  {share === null ? 'No topic' : <ShareBar share={share} highest={highest} />}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: own ? 700 : 400 }}>
                  {formatDollars(price)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
        From the posts of the last 90 days. Updated {formatDate(query.data[0].updated_at)}.
      </Typography>
    </>
  );
}

// The share as a number, with a bar to compare them
function ShareBar({ share, highest }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box component="span" sx={{ width: 52, flexShrink: 0 }}>
        {formatRate(share, 1)}
      </Box>
      <Box aria-hidden sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }}>
        <Box
          sx={{
            height: 10,
            minWidth: share > 0 ? 2 : 0,
            width: highest > 0 ? `${(100 * share) / highest}%` : 0,
            borderRadius: '0 4px 4px 0',
            bgcolor: 'primary.main',
          }}
        />
      </Box>
    </Box>
  );
}
