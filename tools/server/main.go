// Command server serves the game from a folder on localhost.
//
// It is bundled with the release packages so the player needs no Python,
// Node or any other runtime: unzip, double-click the launcher, play.
package main

import (
	"flag"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

func main() {
	rootFlag := flag.String("root", ".", "folder that holds the game")
	addr := flag.String("addr", "127.0.0.1:4173", "address to listen on")
	flag.Parse()

	root, err := filepath.Abs(*rootFlag)
	if err != nil {
		log.Fatal(err)
	}
	info, err := os.Stat(root)
	if err != nil || !info.IsDir() {
		log.Fatalf("game folder not found: %s", root)
	}

	for ext, typ := range map[string]string{
		".html": "text/html; charset=utf-8",
		".css":  "text/css; charset=utf-8",
		".js":   "text/javascript; charset=utf-8",
		".mjs":  "text/javascript; charset=utf-8",
		".json": "application/json; charset=utf-8",
		".wasm": "application/wasm",
		".task": "application/octet-stream",
		".ttf":  "font/ttf",
		".mp3":  "audio/mpeg",
		".png":  "image/png",
		".jpg":  "image/jpeg",
		".svg":  "image/svg+xml",
	} {
		_ = mime.AddExtensionType(ext, typ)
	}

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		clean := filepath.Clean("/" + r.URL.Path)
		if clean == "/" {
			clean = "/index.html"
		}
		full := filepath.Join(root, filepath.FromSlash(clean))
		if full != root && !strings.HasPrefix(full, root+string(os.PathSeparator)) {
			http.NotFound(w, r)
			return
		}
		item, err := os.Stat(full)
		if err != nil || item.IsDir() {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store, max-age=0")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		http.ServeFile(w, r, full)
	})

	listener, err := net.Listen("tcp", *addr)
	if err != nil {
		// A server is probably already running; the launcher opens the browser.
		log.Printf("server already running or port busy: %v", err)
		return
	}
	log.Printf("Serving %s at http://%s", root, *addr)
	server := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second}
	if err := server.Serve(listener); err != nil {
		log.Fatal(err)
	}
}
