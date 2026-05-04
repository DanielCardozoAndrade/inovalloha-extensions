// =================================================================
// 1. LÓGICA DO BOTÃO FLUTUANTE (V1.2.9 - Fixed Layout Edition)
// =================================================================

const criarBotaoFlutuante = () => {
    // SEGURANÇA: Remove instâncias órfãs antes de criar novas (Evita duplicação)
    const antigoBotao = document.getElementById('extensao-fab');
    const antigoIframe = document.getElementById('extensao-iframe');
    if (antigoBotao) antigoBotao.remove();
    if (antigoIframe) antigoIframe.remove();

    // Cria o Botão FAB
    const botao = document.createElement('div');
    botao.id = 'extensao-fab';
    
    const urlIcone = chrome.runtime.getURL('icon.png');
    botao.innerHTML = `
        <img src="${urlIcone}" alt="Ícone" style="width:22px; height:22px; pointer-events: none;">
        <span style="pointer-events: none;">InovAlloha Prot</span>
    `;

    // Estilização Fixa - !important para o AIR não sobrescrever e não "empurrar" o body
    botao.style.cssText = `
        position: fixed !important;
        bottom: 25px !important;
        right: 25px !important;
        z-index: 2147483647 !important; 
        background: rgba(0, 195, 255, 0.85) !important; 
        backdrop-filter: blur(10px) !important;
        -webkit-backdrop-filter: blur(10px) !important;
        color: white !important;
        padding: 12px 22px !important;
        border-radius: 50px !important;
        border: 1px solid rgba(255, 255, 255, 0.3) !important;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15) !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        font-family: 'Poppins', sans-serif !important;
        font-weight: 600 !important;
        font-size: 14px !important;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) !important;
        user-select: none !important;
        width: auto !important;
        height: auto !important;
        margin: 0 !important;
    `;

    // Cria o Iframe (Janela do Popup)
    const iframe = document.createElement('iframe');
    iframe.id = 'extensao-iframe';
    iframe.src = chrome.runtime.getURL('popup.html');
    
    // Height fixo e display controlado para não afetar o scroll do body
    iframe.style.cssText = `
        position: fixed !important;
        bottom: 85px !important; 
        right: 25px !important;
        width: 420px !important;
        height: 650px !important;
        border: none !important;
        border-radius: 20px !important;
        box-shadow: 0 15px 45px rgba(0, 0, 0, 0.3) !important;
        z-index: 2147483646 !important;
        display: none !important;
        background: transparent !important;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) !important;
        opacity: 0 !important;
        transform: translateY(30px) scale(0.9) !important;
        pointer-events: none !important;
        margin: 0 !important;
    `;

    // Efeitos de Hover
    botao.onmouseover = () => { 
        botao.style.transform = 'scale(1.08) translateY(-3px)';
        botao.style.backgroundColor = 'rgba(0, 163, 217, 0.95)'; 
    };
    botao.onmouseout = () => { 
        botao.style.transform = 'scale(1) translateY(0)';
        botao.style.backgroundColor = 'rgba(0, 195, 255, 0.85)'; 
    };

    // Lógica de Abrir/Fechar
    botao.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const estaVisivel = iframe.style.display === 'block';
        if (estaVisivel) {
            iframe.style.opacity = '0';
            iframe.style.transform = 'translateY(30px) scale(0.9)';
            iframe.style.pointerEvents = 'none';
            setTimeout(() => { iframe.style.display = 'none'; }, 400);
        } else {
            iframe.style.display = 'block';
            setTimeout(() => {
                iframe.style.opacity = '1';
                iframe.style.transform = 'translateY(0) scale(1)';
                iframe.style.pointerEvents = 'auto';
            }, 10);
        }
    };

    // Inserção direta no último nível do body para evitar herança de layout
    document.documentElement.appendChild(iframe);
    document.documentElement.appendChild(botao);
};

// =================================================================
// 2. UTILITÁRIOS E HELPERS
// =================================================================

const wait = (ms) => new Promise(r => setTimeout(r, ms));

