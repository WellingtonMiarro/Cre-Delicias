"""Loja Crê Delícias: servidor (Flask + SQLite).
Rodar no computador:  python app.py   e abrir http://localhost:5000
O banco, a chave e as fotos ficam na pasta dados/ (faça cópia de segurança dela)."""
import io, json, os, re, secrets, sqlite3, time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import Flask, abort, g, jsonify, request, send_from_directory, session
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.environ.get("CRE_DADOS", os.path.join(AQUI, "dados"))
FOTOS = os.path.join(DADOS, "fotos")
BANCO = os.path.join(DADOS, "loja.db")
os.makedirs(FOTOS, exist_ok=True)

app = Flask(__name__, static_folder="static", static_url_path="")


def particular(nome, gera):
    """Lê um segredo guardado em dados/; cria na primeira vez."""
    c = os.path.join(DADOS, nome)
    if not os.path.exists(c):
        with os.fdopen(os.open(c, os.O_WRONLY | os.O_CREAT, 0o600), "w") as f:
            f.write(gera())
    with open(c) as f:
        return f.read().strip()


app.config.update(
    SECRET_KEY=particular("chave.txt", lambda: secrets.token_hex(32)),
    SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Strict",
    SESSION_COOKIE_SECURE=os.environ.get("CRE_HTTPS", "0") == "1",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=12), MAX_CONTENT_LENGTH=6 * 1024 * 1024)


def bd():
    if "bd" not in g:
        g.bd = sqlite3.connect(BANCO, timeout=10, isolation_level=None)
        g.bd.row_factory = sqlite3.Row
    return g.bd


@app.teardown_appcontext
def fecha(_):
    b = g.pop("bd", None)
    if b:
        b.close()


def inicia():
    b = sqlite3.connect(BANCO)
    b.executescript("""
    CREATE TABLE IF NOT EXISTS conf(k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS produtos(id INTEGER PRIMARY KEY AUTOINCREMENT, cat TEXT NOT NULL, nome TEXT NOT NULL,
      preco INTEGER NOT NULL CHECK(preco>0), "desc" TEXT NOT NULL DEFAULT '', m TEXT NOT NULL DEFAULT 'copo2a',
      estoque INTEGER CHECK(estoque IS NULL OR estoque>=0), ativo INTEGER NOT NULL DEFAULT 1, foto TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS pedidos(numero INTEGER PRIMARY KEY AUTOINCREMENT, criado TEXT NOT NULL, status TEXT NOT NULL,
      total INTEGER NOT NULL, itens TEXT NOT NULL, nome TEXT, modo TEXT, endereco TEXT, pagamento TEXT, obs TEXT);""")
    if not b.execute("SELECT 1 FROM conf WHERE k='loja'").fetchone():
        with open(os.path.join(AQUI, "static", "cardapio.json"), encoding="utf-8") as f:
            d = json.load(f)
        b.execute("INSERT INTO conf VALUES('loja',?)", (json.dumps(d["loja"]),))
        b.execute("INSERT INTO conf VALUES('categorias',?)", (json.dumps(d["categorias"]),))
        b.executemany('INSERT INTO produtos(id,cat,nome,preco,"desc",m,estoque,ativo) VALUES(:id,:cat,:nome,:preco,:desc,:m,:estoque,:ativo)', d["produtos"])
    if not b.execute("SELECT 1 FROM conf WHERE k='senha'").fetchone():
        s = particular("senha-inicial.txt", lambda: secrets.token_urlsafe(9))
        b.execute("INSERT INTO conf VALUES('senha',?)", (generate_password_hash(s),))
        print("\n  Senha inicial do administrador: dados/senha-inicial.txt\n")
    b.commit()
    b.close()


inicia()
conf = lambda k: json.loads(bd().execute("SELECT v FROM conf WHERE k=?", (k,)).fetchone()[0])


def erro(msg, cod=400):
    r = jsonify(erro=msg)
    r.status_code = cod
    return r


