// Content script - Interface flutuante na página do Sydle One
console.log('🚀 Extensão Sydle One carregada');

// Instância global do cliente Firebase (inicializada após autenticação)
let firebaseClient = null;

// ─── Date Utilities ───────────────────────────────────────────────────────────

/**
 * Subtracts 1 day from a Firebase timestamp and returns a Date object.
 * Compensates for timezone offset stored in Firebase.
 * @param {number} firebaseTimestamp - Timestamp in milliseconds
 * @returns {Date}
 */
function adjustTimestamp(firebaseTimestamp) {
  const date = new Date(firebaseTimestamp);
  date.setDate(date.getDate() - 1);
  return date;
}

/**
 * Formats a Date object as "DD/MM/YYYY".
 * @param {Date} date
 * @returns {string}
 */
function formatDateBR(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Parses a "DD/MM/YYYY" string into a Date object.
 * @param {string} dateString
 * @returns {Date}
 */
function parseDate(dateString) {
  const [day, month, year] = dateString.split('/').map(Number);
  return new Date(year, month - 1, day);
}

// ─── Timeout Helper ───────────────────────────────────────────────────────────

/**
 * Wraps a promise with a timeout. Rejects with a descriptive error if exceeded.
 * @param {Promise} promise
 * @param {number} ms - Timeout in milliseconds
 * @param {string} label - Description for error message
 * @returns {Promise}
 */
function withTimeout(promise, ms, label) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Timeout (${ms}ms): ${label}`)), ms)
  );
  return Promise.race([promise, timeout]);
}

// ─── Automation Loop ──────────────────────────────────────────────────────────

class AutomationLoop {
  constructor() {
    this.state = 'stopped'; // 'stopped' | 'running' | 'paused'
    this.processed = 0;
    this.successful = 0;
    this.failed = 0;
    this._errors = [];
    this._startTime = null;
    this._pauseResolve = null;
  }

  /**
   * Starts the automation loop over all negotiations.
   * @param {Array} negotiations - List of negotiation objects from Firebase
   * @param {string} uid - Firebase UID of the authenticated operator
   */
  async start(negotiations, uid) {
    this.state = 'running';
    this.processed = 0;
    this.successful = 0;
    this.failed = 0;
    this._errors = [];
    this._startTime = Date.now();

    const total = negotiations.length;
    addLog(`🔄 Iniciando loop: ${total} negociação(ões) para processar`, 'info');
    this._updatePauseResumeButtons();

    for (let i = 0; i < negotiations.length; i++) {
      // Check if paused — wait until resumed
      if (this.state === 'paused') {
        addLog('⏸ Automação pausada. Aguardando retomada...', 'info');
        await new Promise(resolve => { this._pauseResolve = resolve; });
        addLog('▶ Automação retomada.', 'info');
      }

      if (this.state === 'stopped') {
        addLog('🛑 Automação interrompida.', 'error');
        break;
      }

      const negotiation = negotiations[i];
      addLog(`📋 Processando ${i + 1}/${total}: ${negotiation.nome || negotiation.contrato}`, 'info');

      const result = await this.processNegotiation(negotiation, uid);
      this.processed++;

      if (result.skipped) {
        addLog(`⏭ [${i + 1}/${total}] ${negotiation.nome} — fatura não encontrada, ignorado`, 'info');
      } else if (result.success) {
        this.successful++;
        addLog(`✅ [${i + 1}/${total}] ${negotiation.nome} — ${result.status}`, 'success');
      } else {
        this.failed++;
        addLog(`❌ [${i + 1}/${total}] ${negotiation.nome} — ${result.error}`, 'error');
        this._errors.push({ negotiationId: result.negotiationId, error: result.error });
      }

      // Brief pause between negotiations to avoid overwhelming the CRM
      if (i < negotiations.length - 1) {
        await new Promise(r => setTimeout(r, 1500));
      }
    }

    this.state = 'stopped';
    this._updatePauseResumeButtons();
    return this.generateReport();
  }

  pause() {
    if (this.state === 'running') {
      this.state = 'paused';
      this._updatePauseResumeButtons();
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'running';
      this._updatePauseResumeButtons();
      if (this._pauseResolve) {
        this._pauseResolve();
        this._pauseResolve = null;
      }
    }
  }

  /**
   * Processes a single negotiation: search → select → details → invoices → extract → update.
   * @param {Object} negotiation
   * @param {string} uid
   * @returns {Promise<{success, negotiationId, status, error}>}
   */
  async processNegotiation(negotiation, uid) {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const id = negotiation.id;

    try {
      // 1. Search contract
      const searchResult = await withTimeout(
        searchContract(negotiation.contrato),
        15000,
        `searchContract(${negotiation.contrato})`
      );
      if (!searchResult.success) throw new Error(searchResult.message);
      await wait(2000);

      // 2. Select search result
      const selectResult = await withTimeout(
        selectSearchResult(negotiation.contrato, negotiation.nome, negotiation.dataHora),
        20000,
        `selectSearchResult(${negotiation.contrato})`
      );
      if (selectResult.skipped) {
        return { success: true, skipped: true, negotiationId: id, status: 'ignorado', error: null };
      }
      if (!selectResult.success) throw new Error(selectResult.message);
      await wait(2000);

      // 3. Open details
      const detailsResult = await withTimeout(openDetails(), 15000, 'openDetails()');
      if (!detailsResult.success) throw new Error(detailsResult.message);
      await wait(2000);

      // 4. Open invoices
      const invoicesResult = await withTimeout(openInvoices(), 15000, 'openInvoices()');
      if (!invoicesResult.success) throw new Error(invoicesResult.message);
      await wait(2000);

      // 5. Extract invoice status
      const statusResult = await withTimeout(extractInvoiceStatus(), 15000, 'extractInvoiceStatus()');
      if (!statusResult.success) throw new Error(statusResult.message);

      // 6. Update Firebase — só atualiza se o status mudou
      if (firebaseClient) {
        const mappedStatus = firebaseClient._mapCRMStatus(statusResult.rawStatus);
        if (mappedStatus !== 'Não pagou a fatura') {
          await firebaseClient.updateInvoiceStatus(id, statusResult.rawStatus);
        } else {
          console.log('ℹ️ Status ainda "Não pagou a fatura" — sem alteração no banco.');
        }
      }

      return { success: true, negotiationId: id, status: statusResult.rawStatus, error: null };

    } catch (err) {
      console.error(`❌ Erro ao processar negociação ${id}:`, err);
      return { success: false, negotiationId: id, status: null, error: err.message };
    }
  }

  /**
   * Generates a summary report of the automation run.
   * @returns {{processed, successful, failed, duration, errors}}
   */
  generateReport() {
    const duration = this._startTime ? Math.round((Date.now() - this._startTime) / 1000) : 0;
    return {
      processed: this.processed,
      successful: this.successful,
      failed: this.failed,
      duration,
      errors: this._errors
    };
  }

  _updatePauseResumeButtons() {
    const pauseBtn = document.getElementById('automation-pause');
    const resumeBtn = document.getElementById('automation-resume');
    if (!pauseBtn || !resumeBtn) return;

    if (this.state === 'running') {
      pauseBtn.style.display = 'block';
      resumeBtn.style.display = 'none';
    } else if (this.state === 'paused') {
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'block';
    } else {
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
    }
  }
}

// Global automation loop instance
let automationLoop = null;

// Criar interface flutuante quando a página carregar
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createFloatingUI);
} else {
  createFloatingUI();
}

// Criar interface flutuante
function createFloatingUI() {
  if (document.getElementById('sydle-automation-panel')) return;
  
  const panel = document.createElement('div');
  panel.id = 'sydle-automation-panel';
  panel.innerHTML = `
    <div class="automation-header">
      <h3>🤖 Automação Sydle One</h3>
      <button id="automation-close" class="btn-close">✕</button>
    </div>

    <!-- Tela de Login -->
    <div id="automation-login-screen" class="automation-body">
      <div class="input-group">
        <label>Email</label>
        <input type="email" id="automation-email" placeholder="seu@email.com">
      </div>
      <div class="input-group">
        <label>Senha</label>
        <input type="password" id="automation-password" placeholder="••••••••">
      </div>
      <div id="automation-login-error" style="display:none; color:#dc2626; font-size:13px; margin-bottom:12px; padding:8px; background:#fef2f2; border-radius:6px; border-left:3px solid #dc2626;"></div>
      <button id="automation-login-btn" class="btn-primary">🔐 Entrar</button>
    </div>
    
    <!-- Tela Principal (após login) -->
    <div id="automation-main-screen" class="automation-body" style="display:none">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding:10px; background:#E1F3FF; border-radius:8px;">
        <span id="automation-user-name" style="font-size:13px; color:#374151; font-weight:500;">👤</span>
        <button id="automation-logout-btn" style="background:none; border:none; color:#6b7280; font-size:12px; cursor:pointer; text-decoration:underline;">Sair</button>
      </div>

      <button id="automation-start" class="btn-primary">🚀 Iniciar Automação</button>
      <button id="automation-pause" class="btn-secondary" style="display:none;">⏸ Pausar</button>
      <button id="automation-resume" class="btn-secondary btn-resume" style="display:none;">▶ Retomar</button>
      
      <div id="automation-progress" style="display:none; margin-bottom:12px; padding:10px; background:#E1F3FF; border-radius:6px; font-size:13px;">
        <div id="progress-text" style="color:#1a6fb5; font-weight:600; margin-bottom:4px;"></div>
        <div id="progress-counts" style="color:#555;"></div>
      </div>
      
      <div class="log-section">
        <h4>Log de Execução:</h4>
        <div id="automation-log" class="log-output"></div>
      </div>
    </div>
  `;
  
  const floatingBtn = document.createElement('button');
  floatingBtn.id = 'sydle-automation-btn';
  floatingBtn.innerHTML = `<img src="${chrome.runtime.getURL('icon.svg')}" style="width:34px;height:34px;display:block;" alt="Alloha">`;
  floatingBtn.title = 'Abrir Automação';
  
  const style = document.createElement('style');
  style.textContent = `
    #sydle-automation-btn {
      position: fixed;
      bottom: 20px;
      left: 20px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #1a6fb5;
      border: 3px solid #E1F3FF;
      color: white;
      font-size: 28px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(26,111,181,0.4);
      z-index: 999999;
      transition: transform 0.2s, box-shadow 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    #sydle-automation-btn:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 16px rgba(26,111,181,0.5);
    }
    
    #sydle-automation-panel {
      position: fixed;
      top: 50%;
      left: 20px;
      transform: translateY(-50%);
      width: 400px;
      max-height: 80vh;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      z-index: 999998;
      display: none;
      flex-direction: column;
      overflow: hidden;
    }
    
    #sydle-automation-panel.open {
      display: flex;
    }
    
    .automation-header {
      background: #1a6fb5;
      color: white;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .automation-header h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
    }
    
    .btn-close {
      background: rgba(255,255,255,0.2);
      border: none;
      color: white;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
    }
    
    .btn-close:hover {
      background: rgba(255,255,255,0.3);
    }
    
    .automation-body {
      padding: 20px;
      overflow-y: auto;
      flex: 1;
    }
    
    .input-group {
      margin-bottom: 16px;
    }
    
    .input-group label {
      display: block;
      margin-bottom: 6px;
      font-weight: 500;
      color: #333;
      font-size: 14px;
    }
    
    .input-group input {
      width: 100%;
      padding: 10px 12px;
      border: 2px solid #e0e0e0;
      border-radius: 6px;
      font-size: 14px;
      transition: border-color 0.2s;
      box-sizing: border-box;
    }
    
    .input-group input:focus {
      outline: none;
      border-color: #1a6fb5;
    }
    
    .btn-primary {
      width: 100%;
      padding: 12px;
      background: #1a6fb5;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
      margin-bottom: 20px;
    }
    
    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(26,111,181,0.4);
    }
    
    .btn-primary:active {
      transform: translateY(0);
    }
    
    .btn-secondary {
      width: 100%;
      padding: 10px;
      background: #f3f4f6;
      color: #374151;
      border: 2px solid #d1d5db;
      border-radius: 6px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s;
      margin-bottom: 10px;
    }
    
    .btn-secondary:hover {
      background: #e5e7eb;
      border-color: #9ca3af;
    }
    
    .btn-resume {
      background: #d1fae5;
      color: #065f46;
      border-color: #6ee7b7;
    }
    
    .btn-resume:hover {
      background: #a7f3d0;
      border-color: #34d399;
    }
    
    .log-section h4 {
      margin: 0 0 10px 0;
      font-size: 14px;
      color: #666;
      font-weight: 600;
    }
    
    .log-output {
      background: #f5f5f5;
      border-radius: 6px;
      padding: 12px;
      max-height: 300px;
      overflow-y: auto;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      line-height: 1.6;
    }
    
    .log-entry {
      margin-bottom: 6px;
      padding: 4px 8px;
      border-radius: 4px;
      background: white;
    }
    
    .log-entry.success {
      color: #059669;
      border-left: 3px solid #059669;
    }
    
    .log-entry.error {
      color: #dc2626;
      border-left: 3px solid #dc2626;
    }
    
    .log-entry.info {
      color: #2563eb;
      border-left: 3px solid #2563eb;
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(floatingBtn);
  document.body.appendChild(panel);
  
  floatingBtn.addEventListener('click', () => {
    panel.classList.toggle('open');
  });
  
  document.getElementById('automation-close').addEventListener('click', () => {
    panel.classList.remove('open');
  });

  // ── Login ──────────────────────────────────────────────────────────────────
  document.getElementById('automation-login-btn').addEventListener('click', async () => {
    const email    = document.getElementById('automation-email').value.trim();
    const password = document.getElementById('automation-password').value;
    const errorEl  = document.getElementById('automation-login-error');
    const btn      = document.getElementById('automation-login-btn');

    errorEl.style.display = 'none';

    if (!email || !password) {
      errorEl.textContent = 'Preencha email e senha.';
      errorEl.style.display = 'block';
      return;
    }

    btn.disabled = true;
    btn.textContent = '⏳ Entrando...';

    try {
      await window.firebaseAuth.signInWithEmailAndPassword(email, password);
      // onAuthStateChanged cuida da troca de tela
    } catch (err) {
      errorEl.textContent = _friendlyAuthError(err.code);
      errorEl.style.display = 'block';
      btn.disabled = false;
      btn.textContent = '🔐 Entrar';
    }
  });

  // ── Logout ─────────────────────────────────────────────────────────────────
  document.getElementById('automation-logout-btn').addEventListener('click', async () => {
    await window.firebaseAuth.signOut();
  });

  // ── Observar estado de autenticação ───────────────────────────────────────
  window.firebaseAuth.onAuthStateChanged((user) => {
    const loginScreen = document.getElementById('automation-login-screen');
    const mainScreen  = document.getElementById('automation-main-screen');
    const userNameEl  = document.getElementById('automation-user-name');

    if (user) {
      firebaseClient = new window.FirebaseClientCompat();
      firebaseClient.currentUser = user;
      firebaseClient.authInitialized = true;
      userNameEl.textContent = `👤 ${user.displayName || user.email}`;
      loginScreen.style.display = 'none';
      mainScreen.style.display  = '';
    } else {
      firebaseClient = null;
      loginScreen.style.display = '';
      mainScreen.style.display  = 'none';
    }
  });

  // ── Automação ──────────────────────────────────────────────────────────────
  document.getElementById('automation-start').addEventListener('click', startAutomation);
  
  document.getElementById('automation-pause').addEventListener('click', () => {
    if (automationLoop) automationLoop.pause();
  });
  
  document.getElementById('automation-resume').addEventListener('click', () => {
    if (automationLoop) automationLoop.resume();
  });
  
  console.log('✅ Interface flutuante criada');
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

function addLog(message, type = 'info') {
  const logOutput = document.getElementById('automation-log');
  if (!logOutput) return;
  
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
  logOutput.appendChild(entry);
  logOutput.scrollTop = logOutput.scrollHeight;

  // Update real-time progress display if automation loop is active
  if (automationLoop && automationLoop.state !== 'stopped') {
    const progressText = document.getElementById('progress-text');
    const progressCounts = document.getElementById('progress-counts');
    if (progressText && message.startsWith('📋 Processando')) {
      progressText.textContent = message;
    }
    if (progressCounts) {
      progressCounts.textContent = `✅ Sucesso: ${automationLoop.successful}  ❌ Falhas: ${automationLoop.failed}  📦 Total: ${automationLoop.processed}`;
    }
  }
}

async function startAutomation() {
  addLog('🚀 Iniciando...', 'info');

  // firebaseClient já está autenticado (login feito na UI flutuante)
  let uid = null;
  if (firebaseClient) {
    try {
      uid = firebaseClient.getOperatorUID();
      addLog(`✅ Autenticado como: ${firebaseClient.getOperatorName()}`, 'success');
    } catch (e) {
      addLog(`⚠️ Erro ao obter UID: ${e.message}`, 'error');
    }
  }

  // --- Tentar buscar negociações do Firebase ---
  let negotiations = [];
  if (firebaseClient && uid) {
    try {
      addLog('🔍 Buscando negociações no Firebase...', 'info');
      negotiations = await firebaseClient.fetchNegotiations();
      addLog(`📋 ${negotiations.length} negociação(ões) encontrada(s) com status "Não pagou a fatura"`, 'info');
    } catch (fetchError) {
      addLog(`⚠️ Erro ao buscar negociações: ${fetchError.message}`, 'error');
      negotiations = [];
    }
  }

  // --- Modo automático: processar lista do Firebase ---
  if (negotiations.length > 0) {
    const startBtn = document.getElementById('automation-start');
    const progressDiv = document.getElementById('automation-progress');
    if (startBtn) startBtn.disabled = true;
    if (progressDiv) progressDiv.style.display = 'block';

    automationLoop = new AutomationLoop();

    const report = await automationLoop.start(negotiations, uid);

    // Hide progress, re-enable start
    if (startBtn) startBtn.disabled = false;
    if (progressDiv) progressDiv.style.display = 'none';

    // Display final report
    addLog('─────────────────────────────', 'info');
    addLog(`📊 RELATÓRIO FINAL`, 'info');
    addLog(`✅ Processados: ${report.processed}`, 'info');
    addLog(`✅ Sucesso: ${report.successful}`, 'success');
    addLog(`❌ Falhas: ${report.failed}`, report.failed > 0 ? 'error' : 'info');
    addLog(`⏱ Duração: ${report.duration}s`, 'info');
    if (report.errors.length > 0) {
      addLog('Erros detalhados:', 'error');
      report.errors.forEach(e => addLog(`  • ${e.negotiationId}: ${e.error}`, 'error'));
    }
    return;
  }

  // --- Modo manual (fallback): sem negociações no Firebase ---
  addLog('ℹ️ Nenhuma negociação encontrada no Firebase.', 'info');
  addLog('ℹ️ Verifique se há registros com status "Não pagou a fatura" no banco.', 'info');
}

// MÉTODO CORRETO: Clicar no botão real usando o caminho exato
async function searchContract(contratoNumero) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  
  try {
    // Navegar pelo Shadow DOM com verificação de null em cada passo
    const appRoot = document.querySelector("body > sy-one-app-root > sy-context-provider > sy-one-color-theme-provider > sy-one-app-routing > sy-one-workspace-page");
    if (!appRoot) return { success: false, message: 'sy-one-workspace-page não encontrado' };

    const workspace = appRoot.shadowRoot?.querySelector("main > sy-one-workspace");
    if (!workspace) return { success: false, message: 'sy-one-workspace não encontrado' };

    const workspaceGrid = workspace.shadowRoot?.querySelector("div > sy-one-workspace-grid");
    if (!workspaceGrid) return { success: false, message: 'sy-one-workspace-grid não encontrado' };

    // ID dinâmico — pegar o slot[1] que contém sy-one-object-list-view (lista de negociações)
    const slots = workspaceGrid.shadowRoot?.querySelectorAll("sy-one-workspace-slot");
    const slotEl = slots?.[1];
    if (!slotEl) return { success: false, message: 'sy-one-workspace-slot[1] não encontrado' };

    const slotContent = slotEl.shadowRoot?.querySelector("sy-card > sy-card-content > sy-one-workspace-slot-content");
    if (!slotContent) return { success: false, message: 'sy-one-workspace-slot-content não encontrado' };

    const workspaceView = slotContent.shadowRoot?.querySelector("sy-tab-content > sy-one-workspace-view");
    if (!workspaceView) return { success: false, message: 'sy-one-workspace-view não encontrado' };

    // slot[1] contém sy-one-object-list-view que por sua vez tem sy-one-object-cards-list
    const objectListView = workspaceView.shadowRoot?.querySelector("sy-one-object-list-view");
    if (!objectListView) return { success: false, message: 'sy-one-object-list-view não encontrado' };

    const objectCardsList = objectListView.shadowRoot?.querySelector("sy-one-object-cards-list");
    if (!objectCardsList) return { success: false, message: 'sy-one-object-cards-list não encontrado' };

    const searchInputComponent = objectCardsList.shadowRoot?.querySelector("sy-one-view-app-bar:nth-child(1) > sy-one-expandable-element > sy-one-search-input");
    if (!searchInputComponent) {
      return {
        success: false,
        message: 'Componente sy-one-search-input não encontrado'
      };
    }
    
    console.log('✅ sy-one-search-input encontrado:', searchInputComponent);
    
    // Pegar sy-input dentro do shadowRoot do sy-one-search-input
    const syInput = searchInputComponent.shadowRoot.querySelector("sy-input");
    
    if (!syInput) {
      return {
        success: false,
        message: 'sy-input não encontrado dentro do sy-one-search-input'
      };
    }
    
    console.log('✅ sy-input encontrado:', syInput);
    
    // Pegar o input real dentro do shadowRoot do sy-input
    const input = syInput.shadowRoot.querySelector("input");
    
    if (!input) {
      return {
        success: false,
        message: 'Input HTML não encontrado dentro do sy-input'
      };
    }
    
    console.log('✅ Input HTML encontrado:', input);
    
    // Pegar o sy-button dentro do sy-input (slot)
    const syButton = syInput.querySelector("sy-button");
    
    if (!syButton) {
      return {
        success: false,
        message: 'sy-button não encontrado dentro do sy-input'
      };
    }
    
    console.log('✅ sy-button encontrado:', syButton);
    
    // Pegar o botão HTML real dentro do shadowRoot do sy-button
    const button = syButton.shadowRoot.querySelector("button");
    
    if (!button) {
      return {
        success: false,
        message: 'Botão HTML não encontrado dentro do sy-button'
      };
    }
    
    console.log('✅ Botão HTML encontrado:', button);
    
    // 1. Preencher o input
    input.value = contratoNumero;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    
    console.log(`✅ Valor "${contratoNumero}" inserido no input`);
    
    // 2. Aguardar um pouco
    await wait(500);
    
    // 3. TENTAR MÚLTIPLAS ESTRATÉGIAS DE CLIQUE (voltando ao que funcionou)
    
    console.log('🎯 Estratégia 1: Disparando evento customizado no sy-one-search-input');
    searchInputComponent.dispatchEvent(new CustomEvent('search', { 
      detail: { value: contratoNumero },
      bubbles: true, 
      composed: true 
    }));
    
    await wait(200);
    
    console.log('🎯 Estratégia 2: Disparando evento submit no sy-input');
    syInput.dispatchEvent(new Event('submit', { bubbles: true, composed: true }));
    
    await wait(200);
    
    console.log('🎯 Estratégia 3: Clicando no sy-button (componente)');
    syButton.click();
    
    await wait(200);
    
    console.log('🎯 Estratégia 4: Clicando no botão HTML real');
    button.click();
    
    await wait(200);
    
    console.log('🎯 Estratégia 5: Disparando eventos de mouse no botão HTML');
    const mouseEvents = ['mousedown', 'mouseup', 'click'];
    mouseEvents.forEach(eventType => {
      button.dispatchEvent(new MouseEvent(eventType, {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window
      }));
    });
    
    console.log('✅ Todas as estratégias de clique executadas');
    
    return {
      success: true,
      message: `Busca executada para contrato ${contratoNumero}`
    };
    
  } catch (err) {
    console.error('❌ Erro:', err);
    return {
      success: false,
      message: err.message
    };
  }
}

