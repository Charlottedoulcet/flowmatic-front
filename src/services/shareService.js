import { api } from "./api";

// The dialog cannot be closed while create/revoke are pending: they must not hang forever.
export const PENDING_LIMIT = { timeout: 15000 };

export const shareService = {
  // { token, expiresAt }. The raw token is only ever returned here: the server stores a hash.
  // Creating a link revokes the previous one. expiresInDays: 1..365 (server default 30).
  create: async (quoteId, expiresInDays) => {
    const { data } = await api.post(`/quotes/${quoteId}/share-link`, { expiresInDays }, PENDING_LIMIT);
    return data;
  },

  // { active, expiresAt, createdAt } (never the token)
  getStatus: async (quoteId, config) => {
    const { data } = await api.get(`/quotes/${quoteId}/share-link`, config);
    return data;
  },

  // Idempotent (204)
  revoke: async (quoteId) => {
    await api.delete(`/quotes/${quoteId}/share-link`, PENDING_LIMIT);
  },
};
