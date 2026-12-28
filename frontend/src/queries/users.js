import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUser, getUsers, setFollow } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { recommendationKeys } from './recommendations';

// Invalidating `all` refreshes the list and every profile (follower counts)
export const userKeys = {
  all: ['users'],
  list: ['users', 'list'],
  detail: (userId) => ['users', 'detail', userId],
};

// Also used by the route loaders, to start loading while the page's code downloads
export const usersQuery = { queryKey: userKeys.list, queryFn: getUsers };
export const userQuery = (userId) => ({
  queryKey: userKeys.detail(userId),
  queryFn: () => getUser(userId),
  // A missing user won't appear by asking again
  retry: (failureCount, error) => error.response?.status !== 404 && failureCount < 1,
});

export const useUsers = () => useQuery(usersQuery);

export const useUser = (userId) => useQuery(userQuery(userId));

// The other users, and the ids of those the current user follows.
// The login response has no follow list, so it's read from the current user's entry.
export function usePeople() {
  const { user: currentUser } = useAuth();
  const query = useUsers();
  const users = query.data ?? [];

  const followingIds = users.find((user) => user.id === currentUser.id)?.following ?? [];
  const people = users.filter((user) => user.id !== currentUser.id);

  return { ...query, people, followingIds };
}

// The users that a user follows (type 'following'), or who follow them ('followers').
// Worked out from the list of all users, so follows and unfollows show at once.
export function useFollowList(userId, type) {
  const query = useUsers();
  const allUsers = query.data ?? [];

  const followingIds = allUsers.find((user) => user.id === userId)?.following ?? [];
  const users = allUsers.filter((user) =>
    type === 'following' ? followingIds.includes(user.id) : user.following.includes(userId),
  );

  return { ...query, users };
}

// The users with these ids, e.g. those who liked a post
export function useUsersByIds(ids) {
  const query = useUsers();
  return { ...query, users: (query.data ?? []).filter((user) => ids.includes(user.id)) };
}

// Shows a follow or unfollow in the cached data: the current user's follow list,
// the other user's follower count and the current user's following count
function applyFollow(queryClient, { currentUserId, userId, follow }) {
  const change = follow ? 1 : -1;

  queryClient.setQueryData(userKeys.list, (users) =>
    users?.map((user) => {
      if (user.id !== currentUserId) return user;
      const others = user.following.filter((id) => id !== userId);
      return { ...user, following: follow ? [...others, userId] : others };
    }),
  );
  queryClient.setQueryData(
    userKeys.detail(userId),
    (profile) =>
      profile && { ...profile, followers_count: Math.max(0, profile.followers_count + change) },
  );
  queryClient.setQueryData(
    userKeys.detail(currentUserId),
    (profile) =>
      profile && { ...profile, following_count: Math.max(0, profile.following_count + change) },
  );
}

// Variables: follow (true to follow, false to unfollow).
// The button and counts change at once; if the request fails they change back.
export function useToggleFollow(userId) {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const target = (follow) => ({ currentUserId: currentUser.id, userId, follow });

  return useMutation({
    mutationFn: (follow) => setFollow({ userId, follow }),
    // Quick clicks on the same user are sent one after another, in order
    scope: { id: `follow-${userId}` },
    onMutate: async (follow) => {
      // A refetch already on its way would overwrite the change with old data, so stop it
      const wasRefetching = queryClient.isFetching({ queryKey: userKeys.all }) > 0;
      await queryClient.cancelQueries({ queryKey: userKeys.all });
      applyFollow(queryClient, target(follow));
      return { wasRefetching };
    },
    onSuccess: () => {
      // Who you follow decides who is recommended
      queryClient.invalidateQueries({ queryKey: recommendationKeys.users });
    },
    onError: (_error, follow) => applyFollow(queryClient, target(!follow)),
    onSettled: (_data, error, _follow, context) => {
      if (error || context?.wasRefetching) {
        queryClient.invalidateQueries({ queryKey: userKeys.all });
      }
    },
  });
}
