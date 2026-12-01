# Sistema de Control de Biblioteca Universitaria

Aplicacion web desarrollada con React y Vite para consultar el catalogo de libros,
solicitar prestamos y administrar los recursos de una biblioteca universitaria.
Forma parte del Proyecto Final Integrador de la carrera Ingenieria en Desarrollo
y Gestion de Software de la Universidad Tecnologica El Retono (UTR),
9o cuatrimestre.

## Tecnologias

- React 19
- Vite 8
- React Router DOM
- JavaScript
- CSS
- Fetch API
- localStorage
- API REST con autenticacion JWT

## Requisitos previos

- Node.js 18 o superior
- npm
- Acceso a la API REST del proyecto

## Instalacion y ejecucion

```bash
npm install
cp .env.example .env
npm run dev
```

En Windows, si el comando `cp` no esta disponible, puedes crear `.env` a partir
de `.env.example` manualmente.

La aplicacion normalmente se inicia en `http://localhost:5173`.

## Variables de entorno

El proyecto utiliza las siguientes variables:

```env
VITE_API_URL=http://localhost:3000
VITE_API_APP_TOKEN=tu_token_de_aplicacion
```

| Variable | Descripcion |
|---|---|
| `VITE_API_URL` | URL base de la API REST |
| `VITE_API_APP_TOKEN` | Token de autenticacion de la aplicacion |

No subas al repositorio valores reales de los tokens. Usa `.env.example`
como plantilla y configura las variables reales en el entorno de despliegue.

## Scripts disponibles

```bash
npm run dev      # Inicia el servidor de desarrollo
npm run build    # Genera la version productiva en dist/
npm run preview  # Previsualiza el build de produccion
npm run lint     # Ejecuta Oxlint
```

## Funcionalidades

### Usuarios

- Inicio de sesion y registro.
- Consulta del catalogo de libros.
- Busqueda por titulo o autor.
- Filtrado por categoria.
- Solicitud de prestamos.
- Consulta de prestamos propios y sus estados.

### Administradores

- Gestion de usuarios y cambio de rol USER/ADMIN.
- Registro y edicion de libros.
- Consulta de todos los prestamos.
- Registro de devoluciones y observaciones.
- Restriccion de rutas y acciones segun el rol.

## Seguridad

Las peticiones enviadas por `src/services/api.js` incluyen:

- `x-api-token`: identifica y autoriza a la aplicacion web.
- `Authorization: Bearer <token>`: identifica al usuario autenticado.

El token y los datos del usuario se mantienen en `localStorage`.
Ante una respuesta HTTP `401`, la sesion se limpia y el usuario se redirige
automaticamente a `/login`. Ante una respuesta `403`, la aplicacion muestra
la pantalla de acceso restringido.

## Rutas de la aplicacion

| Ruta | Acceso | Descripcion |
|---|---|---|
| `/login` | Publica | Inicio de sesion |
| `/registro` | Publica | Registro de usuarios |
| `/catalogo` | Usuario autenticado | Catalogo de libros |
| `/solicitar/:id` | USER | Solicitud de prestamo |
| `/mis-prestamos` | USER | Prestamos del usuario |
| `/admin` | ADMIN | Dashboard de administracion |
| `/acceso-restringido` | Publica | Aviso de permisos insuficientes |

## Endpoints consumidos

| Metodo | Endpoint | Permiso |
|---|---|---|
| POST | `/api/auth/register` | App Token |
| POST | `/api/auth/login` | App Token |
| GET | `/api/auth/me` | Usuario autenticado |
| GET | `/api/users` | ADMIN |
| PATCH | `/api/users/:id/role` | ADMIN |
| GET | `/api/books` | USER / ADMIN |
| POST | `/api/books` | ADMIN |
| PUT | `/api/books/:id` | ADMIN |
| POST | `/api/loans/books` | USER / ADMIN |
| GET | `/api/loans/books` | USER / ADMIN |
| PATCH | `/api/loans/books/:id/return` | ADMIN |

## Arquitectura

```text
src/
├── components/     Componentes reutilizables y rutas protegidas
├── context/        Contexto y estado de autenticacion
├── pages/          Paginas de la aplicacion
├── services/       Cliente HTTP y servicios de API
├── assets/         Imagenes y recursos visuales
├── App.jsx         Configuracion de rutas
└── main.jsx        Punto de entrada de React
```

## Flujo Git

El repositorio debe mantener el siguiente flujo:

- `main`: version estable y desplegada.
- `develop`: integracion de funcionalidades.
- `feature/*`: desarrollo de nuevas funciones.
- `fix/*`: correccion de errores.

Los cambios deben integrarse mediante Pull Requests documentados y commits
atomicos.

## Despliegue

Construir la aplicacion con:

```bash
npm run build
```

El contenido generado se encuentra en `dist/`. Al desplegarse en Vercel,
Netlify, Render u otra plataforma equivalente, deben configurarse las variables
`VITE_API_URL` y `VITE_API_APP_TOKEN`.

Para una SPA desplegada en un servicio de hosting, agrega una regla de
rewrite para que las rutas sean procesadas por `index.html` y no produzcan
un error 404 al recargar.

## Entregables relacionados

- Diseno UI/UX en Figma: `<URL_PUBLICA_FIGMA>`
- Repositorio GitHub: `<URL_REPOSITORIO_GITHUB>`
- Aplicacion desplegada: `<URL_PUBLICA_DEPLOY>`

## Autor

Proyecto desarrollado por el equipo de 9o cuatrimestre IDGS de la UTR.