// Função para extrair o status das faturas
async function extractInvoiceStatus() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  
  try {
    // Função auxiliar para procurar recursivamente por div.feature com label "Status"
    function findStatusFeature(root, depth = 0) {
      if (depth > 30) return null; // Limite de profundidade
      
      // Procurar div.feature no root atual
      const features = root.querySelectorAll('div.feature');
      
      if (features.length > 0) {
        // Verificar se alguma feature tem label "Status"
        for (const feature of features) {
          const label = feature.querySelector('sy-text.feature-label');
          if (label) {
            const labelText = (label.textContent || label.innerText).trim().toLowerCase();
            if (labelText === 'status') {
              console.log('✅ Feature "Status" encontrada!');
              return features; // Retornar todas as features deste container
            }
          }
        }
      }
      
      // Procurar em todos os elementos com shadowRoot
      const allElements = root.querySelectorAll('*');
      for (const el of allElements) {
        if (el.shadowRoot) {
          const result = findStatusFeature(el.shadowRoot, depth + 1);
          if (result) return result;
        }
      }
      
      return null;
    }
    
    console.log('🔍 Procurando container com feature "Status"...');
    
    // Começar a busca a partir do document
    const features = findStatusFeature(document);
    
    if (!features || features.length === 0) {
      return {
        success: false,
        message: 'Container de faturas com feature "Status" não encontrado'
      };
    }
    
    console.log(`✅ Encontradas ${features.length} feature(s) de fatura`);
    
    // Procurar especificamente pela feature que contém "Status"
    let statusValue = null;
    
    for (const feature of features) {
      // Pegar o sy-text com classe "feature-label"
      const label = feature.querySelector('sy-text.feature-label');
      
      if (label) {
        const labelText = label.textContent || label.innerText;
        console.log(`🔍 Feature label: "${labelText}"`);
        
        // Se encontrou a label "Status"
        if (labelText.trim().toLowerCase() === 'status') {
          // Pegar o sy-text com classe "feature-value"
          const value = feature.querySelector('sy-text.feature-value');
          
          if (value) {
            const valueText = value.shadowRoot?.textContent || value.textContent || value.innerText;
            statusValue = valueText.trim();
            console.log(`✅ Status encontrado: "${statusValue}"`);
            break;
          }
        }
      }
    }
    
    if (!statusValue) {
      return {
        success: false,
        message: 'Status não encontrado nas features'
      };
    }
    
    // Determinar o status final baseado no valor encontrado
    let finalStatus = 'INDETERMINADO';
    const statusLower = statusValue.toLowerCase();
    
    if (statusLower === 'paga') {
      finalStatus = 'PAGA';
      console.log('📊 Status final: PAGA');
    } else if (statusLower === 'emitida' || statusLower === 'emitido') {
      finalStatus = 'NÃO_PAGA';
      console.log('📊 Status final: NÃO_PAGA (Emitida)');
    } else if (statusLower === 'cancelada' || statusLower === 'cancelado') {
      finalStatus = 'CANCELADA';
      console.log('📊 Status final: CANCELADA');
    }
    
    return {
      success: true,
      message: `Status extraído: ${statusValue}`,
      status: finalStatus,
      rawStatus: statusValue
    };
    
  } catch (err) {
    console.error('❌ Erro ao extrair status:', err);
    return {
      success: false,
      message: err.message
    };
  }
}

