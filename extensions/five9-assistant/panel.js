// ============================================================
// PAINEL LATERAL - Lógica de renderização das sugestões
// ============================================================

let panelEl = null;
let lastClientMessage = "";

function createPanel() {
  // Verifica se painel já existe
  if (document.getElementById("giga-assistant-panel")) {
    console.log("[GIGA+] Painel já existe");
    return;
  }

  // Botão flutuante
  const floatingBtn = document.createElement("div");
  floatingBtn.id = "giga-floating-btn";
  floatingBtn.innerHTML = `
    <img src="${chrome.runtime.getURL('GigaIconA.png')}" width="32" height="32" alt="GIGA+ Assistant" style="border-radius: 50%;">
  `;
  floatingBtn.title = "GIGA+ Assistente";
  document.body.appendChild(floatingBtn);

  // Painel principal (inicialmente oculto)
  panelEl = document.createElement("div");
  panelEl.id = "giga-assistant-panel";
  panelEl.style.display = "none";
  panelEl.innerHTML = `
    <div id="giga-header">
      <div class="giga-logo">
        <div class="giga-logo-icon">G+</div>
        <div class="giga-logo-text">
          <div class="giga-brand">GIGA+ Assistant</div>
          <div class="giga-version">v3.0 Enterprise</div>
        </div>
      </div>
      <button id="giga-close" title="Fechar">×</button>
    </div>
    
    <div id="giga-body">
      <div id="giga-last-msg">
        <div class="giga-section-header">
          <span class="giga-section-icon">💬</span>
          <span class="giga-section-title">Última Mensagem</span>
        </div>
        <p id="giga-msg-text">Aguardando mensagem do cliente...</p>
      </div>

      <div id="giga-ai-section">
        <div class="giga-section-header">
          <div class="giga-ai-header-left">
            <span class="giga-section-icon">🤖</span>
            <span class="giga-section-title">Sugestões Inteligentes</span>
            <span class="giga-ai-badge">OpenRouter</span>
          </div>
          <div class="giga-ai-controls">
            <label class="giga-toggle">
              <input type="checkbox" id="giga-ai-toggle">
              <span class="giga-toggle-slider"></span>
            </label>
            <button id="giga-ai-refresh" title="Nova sugestão" disabled>🔄</button>
          </div>
        </div>
        <div id="giga-ai-list">
          <div class="giga-ai-disabled">
            <p>🔒 Sugestões por IA desabilitadas</p>
            <small>Ative o botão acima para usar inteligência artificial</small>
          </div>
        </div>
      </div>

      <div class="giga-divider"></div>

      <div id="giga-suggestions">
        <div class="giga-section-header">
          <span class="giga-section-icon">⚡</span>
          <span class="giga-section-title">Sugestões Automáticas</span>
          <span class="giga-suggestions-badge">Sempre Ativo</span>
        </div>
        <div id="giga-auto-list"></div>
      </div>

      <div class="giga-divider"></div>

      <div id="giga-scripts-section">
        <button id="giga-scripts-trigger" class="giga-mega-button">
          <div class="giga-mega-icon">🎯</div>
          <div class="giga-mega-text">
            <div class="giga-mega-title">Scripts Rápidos</div>
            <div class="giga-mega-subtitle">${Object.values(SCRIPT_CATEGORIES).flat().length} scripts organizados</div>
          </div>
          <div class="giga-mega-arrow">→</div>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(panelEl);

  // Criar modal separado no body
  const modalHTML = `
    <div id="giga-scripts-modal" class="giga-modal">
      <div class="giga-modal-overlay"></div>
      <div class="giga-modal-content">
        <div class="giga-modal-header">
          <h2>🎯 Arsenal de Scripts</h2>
          <button id="giga-modal-close">×</button>
        </div>
        <div class="giga-modal-body">
          <div id="giga-categories-view" class="giga-view active">
            <div class="giga-categories-grid"></div>
          </div>
          <div id="giga-scripts-view" class="giga-view">
            <div class="giga-breadcrumb">
              <button id="giga-back-btn">← Voltar</button>
              <span id="giga-current-category"></span>
            </div>
            <div class="giga-scripts-grid"></div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const modalDiv = document.createElement('div');
  modalDiv.innerHTML = modalHTML;
  const modalElement = modalDiv.firstElementChild;
  document.body.appendChild(modalElement);
  
  console.log("[GIGA+] Modal criado:", modalElement);
  console.log("[GIGA+] Grid encontrado:", document.querySelector(".giga-categories-grid"));

  // Abrir modal de scripts
  document.getElementById("giga-scripts-trigger").addEventListener("click", () => {
    openScriptsModal();
  });

  // Fechar modal
  document.getElementById("giga-modal-close").addEventListener("click", () => {
    closeScriptsModal();
  });

  document.querySelector(".giga-modal-overlay").addEventListener("click", () => {
    closeScriptsModal();
  });

  // Voltar para categorias
  document.getElementById("giga-back-btn").addEventListener("click", () => {
    showCategoriesView();
  });

  // Navegação com ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const modal = document.getElementById("giga-scripts-modal");
      if (modal && modal.classList.contains("active")) {
        const categoriesView = document.getElementById("giga-categories-view");
        const scriptsView = document.getElementById("giga-scripts-view");
        
        // Se está na view de scripts, volta para categorias
        if (scriptsView.classList.contains("active")) {
          showCategoriesView();
        } 
        // Se está nas categorias, fecha o modal
        else if (categoriesView.classList.contains("active")) {
          closeScriptsModal();
        }
      }
    }
  });

  // Renderiza categorias no modal
  renderCategoriesModal();

  // Toggle painel com botão flutuante
  floatingBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isVisible = panelEl.style.display !== "none";
    panelEl.style.display = isVisible ? "none" : "block";
  });

  // Toggle da IA
  const aiToggle = document.getElementById("giga-ai-toggle");
  const aiRefresh = document.getElementById("giga-ai-refresh");
  
  aiToggle.addEventListener("change", () => {
    aiEnabled = aiToggle.checked;
    aiRefresh.disabled = !aiEnabled;
    
    if (aiEnabled) {
      document.getElementById("giga-ai-list").innerHTML = '<p class="giga-empty">IA habilitada. Aguardando conversa...</p>';
      // Dispara evento para forçar análise
      document.dispatchEvent(new CustomEvent("giga-force-ai"));
    } else {
      document.getElementById("giga-ai-list").innerHTML = `
        <div class="giga-ai-disabled">
          <p>🔒 Sugestões por IA desabilitadas</p>
          <small>Ative o botão acima para usar inteligência artificial</small>
        </div>
      `;
    }
  });

  // Fechar painel
  document.getElementById("giga-close").addEventListener("click", () => {
    panelEl.style.display = "none";
  });

  // Clicar fora para fechar
  document.addEventListener("click", (e) => {
    if (!panelEl.contains(e.target) && !floatingBtn.contains(e.target)) {
      panelEl.style.display = "none";
    }
  });

  // Impedir que cliques dentro do painel fechem ele
  panelEl.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  // Botão refresh IA
  document.getElementById("giga-ai-refresh").addEventListener("click", () => {
    if (aiEnabled) {
      document.dispatchEvent(new CustomEvent("giga-force-ai"));
    }
  });
}

