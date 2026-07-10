// ============================================================
// js_acesso_restrito.js — Asthma Space · Tela de Acesso Restrito
// ============================================================

// ── Redireciona admin direto pro painel ──
const role  = sessionStorage.getItem('as_role');
const token = sessionStorage.getItem('as_token');

if (role === 'ADMIN') {
  window.location.href = 'admin.html';
}

// ── Exibe o e-mail extraído do JWT ──
try {
  const payload = JSON.parse(atob(token.split('.')[1]));
  const email   = payload.sub || payload.email || payload.login || '';
  if (email) {
    document.getElementById('userEmail').textContent = `(${email})`;
  }
} catch {
  // ignora se não conseguir decodificar
}