document.addEventListener('DOMContentLoaded', () => {
    // Cache de seletores
    const elements = {
        form: document.getElementById('negotiation-form'),
        clientName: document.getElementById('client-name'),
        invoicesArea: document.getElementById('invoices-paste-area'),
        totalDebt: document.getElementById('total-debt-value'),
        btnAuto: document.getElementById('btn-auto-data'),
        scriptArea: document.getElementById('generated-script'),
        discountInput: document.getElementById('discount-percentage'),
        discountedVal: document.getElementById('discounted-value'),
        oldestDate: document.getElementById('oldest-invoice-date'),
        oldestDays: document.getElementById('oldest-days-overdue'),
        oldestStatus: document.getElementById('oldest-churn-status'),
        filterContract: document.getElementById('filter-contract'),
        copyBtn: document.getElementById('copy-script-btn'),
        demaisParcelasContainer: document.getElementById('demais-parcelas-container'),
        themeBtn: document.getElementById('theme-switcher'),
        vistaOptions: document.getElementById('vista-options'),
        parceladoOptions: document.getElementById('parcelado-options'),
        addInstallmentBtn: document.getElementById('add-installment-btn'),
        clearBtn: document.getElementById('clear-form-btn'),
        vistaDueDate: document.getElementById('vista-due-date'),
        parcela1DueDate: document.getElementById('parcela-1-due-date')
    };

    let state = { totalDebt: 0, oldestDate: null, oldestDaysOverdue: 0, installmentCount: 2 };

    const formatCurrency = (val) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const getNextBusinessDay = () => {
        let date = new Date();
        date.setDate(date.getDate() + 1);
        while ([0, 6].includes(date.getDay())) date.setDate(date.getDate() + 1);
        return date.toLocaleDateString('pt-BR');
    };

    // Inicializa datas
    const updateDueDates = () => {
        const nextDay = getNextBusinessDay();
        if (elements.vistaDueDate) elements.vistaDueDate.textContent = nextDay;
        if (elements.parcela1DueDate) elements.parcela1DueDate.textContent = nextDay;
    };
    updateDueDates();

    const updateUI = () => {
        elements.totalDebt.textContent = formatCurrency(state.totalDebt);
        const discount = parseFloat(elements.discountInput.value) || 0;
        const finalValue = state.totalDebt * (1 - (discount / 100));
        elements.discountedVal.textContent = formatCurrency(finalValue);
    };

    const parseData = () => {
        const text = elements.invoicesArea.value;
        if (!text) return;
        const lines = text.split('\n').filter(l => l.trim());
        let total = 0;
        let oldest = null;

        lines.forEach(line => {
            const valMatch = line.match(/R\$\s?(\d+[\d.,]*)/);
            if (valMatch) {
                total += parseFloat(valMatch[1].replace(/\./g, '').replace(',', '.'));
            }
            const dateMatch = line.match(/(\d{2}\/\d{2}\/\d{4})/);
            if (dateMatch) {
                const [d, m, y] = dateMatch[1].split('/');
                const dateObj = new Date(y, m - 1, d);
                if (!oldest || dateObj < oldest) oldest = dateObj;
            }
        });

        state.totalDebt = total;
        state.oldestDate = oldest;

        if (oldest) {
            elements.oldestDate.textContent = oldest.toLocaleDateString('pt-BR');
            const diffDays = Math.floor((new Date() - oldest) / (1000 * 60 * 60 * 24));
            state.oldestDaysOverdue = diffDays;
            elements.oldestDays.textContent = diffDays;
            
            let status = "Normal";
            if (diffDays > 90) status = "Última Chance (+90 dias)";
            else if (diffDays >= 61) status = "Churn (61-90 dias)";
            else if (diffDays >= 31) status = "Pré Churn (31-60 dias)";
            else if (diffDays >= 1) status = "Atraso (1-30 dias)";
            
            elements.oldestStatus.textContent = status;
        }
        updateUI();
    };

    // Listeners
    elements.invoicesArea.addEventListener('input', parseData);
    elements.discountInput.addEventListener('input', updateUI);

    // Troca de Abas (Vista/Parcelado)
    document.querySelectorAll('input[name="negotiation-type"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const isParcelado = e.target.value === 'parcelado';
            elements.vistaOptions.classList.toggle('hidden', isParcelado);
            elements.parceladoOptions.classList.toggle('hidden', !isParcelado);
        });
    });

    // Botão + Parcela (FIX)
    elements.addInstallmentBtn.onclick = () => {
        const div = document.createElement('div');
        div.className = 'parcela-item';
        div.style.display = "flex";
        div.style.gap = "5px";
        div.style.marginTop = "5px";
        
        div.innerHTML = `
            <span style="font-size: 11px; min-width: 25px;">${state.installmentCount}ª:</span>
            <input type="number" step="0.01" placeholder="Valor" class="installment-value" style="width: 70px;">
            <input type="text" placeholder="Data" class="installment-due-date" style="width: 85px;">
            <button type="button" class="btn-del" style="color:red; background:none; border:none; cursor:pointer;">X</button>
        `;

        div.querySelector('.btn-del').onclick = () => {
            div.remove();
            state.installmentCount--;
        };

        elements.demaisParcelasContainer.appendChild(div);
        state.installmentCount++;
    };

    // Automação Turbo com Kill Switch
    elements.btnAuto.onclick = async () => {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            elements.btnAuto.textContent = "⏳ PROCESSANDO...";
            elements.btnAuto.disabled = true;

            chrome.tabs.sendMessage(tab.id, { 
                action: "INICIAR_AUTOMACAO", 
                contrato: elements.filterContract.value.trim() 
            }, (res) => {
                // Se der erro ou não responder (causando o erro que você viu)
                if (chrome.runtime.lastError || !res || res.status === "ERRO") {
                    elements.btnAuto.textContent = "❌ ERRO: RECARREGUE O AIR";
                    elements.btnAuto.disabled = false;
                    return;
                }

                elements.clientName.value = res.nome;
                elements.invoicesArea.value = res.faturas;
                parseData();
                elements.form.dispatchEvent(new Event('submit'));
                
                setTimeout(() => {
                    chrome.tabs.sendMessage(tab.id, { 
                        action: "AUTOMATIZAR_PROTOCOLO",
                        script: elements.scriptArea.value,
                        contrato: elements.filterContract.value.trim()
                    });
                    elements.btnAuto.textContent = "✅ CONCLUÍDO";
                }, 400); 
            });
        } catch (e) {
            elements.btnAuto.textContent = "❌ FALHA";
            elements.btnAuto.disabled = false;
        }
    };

    // Geração do Script
    elements.form.onsubmit = (e) => {
        e.preventDefault();
        parseData();
        const tipo = document.querySelector('input[name="negotiation-type"]:checked')?.value || 'desconto';
        const canal = document.querySelector('input[name="contact-channel"]:checked')?.value || 'VOZ';
        const nome = elements.clientName.value.toUpperCase() || '[NOME]';
        const proxVenc = getNextBusinessDay();

        let script = `NEGOCIAÇÃO EFETUADA Com: ${nome}\nCANAL: ${canal}\n\n`;
        script += `Faturas:\n${elements.invoicesArea.value}\n\n`;
        script += `Total: ${elements.totalDebt.textContent} | Final: ${elements.discountedVal.textContent}\n`;

        if (tipo === 'desconto') {
            script += `Acordo: À VISTA para ${proxVenc}.\n`;
        } else {
            const p1 = document.getElementById('parcela-1-valor').value || "0";
            script += `Acordo: PARCELADO\n1ª: R$ ${p1} para ${proxVenc}\n`;
            elements.demaisParcelasContainer.querySelectorAll('.parcela-item').forEach((item, idx) => {
                const v = item.querySelector('.installment-value').value || "0";
                const d = item.querySelector('.installment-due-date').value || "[DATA]";
                script += `${idx + 2}ª: R$ ${v} para ${d}\n`;
            });
        }
        script += `\nStatus: ${elements.oldestStatus.textContent}\nConfirmados dados e cliente ciente das condições.`;
        elements.scriptArea.value = script;
    };

    elements.copyBtn.onclick = () => {
        navigator.clipboard.writeText(elements.scriptArea.value);
        elements.copyBtn.textContent = 'Copiado!';
        setTimeout(() => elements.copyBtn.textContent = 'Copiar', 1000);
    };

    elements.themeBtn.onclick = () => {
        document.body.classList.toggle('dark-theme');
    };

    elements.clearBtn.onclick = () => { if(confirm("Limpar?")) location.reload(); };
});