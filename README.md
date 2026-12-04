# MOTOWORLD API

API REST (Node.js, Express y MySQL) para administrar el inventario de repuestos de un taller de motocicletas.

## Instalación
1. Crear la base de datos: `mysql -u root -p < motoworld.sql`
2. Copiar `.env.example` como `.env` y completar los valores.
3. `npm install`
4. `npm start` (o `npm run dev` para reiniciar automáticamente al guardar cambios).

## Rutas

| Método | Ruta | Permiso |
|---|---|---|
| POST | `/api/auth/registro` | Público (siempre crea un asesor) |
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/perfil` | Con sesión |
| GET | `/api/productos` | Admin y asesor (admite `?buscar=texto`) |
| GET | `/api/productos/:id` | Admin y asesor |
| POST | `/api/productos` | Solo admin |
| PUT | `/api/productos/:id` | Solo admin |
| PATCH | `/api/productos/:id` | Solo admin |
| DELETE | `/api/productos/:id` | Solo admin |

Para volver administrador a un usuario:
```sql
UPDATE usuarios SET rol = 'admin' WHERE correo = 'correo@ejemplo.com';
```
