import axios from "axios";

// Deliberately NOT the shared `api` instance: that one attaches the staff JWT and redirects to /login on 401.
// A public visitor has no session, and the share token must not be mixed with credentials.
export const publicQuoteService = {
  // { agency, quote, validUntil } (public DTO). Rejects with the axios error (404 = invalid/expired/revoked, 429 = rate limit).
  getByToken: async (token) => {
    const response = await axios.get(
      `${import.meta.env.VITE_API_URL}/public/quotes/${encodeURIComponent(token)}`,
    );
    return response.data;
  },
};
