const net = require("net");
const readline = require("readline");

const HOST = "127.0.0.1"; // Cambiar a la IP del servidor
const PORT = 12345;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const client = net.createConnection({ host: HOST, port: PORT }, () => {
  console.log(`Conectado a ${HOST}:${PORT}`);
});

client.setEncoding("utf8");

client.on("data", (data) => {
  console.log(data.trim());
});

client.on("end", () => {
  console.log("Desconectado del servidor");
  rl.close();
});

rl.on("line", (line) => {
  client.write(line + "\n");
  if (line.trim().toLowerCase() === "/quitar") {
    rl.close();
  }
});

