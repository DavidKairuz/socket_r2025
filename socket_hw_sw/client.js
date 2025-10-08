const net = require("net");
const { exec } = require("child_process");
const { promisify } = require("util");
const os = require("os");

const execPromise = promisify(exec);

const SERVER_IP = "127.0.0.1";
const SERVER_PORT = 12346;
const ADDRESS = `${SERVER_IP}:${SERVER_PORT}`;

async function runCommand(command) {
  try {
    const { stdout } = await execPromise(command, { timeout: 7000, maxBuffer: 10 * 1024 * 1024 }); // hasta 10 MB
    return stdout.trim();
  } catch (error) {
    return `ERROR_CMD_FAILED: ${command} -> ${error.message.split("\n")[0]}`;
  }
}

async function collectInventory() {
  console.log("Recolectando datos del sistema...");

  const inventory = {
    hostname: os.hostname(),
    os_version: `${os.type()} ${os.release()} (${os.platform()})`,
    processor_info: await runCommand("lscpu || cat /proc/cpuinfo"),
    ram_info: `Total: ${Math.round(os.totalmem() / 1024 / 1024)}MB | Libre: ${Math.round(os.freemem() / 1024 / 1024)}MB`,
    load_avg: os.loadavg().join(", "),
    disk_status: await runCommand("df -h"),
    network_info: await runCommand("ip a || ifconfig"),
    running_processes: await runCommand("ps aux"),
  };

  return inventory;
}

async function main() {
  const inventory = await collectInventory();

  // Compactar el JSON para transmisión más estable
  const jsonString = JSON.stringify(inventory) + "\n";

  const client = new net.Socket();

  client.connect(SERVER_PORT, SERVER_IP, () => {
    console.log(`\n✅ Conectado a ${ADDRESS}. Enviando inventario (${jsonString.length} bytes)...`);

    // Aseguramos que los datos se envíen completamente antes de seguir
    client.write(jsonString, "utf8", () => {
      console.log("📤 Inventario enviado correctamente. Esperando respuesta del servidor...");
    });
  });

  client.on("data", (data) => {
    const response = data.toString().trim();
    console.log(`✅ Servidor respondió: ${response}`);

    if (response.startsWith("ERROR:")) {
      console.error("❌ El servidor reportó un error con los datos.");
    }

    client.end(); // cerrar conexión después de recibir respuesta
  });

  client.on("error", (err) => {
    console.error(`❌ Error de conexión: ${err.message}`);
  });

  client.on("close", () => {
    console.log("🔌 Conexión cerrada.\n");
  });
}

main();
