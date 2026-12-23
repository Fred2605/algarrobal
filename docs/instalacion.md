# Algarrobal: guía de instalación

Cómo poner en marcha tu propia copia de Algarrobal con usuarios y sincronización en la nube. Para probarla sin instalar nada basta la [demo en línea](https://fred2605.github.io/algarrobal/), que funciona en modo local; la descripción del proyecto está en el [README](../README.md).

La carpeta que se publica es `web/`. La base de datos se crea con [`supabase/esquema.sql`](../supabase/esquema.sql).

## Puesta en marcha

Se hace una sola vez y toma unos 20 minutos.

### 1. Crear el proyecto en Supabase

1. Crea una cuenta gratuita en [supabase.com](https://supabase.com).
2. Crea un proyecto nuevo. Elige una región cercana (por ejemplo São Paulo, `sa-east-1`) y guarda la contraseña de la base de datos en un lugar seguro.

### 2. Crear la base de datos

1. En el proyecto abre **SQL Editor** y crea una consulta nueva.
2. Copia todo el contenido de [`supabase/esquema.sql`](../supabase/esquema.sql), pégalo y pulsa **Run**.

Esto crea las tablas `zonas`, `arboles`, `mediciones` y `perfiles`, las reglas de seguridad y dos vistas de análisis (`v_crecimiento_arboles` y `v_resumen_zonas`). Se puede volver a ejecutar sin perder datos.

**Si ya tenías Algarrobal funcionando** con una versión anterior, vuelve a ejecutar el `esquema.sql` completo para actualizar la base. Las cuentas que ya existen conservan su rol; desde ese momento, las cuentas nuevas esperan la aprobación de un administrador.

### 3. Configurar el acceso de usuarios

En **Authentication**:

- En la configuración de URL, pon como **Site URL** la dirección donde publicarás la app (paso 5). Los correos de confirmación, de invitación y de cambio de contraseña llevan a esa dirección.
- En el proveedor **Email**, la opción de confirmar el correo viene activada. Déjala así si quieres que cada persona confirme su correo, o desactívala para un equipo pequeño y de confianza. El servicio de correo incluido en Supabase envía pocos correos por hora; si vas a registrar a muchas personas a la vez, desactiva la confirmación o configura un servidor de correo propio (SMTP).

### 4. Conectar la app con tu proyecto

1. En Supabase pulsa **Connect** (o ve a Project Settings, sección API) y copia:
   - la **URL del proyecto** (termina en `.supabase.co`)
   - la **clave pública** (`anon` o `publishable`)
2. Abre `web/config.js` con cualquier editor de texto y pega los dos valores:

```js
window.ALGARROBAL_CONFIG = {
  supabaseUrl: 'https://abcdefghijkl.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...'
};
```

La clave pública puede estar en la app sin riesgo: los datos los protegen las reglas de seguridad del paso 2. **Nunca** pongas la clave `service_role` o `secret`.

Si tu copia del proyecto está en un repositorio público, no subas `config.js` con los valores puestos: publica la carpeta `web` directamente (paso 5) o guarda esos valores fuera del repositorio.

### 5. Publicar la app

La app debe publicarse con **HTTPS**: es obligatorio para instalarla, usarla sin conexión y leer el GPS. Las tres opciones siguientes lo dan gratis.

- **Netlify Drop (la más simple):** entra a [app.netlify.com/drop](https://app.netlify.com/drop) y arrastra la carpeta `web`. En segundos tendrás una dirección como `https://algarrobal-xyz.netlify.app`. Crea una cuenta para que el sitio no expire y para poder cambiarle el nombre.
- **Cloudflare Pages:** crea un proyecto de Pages y sube la carpeta `web` directamente.
- **GitHub Pages:** sube la carpeta `web` a un repositorio y activa Pages.

Luego vuelve al paso 3 y pon esa dirección como Site URL.

### 6. Crear las cuentas del equipo

1. Abre la app y pulsa **Crea una cuenta**. **La primera cuenta queda como administrador.**
2. Las demás personas crean su cuenta y ven la pantalla **Tu cuenta espera aprobación**. Hasta que las apruebes no ven ningún dato.
3. Como administrador verás el aviso **Una cuenta nueva espera tu aprobación**. Pulsa **Revisar cuentas** (o ve a **Datos y sincronización > Usuarios y permisos**) y elige el rol de cada cuenta nueva: **Lector** para consultar, **Editor** para registrar datos o **Administrador** para gestionar el equipo. Si no conoces a quien se registró, déjala en **Sin acceso**.
4. La persona aprobada entra sola a los pocos minutos, o al pulsar **Comprobar de nuevo**.

Para quitarle el acceso a alguien, ponle de nuevo **Sin acceso**. La próxima vez que su app se sincronice, se borran los datos del equipo guardados en su celular.

Como nadie ve datos sin tu aprobación, puedes dejar abierto el registro. Si prefieres cerrarlo cuando todo el equipo tenga cuenta, en Supabase ve a **Authentication > Sign In / Providers** y desactiva **Allow new users to sign up**. Con el registro cerrado, para sumar a alguien ve a **Authentication > Users > Add user > Send invitation**. Le llega un correo; el enlace abre la app en la pantalla **Crea tu contraseña nueva** y después su cuenta espera tu aprobación como cualquier otra.

| Rol | Puede |
|---|---|
| Sin acceso | Nada todavía: espera la aprobación de un administrador. Así empieza toda cuenta nueva, salvo la primera |
| Lector | Ver todo, incluidas las coordenadas de cada árbol, y exportar |
| Editor | Además crear y editar zonas, árboles y mediciones; importar CSV |
| Administrador | Además asignar roles. Siempre debe quedar al menos uno |

### 7. Instalar en el celular

1. Abre la dirección de la app en Chrome (Android) o Safari (iPhone) **con internet**.
2. Inicia sesión y espera a que el indicador diga **Sincronizado**.
3. Android: menú de Chrome > **Instalar aplicación** (o el botón de la sección Datos). iPhone: botón Compartir > **Agregar a pantalla de inicio**.

Desde entonces se abre desde el ícono como cualquier app y funciona sin señal.

---

## Trabajo en campo sin conexión

- Antes de salir, abre la app con internet para descargar los datos más recientes.
- En **Registro de campo** eliges la zona, escribes el código del árbol (la lista sugiere los existentes), la fecha, DAP, altura, copa y estado sanitario. Opcionalmente fisiología (SPAD, potencial hídrico, área foliar específica, vainas), datos del árbol y ubicación GPS.
- Si el código no existe, se crea el árbol. Si ya existe, la app muestra su última medición y avisa si el DAP nuevo parece un error (menor que el anterior o demasiado grande).
- Todo queda guardado en el celular. El indicador de arriba muestra cuántos cambios faltan subir y la lista **Mediciones de hoy** marca cada registro como *Por subir* o *En la nube*.
- Al volver la señal la app sincroniza sola (también cada dos minutos y al abrirla). Puedes forzarlo en **Datos y sincronización > Sincronizar ahora**.

**Conflictos.** Si dos personas modifican el mismo registro, queda la versión que se subió al último. Si dos personas crean sin conexión un árbol con el mismo código en la misma zona, el segundo no se sube y aparece en **Cambios que no se pudieron subir** con el motivo; se corrige el código o se descarta ese cambio.

**No cierres sesión con cambios pendientes:** al cerrar sesión se borra la copia local del dispositivo. La app te avisa si hay algo sin subir.

---

## Qué se guarda y dónde

| Tabla | Contenido |
|---|---|
| `zonas` | Nombre, tipo, ubicación, área muestreada, lluvia, napa freática, suelo, salinidad, pastoreo, plagas, genética poblacional (He, Ho, alelos, marcador) y un polígono opcional `limite` |
| `arboles` | Código, zona, especie, forma, espinas, hoja (foliolo, pinnas), edad estimada, coordenadas, muestra de ADN, grupo genético, haplotipo |
| `mediciones` | Una fila por árbol y visita: fecha, DAP, altura, copa, sanidad y fisiología (AFE, SPAD, potencial hídrico, vainas) |

La fisiología se guarda en cada visita porque cambia con la estación (sobre todo el potencial hídrico); los análisis usan el valor más reciente de cada árbol. Cada registro guarda quién y cuándo lo creó y modificó. Los borrados son lógicos (`eliminado = true`) para que lleguen también a los celulares sin conexión.

Vistas listas para consultar o exportar desde Supabase (Table Editor o SQL Editor):

- `v_crecimiento_arboles`: crecimiento en DAP (cm/año) y en área basal (cm²/año) de cada árbol entre su primera y su última medición.
- `v_resumen_zonas`: árboles, densidad, área basal por hectárea, DAP, altura y copa medios, crecimiento medio y porcentaje de árboles sanos por zona.

---

## Conectar QGIS

Las tablas y vistas tienen geometría PostGIS (EPSG:4326), así que se cargan como capas.

1. En Supabase pulsa **Connect** y copia los datos de conexión del **Session pooler** (funciona en cualquier red).
2. En QGIS: Capa > Añadir capa > PostgreSQL > Nueva conexión, con esos datos (host, puerto 5432, base `postgres`, usuario y contraseña).
3. Capas útiles: `zonas`, `arboles`, `v_resumen_zonas` y `v_crecimiento_arboles`. En `zonas` puedes dibujar el polígono de cada zona en la columna `limite`.

El usuario `postgres` tiene acceso total y pasa por encima de las reglas de seguridad. Para que otras personas usen QGIS solo en modo lectura, crea un usuario aparte en el SQL Editor:

```sql
create role qgis_lectura login password 'cambia-esta-clave';
grant usage on schema public, extensions to qgis_lectura;
grant select on public.zonas, public.arboles, public.mediciones,
                public.v_resumen_zonas, public.v_crecimiento_arboles to qgis_lectura;
create policy "qgis lee" on public.zonas      for select to qgis_lectura using (true);
create policy "qgis lee" on public.arboles    for select to qgis_lectura using (true);
create policy "qgis lee" on public.mediciones for select to qgis_lectura using (true);
```

Con el Session pooler, el nombre de usuario lleva el identificador del proyecto: `qgis_lectura.abcdefghijkl`.

---

## Costos, límites y respaldos

- **Supabase gratis:** 500 MB de base de datos (alcanza para cientos de miles de mediciones), hasta 2 proyectos activos. **El proyecto se pausa tras 7 días sin uso**; los datos se conservan y se reactiva desde el panel. **No incluye respaldos automáticos.**
- **Supabase Pro:** desde 25 USD al mes; sin pausas y con respaldos diarios guardados 7 días.
- **Publicación de la app:** gratis en Netlify, Cloudflare Pages o GitHub Pages.

En el plan gratuito, descarga cada cierto tiempo un **Respaldo completo (JSON)** desde Datos y sincronización. Ese archivo se puede restaurar en la misma app.

---

## Actualizar la app

Si cambias algún archivo de `web/`, abre `web/sw.js` y cambia el número de `VERSION` (por ejemplo de `algarrobal-v1` a `algarrobal-v2`) antes de publicar. Así los celulares descargan la versión nueva la próxima vez que abran la app con internet. En Netlify, vuelve a arrastrar la carpeta en la pestaña Deploys del sitio.

## Probar en tu computadora

Con Python instalado:

```
cd web
python3 -m http.server 8000
```

y abre `http://localhost:8000`. Con Node.js también sirve `npm run servir` desde la raíz del proyecto. Si `config.js` está vacío, la app funciona en **modo local**: sin usuarios ni nube, todo queda en ese navegador. Sirve para probarla con los datos de ejemplo.

## Traer datos de la primera versión

Si usaste la primera versión de Algarrobal, descarga ahí el **Respaldo completo (JSON)** y en la app nueva usa **Datos y sincronización > Restaurar respaldo**. Se convierte al nuevo formato y se sube a la base de datos.

## Importar desde Excel

En **Datos y sincronización** descarga la plantilla CSV, llénala (una fila por medición) y súbela. Columnas mínimas: `zona`, `codigo`, `fecha`, `dap_cm`. Las zonas y árboles que no existan se crean.
