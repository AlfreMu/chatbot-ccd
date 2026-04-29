# WhatsApp Bot MVP

Backend mínimo en Node.js + Express para una demo simple con Twilio WhatsApp Sandbox.

## Stack

- Node.js
- Express
- Twilio WhatsApp Sandbox
- Render

## Endpoints

- `GET /health`
- `POST /twilio/whatsapp`

## Ejecutar local

```bash
npm install
npm run dev
```

También podés iniciar con:

```bash
node server.js
```

## Probar con ngrok

```bash
ngrok http 3000
```

Webhook para Twilio Sandbox:

```text
https://tu-subdominio.ngrok-free.app/twilio/whatsapp
```

## Deploy mínimo en Render

1. Subí el repositorio a GitHub.
2. En Render, creá un `Web Service`.
3. Conectá este repositorio.
4. Configurá:

```text
Environment: Node
Build Command: npm install
Start Command: npm start
```

5. Render asigna `PORT` automáticamente.
6. Verificá el deploy en:

```text
https://tu-app.onrender.com/health
```

## Configurar Twilio Sandbox

1. Abrí WhatsApp Sandbox en Twilio.
2. En `When a message comes in`, configurá:

```text
https://tu-app.onrender.com/twilio/whatsapp
```

3. Método HTTP: `POST`.
4. Guardá los cambios.
5. Uní tu número al sandbox y probá mensajes.

## Variables de entorno

Para este MVP solo se usa:

```env
PORT=3000
```

En Render no hace falta definir `PORT` manualmente.

## Nota

La opción `5` activa un modo humano simple en memoria. Mientras el usuario esté derivado, el bot no vuelve al menú automático salvo que responda `0`.
