import axios from "axios";
import toast from "react-hot-toast";
import { store } from "../app/store";
import { logout } from "../app/features/authSlice";

const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const state = store.getState();
    // Use the token from Redux if available, otherwise fallback to localStorage
    const token = state.auth.token || localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// A session ends when it expires or the password changes elsewhere: sign out cleanly.
// Other 401s (such as a wrong current password) don't start with "Unauthorized:".
api.interceptors.response.use(undefined, (error) => {
  const { status, data } = error.response ?? {};
  if (status === 401 && data?.error?.message?.startsWith("Unauthorized:") && store.getState().auth.user) {
    store.dispatch(logout());
    toast.error("Your session ended. Please sign in again.");
  }
  return Promise.reject(error);
});

export default api;