def produtos(so_ativos):
    r = bd().execute("SELECT * FROM produtos" + (" WHERE ativo=1" if so_ativos else "") + " ORDER BY id")
    return [{**dict(p), "ativo": bool(p["ativo"])} for p in r]


# limite simples de tentativas por endereço de rede (na memória do processo)
usos = defaultdict(deque)


def ip():
    # em hospedagem com intermediário (CRE_PROXY=1), o endereço real do visitante vem neste cabeçalho
    return (os.environ.get("CRE_PROXY") == "1" and request.headers.get("X-Real-IP")) or request.remote_addr


def demais(nome, n, seg):
    f, t = usos[(nome, ip())], time.time()
    while f and f[0] < t - seg:
        f.popleft()
    if len(f) >= n:
        return True
    f.append(t)
    return False


@app.before_request
def protege():
    # pedidos que alteram dados precisam do cabeçalho enviado pelo próprio site
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("X-Loja") != "1":
        return erro("Pedido recusado.", 403)


@app.after_request
def cabecalhos(r):
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["X-Frame-Options"] = "SAMEORIGIN"
    r.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.path.startswith("/api/"):
        r.headers["Cache-Control"] = "no-store"
    return r


@app.errorhandler(HTTPException)
def falha(e):
    return erro({413: "Arquivo grande demais.", 404: "Não encontrado."}.get(e.code, "Não foi possível concluir."), e.code) if request.path.startswith("/api/") else e


def corpo():
    d = request.get_json(silent=True)
    return d if isinstance(d, dict) else abort(400)


def texto(d, k, n):
    return str(d.get(k) or "").strip()[:n]


@app.get("/")
def inicio():
    return app.send_static_file("index.html")


@app.get("/fotos/<nome>")
def foto(nome):
    return send_from_directory(FOTOS, nome, max_age=86400)


@app.get("/api/loja")
def loja():
    return jsonify(loja=conf("loja"), categorias=conf("categorias"), produtos=produtos(True))


@app.post("/api/pedidos")
def pedir():
    if demais("pedido", 8, 600):
        return erro("Muitos pedidos seguidos. Aguarde alguns minutos ou chame a loja no WhatsApp.", 429)
    d = corpo()
    nome, modo, end, pag = texto(d, "nome", 80), texto(d, "modo", 30), texto(d, "endereco", 240), texto(d, "pagamento", 30)
    if not nome:
        return erro("Escreva o seu nome.")
    if modo not in ("Entrega", "Retirada", "Consumo no local") or pag not in ("Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"):
        return erro("Confira a forma de entrega e de pagamento.")
    if modo == "Entrega" and len(end) < 8:
        return erro("Escreva o endereço completo.")
    quer = {}
    try:
        for i in d["itens"][:60]:
            q = int(i["q"])
            if not 1 <= q <= 99:
                raise ValueError
            quer[int(i["id"])] = quer.get(int(i["id"]), 0) + q
    except (KeyError, TypeError, ValueError):
        return erro("Confira os itens da sacola.")
    if not quer:
        return erro("A sacola está vazia.")
    b = bd()
    b.execute("BEGIN IMMEDIATE")  # preço e estoque conferidos aqui, nunca no navegador
    try:
        itens = []
        for pid, q in quer.items():
            p = b.execute("SELECT * FROM produtos WHERE id=? AND ativo=1", (pid,)).fetchone()
            if not p or (p["estoque"] is not None and p["estoque"] < q):
                b.execute("ROLLBACK")
                return erro(f"{p['nome'] if p else 'Um item'} não tem essa quantidade disponível.", 409)
            b.execute("UPDATE produtos SET estoque=estoque-? WHERE id=? AND estoque IS NOT NULL", (q, pid))
            itens.append(dict(id=pid, nome=p["nome"], preco=p["preco"], q=q))
        total = sum(i["preco"] * i["q"] for i in itens)
        if total < conf("loja")["minimo"]:
            b.execute("ROLLBACK")
            return erro("O pedido não chegou ao valor mínimo.")
        n = b.execute("INSERT INTO pedidos(criado,status,total,itens,nome,modo,endereco,pagamento,obs) VALUES(?,?,?,?,?,?,?,?,?)",
                      (datetime.now(timezone.utc).isoformat(), "novo", total, json.dumps(itens), nome, modo, end, pag, texto(d, "obs", 300))).lastrowid
        b.execute("COMMIT")
    except sqlite3.Error:
        if b.in_transaction:
            b.execute("ROLLBACK")
        raise
    return jsonify(numero=n, itens=itens, total=total)


