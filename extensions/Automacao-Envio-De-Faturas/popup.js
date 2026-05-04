// -------------------------
// CONFIGURAÇÕES INICIAIS
// -------------------------

// Removida a linha "const auth = ..." para evitar o erro de duplicidade.
// O 'auth' já vem do seu arquivo firebase.js anterior.

// -------------------------
// FUNÇÕES DE UI (DIDÁTICAS & VISUAIS)
// -------------------------

const log = (msg) => {
  const div = document.getElementById("log");
  if (!div) return;

  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const entry = document.createElement("div");
  entry.style.borderLeft = "2px solid #4fd1c5";
  entry.style.paddingLeft = "8px";
  entry.style.marginBottom = "6px";
  entry.style.animation = "slideInRight 0.3s ease"; // Transição lateral
  entry.innerHTML = `<span style="color: #4fd1c5; font-size: 10px;">${time}</span><br>${msg}`;
  
  div.appendChild(entry);
  div.scrollTop = div.scrollHeight;
};

const loginMsg = (msg, isError = true) => {
  const msgDiv = document.getElementById("login-msg");
  msgDiv.style.color = isError ? "#ff4d4d" : "#2ecc71";
  msgDiv.innerText = msg;
  msgDiv.style.animation = "shake 0.4s ease"; 
};

// -------------------------
// LOGIN FIREBASE (CORRIGIDO)
// -------------------------
document.getElementById("btn-login").onclick = async () => {
  const btn = document.getElementById("btn-login");
  const email = document.getElementById("email").value;
  const senha = document.getElementById("senha").value;

  if (!email || !senha) {
    loginMsg("⚠️ Preencha os campos para prosseguir");
    return;
  }

  const originalText = btn.innerHTML;
  btn.innerHTML = `<span class="spinner">⏳</span> Autenticando...`;
  btn.style.pointerEvents = "none";

  try {
    await auth.signInWithEmailAndPassword(email, senha);
    
    const loginForm = document.getElementById("login-form");
    loginForm.style.opacity = "0";
    
    setTimeout(() => {
      loginForm.style.display = "none";
      
      // Garante que o período personalizado comece ESCONDIDO ao logar
      document.getElementById("periodo-personalizado").style.display = "none";
      document.getElementById("periodo").value = "todos"; // Reseta o select para o padrão
      
      const autoSection = document.getElementById("automation");
      autoSection.style.display = "block";
      autoSection.classList.add("fade-in");
      
      log("🎉 Bem-vindo! Sistema pronto para operar.");
    }, 400);

  } catch (error) {
    loginMsg("❌ Acesso negado. Verifique seus dados.");
    btn.innerHTML = originalText;
    btn.style.pointerEvents = "auto";
  }
};

let relatorioExecucao = [];

// -------------------------
// LOGOUT
// -------------------------
document.getElementById("logout").onclick = async () => {
  log("Encerrando sessão com segurança...");
  try {
    await auth.signOut();
    // Efeito de fade out antes de recarregar
    document.body.style.opacity = "0";
    document.body.style.transition = "opacity 0.5s ease";
    setTimeout(() => window.location.reload(), 500);
  } catch (error) {
    window.location.reload();
  }
};

// -------------------------
// CONTROLE DE INTERFACE
// -------------------------

// -------------------------
// CONTROLE DE INTERFACE (REVISADO)
// -------------------------
document.getElementById("periodo").onchange = (e) => {
  const pPersonalizado = document.getElementById("periodo-personalizado");
  // Se for personalizado, usa flex (ou block), se não, esconde totalmente
  if (e.target.value === "personalizado") {
    pPersonalizado.style.display = "flex";
    pPersonalizado.classList.add("fade-in");
  } else {
    pPersonalizado.style.display = "none";
  }
};

// Botão Iniciar com Feedback Visual
document.getElementById("iniciar").onclick = function() {
  const btn = this;
  if(btn.classList.contains("running")) return;

  btn.classList.add("running");
  btn.innerHTML = `<span class="spinner">⚙️</span> Processando faturas...`;
  btn.style.backgroundColor = "#2d3748";
  
  log("🔍 Buscando faturas pendentes...");
  
  // Aqui entraria sua lógica de automação
  // Exemplo de log didático:
  setTimeout(() => log("📡 Conexão com Air Sumicity estabelecida."), 1000);
};



// -------------------------
// FUNÇÕES DE AUTOMAÇÃO
// -------------------------
async function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// Espera até o elemento com o texto aparecer
async function waitForText(selector, text, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = [...document.querySelectorAll(selector)].find(e => e.innerText.includes(text));
    if (el) return el;
    await wait(200);
  }
  throw new Error(`Elemento "${text}" não encontrado`);
}

// Função que será injetada na aba do cliente



