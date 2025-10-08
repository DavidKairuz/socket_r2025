const net = require("net");

const IP = "0.0.0.0";
const PORT = 12346;

const server = net.createServer((socket) => {
  const clientAddr = `${socket.remoteAddress}:${socket.remotePort}`;
  console.log(`\n[CONEXIÓN] Cliente ${clientAddr} conectado.`);

  // Buffer acumulador por cliente
  let buffer = "";

  socket.on("data", (data) => {
    buffer += data.toString();

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      const rawBlock = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);

      if (!rawBlock) continue;

      try {
        const inventory = JSON.parse(rawBlock);

        console.log(`\n[INVENTARIO RECIBIDO de ${clientAddr}]`);
        console.log(`📦 Tamaño total de datos: ${rawBlock.length} bytes`);
        console.log(`🖥️  Hostname: ${inventory.hostname}`);
        console.log(`💿 Sistema Operativo: ${inventory.os_version}`);
        console.log(`⚙️  Procesador:\n${truncateOutput(inventory.processor_info)}`);
        console.log(`🧠 Memoria RAM: ${inventory.ram_info}`);
        console.log(`📈 Promedio de Carga (LoadAvg): ${inventory.load_avg}`);
        console.log(`💾 Estado del Disco:\n${truncateOutput(inventory.disk_status)}`);
        console.log(`🧩 Particiones y Filesystem:`);
        printPartitions(inventory.disk_status);
        console.log(`🌐 Interfaces de Red:\n${truncateOutput(inventory.network_info)}`);
        console.log(`🧩 Procesos en ejecución:\n${truncateOutput(inventory.running_processes)}`);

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

/**
 * Función para truncar salidas largas, manteniendo el log legible
 */
function truncateOutput(text, maxLines = 20) {
  if (!text) return "(sin datos)";
  const lines = text.split("\n");
  if (lines.length > maxLines) {
    return lines.slice(0, maxLines).join("\n") + `\n... [${lines.length - maxLines} líneas omitidas]`;
  }
  return text;
}

/**
 * Función para extraer y mostrar particiones y filesystem desde el resultado de 'df -h'
 */
function printPartitions(dfOutput) {
  if (!dfOutput) {
    console.log("  (No se pudo obtener información del sistema de archivos)");
    return;
  }

  const lines = dfOutput.split("\n");
  const partitions = lines.slice(1).map(line => line.trim().split(/\s+/));
  partitions.forEach((p) => {
    if (p.length >= 6) {
      console.log(`  - Filesystem: ${p[0]}, Tamaño: ${p[1]}, Usado: ${p[2]}, Libre: ${p[3]}, Montado en: ${p[5]}`);
    }
  });
}
