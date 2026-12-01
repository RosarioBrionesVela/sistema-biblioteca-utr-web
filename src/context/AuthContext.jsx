import { createContext, useState, useEffect } from "react";
import { apiFetch } from "../services/api";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const usuarioGuardado = localStorage.getItem("usuario");
      return usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
    } catch {
      localStorage.removeItem("usuario");
      return null;
    }
  });

  const iniciarSesion = (datosUsuario) => {
    setUsuario(datosUsuario);
    localStorage.setItem("usuario", JSON.stringify(datosUsuario));
  };

  const cerrarSesion = () => {
    setUsuario(null);
    localStorage.removeItem("usuario");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  // Sincroniza estado si apiFetch detecta 401
  useEffect(() => {
    const onUnauthorized = () => setUsuario(null);
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  // Valida la sesión guardada contra GET /api/auth/me al cargar la app
  useEffect(() => {
    if (!usuario?.token) return;

    let cancelado = false;

    const verificarSesion = async () => {
      try {
        const res = await apiFetch("/api/auth/me");
        if (!cancelado && res?.user) {
          const actualizado = { ...res.user, token: usuario.token };
          setUsuario(actualizado);
          localStorage.setItem("usuario", JSON.stringify(actualizado));
        }
      } catch {
        // Si es 401, apiFetch ya limpia la sesión y redirige a /login
      }
    };

    verificarSesion();

    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}