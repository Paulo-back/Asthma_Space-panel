/* ============================================================
   login.js — Asthma Space · Lógica da tela de login
   ============================================================ */

import { login, solicitarCodigoRecuperacao, redefinirSenhaComCodigo, saveSession } from './js_api.js';

// ── DOM refs ──────────────────────────────────────────────────
const emailInput  = document.getElementById('email');
const senhaInput  = document.getElementById('senha');
const lembrarChk  = document.getElementById('lembrar');
const btnLogin    = document.getElementById('btnLogin');
const btnToggle   = document.getElementById('toggleSenha');
const eyeIcon     = document.getElementById('eyeIcon');
const emailErr    = document.getElementById('emailErr');
const senhaErr    = document.getElementById('senhaErr');
const openForgot  = document.getElementById('openForgot');
const modalForgot = document.getElementById('modalForgot');
const closeForgot = document.getElementById('closeForgot');
const emailReset  = document.getElementById('emailReset');
const btnReset    = document.getElementById('btnReset');
const toast       = document.getElementById('toast');
const toastIcon   = document.getElementById('toastIcon');
const toastMsg    = document.getElementById('toastMsg');

const forgotStep1      = document.getElementById('forgotStep1');
const forgotStep2      = document.getElementById('forgotStep2');
const emailEnviado     = document.getElementById('emailEnviado');
const codigoReset      = document.getElementById('codigoReset');
const novaSenhaReset   = document.getElementById('novaSenhaReset');
const voltarStep1      = document.getElementById('voltarStep1');
const btnConfirmarReset = document.getElementById('btnConfirmarReset');
const btnToggleNovaSenha = document.getElementById('toggleNovaSenha');
const eyeIconNovaSenha   = document.getElementById('eyeIconNovaSenha');

// ── Preencher e-mail salvo ────────────────────────────────────
const savedEmail = localStorage.getItem('as_remember_email');
if (savedEmail) {
  emailInput.value   = savedEmail;
  lembrarChk.checked = true;
}

// ── Toast ─────────────────────────────────────────────────────
function showToast(msg, type = 'err') {
  toast.className = `toast t-${type} show`;
  toastIcon.textContent = type === 'ok' ? '✓' : '✕';
  toastMsg.textContent  = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 3600);
}

// ── Volta por sessão expirada ─────────────────────────────────
if (new URLSearchParams(window.location.search).get('sessao') === 'expirada') {
  showToast('Sua sessão expirou. Entre novamente.', 'err');
  history.replaceState(null, '', window.location.pathname);
}

// ── Toggle senha ──────────────────────────────────────────────
btnToggle.addEventListener('click', () => {
  const isHidden = senhaInput.type === 'password';
  senhaInput.type = isHidden ? 'text' : 'password';
  eyeIcon.innerHTML = isHidden
    ? `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
       <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
       <line x1="1" y1="1" x2="23" y2="23"/>`
    : `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
       <circle cx="12" cy="12" r="3"/>`;
});

btnToggleNovaSenha.addEventListener('click', () => {
  const isHidden = novaSenhaReset.type === 'password';
  novaSenhaReset.type = isHidden ? 'text' : 'password';
  eyeIconNovaSenha.innerHTML = isHidden
    ? `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
       <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
       <line x1="1" y1="1" x2="23" y2="23"/>`
    : `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
       <circle cx="12" cy="12" r="3"/>`;
});

// ── Validação ─────────────────────────────────────────────────
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate() {
  let ok = true;

  emailInput.classList.remove('err');
  senhaInput.classList.remove('err');
  emailErr.classList.remove('show');
  senhaErr.classList.remove('show');

  if (!RE_EMAIL.test(emailInput.value.trim())) {
    emailInput.classList.add('err');
    emailErr.classList.add('show');
    ok = false;
  }
  if (!senhaInput.value.trim()) {
    senhaInput.classList.add('err');
    senhaErr.classList.add('show');
    ok = false;
  }
  return ok;
}