# ---------------- administrador ----------------
def admin(f):
    @wraps(f)
    def w(*a, **k):
        linha = bd().execute("SELECT v FROM conf WHERE k='senha'").fetchone()[0]
        if session.get("adm") != linha[-16:]:  # trocar a senha encerra as outras sessões
            return erro("Entre com a senha de administrador.", 401)
        return f(*a, **k)
    return w


@app.get("/api/admin/eu")
def eu():
    linha = bd().execute("SELECT v FROM conf WHERE k='senha'").fetchone()[0]
    return jsonify(ok=session.get("adm") == linha[-16:])


@app.post("/api/admin/entrar")
def entrar():
    if demais("senha", 6, 600):
        return erro("Muitas tentativas. Aguarde 10 minutos.", 429)
    linha = bd().execute("SELECT v FROM conf WHERE k='senha'").fetchone()[0]
    if not check_password_hash(linha, str(corpo().get("senha") or "")):
        return erro("Senha incorreta.", 401)
    usos.pop(("senha", ip()), None)
    session.clear()
    session.permanent = True
    session["adm"] = linha[-16:]
    return jsonify(ok=True)


@app.post("/api/admin/sair")
def sair():
    session.clear()
    return jsonify(ok=True)


@app.post("/api/admin/senha")
@admin
def senha():
    d = corpo()
    linha = bd().execute("SELECT v FROM conf WHERE k='senha'").fetchone()[0]
    if not check_password_hash(linha, str(d.get("atual") or "")):
        return erro("A senha atual não confere.")
    if len(str(d.get("nova") or "")) < 10:
        return erro("Use 10 caracteres ou mais.")
    h = generate_password_hash(str(d["nova"]))
    bd().execute("UPDATE conf SET v=? WHERE k='senha'", (h,))
    session["adm"] = h[-16:]
    try:
        os.remove(os.path.join(DADOS, "senha-inicial.txt"))
    except FileNotFoundError:
        pass
    return jsonify(ok=True)


@app.get("/api/admin/tudo")
@admin
def tudo():
    ped = [{**dict(p), "itens": json.loads(p["itens"])} for p in bd().execute("SELECT * FROM pedidos ORDER BY numero DESC LIMIT 300")]
    return jsonify(loja=conf("loja"), categorias=conf("categorias"), produtos=produtos(False), pedidos=ped)


def valida(d, novo=False):
    """Devolve só os campos aceitos, já conferidos."""
    v = {}
    if novo or "nome" in d:
        v["nome"] = texto(d, "nome", 90) or abort(400)
    if "desc" in d:
        v["desc"] = texto(d, "desc", 500)
    if novo or "cat" in d:
        v["cat"] = d.get("cat") if d.get("cat") in [c["id"] for c in conf("categorias")] else abort(400)
    if novo or "preco" in d:
        p = d.get("preco")
        v["preco"] = p if type(p) is int and 0 < p < 10_000_000 else abort(400)
    if "estoque" in d:
        e = d["estoque"]
        v["estoque"] = e if e is None or (type(e) is int and 0 <= e <= 9999) else abort(400)
    if "ativo" in d:
        v["ativo"] = int(bool(d["ativo"]))
    if "m" in d:
        v["m"] = d["m"] if re.fullmatch(r"\w{1,20}(:\.\d{1,2})?", str(d["m"])) else abort(400)
    if d.get("foto") == "":
        v["foto"] = ""
    return v or abort(400)