function renderScripts() {
  const container = document.getElementById("giga-script-list");
  if (!container) return;
  container.innerHTML = "";
  
  // Renderiza por categorias
  Object.entries(SCRIPT_CATEGORIES).forEach(([categoryName, scripts]) => {
    // Header da categoria
    const categoryHeader = document.createElement("div");
    categoryHeader.className = "giga-category-header";
    categoryHeader.innerHTML = `
      <span class="giga-category-title">${categoryName}</span>
      <span class="giga-category-count">${scripts.length}</span>
    `;
    container.appendChild(categoryHeader);
    
    // Scripts da categoria
    const categoryGrid = document.createElement("div");
    categoryGrid.className = "giga-category-grid";
    
    scripts.forEach(script => {
      const btn = document.createElement("button");
      btn.className = "giga-script-btn";
      btn.textContent = script.label;
      btn.title = script.type === "link" ? `${script.suggestion}\n${script.url}` : script.suggestion;
      if (script.type === "link") {
        btn.addEventListener("click", () => {
          window.open(script.url, "_blank");
          copyToInput(script.suggestion);
        });
      } else {
        btn.addEventListener("click", () => copyToInput(script.suggestion));
      }
      categoryGrid.appendChild(btn);
    });
    
    container.appendChild(categoryGrid);
  });
}

// MODAL ÉPICO TIPO GTA V
function openScriptsModal() {
  console.log("[GIGA+] Abrindo modal de scripts");
  const modal = document.getElementById("giga-scripts-modal");
  if (!modal) {
    console.error("[GIGA+] Modal não encontrado!");
    return;
  }
  modal.classList.add("active");
  showCategoriesView();
}

function closeScriptsModal() {
  document.getElementById("giga-scripts-modal").classList.remove("active");
}

function showCategoriesView() {
  document.getElementById("giga-categories-view").classList.add("active");
  document.getElementById("giga-scripts-view").classList.remove("active");
}

function showScriptsView(categoryName) {
  document.getElementById("giga-categories-view").classList.remove("active");
  document.getElementById("giga-scripts-view").classList.add("active");
  document.getElementById("giga-current-category").textContent = categoryName;
  
  const scriptsGrid = document.querySelector(".giga-scripts-grid");
  scriptsGrid.innerHTML = "";
  
  const scripts = SCRIPT_CATEGORIES[categoryName];
  scripts.forEach(script => {
    const card = document.createElement("div");
    card.className = "giga-script-card";
    card.innerHTML = `
      <div class="giga-script-card-title">${script.label}</div>
      <div class="giga-script-card-preview">${script.suggestion.substring(0, 80)}...</div>
    `;
    card.addEventListener("click", () => {
      if (script.type === "link") {
        window.open(script.url, "_blank");
        copyToInput(script.suggestion);
        closeScriptsModal();
        showToast("✅ Link aberto e credenciais copiadas!");
      } else {
        copyToInput(script.suggestion);
        closeScriptsModal();
        showToast("✅ Script copiado!");
      }
    });
    scriptsGrid.appendChild(card);
  });
}

