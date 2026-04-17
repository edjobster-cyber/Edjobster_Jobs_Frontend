import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach access token to every request if present
api.interceptors.request.use(
  (config) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (token) {
      if (config.headers && typeof (config.headers as any).set === "function") {
        (config.headers as any).set("Authorization", `Bearer ${token}`);
      } else {
        config.headers = {
          ...(config.headers as any),
          Authorization: `Bearer ${token}`,
        } as any;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// If backend says token is invalid/expired (401), clear auth and redirect to login
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      try {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user");
          localStorage.removeItem("company");
          // Redirect to auth page
          // Instead of forcing redirect here, dispatch a global event.
          // Header (and others) can listen and react (e.g., navigate or show toast).
          try {
            window.dispatchEvent(new Event("app:logout"));
          } catch {}
        }
      } catch (_) {
        // no-op
      }
    }
    return Promise.reject(error);
  }
);

export default api;
