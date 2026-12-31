import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getFeedPromotions,
  reportOpened,
  reportSeen,
  setPromotionLike,
} from '../api/feedPromotions';

export const feedPromotionsKey = ['feed-promotions'];

// Also used by the route loader. The order is random, so it isn't loaded again while someone
// is reading: that would swap the ads on their screen. It's forgotten 15 minutes after leaving.
export const feedPromotionsQuery = {
  queryKey: feedPromotionsKey,
  queryFn: getFeedPromotions,
  staleTime: Infinity,
  gcTime: 15 * 60_000,
};

export const useFeedPromotions = () => useQuery(feedPromotionsQuery);

// Variables: liked (true to like, false to unlike).
// The heart and count change at once; if the request fails they change back.
export function useTogglePromotionLike(id) {
  const queryClient = useQueryClient();
  const show = (liked) =>
    queryClient.setQueryData(feedPromotionsKey, (ads) =>
      ads?.map((ad) =>
        ad.id === id && ad.liked !== liked
          ? { ...ad, liked, like_count: ad.like_count + (liked ? 1 : -1) }
          : ad,
      ),
    );
  return useMutation({
    mutationFn: (liked) => setPromotionLike({ id, liked }),
    // Quick clicks on the same ad are sent one after another, in order
    scope: { id: `promotion-like-${id}` },
    onMutate: show,
    onError: (_error, liked) => show(!liked),
  });
}

// Counting is no concern of the reader, so they aren't told when it fails
const meta = { inlineError: true };

// Variables: the ad
export const useReportSeen = () => useMutation({ mutationFn: reportSeen, meta });
export const useReportOpened = () => useMutation({ mutationFn: reportOpened, meta });
