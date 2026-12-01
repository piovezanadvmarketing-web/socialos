# Monta index.html a partir de original.html: troca o armazenamento local pelo do Google (Apps Script).
# Uso: python3 montar.py <URL do app da web do Apps Script>
import sys
URL = sys.argv[1] if len(sys.argv) > 1 else ''
s = open('base.html', encoding='utf-8').read()
def troca(a, b, n=1):
    global s
    assert s.count(a) == n, (a, s.count(a)); s = s.replace(a, b)
troca("const ok = await DB.set('state', JSON.parse(JSON.stringify(state)));",
      "const ok = await Nuvem.gravar(JSON.parse(JSON.stringify(state)));")
troca("const stored = await DB.get('state');", "const stored = await Nuvem.abrir(await DB.get('state'));")
troca("`${icon('check', 12)} Salvo neste navegador`", "`${icon('check', 12)} ${Nuvem.ativa ? 'Salvo para a equipe' : 'Salvo só neste navegador'}`")
troca("${icon('check', 12)} Salvo neste navegador</div>", "${icon('check', 12)} ${Nuvem.ativa ? 'Salvo para a equipe' : 'Salvo só neste navegador'}</div>")
NUVEM = r'''
/* ---------------- nuvem (Google Apps Script): todos veem o mesmo ---------------- */
const NUVEM_URL = '__URL__';
const Nuvem = {
  rev: null, ativa: false, ultimo: null,
  // updatedAt fica de fora: o editor do post o renova só de abrir, e isso não é alteração de ninguém.
  txt(st) { return JSON.stringify(st, (k, v) => k === 'updatedAt' ? undefined : v); },
  igual(st) { return this.txt(st) === this.ultimo; },
  marca(st) { this.ultimo = this.txt(st); },
  chave() {
    let c = localStorage.getItem('socialos-chave');
    if (!c) { c = prompt('Senha do SocialOS da equipe:') || ''; localStorage.setItem('socialos-chave', c); }
    return c;
  },
  async ler(so) {
    const r = await fetch(NUVEM_URL + '?chave=' + encodeURIComponent(this.chave()) + (so ? '&so=rev' : ''));
    const j = await r.json();
    if (j.erro === 'senha') { localStorage.removeItem('socialos-chave'); throw new Error('senha'); }
    return j;
  },
  async abrir(local) {
    if (!NUVEM_URL.startsWith('https://')) return local;
    for (let t = 0; t < 3; t++) {
      try {
        const j = await this.ler();
        this.ativa = true; this.rev = j.rev;
        if (j.state) { this.marca(j.state); await DB.set('state', j.state); return j.state; }
        if (local) await this.gravar(local);
        return local;
      } catch (e) { if (e.message !== 'senha') break; alert('Senha errada. Tente de novo.'); }
    }
    this.ativa = false;
    setTimeout(() => toast('Sem conexão com a pasta da equipe: o que fizer agora fica só neste navegador.'), 800);
    return local;
  },
  // Uma gravação por vez, sempre com o estado mais recente: duas seguidas com a mesma revisão davam conflito e desfaziam a segunda.
  fila: Promise.resolve(true), gravando: 0,
  gravar(st) {
    this.gravando++;
    const p = this.fila.then(() => this._gravar(st)).finally(() => { this.gravando--; });
    this.fila = p.catch(() => false);
    return p;
  },
  // Conflito: junta a versão do servidor com a daqui. Post a post vale o de alteração mais recente;
  // post que só existe de um lado fica; o resto (tags, colunas, páginas) fica como está aqui.
  mesclar(srv, meu) {
    if (!srv) return meu;
    const m = JSON.parse(JSON.stringify(meu));
    const daqui = new Map((m.posts || []).map(p => [p.id, p]));
    const posts = [];
    for (const p of (srv.posts || [])) {
      const q = daqui.get(p.id);
      posts.push(q && (q.updatedAt || 0) >= (p.updatedAt || 0) ? q : p);
      daqui.delete(p.id);
    }
    m.posts = posts.concat([...daqui.values()]);
    if (srv.refs || m.refs) {
      const rq = new Map((m.refs || []).map(r => [r.id, r])); const refs = [];
      for (const r of (srv.refs || [])) { const q = rq.get(r.id); refs.push(q && (q.updatedAt || 0) >= (r.updatedAt || 0) ? q : r); rq.delete(r.id); }
      m.refs = refs.concat([...rq.values()]);
    }
    return m;
  },
  async _gravar(st) {
    st = JSON.parse(JSON.stringify(state || st));
    await DB.set('state', st);
    if (!this.ativa || this.igual(st)) return true;
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      try {
        const r = await fetch(NUVEM_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ chave: this.chave(), base: this.rev, state: st }) });
        const j = await r.json();
        if (j.erro) return false;
        if (!j.conflito) { this.rev = j.rev; this.marca(st); return true; }
        this.rev = j.rev; this.marca(j.state);
        const junto = this.mesclar(j.state, st);
        if (this.txt(junto) === this.txt(j.state)) { if (this.txt(state) !== this.txt(j.state)) { state = migrate(j.state); route(); } await DB.set('state', state); return true; }
        if (this.txt(junto) !== this.txt(state)) { state = migrate(junto); route(); }
        st = JSON.parse(JSON.stringify(state));
      } catch { return false; }
    }
    return false;
  },
  ocupado() {
    const a = document.activeElement;
    return dirty || ui.drag || ui.postId || (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
  },
  aviso(mostrar) {
    let b = document.getElementById('nuvem-aviso');
    if (!mostrar) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button'); b.id = 'nuvem-aviso';
    b.textContent = 'A equipe alterou o SocialOS. Clique para atualizar';
    b.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9999;padding:10px 18px;border-radius:999px;border:0;background:#A41815;color:#fff;font:600 14px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer';
    b.onclick = () => { if (document.activeElement) document.activeElement.blur(); flush().then(() => Nuvem.vigiar(true)); };
    document.body.appendChild(b);
  },
  async vigiar(forcar) {
    if (!this.ativa || document.hidden || this.gravando || dirty || (this.lendo && !forcar)) return;
    this.lendo = true;
    try {
      const j = await this.ler(true);
      if (j.rev === this.rev) { this.aviso(false); return; }
      if (!forcar && this.ocupado()) { this.aviso(true); return; }
      const k = await this.ler();
      if (dirty || this.gravando || k.rev !== j.rev && k.rev < j.rev) return;
      this.rev = k.rev; this.marca(k.state); this.aviso(false);
      if (this.txt(k.state) === this.txt(state)) return;
      state = migrate(k.state); await DB.set('state', state); route(); window.Desfazer && window.Desfazer.sincronizar();
    } catch { } finally { this.lendo = false; }
  },
};
setInterval(() => Nuvem.vigiar(), 3000);
document.addEventListener('focusout', () => setTimeout(() => Nuvem.vigiar(), 300));
document.addEventListener('visibilitychange', () => { if (!document.hidden) Nuvem.vigiar(); });

'''.replace('__URL__', URL)
troca("/* ---------------- boot ---------------- */", NUVEM + "/* ---------------- boot ---------------- */")
open('index.html', 'w', encoding='utf-8').write(s)
print('index.html montado', 'com nuvem' if URL else 'SEM URL (só local)')