// Função para abrir Faturas Geradas
async function openInvoices() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  
  try {
    // Navegar pelo Shadow DOM com verificação de null em cada passo
    const detailPanel = await _getDetailPanel();
    if (!detailPanel) return { success: false, message: 'Painel de detalhes não encontrado' };

    const tooltipElement = detailPanel.shadowRoot?.querySelector("sy-one-object-form")
      ?.shadowRoot?.querySelector("sy-one-form")
      ?.shadowRoot?.querySelector("sy-one-fields")
      ?.shadowRoot?.querySelector("sy-one-fields-relevancy")
      ?.shadowRoot?.querySelector("sy-one-fields-grid")
      ?.shadowRoot?.querySelector("sy-grid > sy-row:nth-child(2) > sy-col > sy-one-field")
      ?.shadowRoot?.querySelector("sy-one-single-wrapper")
      ?.shadowRoot?.querySelector("div.sy-field-infix > sy-one-simple-reference-field-read-only")
      ?.shadowRoot?.querySelector("div > sy-tag > sy-one-reference-card-selected-tag")
      ?.shadowRoot?.querySelector("sy-one-reference-tooltip");
    
    if (!tooltipElement) {
      return {
        success: false,
        message: 'sy-one-reference-tooltip não encontrado'
      };
    }

    console.log('✅ sy-one-reference-tooltip encontrado:', tooltipElement);
    
    // Pegar o <a> diretamente dentro do tooltip
    const linkElement = tooltipElement.querySelector("a");
    
    if (!linkElement) {
      return {
        success: false,
        message: 'Elemento <a> não encontrado dentro do tooltip'
      };
    }
    
    console.log('✅ Elemento <a> encontrado:', linkElement);
    
    // Pegar o sy-text para validação
    const syText = linkElement.querySelector("sy-one-reference-card-tag-content")?.shadowRoot?.querySelector("div > div > sy-text");
    
    if (syText) {
      const textContent = syText.textContent || syText.innerText;
      console.log('📝 Texto do elemento (faturas):', textContent);
    }
    
    // VALIDAÇÃO: Verificar se está no sy-row:nth-child(2)
    const fieldParent = tooltipElement.closest('sy-one-field');
    const colParent = fieldParent?.closest('sy-col');
    const rowParent = colParent?.closest('sy-row');
    
    if (rowParent) {
      const allRows = rowParent.parentElement.querySelectorAll('sy-row');
      const rowIndex = Array.from(allRows).indexOf(rowParent);
      console.log(`📍 Link está no sy-row índice: ${rowIndex} (esperado: 1 para nth-child(2))`);
      
      if (rowIndex !== 1) {
        return {
          success: false,
          message: `Link está no sy-row errado (índice ${rowIndex}, esperado 1)`
        };
      }
      
      console.log('✅ Validação de posição passou');
    }
    
    // Tentar múltiplas estratégias de clique
    console.log('🎯 Estratégia 1: Clicando no <a>');
    linkElement.click();
    
    await wait(200);
    
    console.log('🎯 Estratégia 2: Disparando eventos de mouse no <a>');
    const mouseEvents = ['mousedown', 'mouseup', 'click'];
    mouseEvents.forEach(eventType => {
      linkElement.dispatchEvent(new MouseEvent(eventType, {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window
      }));
    });
    
    await wait(200);
    
    // Estratégia 3: Simular navegação pelo href
    if (linkElement.href) {
      console.log('🎯 Estratégia 3: Navegando pelo href:', linkElement.href);
      // Não vamos usar window.location pois pode sair da página
      // Apenas disparar mais eventos
    }
    
    console.log('✅ Todas as estratégias de clique executadas');
    
    await wait(1000);
    
    return {
      success: true,
      message: 'Faturas Geradas abertas'
    };
    
  } catch (err) {
    console.error('❌ Erro ao abrir Faturas Geradas:', err);
    return {
      success: false,
      message: err.message
    };
  }
}

