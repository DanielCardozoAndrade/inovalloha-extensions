(function() {
    // ==========================================
    // CONFIGURAÇÃO DE SEGURANÇA (GATEKEEPER)
    // ==========================================
    const CHAVE_MESTRA = "INOVA99X"; 
    
    const url = window.location.href;
    const ehPaginaCliente = url.includes("/cliente/") || url.includes("/customer/") || url.includes("destino=%2Fcliente");

    // ==========================================
    // SISTEMA DE RELATÓRIO E LOGS (HISTÓRICO)
    // ==========================================
    const CentralRelatorio = {
        registrar(cliente, status, msg) {
            try {
                let logs = JSON.parse(localStorage.getItem('INOVALLOHA_LOGS') || '[]');
                logs.push({
                    data: new Date().toLocaleTimeString(),
                    cliente: cliente,
                    status: status,
                    detalhe: msg
                });
                localStorage.setItem('INOVALLOHA_LOGS', JSON.stringify(logs));
            } catch (e) { console.error("Erro ao salvar log:", e); }
        },
        gerarTXT() {
            let logs = JSON.parse(localStorage.getItem('INOVALLOHA_LOGS') || '[]');
            if (logs.length === 0) return alert("Nenhum dado para exportar.");
            
            let conteudo = "=== RELATÓRIO CONSOLIDADO INOVALLOHA CORE ===\n";
            conteudo += `Gerado em: ${new Date().toLocaleString()}\n`;
            conteudo += "--------------------------------------------\n\n";
            
            logs.forEach(l => {
                conteudo += `[${l.data}] Cliente ID: ${l.cliente}\n`;
                conteudo += `STATUS: ${l.status}\n`;
                conteudo += `OBS: ${l.detalhe}\n`;
                conteudo += "--------------------------------------------\n";
            });
            
            const blob = new Blob([conteudo], { type: 'text/plain' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `Relatorio_Geral_Sync.txt`;
            link.click();
            if(confirm("Deseja limpar o histórico após o download?")) localStorage.removeItem('INOVALLOHA_LOGS');
        }
    };

    // ==========================================
    // 1. MÓDULO ROBÔ: FLUXO NA PÁGINA DO CLIENTE
    // ==========================================
    if (ehPaginaCliente) {
        const dispararClique = (el) => {
            if (!el) return;
            ['mousedown', 'mouseup', 'click'].forEach(t => 
                el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }))
            );
        };

        const aguardarElemento = (seletorFunc, timeout = 20000) => {
            return new Promise((resolve, reject) => {
                const start = Date.now();
                const interval = setInterval(() => {
                    const el = seletorFunc();
                    if (el && el.offsetParent !== null) {
                        clearInterval(interval);
                        resolve(el);
                    }
                    if (Date.now() - start > timeout) {
                        clearInterval(interval);
                        reject("Timeout");
                    }
                }, 150);
            });
        };

        async function executarWorkflow() {
            let clienteID = url.split('/').pop() || "Desconhecido";
            try {
                // Passo 1: Sync de Contatos
                const btnSync = await aguardarElemento(() => {
                    const titulos = document.querySelectorAll('h1.title.is-4');
                    let found = null;
                    titulos.forEach(t => { if(t.innerText.includes("Contatos")) found = t.closest('.columns')?.querySelector('button'); });
                    return found;
                });
                dispararClique(btnSync);

                // Passo 2: Capturar Número
                const numero = await aguardarElemento(() => {
                    const spans = document.querySelectorAll('span[data-v-7b3d46a8]');
                    for (let s of spans) if (s.innerText.includes("(") && s.innerText.includes("-")) return s.innerText.trim();
                    return null;
                });

                // Passo 3: Adicionar Whatsapp
                const btnAdd = await aguardarElemento(() => Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes("Adicionar Whatsapp")));
                dispararClique(btnAdd);

                // Passo 4: Input e Salvar
                const input = await aguardarElemento(() => document.querySelector('input[name="contato"]'));
                input.value = numero;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                
                const btnSalvar = await aguardarElemento(() => Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes("Salvar")));
                dispararClique(btnSalvar);

                // Passo 5: Confirmação Final
                const btnFinal = await aguardarElemento(() => {
                    return Array.from(document.querySelectorAll('button.is-success')).find(b => {
                        const t = b.innerText.toLowerCase();
                        return (t.includes("sim") || t.includes("adicionar")) && !t.includes("salvar");
                    });
                });

                await new Promise(r => setTimeout(r, 1000));
                dispararClique(btnFinal);
                
                CentralRelatorio.registrar(clienteID, "SUCESSO", `Vinculado: ${numero}`);
            } catch (e) {
                CentralRelatorio.registrar(clienteID, "FALHA", "Erro no processamento automático.");
            }
        }
        setTimeout(executarWorkflow, 3000);
        return; 
    }

    // ==========================================
    // 2. MÓDULO DASHBOARD: UI/UX & MOTOR
    // ==========================================
    if (url.includes("/vendas") || url.includes("dashboard") || url.includes("/home")) {
        
        const style = document.createElement('style');
        style.textContent = `
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap');
            #box-inovalloha {
                position: fixed; top: 15px; right: 15px; z-index: 999999;
                background: #0a0a0a; padding: 30px; border-radius: 20px;
                border: 2px solid #ff0055; width: 340px; color: white;
                font-family: 'Inter', sans-serif; box-shadow: 0 15px 60px rgba(0,0,0,0.9);
                transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            .inp-core { width: 100%; padding: 14px; margin-bottom: 10px; border-radius: 10px; border: 1px solid #222; background: #111; color: white; outline: none; box-sizing: border-box; }
            .btn-core { width: 100%; padding: 16px; background: #ff0055; border: none; color: white; font-weight: 800; cursor: pointer; border-radius: 10px; transition: 0.3s; margin-top: 5px; text-transform: uppercase; letter-spacing: 1px; }
            .btn-core:hover { transform: translateY(-2px); filter: brightness(1.2); }
            #st-msg { margin-top: 20px; font-size: 12px; color: #ff0055; text-align: center; font-weight: bold; letter-spacing: 0.5px; }
            #btn-flutuante { position: fixed; bottom: 30px; right: 30px; z-index: 99999; padding: 18px 35px; background: #00c6ff; color: white; border: none; border-radius: 50px; font-weight: 800; cursor: pointer; box-shadow: 0 10px 30px rgba(0,198,255,0.4); }
        `;
        document.head.appendChild(style);

        const div = document.createElement('div');
        div.id = 'box-inovalloha';
        div.style.display = 'none';
        div.innerHTML = `
            <div id="camada-bloqueio">
                <h3 style="margin:0 0 10px 0; color:#ff0055; text-align:center">SISTEMA RESTRITO</h3>
                <p style="font-size:11px; color:#666; text-align:center; margin-bottom:15px">Insira a Chave Mestra para prosseguir</p>
                <input type="password" id="campo-mestra" class="inp-core" placeholder="••••••••">
                <button id="btn-liberar-agora" class="btn-core">DESBLOQUEAR PAINEL</button>
            </div>
            <div id="corpo-autenticado" style="display:none">
                <h2 style="margin:0 0 5px 0; color:#00c6ff; text-align:center">CORE SYNC V.VIP</h2>
                <p style="font-size:10px; color:#555; text-align:center; margin-bottom:20px">DISTRIBUIÇÃO CONTROLADA</p>
                <input type="email" id="f-email" class="inp-core" placeholder="E-mail Firebase">
                <input type="password" id="f-pass" class="inp-core" placeholder="Senha Firebase">
                <button id="f-start-btn" class="btn-core" style="background:#00c6ff">INICIAR BACKGROUND</button>
                <button id="f-logs-btn" style="background:none; border:1px solid #333; color:#777; margin-top:12px" class="btn-core">📥 BAIXAR RELATÓRIO</button>
                <div id="st-msg">SISTEMA PRONTO.</div>
            </div>
        `;
        document.body.appendChild(div);

        // Lógica de Desbloqueio da Trava Front-end
        document.getElementById('btn-liberar-agora').onclick = () => {
            const digitada = document.getElementById('campo-mestra').value;
            if (digitada === CHAVE_MESTRA) {
                document.getElementById('camada-bloqueio').style.display = 'none';
                document.getElementById('corpo-autenticado').style.display = 'block';
                document.getElementById('box-inovalloha').style.borderColor = "#00c6ff";
            } else { alert("CHAVE INCORRETA. ACESSO NEGADO."); }
        };

        const config = { apiKey: "AIzaSyABLcKkwC5xxTF_E9nwPKMw71INTPEWNDU", authDomain: "inovalloha.firebaseapp.com", projectId: "inovalloha" };

        async function motorPrincipal() {
            const st = document.getElementById('st-msg');
            try {
                if (!firebase.apps.length) firebase.initializeApp(config);
                const u = await firebase.auth().signInWithEmailAndPassword(document.getElementById('f-email').value, document.getElementById('f-pass').value);
                
                st.innerText = "🛰️ BUSCANDO DADOS NO FIRESTORE...";
                const snap = await firebase.firestore().collection("cobranca").doc("acessooperador").collection("NovoScopo").doc(u.user.uid).collection("negociacoes").get();
                
                let links = [];
                snap.forEach(d => {
                    const s = (d.data().statusPagamento || "").toLowerCase();
                    if ((s.includes("nao") || s.includes("não")) && d.data().linkCliente) links.push(d.data().linkCliente);
                });

                if (links.length === 0) { st.innerText = "✅ NENHUMA FATURA PENDENTE."; return; }

                st.innerText = `🚀 INICIANDO CICLO (${links.length} ITENS)...`;
                
                // JANELA ESCRAVA ÚNICA (PRESERVA O FOCO DE DIGITAÇÃO)
                let worker = window.open('about:blank', 'inovalloha_slave', 'width=350,height=350,left=0,top=0');
                window.focus(); 

                for (let i = 0; i < links.length; i++) {
                    st.innerText = `PROCESSANDO: ${i + 1} DE ${links.length}`;
                    worker.location.href = links[i];
                    await new Promise(r => setTimeout(r, 18500)); 
                }
                
                worker.close();
                st.innerText = "🎯 CICLO FINALIZADO COM SUCESSO!";
            } catch (e) { st.innerText = "❌ ERRO: " + e.message; }
        }

        const btnAtivar = document.createElement("button");
        btnAtivar.id = "btn-flutuante";
        btnAtivar.innerHTML = "⚡ CORE SYNC";
        btnAtivar.onclick = () => {
            const painel = document.getElementById('box-inovalloha');
            painel.style.display = painel.style.display === 'none' ? 'block' : 'none';
        };
        
        document.getElementById('f-start-btn').onclick = motorPrincipal;
        document.getElementById('f-logs-btn').onclick = () => CentralRelatorio.gerarTXT();
        document.body.appendChild(btnAtivar);
    }
})();