import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, toQuery } from "./api.js";
import { reconnectRealtime } from "./realtime.js";

// ---------- Storefront ----------

export const useSettings = () =>
  useQuery({
    queryKey: ["settings"],
    queryFn: () => api.get("/settings").then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get("/categories").then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

export const useBrands = () =>
  useQuery({
    queryKey: ["brands"],
    queryFn: () => api.get("/products/brands").then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

export const useProducts = (params = {}) =>
  useQuery({
    queryKey: ["products", params],
    queryFn: () => api.get(`/products${toQuery(params)}`).then((r) => r.data),
  });

export const useProduct = (slug) =>
  useQuery({
    queryKey: ["product", slug],
    queryFn: () => api.get(`/products/${slug}`).then((r) => r.data),
    enabled: Boolean(slug),
  });

// ---------- Auth ----------

export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: () =>
      api
        .get("/auth/me")
        .then((r) => r.data)
        .catch((err) => {
          if (err.status === 401) return null; // hindi naka-login: hindi error
          throw err;
        }),
    staleTime: 60 * 1000,
    retry: false,
  });

export const useLogin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.post("/auth/login", body).then((r) => r.data),
    onSuccess: (user) => {
      qc.setQueryData(["me"], user);
      reconnectRealtime(); // para maisali sa "admins" room
    },
  });
};

export const useLogout = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSettled: () => {
      qc.clear(); // burahin ang lahat ng naka-cache na admin data
      qc.setQueryData(["me"], null);
      reconnectRealtime(); // alisin sa "admins" room
    },
  });
};

// ---------- Admin: pangkalahatang hook para sa mga mutation ----------

// Pagkatapos magtagumpay, ipa-refresh ang mga listahang apektado
export const useAdminMutation = (mutationFn, invalidate = []) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => Promise.all(invalidate.map((key) => qc.invalidateQueries({ queryKey: key }))),
  });
};

export const useAdminQuery = (key, path, options = {}) =>
  useQuery({ queryKey: key, queryFn: () => api.get(path), ...options });
