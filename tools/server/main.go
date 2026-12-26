// Command server serves the game from a folder on localhost.
//
// It is bundled with the release packages so the player needs no Python,
// Node or any other runtime: unzip, double-click the launcher, play.
package main

import (
	"flag"
	"fmt"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"time"
)

func main() {
	rootFlag := flag.String("root", ".", "folder that holds the game")
	addr := flag.String("addr", "127.0.0.1:4173", "address to listen on")
	urlFile := flag.String("url-file", "", "write the game URL to this file")
	open := flag.Bool("open", runtime.GOOS == "windows", "open the browser when ready")
	flag.Parse()

	root, err := filepath.Abs(*rootFlag)
	if err != nil {
		log.Fatal(err)
	}
	info, err := os.Stat(root)
	if err != nil || !info.IsDir() {
		log.Fatalf("game folder not found: %s", root)
	}
	if _, err := os.Stat(filepath.Join(root, "index.html")); err != nil {
		log.Printf("warning: index.html not found in %s", root)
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
		".webp": "image/webp",
		".svg":  "image/svg+xml",
	} {
		_ = mime.AddExtensionType(ext, typ)
	}

	files := http.FileServer(http.Dir(root))
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		w.Header().Set("Cache-Control", "no-store, max-age=0")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		files.ServeHTTP(w, r)
	})

	listener, port, err := listen(*addr)
	if err != nil {
		log.Fatal(err)
	}
	url := fmt.Sprintf("http://%s/", net.JoinHostPort(hostOf(*addr), strconv.Itoa(port)))
	server := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second}

	served := make(chan error, 1)
	go func() { served <- server.Serve(listener) }()

	waitUntilReady(url, served)

	if *urlFile != "" {
		tmp := *urlFile + ".tmp"
		if err := os.WriteFile(tmp, []byte(url), 0o644); err != nil {
			log.Printf("could not write URL file: %v", err)
		} else if err := os.Rename(tmp, *urlFile); err != nil {
			log.Printf("could not move URL file into place: %v", err)
		}
	}
	log.Printf("Serving %s at %s", root, url)
	if *open {
		openBrowser(url)
	}

	if err := <-served; err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}

// openBrowser opens the game in Edge or Chrome with a dedicated profile
// and sound allowed. It is used by the Windows release, where the game is
// a single executable rather than a batch launcher.
func openBrowser(url string) {
	cache, err := os.UserCacheDir()
	if err != nil {
		cache = os.TempDir()
	}
	profile := filepath.Join(cache, "words-game-ara", "browser-profile")
	_ = os.MkdirAll(profile, 0o755)

	var candidates []string
	for _, base := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles")} {
		if base == "" {
			continue
		}
		candidates = append(candidates,
			filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"))
	}
	for _, exe := range candidates {
		if _, err := os.Stat(exe); err != nil {
			continue
		}
		command := exec.Command(exe,
			"--user-data-dir="+profile,
			"--no-first-run",
			"--no-default-browser-check",
			"--autoplay-policy=no-user-gesture-required",
			"--start-fullscreen",
			url)
		if err := command.Start(); err == nil {
			return
		}
	}
	switch runtime.GOOS {
	case "windows":
		_ = exec.Command("cmd", "/c", "start", "", url).Start()
	case "darwin":
		_ = exec.Command("open", url).Start()
	default:
		_ = exec.Command("xdg-open", url).Start()
	}
}

// waitUntilReady waits for the server to answer a request, so the
// launcher never opens the browser before the first page is served.
func waitUntilReady(url string, served <-chan error) {
	client := &http.Client{Timeout: 300 * time.Millisecond}
	deadline := time.Now().Add(5 * time.Second)
	for time.Now().Before(deadline) {
		select {
		case err := <-served:
			if err != nil {
				log.Fatal(err)
			}
			log.Fatal("server stopped before it was ready")
		default:
		}
		response, err := client.Get(url)
		if err == nil {
			response.Body.Close()
			if response.StatusCode == http.StatusOK {
				return
			}
		}
		time.Sleep(50 * time.Millisecond)
	}
}

// listen binds the requested address, trying the next ports when the
// first one is busy. It returns the listener and the actual port.
func listen(addr string) (net.Listener, int, error) {
	host, portText, err := net.SplitHostPort(addr)
	if err != nil {
		return nil, 0, err
	}
	start, err := strconv.Atoi(portText)
	if err != nil {
		return nil, 0, err
	}
	for p := start; p < start+20; p++ {
		listener, err := net.Listen("tcp", net.JoinHostPort(host, strconv.Itoa(p)))
		if err != nil {
			continue
		}
		if p == 0 {
			return listener, listener.Addr().(*net.TCPAddr).Port, nil
		}
		return listener, p, nil
	}
	return nil, 0, fmt.Errorf("no free port near %s", addr)
}

// hostOf returns the host part of an address.
func hostOf(addr string) string {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		return "127.0.0.1"
	}
	return host
}
