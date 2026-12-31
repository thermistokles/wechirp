import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';

import Composer from '../components/Composer';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import PostList from '../components/PostList';
import { useFeedPromotions } from '../queries/feedPromotions';
import { useCreatePost, useFeed } from '../queries/posts';
import { FEEDS, getFeedName } from '../utils/feeds';

const EMPTY_TEXT = {
  'for-you': {
    title: 'No posts yet',
    description: 'Write the first one above, or find some people to follow.',
  },
  following: {
    title: 'Nothing here yet',
    description: 'Posts from you and the people you follow show up here.',
  },
};

const PANEL_ID = 'feed-panel';
const tabId = (feed) => `feed-tab-${feed}`;

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const feed = getFeedName(searchParams);
  const createPost = useCreatePost();

  // Replaces the address, so the back button leaves the page instead of switching tabs
  const openFeed = (name) =>
    setSearchParams(name === FEEDS[0].name ? {} : { feed: name }, {
      replace: true,
      preventScrollReset: true,
    });

  const handleSubmit = async (content, media) => {
    await createPost.mutateAsync({ content, media });
    // "For you" leaves out your own posts, so show the new one where it is
    openFeed('following');
  };

  return (
    <>
      <PageHeader title="Home" />

      <Tabs
        value={feed}
        onChange={(_event, name) => openFeed(name)}
        variant="fullWidth"
        aria-label="Feeds"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        {FEEDS.map(({ name, label }) => (
          <Tab key={name} value={name} label={label} id={tabId(name)} aria-controls={PANEL_ID} />
        ))}
      </Tabs>

      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Composer
          placeholder="What's happening?"
          submitLabel="Post"
          pendingLabel="Posting..."
          onSubmit={handleSubmit}
          allowMedia
          isSubmitting={createPost.isPending}
        />
      </Box>

      <Box role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(feed)}>
        <Feed key={feed} name={feed} />
      </Box>
    </>
  );
}

function Feed({ name }) {
  // While these load, or if that fails, there are just posts
  const { data: promotions } = useFeedPromotions();
  return (
    <PostList
      query={useFeed(name)}
      promotions={promotions}
      emptyState={
        <EmptyState
          icon={<ChatBubbleOutlineOutlined />}
          {...EMPTY_TEXT[name]}
          action={
            <Button component={RouterLink} to="/people" variant="outlined">
              Find people
            </Button>
          }
        />
      }
    />
  );
}
