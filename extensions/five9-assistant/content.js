// ============================================================
// CONTENT SCRIPT - Observa o chat do Five9 em tempo real
// ============================================================

(function () {
  "use strict";

  const CLIENT_SEL  = "div.message.customer .content span";
  const AGENT_SEL   = "div.message.agent .content span";
  const MESSAGE_SEL = "div.message[data-f9-template='ChatMessage']";

  // Textos que indicam mensagem de bot/sistema — ignorar
  const BOT_PATTERNS = [
    /^\s*➡️?\s*🤖/,           // mensagens do bot com emoji robô
    /assistente virtual/i,
    /você está na fila/i,
    /faltam \d+ minutos/i,
    /estamos quase lá/i,
    /será transferido/i,
    /aguarde que você/i,
    /system message/i
  ];

  function isBot(text) {
    return BOT_PATTERNS.some(p => p.test(text));
  }

  // Detecta se o cliente veio transferido pelo bot (última msg antes do atendente é da fila)
  function clienteVeioTransferido() {
    const all = Array.from(document.querySelectorAll(MESSAGE_SEL));
    // Procura a mensagem do bot de fila nas últimas 5 mensagens
    return all.slice(-5).some(msg => {
      const text = msg.querySelector(".content span")?.textContent || "";
      return /faltam \d+ minutos|estamos quase lá|está na fila/i.test(text);
    });
  }

  function getLastClientMessage() {
    const els = document.querySelectorAll(CLIENT_SEL);
    for (let i = els.length - 1; i >= 0; i--) {
      const t = els[i].textContent.trim();
      // Ignora mensagens de bot que aparecem no lado do cliente
      if (t.length > 0 && !isBot(t)) return t;
    }
    return null;
  }

  // Monta conversa com as últimas 8 mensagens — filtra bot/sistema
  window.buildConversation = function buildConversation() {
    const all    = document.querySelectorAll(MESSAGE_SEL);
    const recent = Array.from(all).slice(-8);
    const lines  = [];

    // Detecta nome do atendente para usar linguagem adequada
    const agentNameEl = document.querySelector('.agent-name, .user-name, [class*="agent"], [class*="user"]');
    let agentName = agentNameEl ? agentNameEl.textContent.trim() : "";
    
    // Se não encontrou, tenta pegar do título da página ou outros elementos
    if (!agentName) {
      const titleMatch = document.title.match(/Agent:\s*([^-]+)/);
      if (titleMatch) agentName = titleMatch[1].trim();
    }

    recent.forEach(msg => {
      const isClient  = msg.classList.contains("customer");
      const role      = isClient ? "Cliente" : "Atendente";
      const contentEl = msg.querySelector(".content span");
      const text      = contentEl ? contentEl.textContent.trim() : "";

      // Filtra mensagens vazias e de bot
      if (text.length > 1 && !isBot(text)) {
        lines.push(`${role}: ${text}`);
      }
    });

    // Adiciona contexto se cliente veio transferido
    const transferido = clienteVeioTransferido();
    let header = transferido
      ? "[CONTEXTO: cliente veio transferido pelo bot — pode transferir para setor responsável se não for negociação]\n"
      : "";
    
    // Adiciona informação do gênero do atendente se detectado
    if (agentName) {
      const feminineNames = ['ana', 'maria', 'joana', 'carla', 'paula', 'julia', 'fernanda', 'patricia', 'sandra', 'monica', 'luciana', 'adriana', 'daniela', 'gabriela', 'mariana', 'carolina', 'amanda', 'jessica', 'vanessa', 'priscila', 'camila', 'leticia', 'beatriz', 'larissa', 'natalia', 'renata', 'simone', 'claudia', 'cristina', 'michele', 'andreia', 'sabrina', 'tatiana', 'viviane', 'eliane', 'rosana', 'solange', 'valeria', 'denise', 'karina'];
      const firstName = agentName.toLowerCase().split(' ')[0];
      const isFeminine = feminineNames.some(name => firstName.includes(name));
      
      if (isFeminine) {
        header += `[ATENDENTE: ${agentName} - use linguagem feminina: obrigada, grata, etc]\n`;
      } else {
        header += `[ATENDENTE: ${agentName} - use linguagem masculina: obrigado, grato, etc]\n`;
      }
    }

    return header + lines.join("\n");
  }

  function processNewMessage(text) {
    console.log("[GIGA+] processNewMessage chamado:", text);
    if (!text || text === lastClientMessage) {
      console.log("[GIGA+] Mensagem ignorada (vazia ou duplicada)");
      return;
    }
    lastClientMessage = text;

    updateLastMessage(text);
    renderSuggestions(getSuggestions(text));

    // Só usa IA se estiver habilitada
    if (aiEnabled) {
      const conversation = buildConversation();
      console.log("[GIGA+] Conversa construída:", conversation);
      if (conversation.trim().length > 0) triggerAI(conversation);
    }
  }

  function startObserver() {
    let lastSeen = "";

    // Só dispara quando o CLIENTE envia mensagem nova
    const observer = new MutationObserver((mutations) => {
      // Ignora mutações originadas dentro do painel da extensão
      const panelEl = document.getElementById("giga-assistant-panel");
      if (mutations.every(m => panelEl && panelEl.contains(m.target))) {
        console.log("[GIGA+] Mutação ignorada (dentro do painel)");
        return;
      }

      const els = document.querySelectorAll(CLIENT_SEL);
      if (els.length === 0) return;
      const last = els[els.length - 1].textContent.trim();
      if (last && last !== lastSeen) {
        console.log("[GIGA+] Nova mensagem detectada:", last);
        lastSeen = last;
        processNewMessage(last);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    console.log("[GIGA+] Observer iniciado");

    // Verifica imediatamente ao abrir o chat
    const last = getLastClientMessage();
    if (last) processNewMessage(last);
  }

  function init() {
    createPanel();
    startObserver();

    // Análise manual forçada só se IA estiver habilitada
    document.addEventListener("giga-force-ai", () => {
      if (aiEnabled) {
        const conversation = buildConversation();
        if (conversation.trim().length > 0) {
          const last = getLastClientMessage();
          if (last) updateLastMessage(last);
          triggerAI(conversation);
        } else {
          renderAISuggestions(null, "⚠️ Nenhuma mensagem encontrada. Abra um chat ativo.");
        }
      }
    });

    // Análise automática só se IA estiver habilitada
    setTimeout(() => {
      if (aiEnabled) {
        const conversation = buildConversation();
        if (conversation.trim().length > 0) {
          const last = getLastClientMessage();
          if (last) updateLastMessage(last);
          triggerAI(conversation);
        }
      }
    }, 4000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    setTimeout(init, 2000);
  }
})();