// ─── Helpers de navegação Shadow DOM ─────────────────────────────────────────

/**
 * Navega até sy-one-panel-control no slot[2] (painel de detalhes/objeto)
 */
async function _getPanelControl() {
  const appRoot = document.querySelector("body > sy-one-app-root > sy-context-provider > sy-one-color-theme-provider > sy-one-app-routing > sy-one-workspace-page");
  if (!appRoot) return null;
  const workspace = appRoot.shadowRoot?.querySelector("main > sy-one-workspace");
  if (!workspace) return null;
  const workspaceGrid = workspace.shadowRoot?.querySelector("div > sy-one-workspace-grid");
  if (!workspaceGrid) return null;

  // slot[2] contém sy-one-object-view (painel de detalhes do item selecionado)
  const slots = workspaceGrid.shadowRoot?.querySelectorAll("sy-one-workspace-slot");
  const slotEl = slots?.[2] || slots?.[1];
  if (!slotEl) return null;

  const slotContent = slotEl.shadowRoot?.querySelector("sy-card > sy-card-content > sy-one-workspace-slot-content");
  if (!slotContent) return null;
  const workspaceView = slotContent.shadowRoot?.querySelector("sy-tab-content > sy-one-workspace-view");
  if (!workspaceView) return null;

  // slot[2] tem sy-one-object-view que contém sy-one-object-panels
  const objectView = workspaceView.shadowRoot?.querySelector("sy-one-object-view");
  const objectPanels = objectView?.shadowRoot?.querySelector("sy-one-object-panels");
  if (!objectPanels) return null;

  const panelControl = objectPanels.shadowRoot?.querySelector("sy-context-provider > sy-one-panel-control");
  return panelControl || null;
}