async function enviarFaturaCliente() {

  const wait = ms => new Promise(r => setTimeout(r, ms));

  const waitForText = async (selector, text, timeout = 15000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = [...document.querySelectorAll(selector)]
        .find(e => e.innerText && e.innerText.includes(text));
      if (el) return el;
      await wait(300);
    }
    throw new Error(`Elemento "${text}" não encontrado`);
  };

  const waitForSelector = async (selector, timeout = 15000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = document.querySelector(selector);
      if (el) return el;
      await wait(300);
    }
    throw new Error(`Selector "${selector}" não encontrado`);
  };

  // 🔎 Pega número do contrato
  const contratoMatch = document.body.innerText.match(/Contrato\s*(?:N[ºo]?|No)?\s*(\d+)/i);
  const contrato = contratoMatch ? contratoMatch[1] : 'desconhecido';

  try {

    // 🔥 Garante que a tela do cliente carregou primeiro
    await waitForText("body", "Financeiro");

    // 1️⃣ Financeiro
    const abaFinanceiro = await waitForText('.tabs li', 'Financeiro');
    abaFinanceiro.click();

    // 2️⃣ Boletos em Aberto (espera existir após clicar em Financeiro)
    const btnBoletos = await waitForText('button', 'Boletos em Aberto');
    btnBoletos.click();

    // 3️⃣ SMS e e-mail (espera a lista carregar)
    const btnSMS = await waitForText('button', ' e-mail');
    btnSMS.click();

    // 4️⃣ WhatsApp
    const btnWhats = await waitForText('button', 'WHATSAPP');
    btnWhats.click();

    // 5️⃣ Espera modal abrir
    const modal = await waitForSelector('.modal-card', 10000);

    const btnEnviar = [...modal.querySelectorAll('button')]
      .find(b => b.innerText && b.innerText.includes('Enviar'));

    if (!btnEnviar) {
      throw new Error('Botão "Enviar" não encontrado no modal');
    }

    btnEnviar.click();

    // 🔥 Espera confirmação de envio (melhor que delay fixo)
    await waitForText("body", "Enviado", 5000).catch(() => {});

    return { contrato, status: "✅ Enviado" };

  } catch (err) {
    return { contrato, status: `❌ Falhou (${err.message})` };
  }
}






// -------------------------
// ESCUTAR MENSAGENS DA ABA
// -------------------------

function calcularPeriodo(tipo) {

  const hoje = new Date();
  let inicio, fim;

  switch (tipo) {

    case "hoje":
      inicio = new Date(hoje.setHours(0,0,0,0));
      fim = new Date(hoje.setHours(23,59,59,999));
      break;

    case "ontem":
      const ontem = new Date();
      ontem.setDate(ontem.getDate() - 1);
      inicio = new Date(ontem.setHours(0,0,0,0));
      fim = new Date(ontem.setHours(23,59,59,999));
      break;

    case "personalizado":
      const dataInicio = document.getElementById("dataInicio").value;
      const dataFim = document.getElementById("dataFim").value;

      if (!dataInicio || !dataFim) {
        throw new Error("Datas não preenchidas");
      }

      inicio = new Date(`${dataInicio}T00:00:00`);
      fim = new Date(`${dataFim}T23:59:59`);
      break;

    default:
      throw new Error("Tipo de período inválido");
  }

  return {
    inicio,
    fim
  };
}




// -------------------------
// INICIAR AUTOMAÇÃO
// -------------------------
document.addEventListener("DOMContentLoaded", () => {

  const btnIniciar = document.getElementById("iniciar");
  const selectPeriodo = document.getElementById("periodo");

  btnIniciar.onclick = async () => {

    const user = auth.currentUser;

    if (!user) {
      log("❌ Nenhum usuário logado");
      return;
    }

    const operadorId = user.uid;
    const tipoPeriodo = selectPeriodo.value;

    log(`🔍 Buscando clientes para operador ${operadorId}...`);

    try {

      // 1️⃣ Query base
      let query = db
        .collection(`cobranca/acessooperador/NovoScopo/${operadorId}/negociacoes`)
        .where("statusPagamento", "==", "Não pagou a fatura");

      // 2️⃣ Filtro de período (agora seguro)
      if (tipoPeriodo !== "todos") {

        const periodo = calcularPeriodo(tipoPeriodo);

        // 🔥 Validação forte
        if (
          !periodo ||
          !(periodo.inicio instanceof Date) ||
          !(periodo.fim instanceof Date) ||
          isNaN(periodo.inicio.getTime()) ||
          isNaN(periodo.fim.getTime())
        ) {
          log("❌ Período inválido. Verifique as datas.");
          return;
        }

        console.log("inicio:", periodo.inicio);
        console.log("fim:", periodo.fim);

      const inicioTimestamp = firebase.firestore.Timestamp.fromDate(periodo.inicio);
      const fimTimestamp = firebase.firestore.Timestamp.fromDate(periodo.fim);

          query = query
          .where("dataHora", ">=", inicioTimestamp)
          .where("dataHora", "<=", fimTimestamp);

      }

      // 3️⃣ Executa query
      const snap = await query.get();

      if (snap.empty) {
        log("⚠️ Nenhum cliente com status: Não pagou a fatura");
        return;
      }

      const clientes = [];

      snap.forEach(doc => {
        const data = doc.data();
        clientes.push({ id: doc.id, ...data });
        log(`🗂 Negociação ID=${doc.id}`);
      });

      log(`👥 Total de negociações encontradas: ${clientes.length}`);

      // 🔥 Processamento sequencial
      for (const c of clientes) {

        if (!c.linkCliente) {
          log(`⚠️ Negociação ${c.contrato || c.id} não tem linkCliente`);
          continue;
        }

        log(`➡ Abrindo cliente: ${c.linkCliente}`);
        await processarAba(c);
      }

      log("✅ Processo finalizado");
      baixarRelatorioTXT();

    } catch (erro) {
      log(`❌ Erro geral: ${erro.message}`);
      console.error(erro);
    }

  };

});


