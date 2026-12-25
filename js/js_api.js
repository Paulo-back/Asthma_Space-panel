/* ============================================================
   js_api.js — Asthma Space · Camada de comunicação com o backend
   ============================================================
   Troque API_BASE pela URL do Render quando for para produção.
   ============================================================ */

export const API_BASE = 'https://asmatchspace.onrender.com';

// ── Helpers de token ──────────────────────────────────────────
export function getToken()  { return sessionStorage.getItem('as_token'); }
export function getRole()   { return sessionStorage.getItem('as_role');  }

export function saveSession(token, role) {
  sessionStorage.setItem('as_token', token);
  sessionStorage.setItem('as_role',  role);
}

export function clearSession() {
  sessionStorage.removeItem('as_token');
  sessionStorage.removeItem('as_role');
  localStorage.removeItem('as_remember_email');
}

// ── Fetch autenticado ─────────────────────────────────────────
function mensagemPadrao(status) {
  if (status >= 500)  return 'Erro no servidor. Tente novamente mais tarde.';
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Sua conta não tem permissão para isso.';
  if (status === 404) return 'Registro não encontrado.';
  return 'O servidor recusou a operação. Confira os dados e tente novamente.';
}

/** O token venceu ou deixou de valer. O e-mail lembrado continua salvo. */
function voltarAoLogin() {
  sessionStorage.removeItem('as_token');
  sessionStorage.removeItem('as_role');
  window.location.href = 'index.html?sessao=expirada';
}

async function authFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  }).catch(() => {
    throw new Error('Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.');
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err  = new Error((res.status < 500 && body.mensagem) || mensagemPadrao(res.status));
    err.status = res.status;
    // No login e na recuperação de senha, 401 é dado errado, e não sessão vencida
    if (res.status === 401 && path.startsWith('/clientes')) voltarAoLogin();
    throw err;
  }

  // 204 No Content → não tem body
  if (res.status === 204) return null;
  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────
export async function login(email, senha) {
  return authFetch('/login', {
    method: 'POST',
    // backend espera { login, senha } — campo login é o e-mail
    body: JSON.stringify({ login: email, senha }),
  });
}

export async function solicitarCodigoRecuperacao(email) {
  return authFetch('/auth/recuperar-senha/solicitar', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function redefinirSenhaComCodigo(email, codigo, novaSenha) {
  return authFetch('/auth/recuperar-senha/redefinir', {
    method: 'POST',
    body: JSON.stringify({ email, codigo, novaSenha }),
  });
  
}

// ── Clientes (Admin) ──────────────────────────────────────────
const POR_PAGINA = 100;

/** Busca todas as páginas: a busca e os totais do painel são calculados sobre a lista inteira. */
export async function listarClientes() {
  const todos = new Map();
  for (let pagina = 0; ; pagina++) {
    // O id desempata nomes iguais, para ninguém se repetir ou sumir entre as páginas
    const { content } = await authFetch(
      `/clientes/listagem?page=${pagina}&size=${POR_PAGINA}&sort=nome&sort=id`);
    content.forEach(u => todos.set(u.id, u));
    if (content.length < POR_PAGINA) return [...todos.values()];
  }
}

export async function atualizarCliente(id, payload) {
  return authFetch(`/clientes/atualizar/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function excluirCliente(id) {
  return authFetch(`/clientes/excluir/${id}`, {
    method: 'DELETE',
  });
}