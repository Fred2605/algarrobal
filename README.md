# Algarrobal

[![Pruebas](https://github.com/Fred2605/algarrobal/actions/workflows/pruebas.yml/badge.svg)](https://github.com/Fred2605/algarrobal/actions/workflows/pruebas.yml)

Aplicación web instalable para monitorear poblaciones de algarrobo (*Neltuma pallida* y afines) en el bosque seco. En el celular sirve para registrar mediciones en campo **sin señal**; en la computadora compara zonas: cuánto crece cada una, por qué unas crecen más que otras, y cómo cambian su fisiología y su genética. Los datos se sincronizan con PostgreSQL y PostGIS en Supabase.

**Demo en línea: [fred2605.github.io/algarrobal](https://fred2605.github.io/algarrobal/)**. Funciona en modo local: no pide cuenta y los datos quedan solo en tu navegador. Pulsa **Probar con datos de ejemplo** para cargar cuatro zonas ficticias con unos cien árboles.

![Panorama: un disco por zona dibujado como el corte del tronco promedio, con su DAP medio y su crecimiento anual](docs/capturas/panorama.jpg)

## El problema

Para saber cómo está una población de algarrobos hay que medir los mismos árboles año tras año (diámetro del tronco, altura, copa, sanidad) y cruzar ese crecimiento con las condiciones de cada lugar: profundidad del agua subterránea, suelo, lluvia, pastoreo y plagas. En el bosque seco casi nunca hay señal, así que las mediciones suelen terminar en libretas y hojas de cálculo sueltas que alguien tiene que juntar, limpiar y analizar a mano.

Algarrobal junta las tres partes en una sola herramienta: el registro en campo, la base de datos compartida del equipo y el análisis.

## Qué hace

**Registro de campo, sin conexión.** Eliges la zona y escribes el código del árbol: la app muestra su última medición y avisa si el diámetro nuevo parece un error de tipeo. También muestra cuántos árboles de la zona faltan medir este año. Toma la ubicación con el GPS del celular y guarda todo en el dispositivo; al volver la señal, sube los cambios y baja los del resto del equipo.

**Análisis entre zonas.**
- Disco de crecimiento y estructura de la población por clases de diámetro, para ver si una zona se regenera o envejece.
- Crecimiento anual en diámetro, área basal y altura, con ANOVA para saber si la diferencia entre zonas es real.
- «Por qué una zona crece más que otra»: para cada zona busca las condiciones en que se diferencia de las demás y que van en la misma dirección que el crecimiento.
- Correlación de Pearson, con su valor p, de cada factor con el crecimiento, entre zonas y entre árboles, más un gráfico de dispersión interactivo.
- Fisiología (clorofila SPAD, potencial hídrico, área foliar específica, producción de vainas) y genética (He, Ho, endogamia Fis, grupos genéticos, diversidad de Shannon, especie o híbrido).

**Datos.** Importa mediciones desde Excel en CSV: reconoce el separador, la coma decimal, la codificación de Excel en Windows y nombres de columna alternativos. Las filas con errores no se importan, y la app dice cuáles son y por qué. Exporta a CSV y a un respaldo JSON que se puede restaurar.

**Equipo.** Cada cuenta nueva espera a que un administrador la apruebe; después tiene uno de tres roles (administrador, editor o lector). Lo protegen reglas de seguridad por fila en la base de datos. Las tablas tienen geometría PostGIS, así que se abren como capas en QGIS.

| Registro en el celular | Ficha de un árbol |
|---|---|
| <img src="docs/capturas/campo-movil.png" alt="Formulario de registro de campo en un celular: zona, código, última medición del árbol, avance de la zona, DAP, altura, copa y estado sanitario" width="300"> | <img src="docs/capturas/arbol.jpg" alt="Ficha de un árbol con su crecimiento calculado, datos de identificación y mediciones por fecha" width="520"> |

![Crecimiento por zona con ANOVA y, para cada zona, las condiciones que la distinguen y coinciden con su crecimiento](docs/capturas/crecimiento.jpg)

![Dispersión del crecimiento de cada árbol frente a la profundidad de la napa freática, con el promedio de cada zona y la tendencia](docs/capturas/factor.jpg)

<details>
<summary>Más capturas: fisiología, genética, importación con errores y tema oscuro</summary>

![Potencial hídrico de cada árbol por zona, con la media de cada zona y ANOVA](docs/capturas/fisiologia.jpg)

![Proporción de grupos genéticos en cada zona](docs/capturas/genetica.jpg)

![Resultado de importar un CSV con errores: lo válido entra y se indican las filas rechazadas](docs/capturas/importar.jpg)

![Panorama en tema oscuro](docs/capturas/panorama-oscuro.jpg)

</details>

## Cómo funciona por dentro

```mermaid
flowchart LR
  subgraph D["Celular o computadora"]
    APP["App web instalable<br/>HTML, CSS y JavaScript"]
    SW["Service worker<br/>abre la app sin señal"]
    IDB[("IndexedDB<br/>copia local y<br/>cola de cambios")]
    SW -.-> APP
    APP <--> IDB
  end
  IDB <-->|"sube y baja cambios<br/>al volver la señal"| SB["Supabase<br/>cuentas y API"]
  SB <--> PG[("PostgreSQL + PostGIS<br/>reglas por fila")]
  PG --> Q["QGIS y vistas<br/>de análisis"]
```

- **Sin frameworks ni compilación.** Es HTML, CSS y JavaScript; la única dependencia es el cliente oficial de Supabase. Se publica como sitio estático (GitHub Pages, Netlify o Cloudflare Pages) y no necesita servidor propio.
- **Primero sin conexión.** Cada registro recibe su identificador (UUID) en el dispositivo, así conserva su identidad aunque se cree sin señal. Los cambios esperan en una cola en IndexedDB y se suben en lotes; si un lote falla, se reintenta registro por registro para aislar el que falla y mostrar el motivo. La bajada es incremental: solo trae lo modificado desde la última sincronización. Los borrados son lógicos para que lleguen también a los celulares que estaban sin señal.
- **La seguridad vive en la base de datos.** Las reglas de seguridad por fila (RLS) deciden quién lee, escribe o borra. Unos disparadores fijan quién creó y modificó cada registro, y nadie puede falsear esos campos. Una cuenta nueva no ve nada hasta que la aprueban, aunque alguien llame a la API sin pasar por la app. La base impide quedarse sin administrador y rechaza valores imposibles aunque la app falle.
- **Estadística hecha a mano.** El ANOVA y la correlación de Pearson, con sus valores p (distribuciones F y t mediante la función beta incompleta), están implementados en el propio código, sin librerías.
- **Modo local.** Si `web/config.js` está vacío, todo funciona en el navegador sin cuentas. Así funciona la demo.

## Pruebas

Cada cambio pasa por [GitHub Actions](.github/workflows/pruebas.yml):

- **[20 pruebas del esquema](pruebas/sql/permisos.sql)** en un PostgreSQL con PostGIS real que corre en memoria con [PGlite](https://pglite.dev). Simulan varias cuentas para comprobar que nadie sin sesión ve nada, que una cuenta nueva no ve datos ni a las demás cuentas hasta que la aprueban, que un lector no puede escribir ni subirse el rol, que solo el administrador borra y que la base no se queda sin administrador. También comprueban las restricciones, el cálculo de crecimiento de las vistas, que el esquema se puede volver a ejecutar sin perder datos y que una base creada con la primera versión se actualiza conservando cuentas y roles.
- **[59 pruebas de punta a punta](pruebas/navegador.mjs)** en Chrome con Puppeteer: registro de campo y sus validaciones, importación de [tres CSV de prueba](pruebas/csv) (uno guardado por Excel y otro con errores a propósito), exportación, respaldo y restauración en un dispositivo vacío, uso sin conexión y borrado de los datos de ejemplo. Con un [Supabase simulado](pruebas/supabase-simulado) recorren también el ciclo de las cuentas: la primera administra, las siguientes esperan aprobación, la administradora las aprueba o les quita el acceso, y el enlace de recuperación pide la contraseña nueva.

```bash
npm ci
npm run prueba            # las dos suites
npm run servir            # abre la app en http://localhost:8000
```

La prueba del navegador usa el Chrome o el Edge instalado; si no lo encuentra, indica la ruta con la variable `NAVEGADOR`.

## Estructura

```
algarrobal/
├── web/                    la app; es la carpeta que se publica
│   ├── index.html, estilos.css, sw.js, manifest.webmanifest
│   ├── config.js           URL y clave pública de Supabase (vacío = modo local)
│   ├── js/almacen.js       copia local, cola de cambios y sincronización
│   ├── js/app.js           pantallas, formularios y análisis estadístico
│   └── vendor/supabase.js  cliente oficial de Supabase (licencia MIT)
├── supabase/esquema.sql    tablas, roles, reglas de seguridad y vistas
├── pruebas/                pruebas del esquema y del navegador, CSV de prueba
└── docs/                   guía de instalación y capturas
```

## Instalar tu propia copia

La [guía de instalación](docs/instalacion.md) explica cómo crear la base de datos en Supabase (el plan gratuito alcanza), publicar la app, crear las cuentas del equipo, instalarla en el celular y conectar QGIS. Toma unos 20 minutos.

## Límites conocidos

- Si dos personas cambian el mismo registro, queda la última versión que se subió. Los árboles con el mismo código creados sin señal en la misma zona sí se detectan y se muestran para corregirlos.
- El plan gratuito de Supabase pausa el proyecto tras 7 días sin uso y no incluye respaldos automáticos; la app permite descargar un respaldo completo.
- Los datos de ejemplo son ficticios y sirven para conocer la app, no para sacar conclusiones.