// =====================================================
// 🔥 FUNÇÃO RESPONSÁVEL POR CONTROLAR A ABA
// =====================================================

function processarAba(cliente) {

  return new Promise((resolve) => {

    chrome.tabs.create({ url: cliente.linkCliente, active: false }, (tab) => {

      if (chrome.runtime.lastError || !tab?.id) {
        log(`❌ Erro ao criar aba: ${chrome.runtime.lastError?.message || "Aba inválida"}`);
        resolve();
        return;
      }

      let finalizado = false;

      const finalizar = () => {
        if (finalizado) return;
        finalizado = true;

        try { chrome.tabs.remove(tab.id); } catch(e){}
        resolve();
      };

      // 🔥 Timeout de segurança (20 segundos)
      const timeout = setTimeout(() => {
        const contrato = cliente.contrato || cliente.id;

        log(`⏳ Timeout no contrato ${contrato}`);

          relatorioExecucao.push({
          id: cliente.id,
          contrato,
          link: cliente.linkCliente,
          status: "⏳ Timeout",
          data: new Date().toLocaleString()
          });
        chrome.tabs.onUpdated.removeListener(listener);
        finalizar();
      }, 20000);

      const listener = (tabId, changeInfo) => {

        if (tabId === tab.id && changeInfo.status === "complete") {

          chrome.tabs.onUpdated.removeListener(listener);
          clearTimeout(timeout);

          chrome.scripting.executeScript(
            {
              target: { tabId: tab.id },
              func: enviarFaturaCliente
            },
            (results) => {

              if (chrome.runtime.lastError) {
                const erroMsg = chrome.runtime.lastError.message;

              log(`❌ Erro no contrato ${cliente.contrato || cliente.id}: ${erroMsg}`);

              relatorioExecucao.push({
              id: cliente.id,
              contrato: cliente.contrato || cliente.id,
              link: cliente.linkCliente,
              status: "❌ Falha técnica",
              erro: erroMsg,
              data: new Date().toLocaleString()
              });
              
              }
              else if (!results?.[0]?.result) {
                log(`⚠️ Script executado sem retorno`);
              }
              else {
                const result = results[0].result;
                log(`📄 Contrato ${result.contrato}: ${result.status}`);

                  relatorioExecucao.push({
                  id: cliente.id,
                  contrato: result.contrato || cliente.contrato || "desconhecido",
                  link: cliente.linkCliente,
                  status: result.status,
                  data: new Date().toLocaleString()
                  });
              }

              finalizar();
            }
          );
        }
      };

      chrome.tabs.onUpdated.addListener(listener);

    });

  });

}

function baixarRelatorioTXT() {

  if (relatorioExecucao.length === 0) {
    log("⚠️ Nenhum dado para gerar relatório.");
    return;
  }

  let texto = `
RELATÓRIO DE PROCESSAMENTO
==========================
Data da execução: ${new Date().toLocaleString()}

Total de registros: ${relatorioExecucao.length}

`;

  relatorioExecucao.forEach((r, index) => {
    texto += `
------------------------------------------
Registro #${index + 1}
ID: ${r.id}
Contrato: ${r.contrato}
Link: ${r.link}
Status: ${r.status}
Erro: ${r.erro || "Nenhum"}
Data: ${r.data}
------------------------------------------
`;
  });

  const blob = new Blob([texto], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `relatorio_${Date.now()}.txt`;
  a.click();

  URL.revokeObjectURL(url);

  log("📥 Relatório TXT gerado com sucesso.");
}
