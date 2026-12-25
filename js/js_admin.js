/* ============================================================
   js_admin.js — Asthma Space · Gerenciar Perfis
   ============================================================ */

import { getToken, getRole, clearSession, listarClientes, atualizarCliente, excluirCliente } from './js_api.js';

// ── Auth guard ────────────────────────────────────────────────
if (!getToken() || getRole() !== 'ADMIN') {
  window.location.href = 'index.html';
}

// ── DOM refs ──────────────────────────────────────────────────
const searchInput    = document.getElementById('searchInput');
const userList       = document.getElementById('userList');
const sidebarEmpty   = document.getElementById('sidebarEmpty');
const editPanel      = document.getElementById('editPanel');
const btnLogout      = document.getElementById('btnLogout');

// stats
const statTotal    = document.getElementById('statTotal');
const statAtivos   = document.getElementById('statAtivos');
const statAdmins   = document.getElementById('statAdmins');
const statInativos = document.getElementById('statInativos');

// aba perfil
const editAvatar    = document.getElementById('editAvatar');
const editHeadName  = document.getElementById('editHeadName');
const editHeadMeta  = document.getElementById('editHeadMeta');
const editNome      = document.getElementById('editNome');
const editEmail     = document.getElementById('editEmail');
const editTelefone  = document.getElementById('editTelefone');
const editCpf       = document.getElementById('editCpf');
const editDataNasc  = document.getElementById('editDataNasc');
const editSexo      = document.getElementById('editSexo');
const btnSalvar     = document.getElementById('btnSalvar');
const btnVerSaude   = document.getElementById('btnVerSaude');

// aba conta
const editRole      = document.getElementById('editRole');
const toggleAtivo   = document.getElementById('toggleAtivo');
const btnSalvarConta= document.getElementById('btnSalvarConta');
const btnDesativar  = document.getElementById('btnDesativar');
const btnExcluir    = document.getElementById('btnExcluir');

// modal saúde
const modalSaude    = document.getElementById('modalSaude');
const mProblema     = document.getElementById('mProblema');
const mMedicamentos = document.getElementById('mMedicamentos');
const mAlergias     = document.getElementById('mAlergias');
const mContato      = document.getElementById('mContato');
const mCep          = document.getElementById('mCep');
const mLogradouro   = document.getElementById('mLogradouro');
const mNumero       = document.getElementById('mNumero');
const mComplemento  = document.getElementById('mComplemento');
const mBairro       = document.getElementById('mBairro');
const mCidade       = document.getElementById('mCidade');
const mEstado       = document.getElementById('mEstado');
const btnSalvarSaude= document.getElementById('btnSalvarSaude');

// modal confirmação
const modalConfirm  = document.getElementById('modalConfirm');
const modalTitle    = document.getElementById('modalTitle');
const modalDesc     = document.getElementById('modalDesc');
const modalCancel   = document.getElementById('modalCancel');
const modalOk       = document.getElementById('modalOk');

// toast
const toastEl   = document.getElementById('toast');
const toastIcon = document.getElementById('toastIcon');
const toastMsg  = document.getElementById('toastMsg');

// ── Estado ────────────────────────────────────────────────────
let allUsers     = [];
let listaCarregada = false;
let selectedUser = null;
let activeFilter = 'TODOS';
let pendingFn    = null;

// ── Utilitários ───────────────────────────────────────────────
const AVATAR_COLORS = ['#4FC3F7','#56CFB2','#FFB347','#FF8A80','#CE93D8','#80CBC4'];

const avatarColor = name => AVATAR_COLORS[(name || '?').charCodeAt(0) % AVATAR_COLORS.length];
const initials    = name => (name || '?').split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase();
const badgeClass  = role => ({ ADMIN:'badge-admin', USER:'badge-user' }[role] || 'badge-user');

function showToast(msg, type = 'ok') {
  toastEl.className = `toast t-${type} show`;
  toastIcon.textContent = type === 'err' ? '✕' : '✓';
  toastMsg.textContent  = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 3600);
}

