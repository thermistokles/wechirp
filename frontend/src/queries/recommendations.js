import { useQuery } from '@tanstack/react-query';
import { getRecommendedUsers } from '../api/recommendations';

export const recommendationKeys = {
  all: ['recommendations'],
  users: ['recommendations', 'users'],
};

// Also used by the route loaders, to start loading while the page's code downloads
export const recommendedUsersQuery = {
  queryKey: recommendationKeys.users,
  queryFn: getRecommendedUsers,
};

export const useRecommendedUsers = () => useQuery(recommendedUsersQuery);
