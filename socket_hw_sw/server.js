const net = require("net");

const IP = "0.0.0.0";
const PORT = 12346;

const server = net.createServer((socket) => {
  const clientAddr = `${socket.remoteAddress}:${socket.remotePort}`;
  console.log(`\n[CONEXIÓN] Cliente ${clientAddr} conectado.`);

  // Buffer de datos parcial por cliente
  let buffer = "";

  socket.on("data", (data) => {
    buffer += data.toString();

    // Procesar solo si hay un delimitador '\n'
    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      const rawBlock = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);

      if (!rawBlock) continue;

      try {
        const json = JSON.parse(rawBlock);

        console.log(`[INVENTARIO RECIBIDO de ${clientAddr}]`);
        console.log(`  Tamaño: ${rawBlock.length} bytes`);
        console.log(`  Hostname: ${json.hostname}`);
        console.log(`  OS Version: ${json.os_version}`);
        console.log(`  LoadAvg: ${json.load_avg}`);

        const response = `Inventario recibido y procesado correctamente a las ${new Date().toLocaleTimeString()}\n`;
        socket.write(response);
        console.log(`[RESPUESTA] Enviada a ${clientAddr}.`);

      } catch (err) {
        console.error(`[ERROR] JSON inválido desde ${clientAddr}: ${err.message}`);
        socket.write("ERROR: Datos recibidos no son JSON válido.\n");
      }
    }
  });

  socket.on("end", () => {
    console.log(`[DESCONEXIÓN] Cliente ${clientAddr} desconectado.`);
  });

  socket.on("error", (err) => {
    console.error(`[ERROR] Conexión con ${clientAddr}: ${err.message}`);
  });
});

server.listen(PORT, IP, () => {
  console.log(`✅ Servidor TCP escuchando en ${IP}:${PORT}`);
});
