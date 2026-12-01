import { apiFetch } from "./api";

// Obtener todos los usuarios
export function obtenerUsuarios() {
  return apiFetch("/api/users");
}

// Cambiar el rol de un usuario
export function cambiarRolUsuario(id, rol) {
  return apiFetch(`/api/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ rol }),
  });
}

// Activar o desactivar un usuario
export function cambiarEstadoUsuario(id, activo) {
  return apiFetch(`/api/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ activo }),
  });
}