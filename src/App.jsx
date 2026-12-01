import { useContext } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider, AuthContext } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Catalogo from "./pages/Catalogo";
import SolicitudPrestamo from "./pages/SolicitudPrestamo";
import MisPrestamos from "./pages/MisPrestamos";
import Admin from "./pages/Admin";
import AccesoRestringido from "./pages/AccesoRestringido";

// Evita que un usuario ADMIN acceda por URL a solicitar préstamos o a Mis Préstamos
function SoloUsuarioRoute({ children }) {
  const auth = useContext(AuthContext) || {};
  const usuario = auth.usuario || auth.user || null;

  if (usuario?.rol === "ADMIN") {
    return <Navigate to="/catalogo" replace />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Pantallas públicas */}
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/acceso-restringido" element={<AccesoRestringido />} />

          {/* Pantallas para usuarios con sesión */}
          <Route
            path="/catalogo"
            element={
              <ProtectedRoute>
                <Catalogo />
              </ProtectedRoute>
            }
          />

          <Route
            path="/solicitar/:id"
            element={
              <ProtectedRoute>
                <SoloUsuarioRoute>
                  <SolicitudPrestamo />
                </SoloUsuarioRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/mis-prestamos"
            element={
              <ProtectedRoute>
                <SoloUsuarioRoute>
                  <MisPrestamos />
                </SoloUsuarioRoute>
              </ProtectedRoute>
            }
          />

          {/* Pantalla exclusiva del administrador */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute rol="ADMIN">
                <Admin />
              </ProtectedRoute>
            }
          />

          {/* Cualquier ruta inexistente */}
          <Route path="*" element={<Navigate to="/catalogo" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;