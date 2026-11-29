import { apiFetch } from "./api";

// Obtener todos los préstamos
export function obtenerPrestamos() {
  return apiFetch("/api/loans/books");
}

// Registrar la devolución de un préstamo
export function registrarDevolucion(id, observaciones) {
  return apiFetch(`/api/loans/books/${id}/return`, {
    method: "PATCH",
    body: JSON.stringify({ observaciones }),
  });
}