function renderCategoriesModal() {
  const grid = document.querySelector(".giga-categories-grid");
  if (!grid) {
    console.error("[GIGA+] Grid de categorias não encontrado!");
    return;
  }
  grid.innerHTML = "";
  
  const categoryIcons = {
    "🚀 INICIALIZAÇÃO": "🚀",
    "💰 OFERTA NEGOCIAÇÃO": "💰",
    "📋 CONFIRMAÇÃO & ENVIO": "📋",
    "👤 CLIENTE AUSENTE": "👤",
    "🏁 FINALIZAÇÃO": "🏁",
    "📞 REDIRECIONAMENTOS": "📞",
    "⚠️ SITUAÇÕES ESPECIAIS": "⚠️",
    "🧐 OUTROS SAC": "🧐",
    "⚙ GERENCIAS | SUPORTE": "⚙️"
  };
  
  Object.entries(SCRIPT_CATEGORIES).forEach(([categoryName, scripts]) => {
    const card = document.createElement("div");
    card.className = "giga-category-card";
    card.innerHTML = `
      <div class="giga-category-card-icon">${categoryIcons[categoryName]}</div>
      <div class="giga-category-card-name">${categoryName.replace(/^[^\s]+\s/, '')}</div>
      <div class="giga-category-card-count">${scripts.length} scripts</div>
    `;
    card.addEventListener("click", () => showScriptsView(categoryName));
    grid.appendChild(card);
  });
  
  console.log("[GIGA+] Categorias renderizadas:", Object.keys(SCRIPT_CATEGORIES).length);
}

function renderSuggestions(suggestions) {
  const container = document.getElementById("giga-auto-list");
  if (!container) return;
  container.innerHTML = "";
  if (suggestions.length === 0) {
    container.innerHTML = `<p class="giga-empty">Nenhuma sugestão para esta mensagem.</p>`;
    return;
  }
  suggestions.forEach(s => {
    const card = document.createElement("div");
    card.className = "giga-suggestion-card";
    card.innerHTML = `<p>${s.suggestion}</p><button class="giga-copy-btn">📋 Usar</button>`;
    card.querySelector(".giga-copy-btn").addEventListener("click", () => copyToInput(s.suggestion));
    container.appendChild(card);
  });
}

// Renderiza sugestões vindas da IA Gemini
function renderAISuggestions(suggestions, errorMsg = null, loading = false) {
  const container = document.getElementById("giga-ai-list");
  const status = document.getElementById("giga-ai-status");
  if (!container) return;
  container.innerHTML = "";

  if (loading) {
    if (status) status.textContent = "🟡";
    container.innerHTML = `<p class="giga-loading">⏳ Analisando com IA...</p>`;
    return;
  }

  if (errorMsg) {
    if (status) status.textContent = "🔴";
    container.innerHTML = `<p class="giga-empty">${errorMsg}</p>`;
    return;
  }

  if (!suggestions || suggestions.length === 0) {
    if (status) status.textContent = "🟡";
    container.innerHTML = `<p class="giga-empty">Sem sugestões no momento.</p>`;
    return;
  }

  if (status) status.textContent = "🟢";
  suggestions.forEach(s => {
    const card = document.createElement("div");
    card.className = "giga-ai-card";
    card.innerHTML = `
      <p class="giga-ai-reason">💬 ${s.reason}</p>
      <p class="giga-ai-text">${s.text}</p>
      <button class="giga-copy-btn">📋 Usar</button>
    `;
    card.querySelector(".giga-copy-btn").addEventListener("click", () => copyToInput(s.text));
    container.appendChild(card);
  });
}

function updateLastMessage(text) {
  const el = document.getElementById("giga-msg-text");
  if (el) el.textContent = text || "Aguardando mensagem...";
}

function copyToInput(text) {
  const inputSelectors = [
    'textarea[placeholder*="mensagem"]',
    'textarea[placeholder*="message"]',
    'div[contenteditable="true"]',
    '.chat-input textarea',
    'textarea'
  ];
  let inputEl = null;
  for (const sel of inputSelectors) {
    inputEl = document.querySelector(sel);
    if (inputEl) break;
  }
  if (inputEl) {
    inputEl.focus();
    if (inputEl.tagName === "TEXTAREA" || inputEl.tagName === "INPUT") {
      inputEl.value = text;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      inputEl.textContent = text;
      inputEl.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    showToast("✅ Texto inserido no campo!");
  } else {
    navigator.clipboard.writeText(text).then(() => showToast("📋 Copiado!"));
  }
}

function showToast(msg) {
  let toast = document.getElementById("giga-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "giga-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}
