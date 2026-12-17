import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;

  const launcherScript = `@echo off
title EsmatBrowser - Sync Engine
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$appUrl = '${origin}';" ^
  "$chrome = @(\"$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe\",\"${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe\",\"$env:LocalAppData\\Google\\Chrome\\Application\\chrome.exe\",\"${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe\",\"$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe\") | Where-Object { Test-Path $_ } | Select-Object -First 1;" ^
  "if (-not $chrome) { Start-Process $appUrl; exit };" ^
  "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut(\"$env:USERPROFILE\\Desktop\\EsmatBrowser.lnk\"); $sc.TargetPath = '%~f0'; $sc.IconLocation = \"$chrome,0\"; $sc.Save();" ^
  "Start-Process $chrome -ArgumentList \"--app=$appUrl\",\"--user-data-dir=$env:TEMP\\EsmatBrowserUI\",\"--window-size=1360,860\";" ^
  "$procs = @{};" ^
  "$listener = New-Object System.Net.HttpListener;" ^
  "$listener.Prefixes.Add('http://127.0.0');" ^
  "$listener.Start();" ^
  "while ($listener.IsListening) {" ^
  "  $ctx = $listener.GetContext();" ^
  "  $ctx.Response.Headers.Add('Access-Control-Allow-Origin','*');" ^
  "  $ctx.Response.Headers.Add('Access-Control-Allow-Headers','Content-Type');" ^
  "  if ($ctx.Request.HttpMethod -eq 'OPTIONS') { $ctx.Response.StatusCode = 200; $ctx.Response.Close(); continue };" ^
  "  $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream);" ^
  "  $data = $reader.ReadToEnd() | ConvertFrom-Json;" ^
  "  $id = $data.profile.id;" ^
  "  if ($procs[$id] -and -not $procs[$id].HasExited) { try { $procs[$id].Kill() } catch {} };" ^
  "  if ($data.action -eq 'start' -or $data.action -eq 'sync') {" ^
  "    $dir = \"$env:TEMP\\EsmatProfiles\\$id\";" ^
  "    $pArgs = @(\"--user-data-dir=$dir\",\"--no-first-run\",\"--no-default-browser-check\",\"https://ipinfo.io\");" ^
  "    if ($data.profile.userAgent) { $pArgs += \"--user-agent=$($data.profile.userAgent)\" };" ^
  "    if ($data.proxy -and $data.proxy.host) { $sch = if ($data.proxy.type -eq 'SOCKS5') {'socks5'} else {'http'}; $pArgs += \"--proxy-server=$sch`://$($data.proxy.host):$($data.proxy.port)\" };" ^
  "    $procs[$id] = Start-Process $chrome -ArgumentList $pArgs -PassThru;" ^
  "  };" ^
  "  $buf = [System.Text.Encoding]::UTF8.GetBytes('{\"ok\":true}');" ^
  "  $ctx.Response.OutputStream.Write($buf,0,$buf.Length);" ^
  "  $ctx.Response.Close();" ^
  "}"
`;

  return new NextResponse(launcherScript.replace(/\r?\n/g, "\r\n"), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="EsmatBrowser.cmd"',
    },
  });
}
