import Avatar from '@mui/material/Avatar';

// Users have no profile pictures yet, so show the first letter of the username
export default function UserAvatar({ username = '', size = 40, sx }) {
  return (
    <Avatar
      alt={username}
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
