import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import PeopleAltOutlined from '@mui/icons-material/PeopleAltOutlined';
import { usePageTitle } from '../hooks/usePageTitle';

const FEATURES = [
  {
    Icon: EditOutlined,
    title: 'Write short posts',
    text: 'Share a thought, a link or a list in up to 280 characters.',
  },
  {
    Icon: PeopleAltOutlined,
    title: 'Follow people',
    text: 'Find people to follow and keep up with what they post.',
  },
  {
    Icon: ChatBubbleOutlineOutlined,
    title: 'Like and reply',
    text: 'Show some love with a like, or start a conversation in the replies.',
  },
];

// Home page for visitors who aren't logged in
export default function Landing() {
  usePageTitle();
  return (
    <Container
      maxWidth="lg"
      sx={{
        flexGrow: 1,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
        alignItems: 'center',
        gap: { xs: 5, md: 8 },
        py: { xs: 6, md: 10 },
      }}
    >
      <Box>
        <Typography
          variant="h2"
          component="h1"
          sx={{ fontWeight: 800, fontSize: { xs: '2.5rem', md: '3.5rem' }, lineHeight: 1.1 }}
        >
          Say it short.{' '}
          <Box component="span" sx={{ color: 'primary.main' }}>
            Say it here.
          </Box>
        </Typography>
        <Typography variant="h6" component="p" color="text.secondary" sx={{ mt: 3, maxWidth: 520 }}>
          WeChirp is a friendly place for short posts. Follow the people you like, see their posts
          in your feed and join the conversation.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4 }}>
          <Button component={RouterLink} to="/register" variant="contained" size="large">
            Create an account
          </Button>
          <Button component={RouterLink} to="/login" variant="outlined" size="large">
            Log in
          </Button>
        </Stack>
      </Box>

      <Stack component="ul" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {FEATURES.map(({ Icon, title, text }) => (
          <Paper
            key={title}
            component="li"
            variant="outlined"
            sx={{ p: 2.5, borderRadius: 3, display: 'flex', gap: 2, alignItems: 'flex-start' }}
          >
            <Box
              aria-hidden
              sx={{
                flexShrink: 0,
                width: 44,
                height: 44,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'action.hover',
                color: 'primary.main',
              }}
            >
              <Icon />
            </Box>
            <Box>
              <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {text}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Stack>
    </Container>
  );
}
