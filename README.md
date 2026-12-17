# Confecciones Luna Azul

Sitio web comercial y catálogo de productos con panel administrativo privado para **Confecciones Luna Azul**, con sede principal en Bogotá y atención a nivel nacional en Colombia.

## Stack tecnológico

- **Frontend:** React + TypeScript + Vite + React Router.
- **Backend, autenticación y datos:** Supabase Auth y PostgreSQL con RLS.
- **Imágenes:** Supabase Storage.
- **Despliegue:** Vercel.

## Configuración inicial en Supabase

1. Abre el SQL Editor de Supabase y ejecuta el contenido completo de [`supabase/schema.sql`](./supabase/schema.sql).

   Esto crea las tablas, categorías iniciales, políticas RLS, funciones y el bucket `product-images`.

2. Desactiva el registro público en Supabase Auth si el sitio será administrado únicamente por usuarios autorizados.

3. Crea el usuario administrador desde **Authentication → Users → Add user → Create new user**.

4. Registra al administrador en `public.admin_users` desde el SQL Editor:

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email
   from auth.users
   where email = 'correo-del-propietario@ejemplo.com'
   on conflict (user_id) do update
     set email = excluded.email,
         is_active = true;
   ```

## Variables de entorno

Copia `.env.example` a `.env.local` y configura las variables utilizadas por la aplicación:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_WHATSAPP_NUMBER`
- `VITE_PHONE_DISPLAY`
- `VITE_PHONE_TEL`
- `VITE_CONTACT_EMAIL`
- `VITE_INSTAGRAM_URL`
- `VITE_FACEBOOK_URL`

Configura estas mismas variables en Vercel para los entornos correspondientes.

**Importante:** nunca incluyas claves privadas, como `service_role`, en el frontend ni en variables con prefijo `VITE_`.

## Formulario de contacto

El formulario valida los datos y permite continuar la conversación mediante WhatsApp. Los mensajes se preparan con la información proporcionada por el visitante.

El formulario no envía correos mediante Resend ni utiliza una API de envío de correo.

## Desarrollo y verificación local

Instala las dependencias:

```bash
npm install
```

Inicia el servidor de desarrollo:

```bash
npm run dev
```

Ejecuta las pruebas:

```bash
npm test
```

Verifica el código con ESLint:

```bash
npm run lint
```

Genera la compilación de producción:

```bash
npm run build
```

Para previsualizar la compilación:

```bash
npm run preview
```