// ── Stats ─────────────────────────────────────────────────────
function updateStats() {
  statTotal.textContent    = allUsers.length;
  statAtivos.textContent   = allUsers.filter(u =>  u.ativo).length;
  statAdmins.textContent   = allUsers.filter(u =>  u.role === 'ADMIN').length;
  statInativos.textContent = allUsers.filter(u => !u.ativo).length;
}

// ── Filtro + busca ────────────────────────────────────────────
function applyFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.chip').forEach(c =>
    c.classList.toggle('active', c.dataset.filter === filter)
  );
  renderList();
}

function getFiltered() {
  const q = searchInput.value.toLowerCase();
  return allUsers.filter(u => {
    const matchFilter =
      activeFilter === 'TODOS'   ? true :
      activeFilter === 'INATIVO' ? !u.ativo :
      u.role === activeFilter;
    const matchSearch = !q ||
      (u.nome  || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });
}

// ── Render lista ──────────────────────────────────────────────
function renderList() {
  if (!listaCarregada) return; // mantém o aviso de carregando ou de erro
  const list = getFiltered();

  if (!list.length) {
    userList.innerHTML = `
      <div class="list-empty">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <p>Nenhum usuário encontrado.</p>
      </div>`;
    return;
  }

  userList.innerHTML = '';
  list.forEach((u, i) => {
    const row = document.createElement('div');
    row.className = `user-row${selectedUser?.id === u.id ? ' selected' : ''}`;
    row.style.animationDelay = `${i * 0.04}s`;
    row.innerHTML = `
      <div class="avatar" style="background:${avatarColor(u.nome)}"></div>
      <div>
        <div class="user-name"></div>
        <div class="user-email"></div>
      </div>
      <span class="badge ${badgeClass(u.role)}"></span>
      <div class="dot ${u.ativo ? 'dot-on' : 'dot-off'}" title="${u.ativo ? 'Ativo' : 'Inativo'}"></div>
      <div class="chevron"><svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg></div>
    `;
    // Dados digitados por usuários entram como texto, nunca como HTML
    row.querySelector('.avatar').textContent     = initials(u.nome);
    row.querySelector('.user-name').textContent  = u.nome;
    row.querySelector('.user-email').textContent = u.email;
    row.querySelector('.badge').textContent      = u.role;
    row.addEventListener('click', () => selectUser(u));
    userList.appendChild(row);
  });
}

// ── Formatar telefone para exibição ──────────────────────────
function formatarTelefone(v) {
  v = v.replace(/\D/g, '').slice(0, 11);
  if (v.length > 10)     return v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
  if (v.length > 6)      return v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  if (v.length > 2)      return v.replace(/(\d{2})(\d{0,5})/, '($1) $2');
  return v;
}

// ── Selecionar usuário ────────────────────────────────────────
function selectUser(u) {
  selectedUser = u;
  renderList();

  sidebarEmpty.style.display = 'none';
  editPanel.style.display    = 'block';

  mostrarCabecalho();
  preencherPerfil();
  preencherConta();

  // Volta sempre para aba Perfil ao trocar de usuário
  switchTab('perfil');
}

function mostrarCabecalho() {
  const u = selectedUser;
  editAvatar.textContent      = initials(u.nome);
  editAvatar.style.background = avatarColor(u.nome);
  editHeadName.textContent    = u.nome;
  editHeadMeta.textContent    = `ID #${u.id} · ${u.role}`;
}

/** Guarda o valor mostrado, para depois enviar só o que a pessoa mudou. */
function preencher(campo, valor) {
  campo.value = valor || '';
  campo.dataset.original = campo.value;
}

const mudou = campo => campo.value !== campo.dataset.original;

function preencherPerfil() {
  const u = selectedUser;
  preencher(editNome,     u.nome);
  preencher(editEmail,    u.email);
  preencher(editTelefone, formatarTelefone(u.telefone || ''));
  preencher(editCpf,      u.cpf);
  preencher(editDataNasc, u.dataNascimento);
  preencher(editSexo,     u.sexo);
}

function preencherConta() {
  preencher(editRole, selectedUser.role || 'USER');
  toggleAtivo.className = `toggle-switch${selectedUser.ativo ? ' on' : ''}`;
  refreshDesativarBtn(selectedUser.ativo);
}

function refreshDesativarBtn(ativo) {
  btnDesativar.textContent = ativo ? 'Desativar conta' : 'Reativar conta';
  btnDesativar.className   = `btn ${ativo ? 'btn-danger' : 'btn-success-outline'} btn-full`;
}

// ── Abas ──────────────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === name)
  );
  document.querySelectorAll('.tab-panel').forEach(p =>
    p.classList.toggle('active', p.id === `tab-${name}`)
  );
}

