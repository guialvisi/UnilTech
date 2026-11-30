"""Serve o site, recebe orçamentos e exibe o painel privado."""

import argparse
import base64
from contextlib import closing
from getpass import getpass
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import sys
from urllib.parse import parse_qs, unquote, urlsplit


ROOT = Path(__file__).resolve().parent
FIELDS = {
    "name": ("Nome", 100),
    "company": ("Empresa ou marca", 100),
    "whatsapp": ("WhatsApp", 30),
    "service": ("Tipo de projeto", 60),
    "deadline": ("Prazo desejado", 100),
    "description": ("O que o cliente precisa", 1500),
}
SERVICES = {"Site institucional", "Landing page", "Design responsivo", "Ainda estou decidindo"}


def validate(values):
    quote = {key: values.get(key, [""])[0].strip() for key in FIELDS}
    for key, (label, limit) in FIELDS.items():
        if len(quote[key]) > limit:
            raise ValueError(f"{label} excede o tamanho permitido.")
    if not quote["name"] or not quote["description"] or quote["service"] not in SERVICES:
        raise ValueError("Preencha o nome, selecione o tipo de projeto e descreva o que você precisa.")
    phone = quote["whatsapp"]
    if not re.fullmatch(r"[+0-9(). -]+", phone):
        raise ValueError("Informe um número de WhatsApp válido com DDD.")
    digits = re.sub(r"[^0-9]", "", phone)
    if not phone.startswith("+") and len(digits) in (10, 11):
        digits = "55" + digits
    if not re.fullmatch(r"[1-9][0-9]{10,14}", digits) or (
        digits.startswith("55") and len(digits) not in (12, 13)
    ):
        raise ValueError("Informe um WhatsApp com DDD ou use + e o código do país.")
    quote["whatsapp"] = digits
    return quote


def dashboard(rows):
    cards = []
    for row in rows:
        fields = "".join(
            f"<dt>{label}</dt><dd>{escape(row[key] or 'Não informado')}</dd>"
            for key, (label, _) in FIELDS.items()
        )
        cards.append(
            f'<article class="cinema-panel admin-card"><h2>Orçamento #{row["id"]}</h2><dl>{fields}</dl>'
            f'<a class="button primary" href="https://wa.me/{row["whatsapp"]}" target="_blank" '
            'rel="noopener noreferrer">Conversar no WhatsApp</a></article>'
        )
    content = "".join(cards) or '<p class="cinema-panel">Nenhum orçamento recebido.</p>'
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Orçamentos | UnilTech</title>
  <link rel="icon" href="/assets/favicon-uniltech.svg">
  <link rel="stylesheet" href="/style.css?v=uniltech-hero-motion">
  <link rel="stylesheet" href="/admin.css?v=uniltech-admin-motion">
</head>
<body class="admin-page">
  <a class="skip-link" href="#pedidos">Pular para os orçamentos</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="UnilTech, início">
        <img src="/assets/uniltech-logo.svg?v=2" alt="UnilTech" width="1325" height="330">
      </a>
      <a class="inline-link" href="/">Voltar ao site</a>
    </div>
  </header>
  <main>
    <section class="hero admin-hero" aria-labelledby="admin-title">
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="hero-particles" aria-hidden="true"></div>
      <div class="hero-inner wrap">
        <p class="eyebrow hero-eyebrow"><span></span> PAINEL ADMINISTRATIVO <span></span></p>
        <h1 id="admin-title">
          <span class="hero-impact">ORÇAMENTOS</span>
          <span class="hero-line">RECEBIDOS</span>
        </h1>
          <div class="code-scene" aria-hidden="true">
            <div class="code-scene-grid"></div>
            <div class="code-scene-stack">
              <div class="code-scene-layer code-scene-layer-back"></div>
              <div class="code-scene-layer code-scene-layer-middle"></div>
              <div class="code-scene-editor">
                <div class="code-scene-tab"><span></span> orcamentos.html</div>
                <div class="code-scene-source">
                  <div><b>&lt;main&gt;</b></div>
                  <div>&nbsp; <b>&lt;h1&gt;</b> Orçamentos <b>&lt;/h1&gt;</b></div>
                  <div>&nbsp; <b>&lt;a</b> <i>href</i>=<em>"#pedidos"</em><b>&gt;</b></div>
                  <div>&nbsp;&nbsp; Ver pedidos<span class="code-scene-cursor"></span></div>
                  <div>&nbsp; <b>&lt;/a&gt;</b></div>
                  <div><b>&lt;/main&gt;</b></div>
                </div>
              </div>
            </div>
          </div>
        <div class="hero-actions">
          <a class="button primary" href="#pedidos">Ver pedidos</a>
        </div>
      </div>
    </section>
    <section class="section wrap admin-orders" id="pedidos" aria-labelledby="orders-title">
      <div class="section-heading">
        <h2 id="orders-title">Pedidos <em>recebidos.</em></h2>
      </div>
      <div class="admin-grid">{content}</div>
    </section>
  </main>
  <script>
    if ("IntersectionObserver" in window) {{
      const orders = new IntersectionObserver((entries, observer) => {{
        entries.forEach((entry) => {{
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }});
      }}, {{ threshold: 0.12 }});
      document.querySelectorAll(".admin-card").forEach((card) => orders.observe(card));
    }}
  </script>
