import axios from "axios";
import type { EtsySpyShopCreate } from "@/types";

const API_BASE = "/api";

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Clear tokens and redirect to login
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (username: string, password: string) => {
    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    const response = await api.post("/v1/auth/login", formData, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get("/v1/auth/me");
    return response.data;
  },
};

// Users API
export const usersApi = {
  list: async (params?: {
    skip?: number;
    limit?: number;
  }) => {
    const response = await api.get("/v1/auth/users", { params });
    return response.data;
  },

  get: async (id: number) => {
    const response = await api.get(`/v1/auth/users/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    // Register endpoint: only SUPER_ADMIN can create account
    const response = await api.post("/v1/auth/register", data);
    return response.data;
  },

  update: async (id: number, data: any) => {
    const response = await api.put(`/v1/auth/users/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    await api.delete(`/v1/auth/users/${id}`);
  },
};

// Shops API (Etsy shops & staff ownership)
export const shopsApi = {
  overview: async () => {
    const response = await api.get("/v1/shops-overview");
    return response.data;
  },

  create: async (data: { name: string }) => {
    const response = await api.post("/v1/shops", data);
    return response.data;
  },
  getAssignments: async (shopId: number) => {
    const response = await api.get(`/v1/shops/${shopId}/assignments`);
    return response.data;
  },
  updateAssignments: async (shopId: number, data: { staff_user_ids: number[] }) => {
    const response = await api.put(`/v1/shops/${shopId}/assignments`, data);
    return response.data;
  },
};

export const etsySpyApi = {
  list: async (params?: { search?: string }) => {
    const response = await api.get("/v1/etsy-spy-shops", { params });
    return response.data;
  },

  create: async (data: EtsySpyShopCreate) => {
    const response = await api.post("/v1/etsy-spy-shops", data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/v1/etsy-spy-shops/${id}`);
    return response.data;
  },
};

export const etsyOrdersApi = {
  list: async (params?: {
    page?: number;
    page_size?: number;
    shop_name?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
  }) => {
    const response = await api.get("/v1/orders", { params });
    return response.data;
  },

  dashboardStats: async () => {
    const response = await api.get("/v1/orders/dashboard-stats");
    return response.data;
  },

  get: async (orderNumber: string) => {
    const response = await api.get(`/v1/orders/${orderNumber}`);
    return response.data;
  },

  update: async (orderNumber: string, data: any) => {
    const response = await api.put(`/v1/orders/${orderNumber}`, data);
    return response.data;
  },

  sync: async (limit: number = 100) => {
    const response = await api.post("/v1/fetch-emails", null, {
      params: { limit, save_to_db: true },
    });
    return response.data;
  },

  resyncMissingProductTitle: async (limit: number = 500) => {
    const response = await api.post("/v1/resync-missing-product-title", null, {
      params: { limit },
    });
    return response.data;
  },

  exportExcel: async (params?: {
    shop_name?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
    order_numbers?: string[];
  }) => {
    const response = await api.get("/v1/orders/export/excel", {
      params,
      responseType: "blob",
    });
    return response.data;
  },

  exportSelectedExcel: async (data: {
    shop_name?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
    order_numbers?: string[];
  }) => {
    const params = new URLSearchParams();

    if (data.shop_name) params.append("shop_name", data.shop_name);
    if (data.date_from) params.append("date_from", data.date_from);
    if (data.date_to) params.append("date_to", data.date_to);
    if (data.search) params.append("search", data.search);
    for (const orderNumber of data.order_numbers || []) {
      params.append("order_numbers", orderNumber);
    }

    const response = await api.get("/v1/orders/export/excel", {
      params,
      responseType: "blob",
    });
    return response.data;
  },
};
