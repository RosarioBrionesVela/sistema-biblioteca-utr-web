const API_URL = import.meta.env.VITE_API_URL;
const APP_TOKEN = import.meta.env.VITE_API_APP_TOKEN;

export async function apiFetch(endpoint, options = {}) {
  let usuario = null;
  try {
    const usuarioGuardado = localStorage.getItem("usuario");
    usuario = usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
  } catch {
    localStorage.removeItem("usuario");
  }

  const headers = {
    "Content-Type": "application/json",
    "x-api-token": APP_TOKEN,
    ...options.headers,
  };

  if (usuario?.token) {
    headers.Authorization = `Bearer ${usuario.token}`;
  }

  try {
    const respuesta = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (respuesta.status === 204) {
      return null;
    }

    const texto = await respuesta.text();
    let data = null;
    try {
      data = texto ? JSON.parse(texto) : null;
    } catch {
      data = texto;
    }

    const detallesCampos =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors
            .map((e) => (e.campo ? `${e.campo}: ${e.mensaje}` : e.mensaje))
            .filter(Boolean)
            .join(" · ")
        : "";

    const mensajeBase =
      (typeof data === "object" && (data?.message || data?.error)) ||
      (typeof data === "string" && data) ||
      "";

    const mensajeCompleto = detallesCampos
      ? `${mensajeBase ? `${mensajeBase}: ` : ""}${detallesCampos}`
      : mensajeBase;

    const crearError = (fallback) => {
      const err = new Error(mensajeCompleto || fallback);
      err.status = respuesta.status;
      err.code = data?.code || null;
      err.errors = data?.errors || null;
      return err;
    };

    // 401: x-api-token inválido, JWT faltante/expirado/inválido o usuario inactivo
    if (respuesta.status === 401) {
      const esLogin = endpoint.startsWith("/api/auth/login");

      if (!esLogin) {
        localStorage.removeItem("usuario");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth:unauthorized"));

        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }

      throw crearError("Sesión no válida o expirada. Inicia sesión de nuevo.");
    }

    // 403: FORBIDDEN o PROJECT_NOT_ALLOWED -> pantalla de acceso restringido
    if (respuesta.status === 403) {
      const err = crearError("No tienes permiso para acceder a este recurso.");
      sessionStorage.setItem(
        "utr_403_info",
        JSON.stringify({
          message: err.message,
          code: err.code || "FORBIDDEN",
        })
      );

      if (window.location.pathname !== "/acceso-restringido") {
        window.location.href = "/acceso-restringido";
      }

      throw err;
    }

    // 404: recurso o ruta no encontrada
    if (respuesta.status === 404) {
      throw crearError("No se encontró la información solicitada.");
    }

    // 409: conflicto (duplicado, sin stock, ya devuelto, stock menor al prestado)
    if (respuesta.status === 409) {
      throw crearError("No se pudo completar por un conflicto con el estado actual.");
    }

    // 429: demasiadas peticiones
    if (respuesta.status === 429) {
      throw crearError("Demasiadas peticiones. Espera un momento e intenta de nuevo.");
    }

    // 500+
    if (respuesta.status >= 500) {
      throw crearError("Error interno del servidor. Intenta más tarde.");
    }

    // 400 y otros errores HTTP
    if (!respuesta.ok) {
      throw crearError("Ocurrió un error al comunicarse con el servidor.");
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("No se pudo conectar con el servidor.");
    }

    throw error;
  }
}