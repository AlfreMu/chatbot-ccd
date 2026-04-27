require("dotenv").config();

const express = require("express");
const axios = require("axios");

const app = express();

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "boti_ccd_test";
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GRAPH_API_VERSION = process.env.GRAPH_API_VERSION || "v25.0";

app.use(express.json());

const MAIN_MENU_MESSAGE = `¡Buen día! Soy Boti de la Caja Complementaria Docente. ¿En qué puedo ayudarle?

1. Soy beneficiario / jubilado
2. Soy docente en actividad
3. Soy agente de retención
4. Horarios y ubicación
5. Hablar con un representante

Respondé con el número de la opción.`;

const RESPONSES = {
  "0": MAIN_MENU_MESSAGE,
  "1": `Elegiste Beneficiario / Jubilado.

Por ahora esta sección brindará información sobre trámites, cobros, recibos, estado de trámite y consultas frecuentes.

Respondé 0 para volver al menú principal.`,
  "2": `Elegiste Docente en actividad.

Por ahora esta sección brindará información sobre afiliación voluntaria, aportes e irregularidades.

Respondé 0 para volver al menú principal.`,
  "3": `Elegiste Agente de retención.

Por ahora esta sección brindará información sobre pagos, formas de pago y consultas administrativas.

Respondé 0 para volver al menú principal.`,
  "4": `La atención es de lunes a viernes de 9:00 a 15:30 hs. Para más información, puede comunicarse al 4348-2100 o consultar los canales oficiales de la Caja Complementaria Docente.

Respondé 0 para volver al menú principal.`,
  "5": `Para derivar su consulta a un representante, por favor escriba en un solo mensaje:

Nombre y apellido:
N° de legajo, si lo tiene:
Motivo de la consulta:
Teléfono o email de contacto:

No envíe claves, contraseñas, datos bancarios ni información sensible.`,
};

function normalizeText(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getBotReply(text) {
  const normalized = normalizeText(text);

  if (["hola", "menu", "menú", "inicio"].includes(normalized)) {
    return MAIN_MENU_MESSAGE;
  }

  return RESPONSES[normalized] || MAIN_MENU_MESSAGE;
}

function isSampleWebhookPhoneNumber(phoneNumber) {
  if (!phoneNumber) {
    return false;
  }

  const sampleNumbers = new Set([
    "16315551181",
  ]);

  return sampleNumbers.has(String(phoneNumber));
}

function logWhatsAppSendError(error) {
  const status = error.response?.status || null;
  const message =
    error.response?.data?.error?.message || error.message || "Unknown error";
  const errorData = error.response?.data?.error?.error_data || null;
  const fbtraceId = error.response?.data?.error?.fbtrace_id || null;

  console.error("Error enviando respuesta");
  console.error("status:", status);
  console.error("message:", message);

  if (errorData) {
    console.error("error_data:", errorData);
  }

  if (fbtraceId) {
    console.error("fbtrace_id:", fbtraceId);
  }
}

async function sendWhatsAppTextMessage(to, body) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    throw new Error("Faltan WHATSAPP_TOKEN o PHONE_NUMBER_ID en las variables de entorno.");
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`;

  await axios.post(
    url,
    {
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    },
    {
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
    }
  );
}

function extractTextMessage(body) {
  const message =
    body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (!message || message.type !== "text") {
    return null;
  }

  return {
    from: message.from,
    text: message.text?.body || "",
  };
}

async function handleIncomingTextMessage(incomingMessage) {
  console.log(`Mensaje recibido de: ${incomingMessage.from}`);
  console.log(`Texto recibido: ${incomingMessage.text}`);

  if (isSampleWebhookPhoneNumber(incomingMessage.from)) {
    console.log("Evento de prueba recibido. No se enviará respuesta.");
    return;
  }

  const replyText = getBotReply(incomingMessage.text);

  try {
    await sendWhatsAppTextMessage(incomingMessage.from, replyText);
    console.log("Respuesta enviada correctamente");
  } catch (error) {
    logWhatsAppSendError(error);
  }
}

app.get("/health", (_req, res) => {
  res.status(200).send("ok");
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  console.log("Webhook recibido");

  try {
    const incomingMessage = extractTextMessage(req.body);

    res.sendStatus(200);

    if (!incomingMessage) {
      return;
    }

    await handleIncomingTextMessage(incomingMessage);
  } catch (error) {
    console.error("Error procesando webhook:", error.message);
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
