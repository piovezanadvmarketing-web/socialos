(function () {
  const css = document.createElement('style');
  css.textContent = '.ref-bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0 18px}.ref-bar .search{display:flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:10px;padding:6px 10px;background:var(--panel);min-width:260px}.ref-bar .search input{border:0;background:transparent;color:var(--text);outline:0;font:inherit;width:100%}' +
    '.ref-bar .chips{display:flex;gap:6px;flex-wrap:wrap}.ref-bar .chip{border:1px solid var(--border);background:var(--panel);color:var(--text);border-radius:99px;padding:4px 12px;cursor:pointer;font:600 12.5px system-ui}.ref-bar .chip.on{background:var(--accent);border-color:var(--accent);color:#fff}' +
    '.ref-grid{columns:4 240px;column-gap:14px}.ref-card{break-inside:avoid;margin:0 0 14px;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:var(--panel);cursor:pointer;transition:transform .12s,box-shadow .12s}.ref-card:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,0,0,.12)}' +
    '.ref-card img{display:block;width:100%;height:auto}.ref-semimg{height:120px;display:grid;place-items:center;color:var(--muted);gap:6px;padding:12px;text-align:center;font-size:12px}.ref-info{padding:10px 12px;display:grid;gap:6px}.ref-info:empty{display:none}.ref-nota{font-size:13.5px;white-space:pre-wrap}.ref-tags{display:flex;gap:4px;flex-wrap:wrap}.ref-link{font-size:12px;color:var(--accent);text-decoration:none}' +
    '.ref-vazio{border:2px dashed var(--border);border-radius:16px;padding:60px 20px;text-align:center;color:var(--muted)}.view-refs.soltar .ref-grid,.view-refs.soltar .ref-vazio{outline:3px dashed var(--accent);outline-offset:6px;border-radius:14px}' +
    '.ref-modal{position:fixed;inset:0;z-index:150;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:24px}.ref-box{background:var(--panel);color:var(--text);border-radius:18px;max-width:880px;width:100%;max-height:92vh;overflow:auto;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,1fr)}.ref-box .ver{background:#111;display:grid;place-items:center;min-height:300px}.ref-box .ver img{max-width:100%;max-height:88vh;display:block}' +
    '.ref-box form{padding:20px;display:grid;gap:12px;align-content:start}.ref-box label{display:grid;gap:4px;font:600 12.5px system-ui;color:var(--muted)}.ref-box input,.ref-box textarea{font:14px system-ui;color:var(--text);background:transparent;border:1px solid var(--border);border-radius:9px;padding:8px 10px}.ref-box textarea{min-height:90px;resize:vertical}.ref-box .linha{display:flex;gap:8px;flex-wrap:wrap}.ref-box button{border:1px solid var(--border);background:var(--panel);color:var(--text);border-radius:9px;padding:7px 12px;cursor:pointer;font:600 13px system-ui}.ref-box button.pri{background:var(--accent);border-color:var(--accent);color:#fff}.ref-box button.del{color:#c0392b;margin-left:auto}' +
    '.ref-anot{margin:0 0 18px;border:1px solid var(--border);border-radius:14px;background:var(--panel);padding:10px 12px}.ref-anot-t{display:flex;align-items:center;gap:6px;font:600 12.5px system-ui;color:var(--muted);margin-bottom:6px}.ref-anot textarea{width:100%;min-height:90px;resize:vertical;border:0;outline:0;background:transparent;color:var(--text);font:14px/1.5 system-ui}' +
    '@media (max-width:760px){.ref-box{grid-template-columns:1fr}}';
  document.head.appendChild(css);
  const naAba = () => typeof ui !== 'undefined' && ui.view === 'refs';
  const novoId = () => (typeof uid === 'function' ? uid() : Math.random().toString(36).slice(2));
  // a imagem vai reduzida (900 px, JPEG 72%), porque o estado inteiro da equipe viaja a cada gravação
  function reduz(file) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('não é imagem'));
      const fr = new FileReader(); fr.onerror = rej;
      fr.onload = () => {
        const img = new Image(); img.onerror = rej;
        img.onload = () => {
          const max = 900, k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  const repinta = () => { renderMain(); renderSidebar(); };
  function salvar(r) { r.updatedAt = Date.now(); save(); repinta(); }
  const nova = (extra) => Object.assign({ id: novoId(), img: '', nota: '', link: '', tags: [], createdAt: Date.now(), updatedAt: Date.now() }, extra);
  async function adicionarArquivos(files) {
    let n = 0;
    for (const f of files) { try { state.refs.unshift(nova({ img: await reduz(f) })); n++; } catch (e) { } }
    if (n) { save(); repinta(); toast(n === 1 ? 'Referência adicionada' : n + ' referências adicionadas'); }
    else toast('Só imagens entram como referência');
  }
  function abrir(r) {
    const m = document.createElement('div'); m.className = 'ref-modal';
    m.innerHTML = '<div class="ref-box"><div class="ver">' + (r.img ? '<img src="' + esc(r.img) + '">' : '<p style="color:#bbb;padding:30px">Sem imagem. Cole uma imagem (⌘V) com esta janela aberta para pôr uma.</p>') + '</div>' +
      '<form><label>Nota<textarea name="nota" placeholder="O que chama atenção nesta referência">' + esc(r.nota || '') + '</textarea></label>' +
      '<label>Link de onde veio<input name="link" placeholder="https://…" value="' + esc(r.link || '') + '"></label>' +
      '<label>Tags (separadas por vírgula)<input name="tags" placeholder="carrossel, tipografia, cor" value="' + esc((r.tags || []).join(', ')) + '"></label>' +
      '<div class="linha"><button type="button" data-f="trocar">Trocar imagem</button>' + (r.link ? '<button type="button" data-f="link">Abrir o link</button>' : '') + '<button type="button" class="del" data-f="apagar">Apagar</button></div>' +
      '<div class="linha"><button type="submit" class="pri">Salvar</button><button type="button" data-f="fechar">Fechar</button></div></form></div>';
    document.body.appendChild(m);
    const colar = async e => {
      const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (!f) return;
      e.preventDefault(); e.stopPropagation(); r.img = await reduz(f); salvar(r); fechar(); abrir(r);
    };
    const fechar = () => { m.remove(); document.removeEventListener('paste', colar, true); };
    document.addEventListener('paste', colar, true);
    m.addEventListener('click', e => {
      if (e.target === m) return fechar();
      const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return;
      if (f === 'fechar') fechar();
      if (f === 'link') window.open(r.link, '_blank', 'noopener');
      if (f === 'apagar') { state.refs = state.refs.filter(x => x.id !== r.id); save(); repinta(); fechar(); toast('Referência apagada (⌘Z desfaz)'); }
      if (f === 'trocar') {
        const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
        i.onchange = async () => { if (i.files[0]) { r.img = await reduz(i.files[0]); salvar(r); fechar(); abrir(r); } };
        i.click();
      }
    });
    m.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const d = new FormData(e.target);
      r.nota = String(d.get('nota') || '').trim(); r.link = String(d.get('link') || '').trim();
      r.tags = String(d.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean);
      salvar(r); fechar();
    });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  }
  function novaPorLink() { const r = nova(); state.refs.unshift(r); save(); repinta(); abrir(r); }
  document.addEventListener('click', e => {
    if (!naAba()) return;
    const a = e.target.closest('[data-ref-act]');
    if (a && a.dataset.refAct === 'add') {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
      i.onchange = () => { if (i.files.length) adicionarArquivos([...i.files]); };
      showMenu(a, [
        { label: 'Enviar imagens do computador', icon: icon('upload', 14), action: () => i.click() },
        { label: 'Só com link e nota', icon: icon('globe', 14), action: novaPorLink },
      ]);
      return;
    }
    const t = e.target.closest('[data-ref-tag]'); if (t) { ui.refs.tag = t.dataset.refTag; renderMain(); return; }
    if (e.target.closest('.ref-link')) return;
    const c = e.target.closest('.ref-card'); if (c) { const r = state.refs.find(x => x.id === c.dataset.ref); if (r) abrir(r); }
  });
  // caixa de anotações da aba: grava a cada digitação, sem redesenhar (o foco fica no campo)
  document.addEventListener('input', e => {
    if (!naAba() || e.target.id !== 'ref-anot') return;
    state.refsAnot = e.target.value; e.target.style.height = 'auto'; e.target.style.height = Math.min(480, e.target.scrollHeight + 2) + 'px'; save();
  });
  document.addEventListener('input', e => {
    if (!naAba() || e.target.id !== 'ref-q') return;
    ui.refs.q = e.target.value; const pos = e.target.selectionStart; renderMain();
    const n = document.getElementById('ref-q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  });
  document.addEventListener('paste', e => {
    if (!naAba() || document.querySelector('.ref-modal')) return;
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    const fs = [...(e.clipboardData?.files || [])].filter(x => /^image\//.test(x.type));
    if (fs.length) { e.preventDefault(); adicionarArquivos(fs); return; }
    const txt = (e.clipboardData?.getData('text') || '').trim();
    if (/^https?:\/\//.test(txt)) { e.preventDefault(); state.refs.unshift(nova({ link: txt })); save(); repinta(); toast('Link adicionado como referência'); }
  });
  document.addEventListener('dragover', e => {
    if (!naAba() || !e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault(); document.querySelector('.view-refs')?.classList.add('soltar');
  });
  document.addEventListener('dragleave', e => { if (naAba() && !e.relatedTarget) document.querySelector('.view-refs')?.classList.remove('soltar'); });
  document.addEventListener('drop', e => {
    if (!naAba() || !e.dataTransfer?.files?.length) return;
    e.preventDefault(); document.querySelector('.view-refs')?.classList.remove('soltar'); adicionarArquivos([...e.dataTransfer.files]);
  });
})();
