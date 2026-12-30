import axios from "axios";

// Pages wrapped in <RoleRoute> (see routes/router.jsx): a 403 there means the user's role changed.
const ROLE_GUARDED_PATHS = /^\/(settings|employees|quotes\/new|quotes\/[^/]+\/edit)$/;

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// A 401 here means bad credentials, not an expired session: let the form show the error.
const AUTH_PATHS = ["/auth/login", "/auth/register"];

// The token in localStorage is shared by every tab, but the data on screen belongs to the account this
// tab was opened with. AuthProvider records it so that another account's token is never used for it.
let tabUserId = null;
export const setTabUser = (user) => {
  tabUserId = user?.id ?? null;
};
// Read from the token itself (JWT subject = user id): the separately stored "user" can lag behind it.
const tokenUserId = (token) => {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub ?? null;
  } catch {
    return null;
  }
};
// True only when the stored token provably belongs to someone else than this tab's account.
export const isOtherAccount = (token) => {
  const userId = tokenUserId(token);
  return tabUserId !== null && userId !== null && userId !== String(tabUserId);
};
const OTHER_ACCOUNT = "Vous êtes connecté avec un autre compte dans un autre onglet. Rechargez la page pour continuer.";

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (!AUTH_PATHS.includes(config.url) && isOtherAccount(token)) {
    return Promise.reject({ response: { status: 409, data: { message: OTHER_ACCOUNT } } });
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRequest = AUTH_PATHS.includes(error.config?.url);
    // A late answer to an old session must not wipe the one that replaced it.
    const current = localStorage.getItem("token");
    if (current && error.config?.headers?.Authorization !== `Bearer ${current}`) return Promise.reject(error);
    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    if (error.response?.status === 403 && ROLE_GUARDED_PATHS.test(window.location.pathname)) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?roleChanged=1";
    }
    return Promise.reject(error);
  },
);