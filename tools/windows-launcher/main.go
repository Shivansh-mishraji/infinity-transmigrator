package main

import (
 "crypto/sha256"
 "embed"
 "encoding/hex"
 "encoding/json"
 "flag"
 "fmt"
 "io/fs"
 "log"
 "net"
 "net/http"
 "os"
 "os/exec"
 "os/signal"
 "path"
 "strings"
 "time"
)

//go:embed dist
var bundled embed.FS

type manifest struct {
 Version string `json:"version"`
 Assets []struct { Path string `json:"path"`; SHA string `json:"sha256"` } `json:"assets"`
}
func verify(root fs.FS) (manifest,error) {
 var m manifest
 bytes,err:=fs.ReadFile(root,"asset-manifest.json"); if err!=nil{return m,err}
 if err=json.Unmarshal(bytes,&m);err!=nil{return m,err}
 if len(m.Assets)==0{return m,fmt.Errorf("empty asset manifest")}
 hasIndex:=false
 for _,a:=range m.Assets {
  name:=strings.TrimPrefix(a.Path,"/")
  if !strings.HasPrefix(a.Path,"/")||!fs.ValidPath(name)||name=="." {return m,fmt.Errorf("invalid asset path")}
  b,e:=fs.ReadFile(root,name);if e!=nil{return m,e}
  sum:=sha256.Sum256(b);if hex.EncodeToString(sum[:])!=a.SHA{return m,fmt.Errorf("asset hash mismatch: %s",name)}
  if name=="index.html"{hasIndex=true}
 }
 if !hasIndex{return m,fmt.Errorf("missing game entry point")}
 if _,err=fs.ReadFile(root,"sw.js");err!=nil{return m,err}
 return m,nil
}
func main(){
 self:=flag.Bool("verify",false,"verify bundled game files and exit")
 noBrowser:=flag.Bool("no-browser",false,"start without opening browser")
 flag.Parse()
 root,err:=fs.Sub(bundled,"dist");if err!=nil{log.Fatal(err)}
 m,err:=verify(root);if err!=nil{log.Fatal(err)}
 fmt.Printf("INFINITY: verified %d bundled assets (%s)\n",len(m.Assets),m.Version)
 if *self{return}
 const address="127.0.0.1:8765"
 listener,err:=net.Listen("tcp4",address);if err!=nil{log.Fatalf("Port 8765 is busy. Close the earlier INFINITY launcher and try again: %v",err)}
 defer listener.Close()
 handler:=http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
  if r.Host!=address && r.Host!="localhost:8765"{http.Error(w,"Invalid local host",http.StatusForbidden);return}
  if r.Method!="GET"&&r.Method!="HEAD"{http.Error(w,"Method not allowed",http.StatusMethodNotAllowed);return}
  if site:=r.Header.Get("Sec-Fetch-Site");site=="cross-site"{http.Error(w,"Cross-site access denied",http.StatusForbidden);return}
  name:=strings.TrimPrefix(r.URL.Path,"/");if name==""{name="index.html"}
  if !fs.ValidPath(name)||name=="."||path.Clean(name)!=name {http.NotFound(w,r);return}
  file,e:=root.Open(name);if e!=nil{http.NotFound(w,r);return};defer file.Close()
  stat,e:=file.Stat();if e!=nil||stat.IsDir(){http.NotFound(w,r);return}
  w.Header().Set("X-Content-Type-Options","nosniff")
  w.Header().Set("Cache-Control","no-cache")
  w.Header().Set("Cross-Origin-Resource-Policy","same-origin")
  // Serve original manifest bytes and application files; never expose the filesystem.
  http.ServeFileFS(w,r,root,name)
 })
 server:=&http.Server{Handler:handler,ReadHeaderTimeout:5*time.Second,IdleTimeout:30*time.Second,MaxHeaderBytes:16384}
 fmt.Println("Play at http://"+address+"/ — leave this window open; Ctrl+C to exit.")
 go func(){if e:=server.Serve(listener);e!=nil&&e!=http.ErrServerClosed{log.Fatal(e)}}()
 if !*noBrowser {
  if err:=exec.Command("rundll32.exe","url.dll,FileProtocolHandler","http://"+address+"/").Start();err!=nil{fmt.Println("Open the address above in your browser:",err)}
 }
 stop:=make(chan os.Signal,1);signal.Notify(stop,os.Interrupt);<-stop
 _=server.Close()
}
