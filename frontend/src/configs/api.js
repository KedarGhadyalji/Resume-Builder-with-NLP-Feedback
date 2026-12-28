import axios from "axios";
import toast from "react-hot-toast";
import { store } from "../app/store";
import { clearTokens, refreshAccess } from "../utils/session";
import { logout } from "../app/features/authSlice";

const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const state = store.getState();
    // Use the token from Redux if available, otherwise fallback to localStorage
    const token = localStorage.getItem("token") || state.auth.token; // storage has the newest

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Access tokens last 15 minutes: on an ended one, refresh once and repeat the request.
// Other 401s (such as a wrong current password) don't start with "Unauthorized:".
api.interceptors.response.use(undefined, async (error) => {
  const { status, data } = error.response ?? {};
  const request = error.config;
  if (status !== 401 || !data?.error?.message?.startsWith("Unauthorized:")) throw error;

  if (!request.retried) {
    request.retried = true;
    const failed = request.headers.Authorization?.replace("Bearer ", "");
    if (await refreshAccess(failed)) return api(request);
  }

  clearTokens();
  if (store.getState().auth.user) {
    store.dispatch(logout());
    toast.error("Your session ended. Please sign in again.");
  }
  throw error;
});

export default api;
