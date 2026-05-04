// ─── Utilitários ────────────────────────────────────────────────────────────

function addLog(message, type = 'info') {
  const logOutput = document.getElementById('logOutput');
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
  logOutput.appendChild(entry);
  logOutput.scrollTop = logOutput.scrollHeight;
}

function showScreen(screen) {
  document.getElementById('loginScreen').style.display = screen === 'login' ? '' : 'none';
  document.getElementById('mainScreen').style.display  = screen === 'main'  ? '' : 'none';
}

// ─── Auth ────────────────────────────────────────────────────────────────────

firebase.auth().onAuthStateChanged((user) => {
  if (user) {
    document.getElementById('userName').textContent = user.displayName || user.email;
    showScreen('main');
  } else {
    showScreen('login');
  }
});

// Login
document.getElementById('loginBtn').addEventListener('click', async () => {
  const email    = document.getElementById('emailInput').value.trim();
  const password = document.getElementById('passwordInput').value;
  const errorEl  = document.getElementById('loginError');
  const btn      = document.getElementById('loginBtn');

  errorEl.style.display = 'none';

  if (!email || !password) {
    errorEl.textContent = 'Preencha email e senha.';
    errorEl.style.display = 'block';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Entrando...';

  try {
    await firebase.auth().signInWithEmailAndPassword(email, password);
    // onAuthStateChanged cuida da troca de tela
  } catch (err) {
    errorEl.textContent = _friendlyAuthError(err.code);
    errorEl.style.display = 'block';
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
  await firebase.auth().signOut();
});

// ─── Automação ───────────────────────────────────────────────────────────────

document.getElementById('startBtn').addEventListener('click', async () => {
  const btn = document.getElementById('startBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Rodando...';

  addLog('🚀 Iniciando automação...', 'info');

  try {
    // Abrir Sydle One em nova aba (sem focar ainda)
    const tab = await chrome.tabs.create({
      url: 'https://sumicity.sydle.one/negociacoes',
      active: false
    });

    addLog('⏳ Aguardando página carregar (8s)...', 'info');
    await sleep(8000);

    // Focar na aba
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    await sleep(2000);

    addLog('✅ Página pronta. Automação em andamento no content script.', 'success');
    addLog('📋 Acompanhe o log na UI flutuante da página.', 'info');

  } catch (err) {
    addLog(`❌ Erro: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🚀 Iniciar Automação';
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function _friendlyAuthError(code) {
  const msgs = {
    'auth/invalid-email':      'Email inválido.',
    'auth/user-not-found':     'Usuário não encontrado.',
    'auth/wrong-password':     'Senha incorreta.',
    'auth/invalid-credential': 'Email ou senha incorretos.',
    'auth/too-many-requests':  'Muitas tentativas. Tente mais tarde.',
  };
  return msgs[code] || 'Erro ao fazer login. Tente novamente.';
}
