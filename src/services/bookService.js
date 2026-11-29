import { apiFetch } from "./api";

// Registrar un libro
export function registrarLibro(libro) {
  return apiFetch("/api/books", {
    method: "POST",
    body: JSON.stringify(libro),
  });
}

// Editar un libro
export function editarLibro(id, libro) {
  return apiFetch(`/api/books/${id}`, {
    method: "PUT",
    body: JSON.stringify(libro),
  });
}

// Obtener todos los libros
export function obtenerLibros() {
  return apiFetch("/api/books");
}