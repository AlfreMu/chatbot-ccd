require("dotenv").config();

const express = require("express");

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const humanModeUsers = new Map();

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
  "5": `Su consulta fue derivada a un representante.

Por favor envíe en un solo mensaje:

Nombre y apellido:
N° de legajo, si lo tiene:
Motivo de la consulta:
Teléfono o email de contacto:

Un representante continuará la atención. Si desea volver al menú automático, responda 0.`,
};

const HUMAN_MODE_REMINDER =
  "Su consulta ya fue derivada. Un representante continuará la atención. Si desea volver al menú automático, responda 0.";

function getTimestamp() {
  return new Date().toISOString();
}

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
    return {
      body: MAIN_MENU_MESSAGE,
      type: "menu",
    };
  }

  if (normalized === "5") {
    return {
      body: RESPONSES["5"],
      type: "human-handoff",
    };
  }

  return {
    body: RESPONSES[normalized] || MAIN_MENU_MESSAGE,
    type: RESPONSES[normalized] ? `option-${normalized}` : "menu-fallback",
  };
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildTwimlMessage(text) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${escapeXml(text)}</Message>
</Response>`;
}

function buildEmptyTwiml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response></Response>`;
}

function extractTwilioMessage(body) {
  return {
    from: body?.From || "",
    text: body?.Body || "",
  };
}

function logTwilioMessage(incomingMessage, mode) {
  console.log(`[${getTimestamp()}] Mensaje Twilio recibido`);
  console.log(`[${getTimestamp()}] From: ${incomingMessage.from}`);
  console.log(`[${getTimestamp()}] Body: ${incomingMessage.text}`);
  console.log(`[${getTimestamp()}] Modo: ${mode}`);
}

function logTwilioResponse(from, responseType) {
  console.log(`[${getTimestamp()}] From: ${from}`);
  console.log(`[${getTimestamp()}] Tipo de respuesta: ${responseType}`);
}

function handleTwilioIncomingMessage(incomingMessage) {
  const normalized = normalizeText(incomingMessage.text);
  const isHumanMode = humanModeUsers.has(incomingMessage.from);

  logTwilioMessage(incomingMessage, isHumanMode ? "humano" : "bot");

  if (isHumanMode) {
    if (normalized === "0") {
      humanModeUsers.delete(incomingMessage.from);
      logTwilioResponse(incomingMessage.from, "menu-exit-human-mode");

      return buildTwimlMessage(MAIN_MENU_MESSAGE);
    }

    const humanState = humanModeUsers.get(incomingMessage.from);

    if (!humanState.notified) {
      humanState.notified = true;
      humanModeUsers.set(incomingMessage.from, humanState);
      logTwilioResponse(incomingMessage.from, "human-reminder");

      return buildTwimlMessage(HUMAN_MODE_REMINDER);
    }

    logTwilioResponse(incomingMessage.from, "human-noop");
    return buildEmptyTwiml();
  }

  const reply = getBotReply(incomingMessage.text);

  if (reply.type === "human-handoff") {
    humanModeUsers.set(incomingMessage.from, { notified: false });
  }

  logTwilioResponse(incomingMessage.from, reply.type);

  return buildTwimlMessage(reply.body);
}

app.get("/health", (_req, res) => {
  res.status(200).send("ok");
});

app.post("/twilio/whatsapp", (req, res) => {
  try {
    const incomingMessage = extractTwilioMessage(req.body);
    const twimlResponse = handleTwilioIncomingMessage(incomingMessage);

    return res.status(200).type("text/xml").send(twimlResponse);
  } catch (error) {
    console.error(`[${getTimestamp()}] Error procesando mensaje Twilio: ${error.message}`);

    return res.status(200).type("text/xml").send(buildTwimlMessage(MAIN_MENU_MESSAGE));
  }
});

app.listen(PORT, HOST, () => {
  console.log(`[${getTimestamp()}] Server listening on http://${HOST}:${PORT}`);
});
