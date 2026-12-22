import { useEffect, useState } from "react";

import ResponsiveDrawer from "../components/Drawer";
import UserCard from "../components/UserCard";
import api from "../utils/api";

const Profile = () => {
  const [users, setUsers] = useState([]);
  const loggedInUser = JSON.parse(localStorage.getItem('user'));

  // Fetch users on page load
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/user');
        setUsers(response.data);
      } catch (error) {
        console.error("Users fetch failed:", error.response?.data || error.message);
      }
    };
    fetchUsers();
  }, []);

  return (
    <ResponsiveDrawer>
        {users.map((user) => (
            <UserCard key={user.id} user={user} loggedInUser={loggedInUser} />
        ))}
    </ResponsiveDrawer>
  );
};

export default Profile;