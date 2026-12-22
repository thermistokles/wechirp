import { useEffect, useState } from "react";
import { Box, Card, CardContent, Typography } from '@mui/material';
import Editor from "./Editor";
import api from "../utils/api";

const Comments = ({postId}) => {
    const [comments, setComments] = useState([]);
    const [content, setContent] = useState("");

    // Fetch this post's comments
    useEffect(() => {
        const fetchComments = async () => {
            try {
                const response = await api.get('/comment', { params: { post_id: postId } });
                setComments(response.data);
            } catch (error) {
                console.error("Comments fetch failed:", error.response?.data || error.message);
            }
        };
        fetchComments();
    }, [postId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = {
            content: content,
            post_id: postId
        }
        try {
            await api.post('/comment', data);
        } catch (error) {
            console.error("Comment create failed:", error.response?.data || error.message);
        }

        setContent("");
    };

    return (
        <>
            <form onSubmit={handleSubmit}>
                <Editor value={content} onChange={setContent} />

                <button style={{ marginTop: 10 }} type="submit">
                Comment
                </button>
            </form>
            {comments.map((comment) => (
                <Card key={comment.id} sx={{ mb: 2 }}>
                    <CardContent>
                        <Box display="flex" alignItems="center">
                        <Typography 
                            variant="subtitle2" 
                            component="span" 
                            fontWeight="600" 
                            color="text.primary"
                        >
                            {comment.user.username}
                        </Typography>
                        
                        <Typography 
                            variant="caption" 
                            color="text.secondary"
                        >
                            {new Date(comment.created_at).toLocaleDateString()} 
                        </Typography>
                        </Box>
                        <Typography variant="body2" color="text.primary" mt={2}>
                        {comment.content}
                        </Typography>
                    </CardContent>
                    </Card>
            ))}
        </>
    )
}
export default Comments;