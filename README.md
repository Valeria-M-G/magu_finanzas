# Va de Nuez — Agenda de Pedidos

App de control de pedidos de Va de Nuez (nuez natural y garapiñada). No necesita backend: todo corre en el navegador y los pedidos se guardan en el propio teléfono/computadora (localStorage).

## Archivos

```
va-de-nuez/
├── index.html              ← la app completa
├── manifest.webmanifest    ← hace que se pueda "instalar" como app
├── icons/
│   ├── favicon-16.png
│   ├── favicon-32.png
│   ├── icon-192.png
│   ├── icon-512.png
│   └── apple-touch-icon.png
└── README.md
```

## Subir a GitHub

1. Crea un repositorio nuevo en GitHub (puede ser privado), por ejemplo `va-de-nuez-app`.
2. Sube **toda esta carpeta tal cual** (manteniendo la subcarpeta `icons/`), no solo el `index.html`.
   - Desde la web de GitHub: "Add file" → "Upload files" → arrastra todo el contenido de esta carpeta.
   - O con git:
     ```bash
     git init
     git add .
     git commit -m "Va de Nuez - agenda de pedidos"
     git branch -M main
     git remote add origin https://github.com/TU-USUARIO/va-de-nuez-app.git
     git push -u origin main
     ```

## Conectar con Netlify

1. Entra a [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
2. Elige GitHub y selecciona el repositorio que acabas de subir.
3. Configuración de build: **déjala vacía** (no hay build command, no hay publish directory especial — o si pide algo, pon `.` como publish directory).
4. Dale **Deploy site**.
5. Netlify te da una URL tipo `algo-random.netlify.app`. Puedes cambiarla en *Site settings → Change site name* por algo como `va-de-nuez.netlify.app`.

## Agregar a la pantalla de inicio (para que se vea el logo)

Una vez publicado en Netlify, abre la URL desde el celular:

- **iPhone (Safari):** botón compartir → "Agregar a pantalla de inicio". Debe aparecer el ícono circular de Va de Nuez, no una captura de pantalla.
- **Android (Chrome):** menú (⋮) → "Agregar a pantalla de inicio" o "Instalar app".

Si al agregarla todavía sale un ícono genérico, es casi siempre caché del navegador: borra datos de navegación de ese sitio o prueba abriendo la URL en modo incógnito antes de agregarla.

## Actualizar la app más adelante

Cualquier cambio que me pidas, yo te regreso esta misma carpeta actualizada. Solo tienes que volver a subir los archivos a GitHub (reemplazando los anteriores) y Netlify vuelve a publicar solo automáticamente.
