function viewRefs() {
  const R = ui.refs ||= { q: '', tag: 'all' };
  const refs = state.refs || [];
  const tags = [...new Set(refs.flatMap(r => r.tags || []))].sort((a, b) => a.localeCompare(b));
  const q = norm(R.q.trim());
  const lista = refs.filter(r => (R.tag === 'all' || (r.tags || []).includes(R.tag)) && (!q || norm(`${r.nota || ''} ${r.link || ''} ${(r.tags || []).join(' ')}`).includes(q)))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const card = r => `<div class="ref-card" data-ref="${r.id}">
      ${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.nota || 'Referência')}" loading="lazy">` : `<div class="ref-semimg">${icon('globe', 22)}<span>${esc((r.link || '').replace(/^https?:\/\//, '').slice(0, 40))}</span></div>`}
      <div class="ref-info">${r.nota ? `<div class="ref-nota">${esc(r.nota)}</div>` : ''}${(r.tags || []).length ? `<div class="ref-tags">${r.tags.map(t => `<span class="pill tagp sm">${esc(t)}</span>`).join('')}</div>` : ''}${r.link ? `<a class="ref-link" href="${esc(r.link)}" target="_blank" rel="noopener">${icon('globe', 12)} abrir o link</a>` : ''}</div></div>`;
  return `<div class="view-head"><div><h1>Referências</h1><p class="muted">Referências visuais da equipe. Cole uma imagem (⌘V), arraste para cá ou use o botão.</p></div>
      <button class="btn primary" data-ref-act="add">${icon('plus')} Adicionar referência</button></div>
    <div class="ref-bar"><div class="search">${icon('search', 15)}<input id="ref-q" placeholder="Buscar nota, link ou tag…" value="${esc(R.q)}"></div>
      <div class="chips"><button class="chip ${R.tag === 'all' ? 'on' : ''}" data-ref-tag="all">Todas</button>${tags.map(t => `<button class="chip ${R.tag === t ? 'on' : ''}" data-ref-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
    <div class="ref-anot"><div class="ref-anot-t">${icon('edit', 14)} Anotações</div><textarea id="ref-anot" placeholder="Ideias, direção visual, o que a equipe quer buscar nas referências…">${esc(state.refsAnot || '')}</textarea></div>
    ${lista.length ? `<div class="ref-grid">${lista.map(card).join('')}</div>` : `<div class="ref-vazio">${icon('image', 30)}<p>${refs.length ? 'Nenhuma referência com esse filtro.' : 'Nenhuma referência ainda. Cole uma imagem com ⌘V, arraste uma imagem para cá ou clique em Adicionar referência.'}</p></div>`}`;
}