document.querySelectorAll('.tab-btn').forEach(b =>
  b.addEventListener('click', () => switchTab(b.dataset.tab))
);

// ── Telefone mask ────────────────────────────────────────────
editTelefone.addEventListener('input', function () {
  let v = this.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 10)     v = v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
  else if (v.length > 6) v = v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  else if (v.length > 2) v = v.replace(/(\d{2})(\d{0,5})/, '($1) $2');
  else if (v.length > 0) v = v.replace(/(\d{0,2})/, '($1');
  this.value = v;
});

// ── CPF mask ──────────────────────────────────────────────────
editCpf.addEventListener('input', function () {
  let v = this.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 9)      v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{0,2})/, '$1.$2.$3-$4');
  else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{0,3})/, '$1.$2.$3');
  else if (v.length > 3) v = v.replace(/(\d{3})(\d{0,3})/, '$1.$2');
  this.value = v;
});

// ── Toggle ativo ──────────────────────────────────────────────
toggleAtivo.addEventListener('click', () => toggleAtivo.classList.toggle('on'));

// ── Salvar aba Perfil ─────────────────────────────────────────
// Cada aba envia só o que mudou nela: o backend mantém os campos que não vierem.
btnSalvar.addEventListener('click', () => {
  if (!selectedUser) return;

  const obrigatorios = [
    [editNome, 'O nome'], [editEmail, 'O e-mail'], [editCpf, 'O CPF'],
    [editDataNasc, 'A data de nascimento'], [editSexo, 'O sexo'],
  ];
  const apagado = obrigatorios.find(([campo]) => mudou(campo) && !campo.value.trim());
  if (apagado) { showToast(`${apagado[1]} pode ser alterado, mas não apagado.`, 'err'); return; }

  const payload = {};
  if (mudou(editNome))     payload.nome           = editNome.value.trim();
  if (mudou(editEmail))    payload.email          = editEmail.value.trim();
  if (mudou(editTelefone)) payload.telefone       = editTelefone.value.replace(/\D/g, '');
  if (mudou(editCpf))      payload.cpf            = editCpf.value.trim();
  if (mudou(editDataNasc)) payload.dataNascimento = editDataNasc.value;
  if (mudou(editSexo))     payload.sexo           = editSexo.value;

  salvarComBotao(btnSalvar, payload, preencherPerfil);
});

// ── Salvar aba Conta ──────────────────────────────────────────
btnSalvarConta.addEventListener('click', () => {
  if (!selectedUser) return;

  const payload = {};
  const ativo   = toggleAtivo.classList.contains('on');
  if (mudou(editRole))              payload.role  = editRole.value;
  if (ativo !== Boolean(selectedUser.ativo)) payload.ativo = ativo;

  salvarComBotao(btnSalvarConta, payload, preencherConta);
});

