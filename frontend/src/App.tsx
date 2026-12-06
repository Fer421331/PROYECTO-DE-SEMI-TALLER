import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import Login from "./pages/Login";
import Home from "./pages/home/Home";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import AdminDashboard from "./pages/admin/Dashboard/AdminDashboard";
import ProductList from "./pages/products/ProductList";
import ProductDetail from "./pages/products/ProductDetail";
import Cart from "./pages/cart/Cart";
import Favorites from "./pages/favorites/Favorites";
import Catalog from "./pages/catalog/Catalog";
import SalesList from "./pages/admin/Sales/SalesList";
import SaleDetail from "./pages/admin/Sales/SaleDetail";
import Address from "./pages/address/Address";
import AddressDetail from "./pages/address/AddressDetail";
import Bitacora from "./pages/admin/Bitacora/Bitacora";
import Functions from "./pages/admin/Functions/Functions";
import FunctionDetail from "./pages/admin/Functions/FunctionDetail";
import RolesList from "./pages/admin/Roles/RolesList";
import RolesDetail from "./pages/admin/Roles/RolesDetail";
import Users from "./pages/admin/Users/Users";
import UserRoles from "./pages/admin/UserRoles/UserRoles";
import FunctionsRoles from "./pages/admin/FunctionsRoles/FunctionsRoles";
import FunctionsRolesDetail from "./pages/admin/FunctionsRoles/FunctionsRolesDetail";
import Panel from "./pages/admin/Panel/Panel";
import DeliveryRoutesList from "./pages/admin/Delivery routes/DeliveryRoutesList";
import DeliveryRoutesDetail from "./pages/admin/Delivery routes/DeliveryRoutesDetail";
import Register from "./pages/auth/Register";
import Checkout from "./pages/checkout/Checkout";
import Payment from "./pages/checkout/Payment";
import PurchaseConfirmation from "./pages/checkout/PurchaseConfirmation";
import Profile from "./pages/profile/Profile";
import History from "./pages/history/History";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import VerifyRecoveryCode from "./pages/auth/VerifyRecoveryCode";
import ProductsImages from "./pages/products images/ProductsImages";
import Categories from "./pages/admin/Categories/Categories";
import CategorieDetail from "./pages/admin/Categories/CategorieDetail";
import Unauthorized from "./pages/Unauthorized";
import NotFound from "./pages/NotFound";
import InactivityWarning from "./components/common/InactivityWarning";
import { useAuth } from "./context/AuthContext";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";


