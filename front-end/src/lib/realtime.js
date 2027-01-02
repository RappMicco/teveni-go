import { useEffect } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";

// Sa development: parehong origin (ipinapasa ng Vite ang /socket.io sa backend).
// Sa production na iba ang domain ng API: kunin ang origin mula sa VITE_API_URL.
const SOCKET_URL = import.meta.env.VITE_API_URL
  ? new URL(import.meta.env.VITE_API_URL).origin
  : undefined;

// Iisang koneksyon para sa buong app
export const socket = io(SOCKET_URL, { withCredentials: true, autoConnect: false });

// Kapag nag-login o nag-logout, kumonekta ulit para malaman ng server kung admin
export const reconnectRealtime = () => {
  socket.disconnect();
  socket.connect();
};

// Event → mga query na dapat kunin ulit
const INVALIDATE = {
  "catalog:changed": [
    ["products"],
    ["product"],
    ["brands"],
    ["admin-products"],
    ["admin-product"],
    ["inventory"],
    ["dashboard"],
  ],
  "categories:changed": [["categories"], ["products"], ["admin-products"]],
  "settings:changed": [["settings"], ["admin-settings"]],
  "orders:changed": [["orders"], ["order"], ["dashboard"]],
  "users:changed": [["users"]],
};

// Ilagay nang isang beses sa loob ng <QueryClientProvider>
export const useRealtimeSync = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const handlers = Object.entries(INVALIDATE).map(([event, keys]) => {
      const handler = () => keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      socket.on(event, handler);
      return [event, handler];
    });

    // Kapag naputol at bumalik ang koneksyon, baka may na-miss: kunin ulit ang lahat
    const onReconnect = () => queryClient.invalidateQueries();
    socket.io.on("reconnect", onReconnect);

    socket.connect();

    return () => {
      handlers.forEach(([event, handler]) => socket.off(event, handler));
      socket.io.off("reconnect", onReconnect);
      socket.disconnect();
    };
  }, [queryClient]);
};
