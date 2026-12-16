# Confecciones Luna Azul

Sitio web comercial y catálogo con panel administrativo privado para **Confecciones Luna Azul** (sede principal en Bogotá con atención a nivel nacional en Colombia).

## Stack tecnológico

- **Frontend:** React + TypeScript + Vite + React Router (Mobile First)
- **Backend / Datos / Auth / Imágenes:** Supabase (Auth, PostgreSQL con RLS, Storage)
- **Despliegue y formulario:** Vercel + Serverless Function `/api/contact`

## Configuración inicial en Supabase

1. **Ejecutar el esquema SQL:**
   - Abre el **SQL Editor** en Supabase y ejecuta el contenido completo de [`supabase/schema.sql`](./supabase/schema.sql).
   - Esto crea de forma segura `admin_users`, `is_admin()`, `categories` (con las 3 categorías iniciales), `products`, `product_images`, las políticas RLS y el bucket `product-images`.

2. **Desactivar registro público en Supabase Auth:**
   - Ve a **Authentication -> Sign In / Providers** (o **Settings**) y desactiva **Allow new users to sign up**.

3. **Crear y autorizar el primer administrador:**
   - Ve a **Authentication -> Users -> Add user -> Create new user** y crea el usuario del propietario con su correo electrónico y contraseña.
   - Copia el **User UID** del usuario recién creado (o consulta su correo en `auth.users`).
   - En el **SQL Editor**, registra ese usuario en `public.admin_users`:
     ```sql
     insert into public.admin_users (user_id, email)
     select id, email
     from auth.users
     where email = 'correo-del-propietario@ejemplo.com'
     on conflict (user_id) do update
       set email = excluded.email,
           is_active = true;
     ```

4. **Variables de entorno:**
   Copia `.env.example` a `.env` y completa tus credenciales públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) y datos comerciales (`VITE_WHATSAPP_NUMBER`, `VITE_PHONE_DISPLAY`, `VITE_PHONE_TEL`, `VITE_CONTACT_EMAIL`).
   - **Nunca** utilices la clave `service_role` en el frontend.
   - En Vercel, configura además `RESEND_API_KEY`, `CONTACT_TO_EMAIL` y `CONTACT_FROM_EMAIL` para `/api/contact`.

## Desarrollo y verificación local

```bash
npm install
npm run dev
npm run build
npm test
```
