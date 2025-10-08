const dgram = require("dgram");

// --- Configuración ---
const IP = "127.0.0.1";
const PORT = 12345;
// Almacenamiento de clientes: "ip:puerto" -> username
const clients = new Map();
// Almacenamiento inverso: "username" -> "ip:puerto"
const users = new Map();


// --- Creación del Servidor UDP ---
const server = dgram.createSocket("udp4");

// Función auxiliar para enviar un mensaje a un cliente específico
function sendToClient(message, rinfo) {
  const buffer = Buffer.from(message + "\n");
  server.send(buffer, rinfo.port, rinfo.address, (err) => {
    if (err) {
      console.error(`Error al enviar a ${rinfo.address}:${rinfo.port}:`, err.message);
    }
  });
}

// Función auxiliar para enviar un mensaje a todos excepto al remitente
function broadcast(message, senderKey) {
  clients.forEach((username, clientKey) => {
    if (clientKey !== senderKey) {
      // clientKey es "ip:puerto"
      const [address, portStr] = clientKey.split(":");
      const port = parseInt(portStr);
      const rinfo = { address: address, port: port };
      sendToClient(`Servidor: ${message}`, rinfo);
    }
  });
}


// --- Evento: Mensaje Recibido (Datos) ---
server.on("message", (msgBuffer, rinfo) => {
  const msg = msgBuffer.toString().trim();
  const clientKey = `${rinfo.address}:${rinfo.port}`;
  let username = clients.get(clientKey);

  // 1. Manejo de Ingreso (Identificación)
  if (!username) {
    // El primer mensaje se usa como intento de username
    const requestedUsername = msg;

    if (users.has(requestedUsername)) {
      // El username ya está en uso por otro cliente
      sendToClient(`El nombre de usuario '${requestedUsername}' ya está en uso. Por favor, intenta de nuevo.`, rinfo);
      return;
    }

    // Registro del nuevo usuario
    username = requestedUsername;
    clients.set(clientKey, username);
    users.set(username, clientKey);

    console.log(`${username} conectado desde ${clientKey}`);
    sendToClient(`¡Bienvenido, ${username}!`, rinfo);
    broadcast(`${username} se ha unido al chat.`, clientKey);
    return;
  }

  // Si el cliente está registrado, procesar el mensaje
  // ----------- Comandos especiales -----------
  const lowerMsg = msg.toLowerCase();

  if (lowerMsg === "/listar") {
    let cantidad = clients.size;
    sendToClient(`Usuarios conectados: ${cantidad}`, rinfo);

    console.log(`[COMANDO] ${username} solicitó /listar. Usuarios activos: ${cantidad}`);

    clients.forEach((uname, cKey) => {
      sendToClient(`- ${uname} (${cKey === clientKey ? "Tú" : cKey})`, rinfo);
    });
    return;
  }

  if (lowerMsg === "/quitar") {
    // 2. Simulación de Desconexión
    console.log(`[DESCONEXIÓN] ${username} se desconectó usando /quitar.`);

    sendToClient("Desconectado del servidor.", rinfo);
    clients.delete(clientKey);
    users.delete(username);
    broadcast(`${username} ha salido del chat.`, clientKey);
    return;
  }

  // ----------- Mensaje normal (broadcast) -----------
  const fullMessage = `${username}: ${msg}`;
  console.log(`[MENSAJE] ${fullMessage}`);

  broadcast(fullMessage, clientKey);
});


// --- Evento: Error ---
server.on("error", (err) => {
  console.error(`Error de servidor UDP:`, err.stack);
  server.close();
});


// --- Evento: Servidor Listo ---
server.on("listening", () => {
  const address = server.address();
  console.log(`Servidor de chat UDP escuchando en ${address.address}:${address.port}`);
});


// --- Inicio del Servidor ---
server.bind(PORT, IP);