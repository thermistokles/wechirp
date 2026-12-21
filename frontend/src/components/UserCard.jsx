import { Card, CardMedia, CardContent, Typography, Button, CardActions } from "@mui/material";
import api from "../utils/api";

const UserCard = ({user, loggedInUser}) => {

    console.log("loggedInUser: ", loggedInUser)

    // Check whether the user is already followed
    const isFollowing = loggedInUser.following.some(user => user === user.id);

    // If the user is already followed, send a unfollow request, otherwise send a follow request
    const handleFollowUnfollow = async () => {
        const data = {
        'followee_id' : user.id,
        }
        try {
        var response = null
        if (isFollowing) {
            response = await api.patch('/user?action=unfollow', data);
        } else {
            response = await api.patch('/user?action=follow', data);
        }
        console.log("response: ", response)
        } catch (error) { 
            console.error("User follow/unfollow failed:", error.response?.data || error.message);
        }
    }

    return (
        <Card>
            <CardMedia
                sx={{ height: 140 }}
                // image="/static/images/cards/contemplative-reptile.jpg"
                title="green iguana"
            />
            <CardContent>
                <Typography gutterBottom variant="h5" component="div">
                {user.username}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Joined on {user.created_at}
                </Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleFollowUnfollow}>{isFollowing ? 'Unfollow' : 'Follow'}</Button>
                {/* <Button size="small">Learn More</Button> */}
            </CardActions>
        </Card>
    )
}

export default UserCard