// ── Salvar saúde & endereço ───────────────────────────────────
btnSalvarSaude.addEventListener('click', () => {
  if (!selectedUser) return;

  const payload = {};
  if (mudou(mProblema))     payload.problema_respiratorio = mProblema.value.trim();
  if (mudou(mMedicamentos)) payload.medicamentos          = mMedicamentos.value.trim();
  if (mudou(mAlergias))     payload.alergias              = mAlergias.value.trim();
  if (mudou(mContato))      payload.contatoEmergencia     = mContato.value.trim();

  // O endereço vai inteiro, e só se mudou: o backend recusa endereço incompleto
  if ([mCep, mLogradouro, mNumero, mComplemento, mBairro, mCidade, mEstado].some(mudou)) {
    const endereco = {
      cep:         mCep.value.replace(/\D/g, ''),
      logradouro:  mLogradouro.value.trim(),
      numero:      mNumero.value.trim(),
      complemento: mComplemento.value.trim(),
      bairro:      mBairro.value.trim(),
      cidade:      mCidade.value.trim(),
      uf:          mEstado.value.trim().toUpperCase(),
    };
    if (endereco.cep.length !== 8 || !endereco.logradouro || !endereco.bairro
        || !endereco.cidade || endereco.uf.length !== 2) {
      showToast('Para alterar o endereço, preencha CEP, logradouro, bairro, cidade e UF.', 'err');
      return;
    }
    payload.endereco = endereco;
  }

  salvarComBotao(btnSalvarSaude, payload, () => modalSaude.classList.remove('open'));
});

// ── Envio ao backend ──────────────────────────────────────────
async function salvarComBotao(btn, payload, aoSalvar) {
  if (!Object.keys(payload).length) { showToast('Nenhuma alteração para salvar.', 'ok'); return; }

  btn.classList.add('loading');
  btn.disabled = true;
  await salvar(selectedUser.id, payload, 'Salvo com sucesso!', aoSalvar);
  btn.classList.remove('loading');
  btn.disabled = false;
}

/** A tela só muda com a resposta do servidor. Se ele recusar, fica como estava. */
async function salvar(id, payload, mensagem, aoSalvar) {
  try {
    const salvo = await atualizarCliente(id, payload);
    allUsers = allUsers.map(u => u.id === id ? salvo : u);
    // Outro usuário pode ter sido selecionado enquanto o servidor respondia
    if (selectedUser?.id === id) {
      selectedUser = salvo;
      mostrarCabecalho();
      aoSalvar();
    }
    updateStats();
    renderList();
    showToast(mensagem, 'ok');
  } catch (e) {
    showToast(e.message, 'err');
  }
}

// ── Modal Saúde ───────────────────────────────────────────────
btnVerSaude.addEventListener('click', () => {
  if (!selectedUser) return;
  const u   = selectedUser;
  const end = u.endereco || {};
  preencher(mProblema,     u.problema_respiratorio);
  preencher(mMedicamentos, u.medicamentos);
  preencher(mAlergias,     u.alergias);
  preencher(mContato,      u.contatoEmergencia);
  preencher(mCep,          end.cep);
  preencher(mLogradouro,   end.logradouro);
  preencher(mNumero,       end.numero);
  preencher(mComplemento,  end.complemento);
  preencher(mBairro,       end.bairro);
  preencher(mCidade,       end.cidade);
  preencher(mEstado,       end.uf);
  modalSaude.classList.add('open');
});

document.getElementById('closeSaude').addEventListener('click',  () => modalSaude.classList.remove('open'));
document.getElementById('cancelSaude').addEventListener('click', () => modalSaude.classList.remove('open'));
modalSaude.addEventListener('click', e => { if (e.target === modalSaude) modalSaude.classList.remove('open'); });

// ── CEP mask + ViaCEP ─────────────────────────────────────────
mCep.addEventListener('input', function () {
  let v = this.value.replace(/\D/g, '').slice(0, 8);
  if (v.length > 5) v = v.replace(/(\d{5})(\d{0,3})/, '$1-$2');
  this.value = v;
});

mCep.addEventListener('blur', async function () {
  const cep = this.value.replace(/\D/g, '');
  // Só ao trocar o CEP: passar pelo campo não pode sobrescrever o endereço salvo
  if (cep.length !== 8 || !mudou(mCep)) return;
  try {
    const d = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then(r => r.json());
    if (d.erro) return;
    mLogradouro.value = d.logradouro || '';
    mBairro.value     = d.bairro     || '';
    mCidade.value     = d.localidade || '';
    mEstado.value     = d.uf         || '';
  } catch {}
});