const showToast = (message, type = 'error') => {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed !important; top: 20px !important; right: 20px !important; z-index: 2147483647 !important;
        padding: 15px 25px !important; border-radius: 8px !important; color: white !important;
        font-family: sans-serif !important; font-weight: bold !important; box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
        transition: opacity 0.4s ease !important;
        background: ${type === 'error' ? '#ef4444' : '#22c55e'} !important;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => { 
        toast.style.opacity = '0'; 
        setTimeout(() => toast.remove(), 400); 
    }, 3500);
};

const waitForElement = async (selector, timeout = 5000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        const el = document.querySelector(selector);
        if (el && el.offsetParent !== null) return el;
        await wait(50);
    }
    return null;
};

// =================================================================
// 3. LÓGICA DE EXTRAÇÃO E AUTOMAÇÃO
// =================================================================

async function executarFluxo(contratoAlvo) {
    let nomeCliente = "NÃO ENCONTRADO";
    let faturasTexto = "";

    try {
        if (contratoAlvo) {
            const contratosNaTela = Array.from(document.querySelectorAll('strong, b, span, td'))
                .some(el => el.textContent.trim().includes(contratoAlvo));

            if (!contratosNaTela) {
                showToast(`CONTRATO ${contratoAlvo} NÃO LOCALIZADO!`, 'error');
                return { status: "ERRO", motivo: "CONTRATO_NAO_ENCONTRADO" };
            }
        }

        const tituloReal = Array.from(document.querySelectorAll('h1.title.is-4'))
            .find(el => el.textContent.includes('(') && !el.closest('.column.is-3'));
        
        if (tituloReal) {
            nomeCliente = tituloReal.textContent.trim().replace(/\(\d+\)\s?/, "").trim();
        }

        const abaFinanceiro = Array.from(document.querySelectorAll('.tabs ul li a'))
            .find(a => a.textContent.includes("Financeiro"));

        if (abaFinanceiro && !abaFinanceiro.parentElement.classList.contains('is-active')) {
            abaFinanceiro.click();
            await wait(600);
        }

        const btnAbrirBoletos = Array.from(document.querySelectorAll('span, p'))
            .find(el => el.textContent.includes("Boletos em Aberto"));
        
        if (btnAbrirBoletos) {
            btnAbrirBoletos.click();
            await wait(600);
        }

        const secaoAberto = Array.from(document.querySelectorAll('h3.title.is-5'))
            .find(h3 => h3.textContent.trim().includes("Faturas em Aberto"));

        if (secaoAberto) {
            const container = secaoAberto.closest('.div-m-t') || secaoAberto.parentElement;
            const linhas = container ? container.querySelectorAll('table tbody tr') : [];
            let listaFaturas = [];

            linhas.forEach(linha => {
                const textoLinha = linha.textContent;
                if (contratoAlvo && !textoLinha.includes(contratoAlvo)) return;

                const colunas = linha.querySelectorAll('td');
                let vencimento = "";
                let valor = "";

                colunas.forEach(td => {
                    const label = (td.getAttribute('data-label') || "").toLowerCase();
                    const texto = td.textContent.trim();

                    if (label.includes("vencimento") || texto.match(/\d{2}\/\d{2}\/\d{4}/)) {
                        const dataEncontrada = texto.match(/\d{2}\/\d{2}\/\d{4}/);
                        if (dataEncontrada) vencimento = dataEncontrada[0];
                    }
                    if (label.includes("valor") || texto.includes("R$")) {
                        valor = texto;
                    }
                });

                if (vencimento && valor) {
                    listaFaturas.push(`${vencimento} - ${valor}`);
                }
            });
            
            faturasTexto = listaFaturas.join('\n');
            
            if (contratoAlvo && listaFaturas.length === 0) {
                showToast(`Sem faturas abertas para o contrato ${contratoAlvo}`, 'error');
                return { status: "ERRO", motivo: "SEM_FATURAS" };
            }
        }

        return { status: "SUCESSO", nome: nomeCliente, faturas: faturasTexto };

    } catch (err) {
        showToast("Erro crítico na extração", "error");
        return { status: "ERRO", motivo: err.message };
    }
}