// ── Mensagens de erro amigáveis ──────────────────────────────
function mensagemErroLogin(e) {
  switch (e.status) {
    case 400: return 'E-mail ou senha incorretos.';
    case 401: return 'E-mail ou senha incorretos.';
    case 404: return 'Usuário não encontrado.';
    case 403: return e.message; // o servidor explica o motivo, como conta desativada
    case 429: return 'Muitas tentativas. Aguarde um momento e tente novamente.';
  }
  if (e.status >= 500) return 'Erro no servidor. Tente novamente mais tarde.';
  return 'Não foi possível fazer login. Verifique sua conexão e tente novamente.';
}

// ── Login ─────────────────────────────────────────────────────
async function handleLogin() {
  if (!validate()) return;

  btnLogin.classList.add('loading');
  btnLogin.disabled = true;

  try {
    const data  = await login(emailInput.value.trim(), senhaInput.value);
    const token = data.token  || data.accessToken;
    const role  = data.role   || data.perfil;

    saveSession(token, role);

    if (lembrarChk.checked) {
      localStorage.setItem('as_remember_email', emailInput.value.trim());
    } else {
      localStorage.removeItem('as_remember_email');
    }

    if (role === 'ADMIN') {
      showToast('Login realizado! Redirecionando…', 'ok');
      setTimeout(() => { window.location.href = 'admin.html'; }, 950);
    } else {
      window.location.href = 'acesso-negado.html';
    }

  } catch (e) {
    showToast(mensagemErroLogin(e), 'err');
  } finally {
    btnLogin.classList.remove('loading');
    btnLogin.disabled = false;
  }
}

btnLogin.addEventListener('click', handleLogin);
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (modalForgot.classList.contains('open')) {
    // Enter dentro do modal aciona o botão da etapa visível
    if (forgotStep2.style.display !== 'none') btnConfirmarReset.click();
    else btnReset.click();
    return;
  }
  handleLogin();
});

// ── Modal "esqueci minha senha" — fluxo em 2 etapas ───────────
function resetForgotModal() {
  forgotStep1.style.display = '';
  forgotStep2.style.display = 'none';
  codigoReset.value = '';
  novaSenhaReset.value = '';
}

openForgot.addEventListener('click', e => {
  e.preventDefault();
  if (emailInput.value) emailReset.value = emailInput.value;
  resetForgotModal();
  modalForgot.classList.add('open');
});

closeForgot.addEventListener('click', () => modalForgot.classList.remove('open'));
modalForgot.addEventListener('click', e => {
  if (e.target === modalForgot) modalForgot.classList.remove('open');
});

voltarStep1.addEventListener('click', resetForgotModal);

// Etapa 1: solicitar código
btnReset.addEventListener('click', async () => {
  const email = emailReset.value.trim();
  if (!RE_EMAIL.test(email)) {
    showToast('Informe um e-mail válido.', 'err');
    return;
  }

  btnReset.classList.add('loading');
  btnReset.disabled = true;

  try {
    await solicitarCodigoRecuperacao(email);
    emailEnviado.textContent = email;
    forgotStep1.style.display = 'none';
    forgotStep2.style.display = '';
    showToast('Se o e-mail estiver cadastrado, um código foi enviado.', 'ok');
    codigoReset.focus();
  } catch (e) {
    showToast(e.message || 'Erro ao enviar. Tente novamente.', 'err');
  } finally {
    btnReset.classList.remove('loading');
    btnReset.disabled = false;
  }
});

// Etapa 2: código + nova senha
btnConfirmarReset.addEventListener('click', async () => {
  const email  = emailReset.value.trim();
  const codigo = codigoReset.value.trim();
  const senha  = novaSenhaReset.value;

  if (!/^\d{6}$/.test(codigo)) {
    showToast('O código deve ter 6 dígitos.', 'err');
    return;
  }
  if (senha.length < 8) {
    showToast('A nova senha deve ter pelo menos 8 caracteres.', 'err');
    return;
  }

  btnConfirmarReset.classList.add('loading');
  btnConfirmarReset.disabled = true;

  try {
    await redefinirSenhaComCodigo(email, codigo, senha);
    modalForgot.classList.remove('open');
    showToast('Senha redefinida! Faça login com a nova senha.', 'ok');
    senhaInput.value = '';
    emailInput.value = email;
  } catch (e) {
    showToast(e.message || 'Código inválido ou expirado.', 'err');
  } finally {
    btnConfirmarReset.classList.remove('loading');
    btnConfirmarReset.disabled = false;
  }
});