function SessionFeedback() {
  const { isAuthenticated } = useAuth();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      sessionStorage.removeItem("logoutReason");
      setExpired(false);
      return;
    }

    if (sessionStorage.getItem("logoutReason") === "inactivity") {
      setExpired(true);
    }
  }, [isAuthenticated]);

  if (!expired) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "80px",
        right: "20px",
        zIndex: 100000,
        background: "#fff3cd",
        color: "#664d03",
        padding: "16px 22px",
        borderRadius: "8px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
      }}
    >
      Tu sesión ha expirado por inactividad. Inicia sesión nuevamente.
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <InactivityWarning />
        <SessionFeedback />

        <Routes>
          {/* RUTAS PÚBLICAS */}

          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-recovery-code" element={<VerifyRecoveryCode />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* ACCESO DENEGADO */}

          <Route
            path="/unauthorized"
            element={<Unauthorized />}
          />

          {/* RUTAS PROTEGIDAS POR AUTENTICACIÓN */}

          <Route element={<ProtectedRoute />}>

            {/* Compras */}

            <Route path="/cart" element={<Cart />} />

            <Route path="/checkout" element={<Checkout />} />

            <Route path="/checkout/payment" element={<Payment />} />

            <Route
              path="/checkout/purchase-confirmation"
              element={<PurchaseConfirmation />}
            />

            {/* Perfil */}

            <Route path="/profile" element={<Profile />} />

            <Route path="/history" element={<History />} />

            <Route path="/favorites" element={<Favorites />} />

            {/* Direcciones */}

            <Route path="/address" element={<Address />} />

            <Route
              path="/address/detail"
              element={<AddressDetail />}
            />
          </Route>

          {/* RUTAS ADMINISTRATIVAS CON PERMISOS */}

          {/* PRODUCTOS */}

          <Route
            element={<ProtectedRoute permission="PRODUCTOS" />}
          >
            <Route
              path="/admin/productos"
              element={<ProductList />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="PRODUCTOS_DETALLE" />}
          >
            <Route
              path="/admin/productos/detalle"
              element={<ProductDetail />}
            />
          </Route>

          {/* CATEGORÍAS */}

          <Route
            element={<ProtectedRoute permission="CATEGORIAS" />}
          >
            <Route
              path="/admin/categories"
              element={<Categories />}
            />

            <Route
              path="/categories"
              element={<Categories />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="CATEGORIAS_DETALLE" />}
          >
            <Route
              path="/admin/categories/detail"
              element={<CategorieDetail />}
            />
          </Route>

          {/* VENTAS */}

          <Route
            element={<ProtectedRoute permission="VENTAS" />}
          >
            <Route
              path="/admin/sales"
              element={<SalesList />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="VENTAS_DETALLE" />}
          >
            <Route
              path="/admin/sales/:venta_id"
              element={<SaleDetail />}
            />
          </Route>

          {/* FUNCIONES */}

          <Route
            element={<ProtectedRoute permission="FUNCIONES" />}
          >
            <Route
              path="/admin/functions"
              element={<Functions />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="FUNCIONES_DETALLE" />}
          >
            <Route
              path="/admin/functions/detail"
              element={<FunctionDetail />}
            />
          </Route>

          {/* ROLES */}

          <Route
            element={<ProtectedRoute permission="ROLES" />}
          >
            <Route
              path="/admin/roles"
              element={<RolesList />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="ROLES_DETALLE" />}
          >
            <Route
              path="/admin/roles/detail"
              element={<RolesDetail />}
            />
          </Route>

          {/* USUARIOS */}

          <Route
            element={<ProtectedRoute permission="USUARIOS" />}
          >
            <Route
              path="/admin/users"
              element={<Users />}
            />
          </Route>

          {/* FUNCIONES DE ROLES */}

          <Route
            element={<ProtectedRoute permission="FUNCIONES_ROLES" />}
          >
            <Route
              path="/admin/functions-roles"
              element={<FunctionsRoles />}
            />
          </Route>

          <Route
            element={<ProtectedRoute permission="FUNCIONES_ROLES_DETALLE" />}
          >
            <Route
              path="/admin/functions-roles/detail"
              element={<FunctionsRolesDetail />}
            />
          </Route>

          {/* MÓDULOS SIN FUNCIÓN REGISTRADA EN LOS INSERT */}

          {/* Dashboard */}
          <Route
            element={<ProtectedRoute permission="DASHBOARD" />}
          >
            <Route
              path="/admin/dashboard"
              element={<AdminDashboard />}
            />
          </Route>

          {/* Panel */}
          <Route
            element={<ProtectedRoute permission="PANEL" />}
          >
            <Route
              path="/admin/panel"
              element={<Panel />}
            />
          </Route>

          {/* Bitácora */}
          <Route
            element={<ProtectedRoute permission="BITACORA" />}
          >
            <Route
              path="/admin/bitacora"
              element={<Bitacora />}
            />
          </Route>

          {/* Roles de usuarios */}
          <Route
            element={<ProtectedRoute permission="ROLES_USUARIOS" />}
          >
            <Route
              path="/admin/user-roles"
              element={<UserRoles />}
            />
          </Route>

          {/* Rutas de entrega */}
          <Route
            element={<ProtectedRoute permission="RUTAS_ENTREGA" />}
          >
            <Route
              path="/admin/delivery-routes"
              element={<DeliveryRoutesList />}
            />

            <Route
              path="/admin/delivery-routes/new"
              element={<DeliveryRoutesDetail />}
            />

            <Route
              path="/admin/delivery-routes/:id"
              element={<DeliveryRoutesDetail />}
            />
          </Route>

          {/* Imágenes de productos */}
          <Route
            element={<ProtectedRoute permission="IMAGENES_PRODUCTOS" />}
          >
            <Route
              path="/admin/product-images"
              element={<ProductsImages />}
            />
          </Route>

          {/* RUTA PARA PÁGINAS INEXISTENTES */}

          <Route path="*" element={<NotFound />} />
        </Routes>

        <Footer />

      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;