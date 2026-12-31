import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createPromotion,
  deletePromotion,
  getPromotions,
  setPromotionRunning,
  updatePromotion,
} from '../api/promotions';

export const promotionsKey = ['promotions'];

// Also used by the route loaders, to start loading while the page's code downloads
export const promotionsQuery = { queryKey: promotionsKey, queryFn: getPromotions };

export const usePromotions = () => useQuery(promotionsQuery);

// change(ads, result, variables) returns the new list, shown at once.
function usePromotionMutation(mutationFn, change, options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result, variables) => {
      queryClient.setQueryData(promotionsKey, (ads) => ads && change(ads, result, variables));
      queryClient.invalidateQueries({ queryKey: promotionsKey });
    },
    // E.g. an admin has just rejected the ad that is being paused: show how it is now
    onError: () => queryClient.invalidateQueries({ queryKey: promotionsKey }),
    ...options,
  });
}

const replace = (ads, saved) => ads.map((ad) => (ad.id === saved.id ? saved : ad));

// The form shows its errors itself, so no snackbar
const meta = { inlineError: true };

// Variables: { text, link, media: [{ id }], budget }
export const useCreatePromotion = () =>
  usePromotionMutation(createPromotion, (ads, created) => [created, ...ads], { meta });

export const useUpdatePromotion = (id) =>
  usePromotionMutation((changes) => updatePromotion(id, changes), replace, { meta });

// Variables: { id, action: 'pause' | 'resume' }
export const useSetPromotionRunning = () =>
  usePromotionMutation(({ id, action }) => setPromotionRunning(id, action), replace);

// Variables: the id
export const useDeletePromotion = () =>
  usePromotionMutation(deletePromotion, (ads, _result, id) => ads.filter((ad) => ad.id !== id));
