import { useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import utrLogo from "../assets/utr-logo.png";
import "./AccesoRestringido.css";

function AccesoRestringido() {
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario } = useContext(AuthContext) || {};

  let infoGuardada = null;
  try {
    const raw = sessionStorage.getItem("utr_403_info");
    infoGuardada = raw ? JSON.parse(raw) : null;
  } catch {
    infoGuardada = null;
  }

  const codigo = location.state?.code || infoGuardada?.code || "FORBIDDEN";
  const mensaje =
    location.state?.message ||
    infoGuardada?.message ||
    "No tienes permisos para acceder a esta sección o módulo.";

  const volver = () => {
    sessionStorage.removeItem("utr_403_info");
    navigate(usuario ? "/catalogo" : "/login", { replace: true });
  };

  return (
    <div className="forbidden-page">
      <div className="forbidden-card">
        <img
          src={utrLogo}
          alt="Escudo Universidad Tecnológica El Retoño"
          className="forbidden-logo"
        />

        <div className="forbidden-code-badge">Error 403 · {codigo}</div>

        <h1 className="forbidden-title">Acceso Restringido</h1>
        <p className="forbidden-message">{mensaje}</p>

        <div className="forbidden-actions">
          <button
            type="button"
            onClick={volver}
            className="forbidden-btn-primary"
          >
            {usuario ? "Volver al Catálogo" : "Ir al Login"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AccesoRestringido;