import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

function ProtectedRoute({ children, rol }) {
  const { usuario } = useContext(AuthContext);

  // Si no ha iniciado sesión, lo manda al login
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // Si necesita rol ADMIN y no lo tiene -> pantalla de acceso restringido (403)
  if (rol && usuario.rol !== rol) {
    return (
      <Navigate
        to="/acceso-restringido"
        replace
        state={{
          code: "FORBIDDEN",
          message: `Acceso restringido: se requiere rol ${rol}.`,
        }}
      />
    );
  }

  return children;
}

export default ProtectedRoute;