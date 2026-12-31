import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getResults } from '../api/results';

// Also used by the route loader, to start loading while the page's code downloads
export const resultsQuery = ({ days = 30, promotionId = null } = {}) => ({
  queryKey: ['results', days, promotionId],
  queryFn: () => getResults({ days, promotionId }),
});

// Keeps the last results on screen while those of another period or ad load
export const useResults = (options) =>
  useQuery({ ...resultsQuery(options), placeholderData: keepPreviousData });