@app.post("/api/admin/produtos")
@admin
def novo():
    v = valida(corpo(), True)
    c = ",".join(f'"{k}"' for k in v)
    return jsonify(id=bd().execute(f"INSERT INTO produtos({c}) VALUES({','.join('?' * len(v))})", list(v.values())).lastrowid)


@app.patch("/api/admin/produtos/<int:pid>")
@admin
def edita(pid):
    v = valida(corpo())
    n = bd().execute(f"UPDATE produtos SET {','.join(chr(34) + k + chr(34) + '=?' for k in v)} WHERE id=?", [*v.values(), pid]).rowcount
    return jsonify(ok=True) if n else erro("Produto não encontrado.", 404)


@app.delete("/api/admin/produtos/<int:pid>")
@admin
def apaga(pid):
    bd().execute("DELETE FROM produtos WHERE id=?", (pid,))
    return jsonify(ok=True)


@app.post("/api/admin/produtos/<int:pid>/foto")
@admin
def envia_foto(pid):
    from PIL import Image, ImageOps
    a = request.files.get("foto") or abort(400)
    try:
        im = Image.open(io.BytesIO(a.read()), formats=["JPEG", "PNG", "WEBP"])
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((1000, 1000))
    except Exception:
        return erro("Não consegui abrir essa foto. Use JPG, PNG ou WebP.")
    nome = f"{pid}-{secrets.token_hex(5)}.webp"
    im.save(os.path.join(FOTOS, nome), "WEBP", quality=84)
    if not bd().execute("UPDATE produtos SET foto=? WHERE id=?", ("fotos/" + nome, pid)).rowcount:
        return erro("Produto não encontrado.", 404)
    return jsonify(foto="fotos/" + nome)


@app.put("/api/admin/loja")
@admin
def salva_loja():
    d, l = corpo(), conf("loja")
    for k, n in dict(aviso=160, telefone=30, endereco=240, prazo=40).items():
        if k in d:
            l[k] = texto(d, k, n)
    for k in ("minimo", "taxaMin", "taxaMax"):
        if k in d:
            l[k] = d[k] if type(d[k]) is int and 0 <= d[k] < 10_000_000 else abort(400)
    if "whatsapp" in d:
        l["whatsapp"] = d["whatsapp"] if re.fullmatch(r"55\d{10,11}", str(d["whatsapp"])) else abort(400)
    if "horarios" in d:
        h, hora = d["horarios"], r"([01]\d|2[0-3]):[0-5]\d"
        ok = isinstance(h, list) and len(h) == 7 and all(x is None or (isinstance(x, list) and len(x) == 2 and all(re.fullmatch(hora, str(y)) for y in x) and x[0] < x[1]) for x in h)
        l["horarios"] = h if ok else abort(400)
    bd().execute("UPDATE conf SET v=? WHERE k='loja'", (json.dumps(l),))
    return jsonify(ok=True)


@app.patch("/api/admin/pedidos/<int:n>")
@admin
def situacao(n):
    s, b = corpo().get("status"), bd()
    if s not in ("novo", "preparo", "pronto", "entregue", "cancelado"):
        abort(400)
    b.execute("BEGIN IMMEDIATE")
    p = b.execute("SELECT * FROM pedidos WHERE numero=?", (n,)).fetchone()
    if not p:
        b.execute("ROLLBACK")
        return erro("Pedido não encontrado.", 404)
    lado = 1 if s == "cancelado" and p["status"] != "cancelado" else -1 if s != "cancelado" and p["status"] == "cancelado" else 0
    if lado:  # cancelar devolve ao estoque; reabrir tira de novo
        for i in json.loads(p["itens"]):
            b.execute("UPDATE produtos SET estoque=MAX(0,estoque+?) WHERE id=? AND estoque IS NOT NULL", (lado * i["q"], i["id"]))
    b.execute("UPDATE pedidos SET status=? WHERE numero=?", (s, n))
    b.execute("COMMIT")
    return jsonify(ok=True)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5000)))
