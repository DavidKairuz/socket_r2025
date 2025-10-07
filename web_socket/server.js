// Instala la librería ws: npm install ws
const WebSocket = require('ws');

// Configuración del servidor
const IP = "127.0.0.1";
const PORT = 12345;

// Inicializa el servidor WebSocket
const wss = new WebSocket.Server({ host: IP, port: PORT });

// Mapa para almacenar los clientes conectados (WebSocket -> username)
const clients = new Map();

console.log(`Iniciando servidor WebSocket en ws://${IP}:${PORT}`);

// Función para enviar un mensaje a todos los clientes excepto al remitente
function broadcast(message, senderSocket) {
    // El mensaje debe ser un JSON string para manejar mejor los datos en el cliente
    const jsonMessage = JSON.stringify(message);

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN && client !== senderSocket) {
            client.send(jsonMessage);
        }
    });
}

wss.on('connection', function connection(ws, req) {
    let username = null;
    const clientInfo = req.socket.remoteAddress;

    console.log(`Cliente conectado desde ${clientInfo}. Esperando nombre de usuario...`);
    
    // 1. Pedir nombre de usuario (usando un mensaje estructurado JSON)
    ws.send(JSON.stringify({ type: 'system', text: 'Ingresa tu nombre de usuario:' }));

    ws.on('message', function incoming(message) {
        let msg;
        try {
            // Asumimos que el cliente web envía datos JSON
            const data = JSON.parse(message.toString());
            msg = data.text.trim();
        } catch (e) {
            // Si no es JSON, lo tratamos como texto plano
            msg = message.toString().trim();
        }

        if (!username) {
            // Lógica de autenticación del nombre de usuario
            username = msg.substring(0, 20); // Limitar a 20 caracteres
            
            // Comprobar si el nombre de usuario ya está tomado
            const existingUser = Array.from(clients.values()).find(name => name === username);

            if (existingUser) {
                ws.send(JSON.stringify({ 
                    type: 'system', 
                    text: `El nombre de usuario '${username}' ya está en uso. Por favor, intenta de nuevo.`,
                    error: true
                }));
                username = null; // Pide el nombre de nuevo
                return;
            }

            clients.set(ws, username);
            console.log(`[CONEXIÓN] ${username} conectado desde ${clientInfo}`);
            
            // Envía confirmación al cliente
            ws.send(JSON.stringify({ type: 'auth_success', username: username }));
            
            // Notifica a los demás
            broadcast({ type: 'status', text: `Servidor: ${username} se ha unido al chat.` }, ws);
            return;
        }

        // Si el cliente no está autenticado, no procesa comandos ni mensajes
        if (!username) return;


        // ----------- Comandos especiales -----------
        if (msg.toLowerCase() === "/listar") {
            let userList = Array.from(clients.values());
            let cantidad = userList.length;

            let responseText = `Usuarios conectados (${cantidad}):\n`;
            userList.forEach(uname => {
                responseText += `- ${uname}\n`;
            });
            
            ws.send(JSON.stringify({ type: 'system', text: responseText }));
            console.log(`[COMANDO] ${username} solicitó /listar.`);
            return;
        }

        if (msg.toLowerCase() === "/quitar") {
            console.log(`[DESCONEXIÓN] ${username} se desconectó usando /quitar.`);
            ws.send(JSON.stringify({ type: 'system', text: "Desconectado del servidor." }));
            ws.close(); // Cerrar la conexión
            return; // on('close') manejará el broadcast
        }

        // ----------- Mensaje normal (broadcast) -----------
        const messageObject = {
            type: 'message',
            sender: username,
            text: msg
        };
        console.log(`[MENSAJE] ${username}: ${msg}`);
        
        // Enviar a todos, incluido el propio remitente (para confirmación visual)
        broadcast(messageObject, null); // Enviamos a todos (null hace que no se excluya a nadie aquí)
    });

    ws.on('close', function close() {
        if (username && clients.has(ws)) {
            clients.delete(ws);
            console.log(`[DESCONEXIÓN] ${username} (${clientInfo}) se ha desconectado.`);
            broadcast({ type: 'status', text: `${username} ha salido del chat.` }, ws);
        }
    });

    ws.on('error', (err) => {
        console.error(`Error de conexión para ${username || clientInfo}:`, err.message);
        // La lógica de eliminación y broadcast se maneja mejor en 'close'
        ws.close(); 
    });
});
