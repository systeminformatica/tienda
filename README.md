# Tienda de System Informática

Sitio estático (GitHub Pages) con los datos en Supabase.

- `index.html`: la tienda y el panel (`/#panel`).
- `js/datos.js`: conexión con Supabase. La clave `sb_publishable_...` es pública: lo que se puede escribir lo deciden los permisos de la base.
- `sql/001_tienda_inicial.sql`: tablas y permisos.

## Quién entra al panel

Las cuentas cuyo correo está en `private.admins` y tienen usuario en Supabase (Authentication, Users).
