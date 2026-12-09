import axios from "axios";

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url;
    // flask-jwt-extended answers 401 for a missing/expired token and 422 for
    // a malformed one or a bad signature (e.g. after a secret rotation).
    // Its error body uses "msg", which no other endpoint does.
    const isJwtError =
      status === 401 || (status === 422 && typeof error?.response?.data?.msg === "string");
    if (isJwtError) {
       
      console.warn(`${status} from API, signing out`, url);
      const hasToken = !!localStorage.getItem("accessToken");
      if (hasToken && window.location.pathname !== "/login") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default axios;