async function preencherESelecionar(inputName, texto) {
    const input = await waitForElement(`input[name="${inputName}"]`);
    if (!input) return;

    input.focus();
    input.value = ""; 
    
    for (let char of texto) {
        input.value += char;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    await wait(800); 
    
    const container = input.closest('.autocomplete') || input.parentElement;
    const dropdownItems = container.querySelectorAll('.dropdown-item');
    
    const opcao = Array.from(dropdownItems).find(el => 
        el.textContent.toUpperCase().includes(texto.toUpperCase())
    );

    if (opcao) {
        opcao.click();
    }
}

async function finalizarChamadoComScript(scriptGerado) {
    try {
        const btnFinalizar = Array.from(document.querySelectorAll('span, a, button'))
            .find(el => el.textContent.trim() === "Finalizar Chamado");
        
        if (!btnFinalizar) return;
        btnFinalizar.click();

        const motivoInput = await waitForElement('input[name="motivo_conclusao"]');
        await wait(2000); 

        await preencherESelecionar('motivo_conclusao', "CLIENTE CIENTE");
        
        const txtObs = document.querySelector('textarea[name="observacao"]');
        if (txtObs) {
            txtObs.focus();
            txtObs.value = scriptGerado;
            
            ['focus', 'input', 'change', 'blur'].forEach(evt => {
                txtObs.dispatchEvent(new Event(evt, { bubbles: true }));
            });

            txtObs.value += " ";
            txtObs.dispatchEvent(new Event('input', { bubbles: true }));
            await wait(100);
            txtObs.value = scriptGerado;
            txtObs.dispatchEvent(new Event('input', { bubbles: true }));
        }

        await wait(1500); 

        const btnSalvar = Array.from(document.querySelectorAll('.modal.is-active button'))
            .find(btn => btn.textContent.includes("Salvar") && !btn.disabled);
            
        if (btnSalvar) {
            btnSalvar.focus();
            btnSalvar.click();
            
            setTimeout(() => {
                const modalAberto = document.querySelector('.modal.is-active');
                if (modalAberto) {
                    const btnRetry = modalAberto.querySelector('button.is-primary');
                    if (btnRetry) btnRetry.click();
                }
            }, 1000);

            showToast("Protocolo enviado!", "success");
        }

    } catch (err) {
        console.error("Erro na finalização:", err);
    }
}

async function preencherProtocolo(scriptParaFinalizar, contratoAlvo) {
    try {
        let btnAbrir = null;

        if (contratoAlvo) {
            const blocosContrato = Array.from(document.querySelectorAll('.column.is-3'))
                .filter(el => el.textContent.includes("Contrato") && el.textContent.includes(contratoAlvo));
            
            if (blocosContrato.length > 0) {
                btnAbrir = Array.from(blocosContrato[0].querySelectorAll('a, span'))
                    .find(el => el.textContent.includes("Abrir Chamado"));
            }
        }

        if (!btnAbrir) {
            btnAbrir = Array.from(document.querySelectorAll('a, span'))
                .find(el => el.textContent.includes("Abrir Chamado"));
        }
        
        if (!btnAbrir) return;
        btnAbrir.click();

        await waitForElement('input[name="classificacao"]');
        
        await preencherESelecionar('classificacao', "SOLICITAÇÃO: FINANCEIRA");
        await preencherESelecionar('fila', "COBRANÇA (EXCLUSIVO) - NEGOCIAÇÃO EFETUADA");

        const btnSubmit = document.querySelector('.modal.is-active button[type="submit"]');
        if (btnSubmit) {
            btnSubmit.click();
            
            let attempts = 0;
            const checkModalClosed = setInterval(async () => {
                const modalAberto = document.querySelector('input[name="classificacao"]');
                attempts++;
                
                if (!modalAberto || attempts > 15) {
                    clearInterval(checkModalClosed);
                    await wait(1500); 
                    await finalizarChamadoComScript(scriptParaFinalizar);
                }
            }, 600);
        }
    } catch (err) {
        showToast("Erro ao abrir protocolo", "error");
    }
}

// Listener de Mensagens
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "INICIAR_AUTOMACAO") {
        executarFluxo(request.contrato).then(sendResponse);
        return true; 
    }
    if (request.action === "AUTOMATIZAR_PROTOCOLO") {
        preencherProtocolo(request.script, request.contrato);
        sendResponse({ status: "iniciado" });
    }
});

// Inicialização Limpa
if (document.readyState === 'complete') {
    criarBotaoFlutuante();
} else {
    window.addEventListener('load', criarBotaoFlutuante);
}