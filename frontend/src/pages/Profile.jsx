import { Link as RouterLink, useParams } from 'react-router-dom';
import Button from '@mui/material/Button';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';
import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined';

import { useAuth } from '../auth/useAuth';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import FollowButton from '../components/FollowButton';
import PageHeader from '../components/PageHeader';
import PostList from '../components/PostList';
import ProfileHeader, { ProfileHeaderSkeleton } from '../components/ProfileHeader';
import { useUserPosts } from '../queries/posts';
import { usePeople, useUser } from '../queries/users';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// /users/:userId: one user's profile and their posts
export default function Profile() {
  const userId = Number(useParams().userId);
  const { user: currentUser } = useAuth();
  const profileQuery = useUser(userId);
  const postsQuery = useUserPosts(userId);
  const { followingIds } = usePeople();

  const isOwnProfile = userId === currentUser.id;
  const profile = profileQuery.data;

  if (profileQuery.isError) {
    const notFound = profileQuery.error.response?.status === 404;
    return (
      <>
        <PageHeader title="Profile" showBack />
        {notFound ? (
          <EmptyState
            icon={<PersonOffOutlined />}
            title="This account doesn't exist"
            description="It may have been deleted, or the link is wrong."
            action={
              <Button component={RouterLink} to="/people" variant="outlined">
                Find people
              </Button>
            }
          />
        ) : (
          <ErrorState title="Couldn't load this profile" query={profileQuery} />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={profile?.username ?? 'Profile'}
        subtitle={profile && plural(profile.posts_count, 'post')}
        showBack
      />

      {profile ? (
        <ProfileHeader
          // Another profile starts afresh, with its lists closed
          key={userId}
          profile={profile}
          action={
            isOwnProfile ? (
              <Button component={RouterLink} to="/settings" variant="outlined" size="small">
                Edit profile
              </Button>
            ) : (
              <FollowButton userId={userId} isFollowing={followingIds.includes(userId)} />
            )
          }
        />
      ) : (
        <ProfileHeaderSkeleton />
      )}

      <PostList
        query={postsQuery}
        emptyState={
          <EmptyState
            icon={<ChatBubbleOutlineOutlined />}
            title={isOwnProfile ? "You haven't posted yet" : 'No posts yet'}
            description={
              isOwnProfile
                ? 'Your posts will show up here.'
                : `When ${profile?.username ?? 'they'} posts, it will show up here.`
            }
            action={
              isOwnProfile && (
                <Button component={RouterLink} to="/dashboard" variant="outlined">
                  Write a post
                </Button>
              )
            }
          />
        }
      />
    </>
  );
}
