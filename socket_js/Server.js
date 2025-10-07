const net = require("net");
const IP = "127.0.0.1";
const PORT = 12345;
const clients = new Map(); // username -> socket

const server = net.createServer((socket) => {
  let username = null;

  // Información del cliente (IP:Puerto)
  const clientInfo = `${socket.remoteAddress}:${socket.remotePort}`;

  socket.write("Ingresa tu nombre de usuario:\n");

  socket.on("data", (data) => {
    const msg = data.toString().trim();

    if (!username) {
      username = msg;
      if (clients.has(username)) {
        socket.write(`El nombre de usuario '${username}' ya está en uso. Por favor, intenta de nuevo.\n`);
        username = null;
        return;
      }

      clients.set(username, socket);
      console.log(`${username} conectado desde ${clientInfo}`);
      broadcast(`Servidor: ${username} se ha unido al chat.`, socket);
      return;
    }

    // ----------- Comandos especiales -----------
    if (msg.toLowerCase() === "/listar") {
      let cantidad = clients.size;
      socket.write(`Usuarios conectados: ${cantidad}\n`);

      // 1. CORRECCIÓN: Agregar LOG para el comando /listar
      console.log(`[COMANDO] ${username} solicitó /listar. Usuarios activos: ${cantidad}`);

      clients.forEach((clientSocket, uname) => {
        socket.write(`- ${uname}\n`);
      });
      return;
    }

    if (msg.toLowerCase() === "/quitar") {
      // 2. CORRECCIÓN: Agregar LOG para el comando /quitar ANTES de la desconexión
      console.log(`[DESCONEXIÓN] ${username} se desconectó usando /quitar.`);

      socket.write("Desconectado del servidor.\n");
      clients.delete(username);
      socket.end();
      broadcast(`${username} ha salido del chat.`, socket);
      return;
    }

   // ----------- Mensaje normal (broadcast) -----------
   const fullMessage = `${username}: ${msg}`;
   console.log(`[MENSAJE] ${fullMessage}`);

    broadcast(fullMessage, socket);
  });

  socket.on("end", () => {
    if (username && clients.has(username)) {
      clients.delete(username);
      // El log de desconexión normal ya estaba (o se mejora aquí)
      console.log(`[DESCONEXIÓN] ${username} (${clientInfo}) se ha desconectado.`);
      broadcast(`${username} ha salido del chat.`, socket);
    }
  });

  socket.on("error", (err) => {
    console.error(`Error de conexión para ${username || clientInfo}:`, err.message);
    if (username && clients.has(username)) {
        clients.delete(username);
        console.log(`[DESCONEXIÓN FORZADA] ${username} salió por error.`); // Log forzado
        broadcast(`${username} ha salido del chat (por error).`, socket);
    }
    socket.end();
  });
});

function broadcast(message, senderSocket) {
  clients.forEach((clientSocket, username) => {
    if (clientSocket !== senderSocket) {
      clientSocket.write(message + "\n");
    }
  });
}


// CAMBIO CLAVE: Usar la IP como segundo argumento de listen
server.listen(PORT, IP, () => {
  const address = server.address();
  console.log(`Servidor de chat TCP escuchando en ${address.address}:${address.port}`);
});