// ── Desativar / Reativar ──────────────────────────────────────
btnDesativar.addEventListener('click', () => {
  if (!selectedUser) return;
  const isAtivo = selectedUser.ativo;

  modalTitle.textContent = isAtivo ? 'Desativar conta?' : 'Reativar conta?';
  modalDesc.textContent  = isAtivo
    ? `O usuário ${selectedUser.nome} perderá o acesso ao sistema. Pode ser reativado a qualquer momento.`
    : `O usuário ${selectedUser.nome} voltará a ter acesso ao sistema normalmente.`;
  modalOk.textContent = isAtivo ? 'Desativar' : 'Reativar';
  modalOk.className   = `btn ${isAtivo ? 'btn-danger' : 'btn-success-outline'}`;

  const { id } = selectedUser;
  pendingFn = async () => {
    modalOk.disabled = true;
    await salvar(id, { ativo: !isAtivo }, isAtivo ? 'Conta desativada.' : 'Conta reativada.', preencherConta);
    modalOk.disabled = false;
    modalConfirm.classList.remove('open');
  };
  modalConfirm.classList.add('open');
});

// ── Excluir permanentemente ───────────────────────────────────
btnExcluir.addEventListener('click', () => {
  if (!selectedUser) return;

  modalTitle.textContent = 'Excluir conta permanentemente?';
  modalDesc.textContent  = `TODOS os dados de ${selectedUser.nome} serão apagados: conta, lembretes, tarefas e diário de sintomas. Esta ação NÃO pode ser desfeita.`;
  modalOk.textContent = 'Excluir permanentemente';
  modalOk.className   = 'btn btn-danger';

  const { id } = selectedUser;
  pendingFn = async () => {
    modalOk.disabled = true;
    try {
      await excluirCliente(id);
      allUsers = allUsers.filter(u => u.id !== id);
      selectedUser = null;
      editPanel.style.display    = 'none';
      sidebarEmpty.style.display = '';
      updateStats();
      renderList();
      showToast('Conta excluída permanentemente.', 'ok');
    } catch (e) {
      showToast('Erro ao excluir: ' + e.message, 'err');
    } finally {
      modalOk.disabled = false;
      modalConfirm.classList.remove('open');
    }
  };
  modalConfirm.classList.add('open');
});

modalCancel.addEventListener('click', () => modalConfirm.classList.remove('open'));
modalOk.addEventListener('click',     () => { if (pendingFn) pendingFn(); });
modalConfirm.addEventListener('click', e => {
  if (e.target === modalConfirm) modalConfirm.classList.remove('open');
});

// ── Search + filtros + logout ─────────────────────────────────
// readonly até o primeiro foco: evita autofill automático do navegador
// ao chegar nesta página logo após o login (ele não preenche campos readonly).
searchInput.addEventListener('focus', () => searchInput.removeAttribute('readonly'), { once: true });
searchInput.addEventListener('mousedown', () => searchInput.removeAttribute('readonly'), { once: true });
searchInput.addEventListener('touchstart', () => searchInput.removeAttribute('readonly'), { once: true });

searchInput.addEventListener('input', () => renderList());
document.querySelectorAll('.chip').forEach(chip =>
  chip.addEventListener('click', () => applyFilter(chip.dataset.filter))
);
btnLogout.addEventListener('click', () => {
  clearSession();
  window.location.href = 'index.html';
});

// ── Init ──────────────────────────────────────────────────────
function mostrarErroDaLista(mensagem) {
  userList.innerHTML = `
    <div class="list-empty">
      <p></p>
      <button class="btn btn-ghost" type="button">Tentar de novo</button>
    </div>`;
  userList.querySelector('p').textContent = `Não foi possível carregar os usuários. ${mensagem}`;
  userList.querySelector('button').addEventListener('click', init);
}

async function init() {
  userList.innerHTML = '<div class="list-empty"><p>Carregando usuários…</p></div>';
  try {
    allUsers = await listarClientes();
    listaCarregada = true;
  } catch (e) {
    mostrarErroDaLista(e.message);
    return;
  }
  updateStats();
  applyFilter('TODOS');
}

init();