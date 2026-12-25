<div align="center">

# 🖥️ Asthma Space — Painel Web

**Painel administrativo web do ecossistema Asthma Space**

[![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](#)
[![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=black)](#)
[![Sem build](https://img.shields.io/badge/Build-nenhum%20%F0%9F%8E%89-4FC3F7)]
(#)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://asthma-space-panel.vercel.app/)

</div>

---

## 📌 Sobre

Front-end web do **Asthma Space**: tela de login, painel administrativo de gerenciamento de perfis e tela de acesso restrito para contas sem permissão. É a porta de entrada web do sistema — o uso diário dos pacientes acontece no [app Android](https://github.com/Paulo-back/AsmatchSpace-App).

### Ecossistema

| Repositório | Descrição |
|---|---|
| 📱 [App Android](https://github.com/Paulo-back/AsmatchSpace-App) | Aplicativo mobile para pacientes |
| ⚙️ [Backend API](https://github.com/Paulo-back/AsmatchSpace) | API REST (Spring Boot + JWT) |
| 🖥️ **Painel Admin** *(este repo)* | Gerenciamento de usuários e perfis |
| 🌐 [Landing Page](https://github.com/Paulo-back/AsthmaSpace_webPage) | Página de apresentação — [ver online](https://asthma-space-panel.vercel.app/) |

---

## 🗂️ Estrutura de arquivos

```
index.html               → Login
admin.html               → Painel admin (gerenciar perfis)
acesso-negado.html       → Tela exibida para contas sem permissão de admin

css/
  style_global.css       → Reset, tokens (cores/fontes), estilos de input compartilhados
  style_login.css        → Estilos específicos do login
  style_admin.css        → Estilos específicos do painel admin
  style_acesso-negado.css → Estilos específicos da tela de acesso restrito

js/
  js_api.js              → Camada única de comunicação com o backend (fetch + sessão)
  js_login.js            → Lógica da tela de login
  js_admin.js            → Lógica do painel admin
  Js_acesso_restrito.js  → Lógica da tela de acesso restrito

assets/
  brand_icon.png         → Logo
```

**Sem build/bundler** — HTML/CSS/JS puro, com `<script type="module">` importando os arquivos de `js/` via ES modules diretamente no navegador. Para rodar localmente, basta servir a pasta (ex.: extensão Live Server) ou abrir os HTML no navegador.

---

## 🔐 Fluxo de autenticação

1. **`index.html`** coleta e-mail/senha e chama `login()` (`js_api.js`), que faz `POST /login` com `{ login, senha }`.
2. O backend responde com `token` (JWT) e `role`, salvos em `sessionStorage` via `saveSession()` — a sessão dura apenas a aba do navegador, não persiste entre reinícios.
3. Com "Lembrar de mim" marcado, o e-mail (apenas o e-mail, nunca a senha) é salvo em `localStorage` (`as_remember_email`) e pré-preenchido na próxima visita.
4. Redirecionamento pós-login por `role`:
   - **`ADMIN`** → toast de sucesso e redireciona para `admin.html`
   - **qualquer outro role** → vai direto para `acesso-negado.html`, sem toast de sucesso (a conta não tem acesso ao painel; "login realizado" seria uma mensagem confusa)
5. **`Js_acesso_restrito.js`** redireciona automaticamente para `admin.html` se a sessão ativa já for de um admin (evita ficar preso na tela de bloqueio ao voltar).
6. **`js_admin.js`** faz o guard inverso: sem token ou com `role` diferente de `ADMIN`, redireciona para `index.html`.

Não existe refresh token — sessão expirada significa logar novamente (ver "Sessão expirada", abaixo).

### Mensagens de erro do login

`authFetch()` (`js_api.js`) anexa o status HTTP ao `Error` lançado (`err.status`), e `mensagemErroLogin()` (`js_login.js`) traduz para texto compreensível — o usuário nunca vê códigos HTTP crus:

| Status | Mensagem exibida |
|---|---|
| 400 / 401 | E-mail ou senha incorretos. |
| 404 | Usuário não encontrado. |
| 403 | O motivo enviado pelo servidor, como "Conta desativada". |
| 429 | Muitas tentativas. Aguarde um momento e tente novamente. |
| 5xx | Erro no servidor. Tente novamente mais tarde. |
| outro/rede | Não foi possível fazer login. Verifique sua conexão e tente novamente. |

> **Nota de implementação:** o backend já respondeu **400** para credenciais inválidas e hoje responde **401**. Os dois cases foram mantidos no switch.

### Sessão expirada

Se uma chamada a `/clientes/**` responde **401**, `authFetch()` apaga o token e volta para `index.html?sessao=expirada`, que mostra "Sua sessão expirou. Entre novamente.".

---

## 🧑‍💼 Painel admin (`admin.html`)

Lista e gerencia os usuários cadastrados:

- **Stats**: total, ativos, admins, inativos — calculados no front (`updateStats()`) sobre a lista inteira: `listarClientes()` busca todas as páginas
- **Busca** (`#searchInput`): filtra por nome ou e-mail, com proteções específicas contra autofill indevido do navegador (ver seção abaixo)
- **Filtros (chips)**: Todos / Admin / Usuário / Inativo — o sistema distingue apenas os roles `ADMIN` e `USER`
- **Edição de usuário**: painel lateral com duas abas —
  - **Perfil**: dados pessoais (nome, e-mail, telefone, CPF, nascimento, sexo)
  - **Conta & Acesso**: role (`USER`/`ADMIN`), ativar/desativar e excluir conta. O admin não define senhas: a pessoa troca a dela em "Esqueci minha senha"
- **Modal Saúde & Endereço**: problema respiratório, medicamentos, alergias, contato de emergência e endereço com autopreenchimento via **ViaCEP**
- **Salvar**: cada aba envia só os campos que mudaram (`mudou()`); o backend mantém os que não vierem. Um texto vazio apaga o campo, e o endereço vai sempre completo
- **Erros**: a tela só muda com a resposta do servidor. Se ele recusar, a mensagem aparece em vermelho e nada é alterado
- **Dados digitados por usuários** entram na página com `textContent`, nunca com `innerHTML`: o cadastro é aberto, e um nome pode conter código
- **Falha ao carregar**: a lista mostra o motivo e um botão "Tentar de novo". Não há usuários de exemplo: os IDs deles coincidiam com os de contas reais

### 🛡️ Autofill do navegador no campo de busca

Problema recorrente: ao logar via Google e ser redirecionado para `admin.html`, o Chrome/Edge preenchia sozinho o campo de busca com o e-mail da conta — o navegador casava o campo pelo texto do placeholder ("e-mail") e ignorava `autocomplete="off"`. Camadas de mitigação aplicadas, da mais fraca à mais forte:

1. `autocomplete="off"` + `name="q"` (nome genérico de busca)
2. `type="search"` em vez de `type="text"` (exclui o campo do autofill heurístico de endereço/contato do Chromium)
3. Placeholder sem a palavra "e-mail" (`"Buscar usuário…"`) — o texto visível é escaneado pelo heurístico do navegador em busca de palavras-chave
4. **`readonly` até o primeiro `focus`/`mousedown`/`touchstart`** (`js_admin.js`) — a defesa definitiva: o navegador não autopreenche campo `readonly`, e o JS libera a edição no primeiro toque do usuário

Se o problema reaparecer em outro campo do painel, aplicar a mesma receita.

---

## 🚫 Acesso restrito (`acesso-negado.html`)

Exibida quando um usuário autenticado não é admin. Mostra o e-mail (extraído do payload do JWT) e direciona para o app mobile, com um botão único de download direto do APK apontando para a release mais recente no GitHub:

```
https://github.com/Paulo-back/AsmatchSpace-App/releases/latest/download/asthma-space.apk
```

---

## 📐 Convenções e decisões

- **Sem build step.** Editar os `.html`/`.css`/`.js` diretamente; `type="module"` cuida dos imports ES6 no navegador
- **`js_api.js` é o único ponto de chamada HTTP.** Nova tela que precise falar com o backend adiciona uma função ali — nunca `fetch` solto na tela
- **`API_BASE`** aponta para o backend no Render (`https://asmatchspace.onrender.com`) — trocar ali se o backend mudar de ambiente
- Textos de interface em **pt-BR**; mensagens de erro sempre reescritas em linguagem que o usuário entenda (nunca expor `Erro 400` ou stack trace cru)
- Ao remover uma feature, remover **por completo**: HTML, JS e CSS — sem código morto nem classes CSS órfãs

---

## 👥 Autores

Projeto desenvolvido como trabalho acadêmico na **FMU**:

- **Paulo Rosa** — [GitHub](https://github.com/Paulo-back) | [LinkedIn](https://www.linkedin.com/in/paulo-henrique-rosa-dev/)
- **Edimário Silva de Paula** — [GitHub](https://github.com/DePaulaEd) | [LinkedIn](https://www.linkedin.com/in/edimario-silva/)
- **Stefanne Pardim de Arruda Souza** — [LinkedIn](https://www.linkedin.com/in/stefannepardim/)