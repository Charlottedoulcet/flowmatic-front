import { api } from "./api"

export const quoteService = {

  // Paged search: { content, page, size, totalElements, totalPages }
  search: async ({ scope, q, status, page = 0, size = 10 }) => {
    const response = await api.get("/quotes", { params: { scope, q: q || undefined, status: status || undefined, page, size } });
    return response.data;
  },

  // { total, countByStatus, revenueByCurrency }
  getStats: async (scope = "all") => {
    const response = await api.get("/quotes/stats", { params: { scope } });
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/quotes/${id}/status`, { status });
    return response.data
  },

  // [{ fromStatus (null at creation), toStatus, changedAt, changedBy: { id, firstName, lastName } | null }], oldest first
  getHistory: async (id) => {
    const response = await api.get(`/quotes/${id}/history`);
    return response.data;
  },

  create: async (quoteData) => {
    const response = await api.post("/quotes", quoteData);
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/quotes/${id}`);
    return response.data;
  },

  update: async (id, quoteData) => {
    const response = await api.put(`/quotes/${id}`, quoteData);
    return response.data;
  },

  delete: async (id) => {
    await api.delete(`/quotes/${id}`);
  },

  extract: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post("/quotes/extract", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
};