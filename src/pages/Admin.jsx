import { useState, useEffect, useContext, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import {
    obtenerLibros,
    registrarLibro,
    editarLibro,
} from "../services/bookService";
import {
    obtenerUsuarios,
    cambiarRolUsuario,
    cambiarEstadoUsuario,
} from "../services/userService";
import { obtenerPrestamos, registrarDevolucion } from "../services/loanService";
import utrLogo from "../assets/utr-logo.png";
// Cambia este import al nombre exacto de tu imagen de fondo en src/assets/
import fondoAdmin from "../assets/fondo-admin.png";
import "./Admin.css";

const CATEGORIAS_LIBROS = [
    "Tecnología",
    "Ingeniería",
    "Ciencias",
    "Matemáticas",
    "Literatura",
    "Historia",
    "Administración",
    "Idiomas",
    "Arte",
    "Salud",
];

function PortadaLibro({ libro }) {
    const portadaDirecta =
        libro.portada || libro.imagen || libro.urlPortada || libro.imagenUrl || "";
    const isbnLimpio = String(libro.isbn || "").replace(/[^0-9Xx]/g, "");

    const [paso, setPaso] = useState("inicial");
    const [src, setSrc] = useState("");

    useEffect(() => {
        if (portadaDirecta) {
            setPaso("directa");
            setSrc(portadaDirecta);
        } else if (isbnLimpio) {
            setPaso("ol_isbn");
            setSrc(
                `https://covers.openlibrary.org/b/isbn/${isbnLimpio}-M.jpg?default=false`
            );
        } else {
            setPaso("ol_search");
            setSrc("");
        }
    }, [libro.id, portadaDirecta, isbnLimpio]);

    useEffect(() => {
        if (paso !== "ol_search" && paso !== "google_books") return;

        let cancelado = false;

        const buscarPortada = async () => {
            if (paso === "ol_search") {
                try {
                    const params = new URLSearchParams();
                    if (libro.titulo) params.set("title", libro.titulo);
                    if (libro.autor) params.set("author", libro.autor);
                    params.set("fields", "cover_i");
                    params.set("limit", "1");

                    const res = await fetch(
                        `https://openlibrary.org/search.json?${params.toString()}`
                    );
                    if (res.ok) {
                        const data = await res.json();
                        const coverId = data?.docs?.[0]?.cover_i;
                        if (!cancelado && coverId) {
                            setSrc(
                                `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`
                            );
                            return;
                        }
                    }
                } catch {
                    // Si falla Open Library, pasa a Google Books
                }

                if (!cancelado) {
                    setSrc("");
                    setPaso("google_books");
                }
                return;
            }

            if (paso === "google_books") {
                try {
                    const query = isbnLimpio
                        ? `isbn:${isbnLimpio}`
                        : [libro.titulo, libro.autor].filter(Boolean).join(" ");

                    if (query) {
                        const res = await fetch(
                            `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
                                query
                            )}&maxResults=1`
                        );
                        if (res.ok) {
                            const data = await res.json();
                            const img =
                                data?.items?.[0]?.volumeInfo?.imageLinks?.thumbnail ||
                                data?.items?.[0]?.volumeInfo?.imageLinks?.smallThumbnail;

                            if (!cancelado && img) {
                                setSrc(img.replace(/^http:\/\//i, "https://"));
                                return;
                            }
                        }
                    }
                } catch {
                    // Si falla Google Books, usa la portada de respaldo
                }

                if (!cancelado) {
                    setSrc("");
                    setPaso("fallback");
                }
            }
        };

        buscarPortada();

        return () => {
            cancelado = true;
        };
    }, [paso, libro.titulo, libro.autor, isbnLimpio]);

    const avanzarFallback = () => {
        if (paso === "directa") {
            if (isbnLimpio) {
                setPaso("ol_isbn");
                setSrc(
                    `https://covers.openlibrary.org/b/isbn/${isbnLimpio}-M.jpg?default=false`
                );
            } else {
                setSrc("");
                setPaso("ol_search");
            }
        } else if (paso === "ol_isbn") {
            setSrc("");
            setPaso("ol_search");
        } else if (paso === "ol_search") {
            setSrc("");
            setPaso("google_books");
        } else {
            setSrc("");
            setPaso("fallback");
        }
    };

    if (paso === "fallback" || !src) {
        return (
            <div className="adm-book-cover-fallback">
                <span>{libro.categoria || "Libro"}</span>
                <strong>{libro.titulo}</strong>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={libro.titulo}
            className="adm-book-cover"
            loading="lazy"
            onLoad={(e) => {
                if (e.currentTarget.naturalWidth <= 1) {
                    avanzarFallback();
                }
            }}
            onError={avanzarFallback}
        />
    );
}

function Admin() {
    const auth = useContext(AuthContext) || {};
    const usuario = auth.usuario || auth.user || null;
    const navigate = useNavigate();

    const [seccion, setSeccion] = useState("libros");
    const [libroEditandoId, setLibroEditandoId] = useState(null);
    const [isbn, setIsbn] = useState("");
    const [titulo, setTitulo] = useState("");
    const [autor, setAutor] = useState("");
    const [categoria, setCategoria] = useState("");
    const [stockTotal, setStockTotal] = useState("");
    const [cargando, setCargando] = useState(false);

    const [libros, setLibros] = useState([]);
    const [cargandoLibros, setCargandoLibros] = useState(false);
    const [busquedaLibro, setBusquedaLibro] = useState("");

    const [usuarios, setUsuarios] = useState([]);
    const [cargandoUsuarios, setCargandoUsuarios] = useState(false);
    const [errorUsuarios, setErrorUsuarios] = useState("");
    const [busquedaUsuario, setBusquedaUsuario] = useState("");
    const [filtroRolUsuario, setFiltroRolUsuario] = useState("TODOS");
    const [soloUsuariosActivos, setSoloUsuariosActivos] = useState(false);
    const [ordenUsuarios, setOrdenUsuarios] = useState("defecto");
    const [mostrarFiltrosUsuarios, setMostrarFiltrosUsuarios] = useState(false);
    const [paginaUsuarios, setPaginaUsuarios] = useState(1);

    const [prestamos, setPrestamos] = useState([]);
    const [cargandoPrestamos, setCargandoPrestamos] = useState(false);
    const [errorPrestamos, setErrorPrestamos] = useState("");
    const [busquedaPrestamo, setBusquedaPrestamo] = useState("");
    const [filtroEstadoPrestamo, setFiltroEstadoPrestamo] = useState("TODOS");
    const [ordenPrestamos, setOrdenPrestamos] = useState("defecto");
    const [mostrarFiltrosPrestamos, setMostrarFiltrosPrestamos] = useState(false);
    const [paginaPrestamos, setPaginaPrestamos] = useState(1);
    const [prestamoDetalle, setPrestamoDetalle] = useState(null);

    const filtrosPrestamosRef = useRef(null);
    const filtrosUsuariosRef = useRef(null);

    const cargarLibros = async () => {
        try {
            setCargandoLibros(true);
            const respuesta = await obtenerLibros();
            setLibros(Array.isArray(respuesta) ? respuesta : respuesta?.books || []);
        } catch (error) {
            console.error("Error al cargar libros:", error);
        } finally {
            setCargandoLibros(false);
        }
    };

    const cargarUsuarios = async () => {
        try {
            setCargandoUsuarios(true);
            setErrorUsuarios("");
            const respuesta = await obtenerUsuarios();
            setUsuarios(respuesta);
        } catch (error) {
            setErrorUsuarios(error.message);
        } finally {
            setCargandoUsuarios(false);
        }
    };

    const cargarPrestamos = async () => {
        try {
            setCargandoPrestamos(true);
            setErrorPrestamos("");
            const respuesta = await obtenerPrestamos();
            setPrestamos(respuesta);
        } catch (error) {
            setErrorPrestamos(error.message);
        } finally {
            setCargandoPrestamos(false);
        }
    };

    useEffect(() => {
        setMostrarFiltrosPrestamos(false);
        setMostrarFiltrosUsuarios(false);

        if (seccion === "libros") cargarLibros();
        if (seccion === "usuarios") cargarUsuarios();
        if (seccion === "prestamos") cargarPrestamos();
    }, [seccion]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                filtrosPrestamosRef.current &&
                !filtrosPrestamosRef.current.contains(e.target)
            ) {
                setMostrarFiltrosPrestamos(false);
            }
            if (
                filtrosUsuariosRef.current &&
                !filtrosUsuariosRef.current.contains(e.target)
            ) {
                setMostrarFiltrosUsuarios(false);
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setMostrarFiltrosPrestamos(false);
                setMostrarFiltrosUsuarios(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const handleLogout = () => {
        if (typeof auth.cerrarSesion === "function") {
            auth.cerrarSesion();
        } else if (typeof auth.logout === "function") {
            auth.logout();
        } else {
            localStorage.removeItem("token");
            localStorage.removeItem("usuario");
        }
        navigate("/login");
    };

    const handleRegistrarDevolucion = async (id) => {
        const observaciones = prompt("Escribe las observaciones de la devolución:");
        if (observaciones === null) return;

        try {
            await registrarDevolucion(id, observaciones);
            await cargarPrestamos();
            alert("Devolución registrada correctamente");
        } catch (error) {
            alert(error.message);
        }
    };

    const handleCambiarRol = async (usuarioItem) => {
        try {
            const nuevoRol = usuarioItem.rol === "USER" ? "ADMIN" : "USER";
            await cambiarRolUsuario(usuarioItem.id, nuevoRol);
            await cargarUsuarios();
            alert("Rol actualizado correctamente");
        } catch (error) {
            alert(error.message);
        }
    };

    const handleCambiarEstadoUsuario = async (usuarioItem) => {
        const nuevoEstado = !usuarioItem.activo;

        if (usuario?.id && usuarioItem.id === usuario.id && !nuevoEstado) {
            alert("No puedes dar de baja tu propia cuenta de administrador.");
            return;
        }

        const accionTexto = nuevoEstado ? "activar" : "dar de baja";
        if (
            !window.confirm(
                `¿Seguro que deseas ${accionTexto} a ${usuarioItem.nombre}?`
            )
        ) {
            return;
        }

        try {
            const respuesta = await cambiarEstadoUsuario(
                usuarioItem.id,
                nuevoEstado
            );
            await cargarUsuarios();
            alert(
                respuesta?.message ||
                    (nuevoEstado
                        ? "Usuario activado correctamente"
                        : "Usuario desactivado correctamente")
            );
        } catch (error) {
            alert(error.message);
        }
    };

    const limpiarFormulario = () => {
        setLibroEditandoId(null);
        setIsbn("");
        setTitulo("");
        setAutor("");
        setCategoria("");
        setStockTotal("");
    };

    const seleccionarLibroParaEditar = (libro) => {
        setLibroEditandoId(libro.id);
        setIsbn(libro.isbn || "");
        setTitulo(libro.titulo || "");
        setAutor(libro.autor || "");
        setCategoria(libro.categoria || "");
        setStockTotal(
            libro.stockTotal !== undefined && libro.stockTotal !== null
                ? String(libro.stockTotal)
                : ""
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!isbn || !titulo || !autor || !categoria || !stockTotal) {
            alert("Completa todos los campos");
            return;
        }

        const datosLibro = {
            isbn,
            titulo,
            autor,
            categoria,
            stockTotal: Number(stockTotal),
        };

        try {
            setCargando(true);

            if (libroEditandoId) {
                await editarLibro(libroEditandoId, datosLibro);
                alert("Libro actualizado correctamente");
            } else {
                await registrarLibro(datosLibro);
                alert("Libro registrado correctamente");
            }

            limpiarFormulario();
            await cargarLibros();
        } catch (error) {
            alert(error.message);
        } finally {
            setCargando(false);
        }
    };

    const normalizarTexto = (texto = "") =>
        texto
            .toString()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    const obtenerIniciales = (nombre = "") =>
        nombre
            .toString()
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() || "")
            .join("") || "U";

    const categoriasDisponibles = Array.from(
        new Set([
            ...CATEGORIAS_LIBROS,
            ...libros.map((l) => l.categoria).filter(Boolean),
        ])
    );

    const terminoLibro = normalizarTexto(busquedaLibro);
    const librosMostrados = terminoLibro
        ? libros.filter(
            (l) =>
                normalizarTexto(l.titulo).includes(terminoLibro) ||
                normalizarTexto(l.autor).includes(terminoLibro) ||
                normalizarTexto(l.isbn).includes(terminoLibro) ||
                normalizarTexto(l.categoria).includes(terminoLibro)
        )
        : libros.slice(0, 3);

    const POR_PAGINA_USUARIOS = 6;
    const terminoUsuario = normalizarTexto(busquedaUsuario);
    const usuariosBase = usuarios.filter((u) => {
        const coincideTexto =
            !terminoUsuario ||
            normalizarTexto(u.nombre).includes(terminoUsuario) ||
            normalizarTexto(u.matricula).includes(terminoUsuario) ||
            normalizarTexto(u.email).includes(terminoUsuario);

        const coincideRol =
            filtroRolUsuario === "TODOS" || u.rol === filtroRolUsuario;

        const coincideActivo = !soloUsuariosActivos || Boolean(u.activo);

        return coincideTexto && coincideRol && coincideActivo;
    });

    const usuariosFiltrados =
        ordenUsuarios === "nombre"
            ? [...usuariosBase].sort((a, b) =>
                  (a.nombre || "").localeCompare(b.nombre || "")
              )
            : ordenUsuarios === "matricula"
            ? [...usuariosBase].sort((a, b) =>
                  String(a.matricula || "").localeCompare(String(b.matricula || ""))
              )
            : usuariosBase;

    const totalPaginasUsuarios = Math.max(
        1,
        Math.ceil(usuariosFiltrados.length / POR_PAGINA_USUARIOS)
    );
    const paginaActualUsuarios = Math.min(paginaUsuarios, totalPaginasUsuarios);
    const inicioUsuario = (paginaActualUsuarios - 1) * POR_PAGINA_USUARIOS;
    const usuariosPaginados = usuariosFiltrados.slice(
        inicioUsuario,
        inicioUsuario + POR_PAGINA_USUARIOS
    );

    const limpiarFiltrosUsuarios = () => {
        setBusquedaUsuario("");
        setFiltroRolUsuario("TODOS");
        setSoloUsuariosActivos(false);
        setOrdenUsuarios("defecto");
        setPaginaUsuarios(1);
        setMostrarFiltrosUsuarios(false);
    };

    const POR_PAGINA_PRESTAMOS = 6;
    const estadosPrestamoDisponibles = Array.from(
        new Set(prestamos.map((p) => p.estatus).filter(Boolean))
    );

    const terminoPrestamo = normalizarTexto(busquedaPrestamo);
    const prestamosBase = prestamos.filter((p) => {
        const coincideTexto =
            !terminoPrestamo ||
            normalizarTexto(p.usuario).includes(terminoPrestamo) ||
            normalizarTexto(p.libro).includes(terminoPrestamo) ||
            normalizarTexto(p.fechaPrestamo).includes(terminoPrestamo) ||
            normalizarTexto(p.fechaDevolucionEstimada).includes(terminoPrestamo);

        const coincideEstado =
            filtroEstadoPrestamo === "TODOS" ||
            p.estatus === filtroEstadoPrestamo;

        return coincideTexto && coincideEstado;
    });

    const prestamosFiltrados =
        ordenPrestamos === "reciente"
            ? [...prestamosBase].sort((a, b) =>
                  String(b.fechaPrestamo || "").localeCompare(
                      String(a.fechaPrestamo || "")
                  )
              )
            : ordenPrestamos === "usuario"
            ? [...prestamosBase].sort((a, b) =>
                  (a.usuario || "").localeCompare(b.usuario || "")
              )
            : ordenPrestamos === "libro"
            ? [...prestamosBase].sort((a, b) =>
                  (a.libro || "").localeCompare(b.libro || "")
              )
            : prestamosBase;

    const totalPaginasPrestamos = Math.max(
        1,
        Math.ceil(prestamosFiltrados.length / POR_PAGINA_PRESTAMOS)
    );
    const paginaActualPrestamos = Math.min(paginaPrestamos, totalPaginasPrestamos);
    const inicioPrestamo = (paginaActualPrestamos - 1) * POR_PAGINA_PRESTAMOS;
    const prestamosPaginados = prestamosFiltrados.slice(
        inicioPrestamo,
        inicioPrestamo + POR_PAGINA_PRESTAMOS
    );

    const limpiarFiltrosPrestamos = () => {
        setBusquedaPrestamo("");
        setFiltroEstadoPrestamo("TODOS");
        setOrdenPrestamos("defecto");
        setPaginaPrestamos(1);
        setMostrarFiltrosPrestamos(false);
    };

    const claseEstadoPrestamo = (estatus = "") => {
        const est = estatus.toUpperCase();
        if (est === "PRESTADO") return "prestado";
        if (est === "DEVUELTO") return "devuelto";
        return "alerta";
    };

    const esAdmin = usuario?.rol === "ADMIN";
    const nombreUsuario = usuario?.nombre || "Roberto Gómez";
    const rolUsuario = esAdmin ? "Administrador" : "Usuario";
    const iniciales = obtenerIniciales(nombreUsuario);

    return (
        <div
            className="adm-layout"
            style={{ backgroundImage: `url(${fondoAdmin})` }}
        >
            {/* Sidebar izquierdo idéntico al de Catálogo */}
            <aside className="adm-sidebar">
                <div className="adm-sidebar-top">
                    <div className="adm-logo-wrap">
                        <img
                            src={utrLogo}
                            alt="Escudo Universidad Tecnológica El Retoño"
                            className="adm-logo"
                        />
                    </div>

                    <nav className="adm-nav" aria-label="Navegación principal">
                        <NavLink
                            to="/catalogo"
                            className={({ isActive }) =>
                                `adm-nav-link ${isActive ? "active" : ""}`
                            }
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                                <path d="M3 10.5L12 3l9 7.5" />
                                <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
                            </svg>
                            <span>Inicio</span>
                        </NavLink>

                        {!esAdmin && (
                            <NavLink
                                to="/mis-prestamos"
                                className={({ isActive }) =>
                                    `adm-nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                                    <rect x="5" y="4" width="14" height="17" rx="2" />
                                    <path d="M9 4V2.8A.8.8 0 0 1 9.8 2h4.4a.8.8 0 0 1 .8.8V4" />
                                    <line x1="9" y1="10" x2="15" y2="10" />
                                    <line x1="9" y1="14" x2="15" y2="14" />
                                </svg>
                                <span>Préstamos</span>
                            </NavLink>
                        )}

                        <NavLink
                            to="/admin"
                            className={({ isActive }) =>
                                `adm-nav-link ${isActive ? "active" : ""}`
                            }
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                                <circle cx="12" cy="12" r="3" />
                                <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
                            </svg>
                            <span>Panel Admin</span>
                        </NavLink>
                    </nav>
                </div>

                <div className="adm-sidebar-footer">
                    <div className="adm-user">
                        {usuario?.foto ? (
                            <img
                                src={usuario.foto}
                                alt={nombreUsuario}
                                className="adm-avatar-img"
                            />
                        ) : (
                            <div className="adm-avatar" aria-hidden="true">
                                {iniciales || "A"}
                            </div>
                        )}
                        <div className="adm-user-info">
                            <strong className="adm-user-name">{nombreUsuario}</strong>
                            <span className="adm-user-role">{rolUsuario}</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="adm-logout-btn"
                        title="Cerrar sesión"
                    >
                        Salir
                    </button>
                </div>
            </aside>

            {/* Contenido principal */}
            <main className="adm-main">
                <header className="adm-header">
                    <div className="adm-header-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="54" height="54">
                            <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.5.5 0 0 0-.6.22L2.7 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.82 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.6.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 8.2A2.3 2.3 0 1 1 9.7 10.5 2.3 2.3 0 0 1 12 8.2zm0 8.3c-1.95 0-3.6-1-4.25-2.35.02-1.4 2.85-2.17 4.25-2.17s4.23.77 4.25 2.17C15.6 15.5 13.95 16.5 12 16.5z" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="adm-title">Panel de Administrador</h1>
                        <p className="adm-subtitle">
                            Gestiona el catálogo, los préstamos y los usuarios.
                        </p>
                    </div>
                </header>

                {/* Tabs tipo píldora */}
                <nav className="adm-tabs">
                    <button
                        type="button"
                        className={`adm-tab-pill ${seccion === "libros" ? "active" : ""}`}
                        onClick={() => setSeccion("libros")}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18">
                            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                            <line x1="9" y1="7" x2="16" y2="7" />
                            <line x1="9" y1="11" x2="14" y2="11" />
                        </svg>
                        <span>Registrar / Editar Libro</span>
                    </button>

                    <button
                        type="button"
                        className={`adm-tab-pill ${seccion === "prestamos" ? "active" : ""}`}
                        onClick={() => setSeccion("prestamos")}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18">
                            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                            <rect x="9" y="3" width="6" height="4" rx="1" />
                            <line x1="9" y1="12" x2="15" y2="12" />
                            <line x1="9" y1="16" x2="13" y2="16" />
                        </svg>
                        <span>Control de Préstamos Activos</span>
                    </button>

                    <button
                        type="button"
                        className={`adm-tab-pill ${seccion === "usuarios" ? "active" : ""}`}
                        onClick={() => setSeccion("usuarios")}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                        <span>Gestión de Usuarios</span>
                    </button>
                </nav>

                {/* Sección Libros */}
                {seccion === "libros" && (
                    <div className="adm-books-grid">
                        <section className="adm-form-section">
                            <h2 className="adm-section-heading">
                                {libroEditandoId ? "Editar Libro" : "Registrar Libro"}
                            </h2>

                            <form onSubmit={handleSubmit} className="adm-book-form">
                                <div className="adm-form-row">
                                    <label htmlFor="isbn">ISBN</label>
                                    <input
                                        id="isbn"
                                        type="text"
                                        placeholder="Ingresa el ISBN"
                                        value={isbn}
                                        onChange={(e) => setIsbn(e.target.value)}
                                    />
                                </div>

                                <div className="adm-form-row">
                                    <label htmlFor="titulo">Título</label>
                                    <input
                                        id="titulo"
                                        type="text"
                                        placeholder="Ingresa el título"
                                        value={titulo}
                                        onChange={(e) => setTitulo(e.target.value)}
                                    />
                                </div>

                                <div className="adm-form-row">
                                    <label htmlFor="autor">Autor</label>
                                    <input
                                        id="autor"
                                        type="text"
                                        placeholder="Ingresa el autor"
                                        value={autor}
                                        onChange={(e) => setAutor(e.target.value)}
                                    />
                                </div>

                                <div className="adm-form-row">
                                    <label htmlFor="categoria">Categoría</label>
                                    <div className="adm-select-wrap">
                                        <select
                                            id="categoria"
                                            value={categoria}
                                            onChange={(e) => setCategoria(e.target.value)}
                                            className={!categoria ? "placeholder-select" : ""}
                                        >
                                            <option value="">Selecciona una categoría</option>
                                            {categoriasDisponibles.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </select>
                                        <svg
                                            className="adm-select-chevron"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </div>
                                </div>

                                <div className="adm-form-row">
                                    <label htmlFor="stock">Stock Total</label>
                                    <input
                                        id="stock"
                                        type="number"
                                        min="0"
                                        placeholder="Ingresa el stock"
                                        value={stockTotal}
                                        onChange={(e) => setStockTotal(e.target.value)}
                                    />
                                </div>

                                <div className="adm-form-actions">
                                    <button
                                        type="submit"
                                        className="adm-btn-primary"
                                        disabled={cargando}
                                    >
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="19" height="19">
                                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                            <polyline points="17 21 17 13 7 13 7 21" />
                                            <polyline points="7 3 7 8 15 8" />
                                        </svg>
                                        <span>
                                            {cargando
                                                ? "Guardando..."
                                                : libroEditandoId
                                                    ? "Actualizar Libro"
                                                    : "Guardar Libro"}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        className="adm-btn-secondary"
                                        onClick={limpiarFormulario}
                                    >
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="19" height="19">
                                            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                                            <path d="M3 3v5h5" />
                                        </svg>
                                        <span>Limpiar</span>
                                    </button>
                                </div>
                            </form>
                        </section>

                        {/* Columna derecha: Libros Registrados */}
                        <section className="adm-recent-section">
                            <div className="adm-recent-header">
                                <h2 className="adm-section-heading">Libros Registrados</h2>
                                <Link to="/catalogo" className="adm-see-all">
                                    Ver todos →
                                </Link>
                            </div>

                            <div className="adm-recent-card">
                                <div className="adm-book-search-box">
                                    <svg
                                        className="adm-book-search-icon"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        width="16"
                                        height="16"
                                        aria-hidden="true"
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <line x1="16.65" y1="16.65" x2="21" y2="21" />
                                    </svg>
                                    <input
                                        type="text"
                                        className="adm-book-search-input"
                                        placeholder="Buscar por título, autor o ISBN..."
                                        value={busquedaLibro}
                                        onChange={(e) => setBusquedaLibro(e.target.value)}
                                    />
                                    {busquedaLibro && (
                                        <button
                                            type="button"
                                            className="adm-book-search-clear"
                                            onClick={() => setBusquedaLibro("")}
                                            aria-label="Limpiar búsqueda"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {cargandoLibros && (
                                    <p className="adm-state-msg">Cargando libros...</p>
                                )}

                                {!cargandoLibros && libros.length === 0 && (
                                    <p className="adm-state-msg">
                                        No hay libros registrados todavía.
                                    </p>
                                )}

                                {!cargandoLibros &&
                                    libros.length > 0 &&
                                    librosMostrados.length === 0 && (
                                        <p className="adm-state-msg">
                                            No se encontraron libros con "{busquedaLibro}".
                                        </p>
                                    )}

                                {!cargandoLibros && librosMostrados.length > 0 && (
                                    <div className="adm-recent-list">
                                        {librosMostrados.map((libro) => {
                                            const disponible =
                                                Number(libro.stockDisponible ?? libro.stockTotal ?? 0) > 0;

                                            return (
                                                <div
                                                    key={libro.id}
                                                    className={`adm-book-item ${libroEditandoId === libro.id ? "editing" : ""
                                                        }`}
                                                    onClick={() => seleccionarLibroParaEditar(libro)}
                                                    title="Haz clic para editar este libro"
                                                >
                                                    <PortadaLibro libro={libro} />

                                                    <div className="adm-book-info">
                                                        <h3>{libro.titulo}</h3>
                                                        <p>{libro.autor}</p>
                                                    </div>

                                                    <span
                                                        className={`adm-status-dot ${disponible ? "online" : "offline"
                                                            }`}
                                                        title={disponible ? "Disponible" : "Sin stock"}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>
                )}

                {/* Sección Préstamos */}
                {seccion === "prestamos" && (
                    <section className="adm-loans-section">
                        <div className="adm-loans-toolbar">
                            <div className="adm-loans-search-box">
                                <span className="adm-loans-search-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="11" cy="11" r="7" />
                                        <line x1="16.65" y1="16.65" x2="21" y2="21" />
                                    </svg>
                                </span>
                                <input
                                    type="text"
                                    className="adm-loans-search-input"
                                    placeholder="Buscar por nombre de usuario o libro..."
                                    value={busquedaPrestamo}
                                    onChange={(e) => {
                                        setBusquedaPrestamo(e.target.value);
                                        setPaginaPrestamos(1);
                                    }}
                                />
                                {busquedaPrestamo && (
                                    <button
                                        type="button"
                                        className="adm-loans-clear-search"
                                        onClick={() => {
                                            setBusquedaPrestamo("");
                                            setPaginaPrestamos(1);
                                        }}
                                        aria-label="Limpiar búsqueda"
                                    >
                                        ×
                                    </button>
                                )}
                            </div>

                            <div className="adm-loans-filter-dropdown-wrap" ref={filtrosPrestamosRef}>
                                <button
                                    type="button"
                                    className={`adm-loans-filters-btn ${
                                        mostrarFiltrosPrestamos ||
                                        filtroEstadoPrestamo !== "TODOS" ||
                                        ordenPrestamos !== "defecto"
                                            ? "adm-loans-filters-btn-active"
                                            : ""
                                    }`}
                                    onClick={() => setMostrarFiltrosPrestamos((prev) => !prev)}
                                >
                                    <span>Filtros</span>
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </button>

                                {mostrarFiltrosPrestamos && (
                                    <div className="adm-loans-filters-popover">
                                        <div className="adm-filter-sort">
                                            <label htmlFor="prestamo-estado-select">Estado</label>
                                            <select
                                                id="prestamo-estado-select"
                                                value={filtroEstadoPrestamo}
                                                onChange={(e) => {
                                                    setFiltroEstadoPrestamo(e.target.value);
                                                    setPaginaPrestamos(1);
                                                }}
                                            >
                                                <option value="TODOS">Todos</option>
                                                {estadosPrestamoDisponibles.map((est) => (
                                                    <option key={est} value={est}>
                                                        {est}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="adm-filter-sort">
                                            <label htmlFor="prestamo-orden-select">Ordenar por</label>
                                            <select
                                                id="prestamo-orden-select"
                                                value={ordenPrestamos}
                                                onChange={(e) => {
                                                    setOrdenPrestamos(e.target.value);
                                                    setPaginaPrestamos(1);
                                                }}
                                            >
                                                <option value="defecto">Por defecto</option>
                                                <option value="reciente">Más recientes</option>
                                                <option value="usuario">Usuario (A - Z)</option>
                                                <option value="libro">Libro (A - Z)</option>
                                            </select>
                                        </div>

                                        <button
                                            type="button"
                                            className="adm-filter-reset-btn"
                                            onClick={limpiarFiltrosPrestamos}
                                        >
                                            Limpiar filtros
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="adm-loans-card">
                            {cargandoPrestamos && (
                                <p className="adm-state-msg">Cargando préstamos...</p>
                            )}
                            {errorPrestamos && (
                                <p className="adm-state-msg error">{errorPrestamos}</p>
                            )}

                            {!cargandoPrestamos && !errorPrestamos && (
                                <>
                                    <div className="adm-table-wrapper">
                                        <table className="adm-loans-table">
                                            <thead>
                                                <tr>
                                                    <th>Usuario</th>
                                                    <th>Libro</th>
                                                    <th>Fecha de préstamo</th>
                                                    <th>Fecha de devolución</th>
                                                    <th className="text-center">Estado</th>
                                                    <th className="text-center">Acción</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {prestamosPaginados.map((prestamo) => (
                                                    <tr key={prestamo.loanId}>
                                                        <td>
                                                            <div className="adm-loan-user-cell">
                                                                {prestamo.usuarioFoto ? (
                                                                    <img
                                                                        src={prestamo.usuarioFoto}
                                                                        alt={prestamo.usuario}
                                                                        className="adm-loan-avatar-img"
                                                                    />
                                                                ) : (
                                                                    <span className="adm-loan-avatar" aria-hidden="true">
                                                                        {obtenerIniciales(prestamo.usuario)}
                                                                    </span>
                                                                )}
                                                                <span className="adm-loan-user-name">
                                                                    {prestamo.usuario}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="adm-loan-book-cell">{prestamo.libro}</td>
                                                        <td>{prestamo.fechaPrestamo}</td>
                                                        <td>{prestamo.fechaDevolucionEstimada}</td>
                                                        <td className="text-center">
                                                            <span
                                                                className={`adm-loan-badge ${claseEstadoPrestamo(
                                                                    prestamo.estatus
                                                                )}`}
                                                            >
                                                                {prestamo.estatus}
                                                            </span>
                                                        </td>
                                                        <td className="text-center">
                                                            {prestamo.estatus === "PRESTADO" ? (
                                                                <button
                                                                    type="button"
                                                                    className="adm-loan-btn-primary"
                                                                    onClick={() =>
                                                                        handleRegistrarDevolucion(prestamo.loanId)
                                                                    }
                                                                >
                                                                    Registrar devolución
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    className="adm-loan-btn-outline"
                                                                    onClick={() => setPrestamoDetalle(prestamo)}
                                                                >
                                                                    Ver Detalles
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}

                                                {prestamosPaginados.length === 0 && (
                                                    <tr>
                                                        <td colSpan="6" className="adm-empty-cell">
                                                            No hay préstamos registrados.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="adm-pagination-bar">
                                        <span className="adm-pagination-info">
                                            {prestamosFiltrados.length === 0
                                                ? "Mostrando 0 resultados"
                                                : `Mostrando ${inicioPrestamo + 1}-${Math.min(
                                                    inicioPrestamo + prestamosPaginados.length,
                                                    prestamosFiltrados.length
                                                )} de ${prestamosFiltrados.length} resultados`}
                                        </span>

                                        <div className="adm-pagination-controls">
                                            <button
                                                type="button"
                                                className="adm-page-btn"
                                                disabled={paginaActualPrestamos <= 1}
                                                onClick={() =>
                                                    setPaginaPrestamos((prev) => Math.max(1, prev - 1))
                                                }
                                                aria-label="Página anterior"
                                            >
                                                ‹
                                            </button>

                                            {Array.from(
                                                { length: totalPaginasPrestamos },
                                                (_, idx) => idx + 1
                                            ).map((num) => (
                                                <button
                                                    key={num}
                                                    type="button"
                                                    className={`adm-page-btn ${num === paginaActualPrestamos ? "active" : ""
                                                        }`}
                                                    onClick={() => setPaginaPrestamos(num)}
                                                >
                                                    {num}
                                                </button>
                                            ))}

                                            <button
                                                type="button"
                                                className="adm-page-btn"
                                                disabled={paginaActualPrestamos >= totalPaginasPrestamos}
                                                onClick={() =>
                                                    setPaginaPrestamos((prev) =>
                                                        Math.min(totalPaginasPrestamos, prev + 1)
                                                    )
                                                }
                                                aria-label="Página siguiente"
                                            >
                                                ›
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {prestamoDetalle && (
                            <div
                                className="adm-modal-backdrop"
                                onClick={() => setPrestamoDetalle(null)}
                            >
                                <div
                                    className="adm-modal-card"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="adm-modal-header">
                                        <div className="adm-modal-title-wrap">
                                            <span className="adm-modal-icon" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                                                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                                                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                                                </svg>
                                            </span>
                                            <div>
                                                <h3>Detalles del préstamo</h3>
                                                <span className="adm-modal-subtitle">
                                                    Resumen del movimiento
                                                </span>
                                            </div>
                                        </div>

                                        <div className="adm-modal-header-actions">
                                            <span
                                                className={`adm-loan-badge ${claseEstadoPrestamo(
                                                    prestamoDetalle.estatus
                                                )}`}
                                            >
                                                {prestamoDetalle.estatus}
                                            </span>
                                            <button
                                                type="button"
                                                className="adm-modal-close"
                                                onClick={() => setPrestamoDetalle(null)}
                                                aria-label="Cerrar"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    </div>

                                    <div className="adm-modal-body">
                                        <div className="adm-modal-highlights">
                                            <div className="adm-modal-info-row">
                                                {prestamoDetalle.usuarioFoto ? (
                                                    <img
                                                        src={prestamoDetalle.usuarioFoto}
                                                        alt={prestamoDetalle.usuario}
                                                        className="adm-loan-avatar-img"
                                                    />
                                                ) : (
                                                    <span className="adm-loan-avatar" aria-hidden="true">
                                                        {obtenerIniciales(prestamoDetalle.usuario)}
                                                    </span>
                                                )}
                                                <div>
                                                    <span className="adm-modal-label">Usuario</span>
                                                    <strong className="adm-modal-value">
                                                        {prestamoDetalle.usuario}
                                                    </strong>
                                                </div>
                                            </div>

                                            <div className="adm-modal-info-row">
                                                <span className="adm-modal-book-badge" aria-hidden="true">
                                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18">
                                                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                                                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                                                    </svg>
                                                </span>
                                                <div>
                                                    <span className="adm-modal-label">Libro</span>
                                                    <strong className="adm-modal-value">
                                                        {prestamoDetalle.libro}
                                                    </strong>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="adm-modal-dates-grid">
                                            <div className="adm-modal-date-box">
                                                <span className="adm-modal-label">Fecha de préstamo</span>
                                                <strong className="adm-modal-value">
                                                    {prestamoDetalle.fechaPrestamo || "—"}
                                                </strong>
                                            </div>

                                            <div className="adm-modal-date-box">
                                                <span className="adm-modal-label">Fecha de devolución</span>
                                                <strong className="adm-modal-value">
                                                    {prestamoDetalle.fechaDevolucionEstimada || "—"}
                                                </strong>
                                            </div>

                                            {prestamoDetalle.fechaDevolucionReal && (
                                                <div className="adm-modal-date-box adm-modal-date-full">
                                                    <span className="adm-modal-label">Devolución real</span>
                                                    <strong className="adm-modal-value">
                                                        {prestamoDetalle.fechaDevolucionReal}
                                                    </strong>
                                                </div>
                                            )}
                                        </div>

                                        <div className="adm-modal-notes">
                                            <span className="adm-modal-label">Observaciones</span>
                                            <p className="adm-modal-notes-text">
                                                {prestamoDetalle.observaciones ||
                                                    "Sin observaciones registradas."}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="adm-modal-footer">
                                        <button
                                            type="button"
                                            className="adm-modal-btn-close"
                                            onClick={() => setPrestamoDetalle(null)}
                                        >
                                            Cerrar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* Sección Usuarios */}
                {seccion === "usuarios" && (
                    <section className="adm-loans-section">
                        <div className="adm-loans-toolbar">
                            <div className="adm-loans-search-box">
                                <span className="adm-loans-search-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="11" cy="11" r="7" />
                                        <line x1="16.65" y1="16.65" x2="21" y2="21" />
                                    </svg>
                                </span>
                                <input
                                    type="text"
                                    className="adm-loans-search-input"
                                    placeholder="Buscar por nombre o matrícula..."
                                    value={busquedaUsuario}
                                    onChange={(e) => {
                                        setBusquedaUsuario(e.target.value);
                                        setPaginaUsuarios(1);
                                    }}
                                />
                                {busquedaUsuario && (
                                    <button
                                        type="button"
                                        className="adm-loans-clear-search"
                                        onClick={() => {
                                            setBusquedaUsuario("");
                                            setPaginaUsuarios(1);
                                        }}
                                        aria-label="Limpiar búsqueda"
                                    >
                                        ×
                                    </button>
                                )}
                            </div>

                            <div className="adm-loans-filter-dropdown-wrap" ref={filtrosUsuariosRef}>
                                <button
                                    type="button"
                                    className={`adm-loans-filters-btn ${
                                        mostrarFiltrosUsuarios ||
                                        soloUsuariosActivos ||
                                        filtroRolUsuario !== "TODOS" ||
                                        ordenUsuarios !== "defecto"
                                            ? "adm-loans-filters-btn-active"
                                            : ""
                                    }`}
                                    onClick={() => setMostrarFiltrosUsuarios((prev) => !prev)}
                                >
                                    <span>Filtros</span>
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </button>

                                {mostrarFiltrosUsuarios && (
                                    <div className="adm-loans-filters-popover">
                                        <label className="adm-filter-check">
                                            <input
                                                type="checkbox"
                                                checked={soloUsuariosActivos}
                                                onChange={(e) => {
                                                    setSoloUsuariosActivos(e.target.checked);
                                                    setPaginaUsuarios(1);
                                                }}
                                            />
                                            <span>Solo usuarios activos</span>
                                        </label>

                                        <div className="adm-filter-sort">
                                            <label htmlFor="usuario-rol-select">Rol</label>
                                            <select
                                                id="usuario-rol-select"
                                                value={filtroRolUsuario}
                                                onChange={(e) => {
                                                    setFiltroRolUsuario(e.target.value);
                                                    setPaginaUsuarios(1);
                                                }}
                                            >
                                                <option value="TODOS">Todos</option>
                                                <option value="ADMIN">ADMIN</option>
                                                <option value="USER">USER</option>
                                            </select>
                                        </div>

                                        <div className="adm-filter-sort">
                                            <label htmlFor="usuario-orden-select">Ordenar por</label>
                                            <select
                                                id="usuario-orden-select"
                                                value={ordenUsuarios}
                                                onChange={(e) => {
                                                    setOrdenUsuarios(e.target.value);
                                                    setPaginaUsuarios(1);
                                                }}
                                            >
                                                <option value="defecto">Por defecto</option>
                                                <option value="nombre">Nombre (A - Z)</option>
                                                <option value="matricula">Matrícula</option>
                                            </select>
                                        </div>

                                        <button
                                            type="button"
                                            className="adm-filter-reset-btn"
                                            onClick={limpiarFiltrosUsuarios}
                                        >
                                            Limpiar filtros
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="adm-loans-card">
                            {cargandoUsuarios && (
                                <p className="adm-state-msg">Cargando usuarios...</p>
                            )}
                            {errorUsuarios && (
                                <p className="adm-state-msg error">{errorUsuarios}</p>
                            )}

                            {!cargandoUsuarios && !errorUsuarios && (
                                <>
                                    <div className="adm-table-wrapper">
                                        <table className="adm-loans-table">
                                            <thead>
                                                <tr>
                                                    <th>Nombre</th>
                                                    <th>Matrícula</th>
                                                    <th>Correo</th>
                                                    <th className="text-center">Estado</th>
                                                    <th className="text-center">Rol</th>
                                                    <th className="text-center">Acción</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {usuariosPaginados.map((u) => (
                                                    <tr key={u.id}>
                                                        <td>
                                                            <div className="adm-loan-user-cell">
                                                                {u.foto ? (
                                                                    <img
                                                                        src={u.foto}
                                                                        alt={u.nombre}
                                                                        className="adm-loan-avatar-img"
                                                                    />
                                                                ) : (
                                                                    <span className="adm-loan-avatar" aria-hidden="true">
                                                                        {obtenerIniciales(u.nombre)}
                                                                    </span>
                                                                )}
                                                                <span className="adm-loan-user-name">
                                                                    {u.nombre}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>{u.matricula}</td>
                                                        <td>{u.email}</td>
                                                        <td className="text-center">
                                                            <span
                                                                className={`adm-loan-badge ${u.activo ? "prestado" : "alerta"
                                                                    }`}
                                                            >
                                                                {u.activo ? "Activo" : "Inactivo"}
                                                            </span>
                                                        </td>
                                                        <td className="text-center">
                                                            <span
                                                                className={`adm-role-badge ${u.rol === "ADMIN" ? "admin" : "user"
                                                                    }`}
                                                            >
                                                                {u.rol}
                                                            </span>
                                                        </td>
                                                        <td className="text-center">
                                                            <div className="adm-user-actions">
                                                                <button
                                                                    type="button"
                                                                    className="adm-loan-btn-primary"
                                                                    onClick={() => handleCambiarRol(u)}
                                                                >
                                                                    Cambiar rol
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className={
                                                                        u.activo
                                                                            ? "adm-loan-btn-danger"
                                                                            : "adm-loan-btn-outline"
                                                                    }
                                                                    disabled={usuario?.id === u.id && u.activo}
                                                                    onClick={() =>
                                                                        handleCambiarEstadoUsuario(u)
                                                                    }
                                                                >
                                                                    {u.activo ? "Dar de baja" : "Activar"}
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {usuariosPaginados.length === 0 && (
                                                    <tr>
                                                        <td colSpan="6" className="adm-empty-cell">
                                                            No se encontraron usuarios.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="adm-pagination-bar">
                                        <span className="adm-pagination-info">
                                            {usuariosFiltrados.length === 0
                                                ? "Mostrando 0 resultados"
                                                : `Mostrando ${inicioUsuario + 1}-${Math.min(
                                                    inicioUsuario + usuariosPaginados.length,
                                                    usuariosFiltrados.length
                                                )} de ${usuariosFiltrados.length} resultados`}
                                        </span>

                                        <div className="adm-pagination-controls">
                                            <button
                                                type="button"
                                                className="adm-page-btn"
                                                disabled={paginaActualUsuarios <= 1}
                                                onClick={() =>
                                                    setPaginaUsuarios((prev) => Math.max(1, prev - 1))
                                                }
                                                aria-label="Página anterior"
                                            >
                                                ‹
                                            </button>

                                            {Array.from(
                                                { length: totalPaginasUsuarios },
                                                (_, idx) => idx + 1
                                            ).map((num) => (
                                                <button
                                                    key={num}
                                                    type="button"
                                                    className={`adm-page-btn ${num === paginaActualUsuarios ? "active" : ""
                                                        }`}
                                                    onClick={() => setPaginaUsuarios(num)}
                                                >
                                                    {num}
                                                </button>
                                            ))}

                                            <button
                                                type="button"
                                                className="adm-page-btn"
                                                disabled={paginaActualUsuarios >= totalPaginasUsuarios}
                                                onClick={() =>
                                                    setPaginaUsuarios((prev) =>
                                                        Math.min(totalPaginasUsuarios, prev + 1)
                                                    )
                                                }
                                                aria-label="Página siguiente"
                                            >
                                                ›
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}

export default Admin;