/**
 * Navega até o #detailPanel-panel dentro do sy-one-panel-control
 */
async function _getDetailPanel() {
  const panelControl = await _getPanelControl();
  if (!panelControl) return null;
  return panelControl.shadowRoot?.querySelector("#detailPanel-panel") || null;
}

// Função para abrir os detalhes da negociação
async function openDetails() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  
  try {
    // Navegar pelo Shadow DOM com verificação de null em cada passo
    const panelControl = await _getPanelControl();
    if (!panelControl) return { success: false, message: 'sy-one-panel-control não encontrado' };

    const detailIcon = panelControl.shadowRoot?.querySelector("#detailPanel")
      ?.shadowRoot?.querySelector("sy-button > sy-icon");
    
    if (!detailIcon) {
      return {
        success: false,
        message: 'Ícone de detalhes não encontrado'
      };
    }

    console.log('✅ Ícone de detalhes encontrado:', detailIcon);
    
    // Pegar o sy-button pai
    const syButton = detailIcon.parentElement;
    
    if (!syButton) {
      return {
        success: false,
        message: 'Botão de detalhes não encontrado'
      };
    }
    
    console.log('✅ Botão de detalhes encontrado:', syButton);
    
    // Tentar múltiplas estratégias de clique
    console.log('🎯 Estratégia 1: Clicando no sy-button');
    syButton.click();
    
    await wait(200);
    
    console.log('🎯 Estratégia 2: Clicando no sy-icon');
    detailIcon.click();
    
    await wait(200);
    
    // Pegar o botão HTML real dentro do shadowRoot do sy-button
    const htmlButton = syButton.shadowRoot?.querySelector("button");
    
    if (htmlButton) {
      console.log('🎯 Estratégia 3: Clicando no botão HTML real');
      htmlButton.click();
      
      await wait(200);
      
      console.log('🎯 Estratégia 4: Disparando eventos de mouse no botão HTML');
      const mouseEvents = ['mousedown', 'mouseup', 'click'];
      mouseEvents.forEach(eventType => {
        htmlButton.dispatchEvent(new MouseEvent(eventType, {
          bubbles: true,
          cancelable: true,
          composed: true,
          view: window
        }));
      });
    }
    
    console.log('✅ Todas as estratégias de clique executadas');
    
    await wait(1000);
    
    return {
      success: true,
      message: 'Detalhes da negociação abertos'
    };
    
  } catch (err) {
    console.error('❌ Erro ao abrir detalhes:', err);
    return {
      success: false,
      message: err.message
    };
  }
}
async function selectSearchResult(contratoNumero, nomeCliente, timestampFirebase) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  
  try {
    // Aguardar mais tempo para os resultados carregarem
    console.log('⏳ Aguardando resultados carregarem...');
    await wait(4000);

    // Caminho até sy-one-group-cards-list com verificação de null em cada passo
    const appRoot = document.querySelector("body > sy-one-app-root > sy-context-provider > sy-one-color-theme-provider > sy-one-app-routing > sy-one-workspace-page");
    if (!appRoot) return { success: false, message: 'sy-one-workspace-page não encontrado' };

    const workspace = appRoot.shadowRoot?.querySelector("main > sy-one-workspace");
    if (!workspace) return { success: false, message: 'sy-one-workspace não encontrado' };

    const workspaceGrid = workspace.shadowRoot?.querySelector("div > sy-one-workspace-grid");
    if (!workspaceGrid) return { success: false, message: 'sy-one-workspace-grid não encontrado' };

    // slot[1] contém sy-one-object-list-view → sy-one-object-cards-list → sy-one-object-list → sy-one-group-cards-list
    const slots = workspaceGrid.shadowRoot?.querySelectorAll("sy-one-workspace-slot");
    const slotEl = slots?.[1];
    if (!slotEl) return { success: false, message: 'sy-one-workspace-slot[1] não encontrado' };

    const slotContent = slotEl.shadowRoot?.querySelector("sy-card > sy-card-content > sy-one-workspace-slot-content");
    if (!slotContent) return { success: false, message: 'sy-one-workspace-slot-content não encontrado' };

    const workspaceView = slotContent.shadowRoot?.querySelector("sy-tab-content > sy-one-workspace-view");
    if (!workspaceView) return { success: false, message: 'sy-one-workspace-view não encontrado' };

    const objectListView = workspaceView.shadowRoot?.querySelector("sy-one-object-list-view");
    if (!objectListView) return { success: false, message: 'sy-one-object-list-view não encontrado' };

    const viewInner = objectListView.shadowRoot?.querySelector("sy-one-object-cards-list");
    if (!viewInner) return { success: false, message: 'sy-one-object-cards-list não encontrado' };

    const objectList = viewInner.shadowRoot?.querySelector("sy-context-provider > sy-one-object-list");
    if (!objectList) return { success: false, message: 'sy-one-object-list não encontrado' };

    const groupCardsList = objectList.shadowRoot?.querySelector("div > sy-one-group-cards-list");
    
    if (!groupCardsList) {
      return {
        success: false,
        message: 'sy-one-group-cards-list não encontrado'
      };
    }
    
    console.log('✅ sy-one-group-cards-list encontrado:', groupCardsList);
    
    // Procurar todos os acordeões dentro do shadowRoot
    const accordions = groupCardsList.shadowRoot.querySelectorAll("sy-accordion-item");
    
    if (!accordions || accordions.length === 0) {
      return {
        success: false,
        message: 'Nenhum acordeão encontrado'
      };
    }
    
    console.log(`✅ Encontrados ${accordions.length} acordeão(ões)`);
    
    // Converter timestamp do Firebase para data legível
    // Suporta tanto Timestamp do Firestore ({seconds, nanoseconds}) quanto número em ms
    let dataFirebase;
    if (timestampFirebase && typeof timestampFirebase === 'object' && timestampFirebase.seconds !== undefined) {
      dataFirebase = new Date(timestampFirebase.seconds * 1000);
    } else {
      dataFirebase = new Date(timestampFirebase);
    }
    
    // IMPORTANTE: Ajustar para o fuso horário correto (subtrair 1 dia se necessário)
    // O JavaScript pode estar convertendo incorretamente devido ao fuso horário
    const diaOriginal = dataFirebase.getDate();
    const mesOriginal = dataFirebase.getMonth() + 1;
    const anoOriginal = dataFirebase.getFullYear();
    
    // Criar data ajustada subtraindo 1 dia para compensar o fuso horário
    const dataAjustada = new Date(dataFirebase);
    dataAjustada.setDate(dataAjustada.getDate() - 1);
    
    const diaAjustado = dataAjustada.getDate();
    const mesAjustado = dataAjustada.getMonth() + 1;
    const anoAjustado = dataAjustada.getFullYear();
    
    // Formatar ambas as datas no formato brasileiro CURTO: "23/04/2026"
    const dataFormatadaOriginal = `${String(diaOriginal).padStart(2, '0')}/${String(mesOriginal).padStart(2, '0')}/${anoOriginal}`;
    const dataFormatadaAjustada = `${String(diaAjustado).padStart(2, '0')}/${String(mesAjustado).padStart(2, '0')}/${anoAjustado}`;
    
    console.log(`📅 Procurando por data original: ${dataFormatadaOriginal}`);
    console.log(`📅 Procurando por data ajustada: ${dataFormatadaAjustada}`);
    console.log(`📅 Timestamp original: ${timestampFirebase}`);
    console.log(`📅 Data convertida: ${dataFirebase.toString()}`);
    
    // Procurar em cada acordeão
    let targetCard = null;
    
    for (let i = 0; i < accordions.length; i++) {
      const accordion = accordions[i];
      console.log(`🔍 Verificando acordeão ${i + 1}/${accordions.length}`);

      // Expandir o acordeão se estiver fechado
      const isOpen = accordion.hasAttribute('open') || accordion.getAttribute('open') !== null;
      if (!isOpen) {
        const accordionHeader = accordion.shadowRoot?.querySelector('div') || accordion;
        accordionHeader.click();
        await wait(600);
      }
      
      // Pegar sy-one-card-grid dentro do acordeão
      const cardGrid = accordion.querySelector("sy-one-card-grid");
      
      if (!cardGrid) {
        console.log(`⚠️ sy-one-card-grid não encontrado no acordeão ${i + 1}`);
        continue;
      }
      
      // Navegar pelo shadowRoot do sy-one-card-grid
      const gridDiv = cardGrid.shadowRoot.querySelector("div > sy-grid");
      
      if (!gridDiv) {
        console.log(`⚠️ sy-grid não encontrado no acordeão ${i + 1}`);
        continue;
      }
      
      // Procurar todos os sy-cell dentro do grid
      const cells = gridDiv.querySelectorAll("sy-cell");
      
      console.log(`✅ Encontrados ${cells.length} cell(s) no acordeão ${i + 1}`);
      
      // Verificar cada cell
      for (const cell of cells) {
        const listCard = cell.querySelector("sy-one-object-list-card");
        
        if (!listCard) continue;
        
        const syCard = listCard.shadowRoot.querySelector("sy-card > sy-one-card");
        
        if (!syCard) continue;
        
        const objectCard = syCard.shadowRoot.querySelector("sy-one-object-card");
        
        if (!objectCard) continue;
        
        const cardContent = objectCard.shadowRoot.querySelector("sy-one-object-card-content");
        
        if (!cardContent) continue;
        
        // Pegar o texto da data dentro do card
        const dateText = cardContent.shadowRoot.querySelector("div > div.main-info > div.title > sy-text.secondary-identity");
        
        if (dateText) {
          const dateValue = dateText.textContent || dateText.innerText;
          console.log(`🔍 Data encontrada no card: "${dateValue}"`);
          
          // Verificar se a data corresponde (tentar ambas as datas)
          if (dateValue.includes(dataFormatadaOriginal) || dateValue.includes(dataFormatadaAjustada)) {
            targetCard = objectCard;
            console.log('✅ Card encontrado com data correspondente!');
            break;
          }
        }
      }
      
      if (targetCard) break;
    }
    
    if (!targetCard) {
      return {
        success: true,
        skipped: true,
        message: `Fatura não encontrada para a data ${dataFormatadaOriginal} — negociação ignorada`
      };
    }
    
    // Clicar no card
    console.log('🎯 Clicando no card...');
    targetCard.click();
    
    await wait(1000);
    
    return {
      success: true,
      message: `Negociação selecionada com sucesso`
    };
    
  } catch (err) {
    console.error('❌ Erro ao selecionar resultado:', err);
    return {
      success: false,
      message: err.message
    };
  }
}
