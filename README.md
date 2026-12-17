# Confecciones Luna Azul

Sitio web comercial y catálogo digital de **Confecciones Luna Azul**, negocio dedicado a la fabricación de chaquetas de graduación, dotaciones empresariales y confecciones personalizadas.

Con sede principal en Bogotá y atención a clientes en toda Colombia.

## Enlaces del proyecto

- **Sitio web:** https://luna-azul-dun.vercel.app/
- **Repositorio GitHub:** https://github.com/jmgc9601-pixel/Luna_Azul

## Tecnologías utilizadas

- **Frontend:** React 19, TypeScript y Vite.
- **Enrutamiento:** React Router.
- **Backend y autenticación:** Supabase Auth.
- **Base de datos:** PostgreSQL con Row Level Security (RLS).
- **Almacenamiento de imágenes:** Supabase Storage.
- **Despliegue:** Vercel.
- **Pruebas:** Vitest y React Testing Library.
- **Calidad de código:** ESLint.

## Funcionalidades principales

### Sitio público
- Página de inicio con información del negocio.
- Catálogo de productos y portafolio de trabajos.
- Navegación por categorías.
- Visualización de detalles de productos.
- Secciones de servicios, nosotros y contacto.
- Diseño adaptable a dispositivos móviles, tabletas y computadores.
- Acceso directo a los canales de contacto por WhatsApp, teléfono y redes sociales.

### Panel administrativo
- Inicio de sesión para administradores.
- Gestión de productos.
- Creación, edición y eliminación de productos.
- Gestión de fotografías de productos.
- Selección de imágenes principales.
- Administración del contenido publicado en el catálogo.

## Configuración del proyecto

### Requisitos

- Node.js y npm.
- Una cuenta de Supabase.
- Una cuenta de Vercel para el despliegue.

### 1. Clonar el repositorio

```bash
git clone https://github.com/jmgc9601-pixel/Luna_Azul.git
cd Luna_Azul
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar Supabase

1. Crear un proyecto en Supabase.
2. Abrir el SQL Editor.
3. Ejecutar el contenido completo de `supabase/schema.sql`.

Este archivo configura las tablas, categorías iniciales, políticas RLS, funciones y el bucket `product-images`.

### 4. Crear el administrador

1. En Supabase, entrar a **Authentication → Users**.
2. Crear el usuario administrador.
3. Registrar su usuario en `public.admin_users` mediante SQL Editor:

```sql
insert into public.admin_users (user_id, email)
select id, email
from auth.users
where email = 'correo-del-administrador@ejemplo.com'
on conflict (user_id) do update
set email = excluded.email,
    is_active = true;
```

El acceso administrativo depende de que el usuario esté registrado y activo en `admin_users`.

### 5. Configurar variables de entorno

Copiar `.env.example` como `.env.local` y completar las variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_WHATSAPP_NUMBER=
VITE_PHONE_DISPLAY=
VITE_PHONE_TEL=
VITE_CONTACT_EMAIL=
VITE_INSTAGRAM_URL=
VITE_FACEBOOK_URL=
```

Configurar las mismas variables en Vercel para los entornos correspondientes.

**Importante:** nunca publicar credenciales privadas ni incluir claves `service_role` en el frontend o en
