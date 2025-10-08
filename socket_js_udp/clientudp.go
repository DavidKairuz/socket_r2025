package main

import (
	"bufio"
	"fmt"
	"net"
	"os"
	"strconv"
	"strings"
	"time" // Necesario para evitar un problema de race condition o concurrencia en UDP
)

// readInputHelper lee una línea de la entrada estándar y la retorna recortada.
func readInputHelper(prompt string) string {
	fmt.Print(prompt)
	reader := bufio.NewReader(os.Stdin)
	input, _ := reader.ReadString('\n')
	return strings.TrimSpace(input)
}

func main() {
	// --- 1. Solicitar Host IP ---
	host := readInputHelper("Ingresa la IP del servidor (ej. 127.0.0.1): ")
	if host == "" {
		host = "127.0.0.1" // Valor por defecto
		fmt.Printf("Usando IP por defecto: %s\n", host)
	}

	// --- 2. Solicitar Puerto ---
	portStr := readInputHelper("Ingresa el puerto del servidor (ej. 12345): ")
	port, err := strconv.Atoi(portStr)
	if err != nil || port <= 0 {
		port = 12345 // Valor por defecto
		fmt.Printf("Usando puerto por defecto: %d\n", port)
	}

	address := fmt.Sprintf("%s:%d", host, port)

	// --- 3. Intentar Conexión UDP y Notificar Resultado ---
	// net.Dial("udp", address) crea un socket UDP local y lo "conecta" al servidor remoto.
	// En UDP, "conectar" significa fijar la dirección remota para futuros envíos/recepciones.
	fmt.Printf("Inicializando cliente UDP para %s...\n", address)
	conn, err := net.Dial("udp", address)

	if err != nil {
		fmt.Println("❌ Error al inicializar socket UDP:", err)
		return
	}

	// Si el socket se crea con éxito:
	defer conn.Close()
	fmt.Println("✅ Socket UDP listo. ¡Bienvenido!")
	fmt.Println("Recuerda que tu primer mensaje será tu nombre de usuario.")

	// Goroutine para leer del servidor
	go readFromServer(conn)

	// Bucle principal para leer la entrada del usuario
	readFromUser(conn)
}

// readFromServer lee y muestra mensajes del servidor.
// ¡Importante para UDP! Usamos un buffer de tamaño fijo.
func readFromServer(conn net.Conn) {
	// 512 bytes es un tamaño común para buffers UDP, aunque un chat puede ser más grande.
	buffer := make([]byte, 512)
	for {
		// En UDP, Read() lee un datagrama completo en el buffer.
		// Si el datagrama es más grande que el buffer (512), se pierden los datos sobrantes.
		n, err := conn.Read(buffer)
		if err != nil {
			// Nota: En UDP, la desconexión no se detecta fácilmente.
			// Los errores aquí son más comunes al cerrar el socket o timeouts.
			fmt.Println("\nError de lectura o socket cerrado:", err)
			os.Exit(0)
		}

		// Mostrar el mensaje
		message := strings.TrimSpace(string(buffer[:n]))
		fmt.Print(message + "\n")
	}
}

// readFromUser lee la entrada del teclado y la envía al servidor.
func readFromUser(conn net.Conn) {
	scanner := bufio.NewScanner(os.Stdin)
	for scanner.Scan() {
		line := scanner.Text()

		// Enviar al servidor (asegurarse de que termina con \n)
		// En UDP, Write() envía un datagrama.
		_, err := conn.Write([]byte(line + "\n"))
		if err != nil {
			fmt.Println("Error al enviar mensaje:", err)
			continue
		}

		// Verificar comando /quitar para terminar el cliente localmente
		if strings.ToLower(strings.TrimSpace(line)) == "/quitar" {
			// En UDP, el servidor no recibe una notificación de cierre de conexión.
			// Solo necesita que el cliente local termine.
			fmt.Println("Saliendo del cliente...")
			// Pequeña pausa para asegurar que el mensaje de /quitar se envíe antes de cerrar el socket
			time.Sleep(100 * time.Millisecond)
			return // Sale del bucle y permite que main termine
		}
	}
}