</body>
</html>"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def reply(self, status, body, content_type="text/html", challenge=False):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        if challenge:
            self.send_header("WWW-Authenticate", 'Basic realm="UnilTech", charset="UTF-8"')
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def static(self, head=False):
        path = unquote(urlsplit(self.path).path)
        assets = (ROOT / "assets").resolve()
        candidate = (ROOT / path.lstrip("/")).resolve()
        allowed = path in {"/", "/index.html", "/style.css", "/script.js", "/admin.css"}
        allowed_asset = path.startswith("/assets/") and assets in candidate.parents and candidate.is_file()
        if not (allowed or allowed_asset):
            return self.send_error(404)
        if path == "/":
            self.path = "/index.html"
        return super().do_HEAD() if head else super().do_GET()

    def read(self, head=False):
        path = urlsplit(self.path).path
        if path == "/healthz":
            try:
                with closing(sqlite3.connect(self.server.db_path)) as db:
                    db.execute("SELECT id FROM quotes LIMIT 1").fetchone()
            except sqlite3.Error:
                return self.reply(503, "Indisponível", "text/plain")
            return self.reply(200, "OK", "text/plain")
        if path not in {"/admin", "/admin/"}:
            return self.static(head)
        supplied = self.headers.get("Authorization", "").encode("utf-8")
        if not secrets.compare_digest(supplied, self.server.admin_auth):
            return self.reply(401, "Acesso restrito.", "text/plain", challenge=True)
        with closing(sqlite3.connect(self.server.db_path)) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute("SELECT * FROM quotes ORDER BY id DESC").fetchall()
        return self.reply(200, dashboard(rows))

    def do_GET(self):
        self.read()

    def do_HEAD(self):
        self.read(head=True)

    def submission_result(self, status, message):
        if "application/json" in self.headers.get("Accept", ""):
            return self.reply(status, json.dumps({"message": message}), "application/json")
        return self.reply(status, '<!doctype html><html lang="pt-BR"><meta charset="utf-8">'
                          f'<title>Orçamento | UnilTech</title><p>{escape(message)}</p>'
                          '<a href="/#contato">Voltar ao site</a></html>')

    def do_POST(self):
        if urlsplit(self.path).path != "/api/orcamentos":
            return self.send_error(404)
        if self.headers.get_content_type() != "application/x-www-form-urlencoded":
            return self.submission_result(415, "Formato de envio inválido.")
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.submission_result(400, "Envio inválido.")
        if not 0 < size <= 24_000:
            return self.submission_result(413, "O pedido excede o tamanho permitido.")
        try:
            values = parse_qs(self.rfile.read(size).decode("ascii"), max_num_fields=12)
            quote = validate(values)
        except ValueError as error:
            message = str(error) if not isinstance(error, UnicodeError) else "Envio inválido."
            return self.submission_result(400, message)
        try:
            with closing(sqlite3.connect(self.server.db_path)) as db, db:
                db.execute(
                    """INSERT INTO quotes (name, company, whatsapp, service, deadline, description)
                    VALUES (:name, :company, :whatsapp, :service, :deadline, :description)""",
                    quote,
                )
        except sqlite3.Error:
            return self.submission_result(503, "O orçamento não foi salvo. Tente novamente.")
        return self.submission_result(201, "Orçamento enviado. Vamos conversar pelo WhatsApp.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    password = os.environ.get("UNILTECH_ADMIN_PASSWORD")
    username = os.environ.get("UNILTECH_ADMIN_USER", "admin")
    if password is None and sys.stdin.isatty():
        password = getpass("Defina a senha do painel: ")
    if not password or not username or ":" in username:
        parser.error("Defina UNILTECH_ADMIN_PASSWORD e use um nome de usuário válido.")
    os.umask(0o077)
    db_path = Path(os.environ.get("UNILTECH_DB_PATH", ROOT / "data" / "quotes.sqlite3"))
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(db_path)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS quotes (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            company TEXT NOT NULL,
            whatsapp TEXT NOT NULL,
            service TEXT NOT NULL,
            deadline TEXT NOT NULL,
            description TEXT NOT NULL
        )""")

    with ThreadingHTTPServer((args.host, args.port), Handler) as server:
        server.db_path = db_path
        server.admin_auth = b"Basic " + base64.b64encode(f"{username}:{password}".encode())
        print(f"UnilTech disponível em http://{args.host}:{server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
