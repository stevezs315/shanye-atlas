#!/usr/bin/env python3
import argparse
import errno
import http.client
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


HOST = "127.0.0.1"
PORT = 8046
URL = f"http://{HOST}:{PORT}/"
DIST = Path(__file__).resolve().parent / "dist"


def already_running(index):
    connection = http.client.HTTPConnection(HOST, PORT, timeout=2)
    try:
        connection.request("GET", "/")
        response = connection.getresponse()
        return response.status == 200 and response.read(len(index) + 1) == index
    except (OSError, http.client.HTTPException):
        return False
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description="在本机打开山野中国旅行地图")
    parser.add_argument("--no-open", action="store_true", help="只启动站点")
    args = parser.parse_args()
    index = DIST / "index.html"
    if not index.is_file():
        raise SystemExit(f"找不到站点首页：{index}")

    handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        if not already_running(index.read_bytes()):
            raise SystemExit(f"端口 {PORT} 已被其他程序占用。") from None
        print(f"山野中国已在运行：{URL}", flush=True)
        if not args.no_open:
            webbrowser.open(URL)
        return

    with server:
        print(f"山野中国：{URL}\n按 Ctrl+C 停止。", flush=True)
        if not args.no_open:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
