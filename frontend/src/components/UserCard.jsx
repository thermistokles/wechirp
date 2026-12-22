import { Card, CardContent, Typography, Button, CardActions } from "@mui/material";
import api from "../utils/api";

const UserCard = ({user, loggedInUser}) => {
    // Check whether the user is already followed
    const isFollowing = loggedInUser.following.some(user => user === user.id);

    // If the user is already followed, send a unfollow request, otherwise send a follow request
    const handleFollowUnfollow = async () => {
        const data = {
        'followee_id' : user.id,
        }
        try {
            await api.patch(`/user?action=${isFollowing ? 'unfollow' : 'follow'}`, data);
        } catch (error) {
            console.error("User follow/unfollow failed:", error.response?.data || error.message);
        }
    }

    return (
        <Card>
            <CardContent>
                <Typography gutterBottom variant="h5" component="div">
                {user.username}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Joined on {user.created_at}
                </Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleFollowUnfollow}>{isFollowing ? 'Unfollow' : 'Follow'}</Button>            </CardActions>
        </Card>
    )
}

export default UserCard