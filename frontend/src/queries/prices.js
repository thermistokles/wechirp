import { useQuery } from '@tanstack/react-query';

import { useCompany } from './company';
import { getPrices } from '../api/prices';

// Also used by the route loaders. Prices change once a week.
export const pricesQuery = { queryKey: ['prices'], queryFn: getPrices, staleTime: 60 * 60_000 };

export const usePrices = () => useQuery(pricesQuery);

// The same as BASE_PRICE in backend/ads/prices.py, for before the first prices are worked out
const BASE_PRICE = 5;

// What a new ad of this advertiser costs per 1,000 views; undefined until it's known
export function useOwnPrice() {
  const { data: company } = useCompany();
  const { data: prices } = usePrices();
  if (!company || !prices) return undefined;
  return prices.find((row) => row.company_type === company.company_type)?.price ?? BASE_PRICE;
}
