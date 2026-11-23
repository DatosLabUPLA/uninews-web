# UniNews Web

Portal de noticias universitarias, chat y panel de administración, hecho con Astro y React.
Publicado en https://webscraper-llm.vercel.app.

La API, la base de datos y el recolector están en el repositorio `uninews-backend`.

## Requisitos

- Node.js 22.12 o superior

## Uso

```
npm install
copy .env.example .env
npm run dev
```

Abre http://localhost:4321. Para ver noticias, el backend debe estar corriendo (`iniciar.cmd` en `uninews-backend`).

## Variable de entorno

- `PUBLIC_API_URL`: URL de la API, sin `/` al final. En Vercel se define en Settings > Environment Variables
  y hay que volver a desplegar cada vez que cambia.

## Comprobaciones

```
npm run lint
npm run typecheck
npm run build
```
