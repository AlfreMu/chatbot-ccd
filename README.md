# WhatsApp Chatbot MVP

Backend minimo en Node.js + Express para recibir mensajes de WhatsApp Cloud API y responder solo con texto.

## Requisitos

- Node.js 18 o superior
- Cuenta de Meta for Developers
- Numero de prueba de WhatsApp Cloud API
- ngrok instalado

## 1. Instalar dependencias

```bash
npm install
```

## 2. Crear archivo `.env`

Creá tu archivo local a partir del ejemplo:

```bash
cp .env.example .env
```

Si usás PowerShell:

```powershell
Copy-Item .env.example .env
```

Completá estas variables:

```env
PORT=3000
VERIFY_TOKEN=boti_ccd_test
WHATSAPP_TOKEN=
PHONE_NUMBER_ID=
GRAPH_API_VERSION=v25.0
```

## 3. Iniciar el servidor

```bash
node server.js
```

Endpoints disponibles:

- `GET /health` responde `ok`
- `GET /webhook` verifica el webhook de Meta
- `POST /webhook` recibe mensajes entrantes

## 4. Exponer el servidor con ngrok

Con el servidor corriendo en el puerto 3000:

```bash
ngrok http 3000
```

ngrok te va a dar una URL publica similar a esta:

```text
https://abc123.ngrok-free.app
```

La URL del webhook a configurar en Meta sera:

```text
https://abc123.ngrok-free.app/webhook
```

## 5. Configurar webhook en Meta

En el panel de Meta for Developers:

1. Entrá a tu app.
2. Abrí WhatsApp > Configuration.
3. En Webhook, configurá la callback URL con tu URL de ngrok + `/webhook`.
4. Usá el mismo valor de `VERIFY_TOKEN` que pusiste en tu `.env`.
5. Suscribí el campo `messages`.

## Flujo actual del bot

- Si el usuario manda `hola`, `menu`, `menú`, `inicio` o un texto no reconocido, vuelve al menu principal.
- Si manda `1`, `2`, `3`, `4` o `5`, recibe la respuesta correspondiente.
- Si manda `0`, vuelve al menu principal.
- Se ignoran eventos que no sean mensajes de texto.

## Nota

Pediste agregar scripts en `package.json`, pero tambien limitar los cambios a `server.js`, `.env.example`, `.gitignore` y `README.md`. Para respetar esa restriccion no modifiqué `package.json`, así que por ahora el arranque es con `node server.js`.
