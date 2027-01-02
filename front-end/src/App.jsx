import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CartProvider } from "./lib/cart.jsx";
import { useRealtimeSync } from "./lib/realtime.js";
import { StoreLayout } from "./components/store/StoreLayout.jsx";
import { Home } from "./pages/store/Home.jsx";
import { Shop } from "./pages/store/Shop.jsx";
import { Product } from "./pages/store/Product.jsx";
import { Cart } from "./pages/store/Cart.jsx";
import { Checkout } from "./pages/store/Checkout.jsx";
import { OrderSuccess } from "./pages/store/OrderSuccess.jsx";
import { TrackOrder } from "./pages/store/TrackOrder.jsx";
import { NotFound } from "./pages/store/NotFound.jsx";
import { Spinner } from "./components/ui/Feedback.jsx";

// Ang admin panel ay hiwalay na "chunk": hindi ito dina-download ng mga customer
const lazyPage = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const AdminLayout = lazyPage(() => import("./components/admin/AdminLayout.jsx"), "AdminLayout");
const Login = lazyPage(() => import("./pages/admin/Login.jsx"), "Login");
const Dashboard = lazyPage(() => import("./pages/admin/Dashboard.jsx"), "Dashboard");
const Orders = lazyPage(() => import("./pages/admin/Orders.jsx"), "Orders");
const OrderDetail = lazyPage(() => import("./pages/admin/OrderDetail.jsx"), "OrderDetail");
const Products = lazyPage(() => import("./pages/admin/Products.jsx"), "Products");
const ProductForm = lazyPage(() => import("./pages/admin/ProductForm.jsx"), "ProductForm");
const Inventory = lazyPage(() => import("./pages/admin/Inventory.jsx"), "Inventory");
const Categories = lazyPage(() => import("./pages/admin/Categories.jsx"), "Categories");
const Settings = lazyPage(() => import("./pages/admin/Settings.jsx"), "Settings");
const Users = lazyPage(() => import("./pages/admin/Users.jsx"), "Users");
const Account = lazyPage(() => import("./pages/admin/Account.jsx"), "Account");

const withSuspense = (element) => <Suspense fallback={<Spinner />}>{element}</Suspense>;

const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/shop", element: <Shop /> },
      { path: "/products/:slug", element: <Product /> },
      { path: "/cart", element: <Cart /> },
      { path: "/checkout", element: <Checkout /> },
      { path: "/order/:orderNumber", element: <OrderSuccess /> },
      { path: "/track", element: <TrackOrder /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  { path: "/admin/login", element: withSuspense(<Login />) },
  {
    path: "/admin",
    element: withSuspense(<AdminLayout />),
    children: [
      { index: true, element: withSuspense(<Dashboard />) },
      { path: "orders", element: withSuspense(<Orders />) },
      { path: "orders/:id", element: withSuspense(<OrderDetail />) },
      { path: "products", element: withSuspense(<Products />) },
      { path: "products/new", element: withSuspense(<ProductForm />) },
      { path: "products/:id", element: withSuspense(<ProductForm />) },
      { path: "inventory", element: withSuspense(<Inventory />) },
      { path: "categories", element: withSuspense(<Categories />) },
      { path: "settings", element: withSuspense(<Settings />) },
      { path: "users", element: withSuspense(<Users />) },
      { path: "account", element: withSuspense(<Account />) },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, error) => error?.status >= 500 && count < 2, // huwag ulitin ang 4xx
      refetchOnWindowFocus: false,
    },
  },
});

// Nakikinig sa Socket.IO at kusang kinukuha ang bagong data kapag may nagbago
const RealtimeSync = () => {
  useRealtimeSync();
  return null;
};

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <RealtimeSync />
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>
  </QueryClientProvider>
);
