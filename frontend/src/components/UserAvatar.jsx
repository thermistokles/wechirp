import Avatar from '@mui/material/Avatar';

// The user's profile picture, or the first letter of the username without one
// (also when the picture can't be loaded). src: the user's `avatar`, may be null.
export default function UserAvatar({ username = '', src, size = 40, sx }) {
  return (
    <Avatar
      alt={username}
      src={src ?? undefined}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.45,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        ...sx,
      }}
    >
      {username.charAt(0).toUpperCase()}
    </Avatar>
  );
}
