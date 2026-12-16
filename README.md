# Pádel · Reservas de la comunidad

App web para reservar la pista de pádel de la comunidad.

## Reglas
- Franjas de 1 hora de 09:00 a 22:00, con la comida (14:00–16:00) bloqueada. Todo se puede cambiar desde **Admin → Horario**.
- Máximo **1 hora por vivienda y día**. Se puede reservar con cualquier antelación.
- Las horas ocupadas aparecen bloqueadas y muestran qué vivienda las tiene.
- Las reglas se comprueban en el servidor y en la base de datos (restricciones únicas), así que no se pueden saltar ni con dos reservas simultáneas.
- No hay registro público: la administración da de alta cada vivienda.

## Desarrollo local
```bash
npm install
npm run dev        # http://localhost:3000
```
Sin `DATABASE_URL` usa una base de datos Postgres embebida (PGlite) en `.data/`.
La primera vez crea el usuario `admin` con contraseña `admin1234` (o la de `ADMIN_PASSWORD`). **Cámbiala al entrar.**

## Producción
Variables de entorno:
- `DATABASE_URL`: cadena de conexión de Postgres (Neon, Supabase…).
- `ADMIN_PASSWORD`: contraseña inicial del usuario `admin`.

Las tablas se crean solas al arrancar.
