import { useEffect, useState } from "react";
import ResponsiveDrawer from '../components/Drawer';

import { Box} from "@mui/material";

import PostForm from '../components/PostForm';
import Post from '../components/Post';
import api from "../utils/api";


const Dashboard = () => {
  const [posts, setPosts] = useState([]);

  // Fetch posts on page load
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const response = await api.get('/post');
        setPosts(response.data);
      } catch (error) {
        console.error("Posts fetch failed:", error.response?.data || error.message);
      }
    };
    fetchPosts();
  }, []);

  const loggedInUser = JSON.parse(localStorage.getItem('user'));

  return (
    <ResponsiveDrawer>
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        Welcome {loggedInUser.username}

        <PostForm />

        <Box sx={{ flexGrow: 1, p: 2 }}>
        {posts.map((post) => (
            <Post key={post.id} {...post} />
        ))}
        </Box>
      </Box>
    </ResponsiveDrawer>
  );
};

export default Dashboard;