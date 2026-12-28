import axios from "axios";

export const saveTokens = ({ token, refreshToken }) => {
  localStorage.setItem("token", token);
  localStorage.setItem("refreshToken", refreshToken);
};

export const clearTokens = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
};

const renew = async (failedToken) => {
  // Another request or tab may have refreshed while this one waited.
  const current = localStorage.getItem("token");
  if (current && current !== failedToken) return current;

  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post(`${import.meta.env.VITE_BASE_URL}/api/users/refresh`, { refreshToken });
    saveTokens(data);
    return data.token;
  } catch (error) {
    if (error.response?.status === 401) return null; // the session is over
    throw error; // server asleep or unreachable: stay signed in and let the request fail
  }
};

// A refresh token works only once, so tabs must take turns.
export const refreshAccess = (failedToken) =>
  navigator.locks ? navigator.locks.request("session-refresh", () => renew(failedToken)) : renew(failedToken);
