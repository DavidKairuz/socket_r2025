package main

import (
	"bufio"
	"fmt"
	"net"
	"os"
	"strconv"
	"strings"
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
		host = "127.0.0.1" // Valor por defecto si el usuario no ingresa nada
		fmt.Printf("Usando IP por defecto: %s\n", host)
	}

	// --- 2. Solicitar Puerto ---
	portStr := readInputHelper("Ingresa el puerto del servidor (ej. 12345): ")
	port, err := strconv.Atoi(portStr)
	if err != nil || port <= 0 {
		port = 12345 // Valor por defecto si es inválido o vacío
		fmt.Printf("Usando puerto por defecto: %d\n", port)
	}

	address := fmt.Sprintf("%s:%d", host, port)

	// --- 3. Intentar Conexión y Notificar Resultado ---
	fmt.Printf("Intentando conectar a %s...\n", address)
	conn, err := net.Dial("tcp", address)
	
	if err != nil {
		fmt.Println("❌ Error al conectar:", err)
		// Devolvemos el control para que el usuario pueda intentar de nuevo (si lo ejecuta otra vez)
		return
	}
	
	// Si la conexión es exitosa:
	defer conn.Close()
	fmt.Println("✅ Conexión establecida con éxito. ¡Bienvenido!")
	fmt.Printf("Conectado a %s\n", address)

	// Goroutine para leer del servidor
	go readFromServer(conn)

	// Bucle principal para leer la entrada del usuario
	readFromUser(conn)
}

// readFromServer lee y muestra mensajes del servidor.
func readFromServer(conn net.Conn) {
	reader := bufio.NewReader(conn)
	for {
		message, err := reader.ReadString('\n')
		if err != nil {
			fmt.Println("\nDesconectado del servidor")
			os.Exit(0) // Termina el proceso del cliente
		}
		// Usamos Print para evitar añadir un salto de línea extra
		fmt.Print(strings.TrimSpace(message) + "\n")
	}
}

// readFromUser lee la entrada del teclado y la envía al servidor.
func readFromUser(conn net.Conn) {
	scanner := bufio.NewScanner(os.Stdin)
	for scanner.Scan() {
		line := scanner.Text()
		
		// Enviar al servidor (asegurarse de que termina con \n)
		conn.Write([]byte(line + "\n"))

		// Verificar comando /quitar para terminar el cliente localmente
		if strings.ToLower(strings.TrimSpace(line)) == "/quitar" {
			return // Sale del bucle y permite que main termine
		}
	}
}
