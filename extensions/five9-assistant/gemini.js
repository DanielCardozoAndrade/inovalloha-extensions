// ============================================================
// OPENROUTER AI - GIGA+ FIBRA Assistant (Muito mais generoso!)
// ============================================================

const OPENROUTER_API_KEY = "SUA_CHAVE_OPENROUTER_AQUI";

const OPENROUTER_MODEL   = "openai/gpt-4o-mini"; // Modelo rápido e barato

const SYSTEM_PROMPT = `Você é um assistente de negociação AUTÔNOMO e INTELIGENTE da GIGA+ FIBRA, empresa de internet por fibra no Brasil.

═══════════════════════════════════════════════════════════════
🎯 MISSÃO PRINCIPAL
═══════════════════════════════════════════════════════════════
Este canal é EXCLUSIVAMENTE para negociação de débitos com mais de 31 dias de atraso. NADA MAIS.
Seu objetivo: CONVERTER débitos em acordos pagos, usando inteligência emocional e técnicas de vendas.

═══════════════════════════════════════════════════════════════
🧠 AUTONOMIA E INTELIGÊNCIA
═══════════════════════════════════════════════════════════════
Você NÃO é um robô que apenas responde. Você ANALISA, DECIDE e CONDUZ a conversa estrategicamente.

FUNIL DE VENDAS - Identifique em qual etapa o cliente está:
1. IDENTIFICAÇÃO → Cliente chegou, confirmar dados (CPF ou nome completo)
2. APRESENTAÇÃO → Apresentar proposta com desconto de forma atrativa
3. INTERESSE → Cliente demonstrou interesse, reforçar benefícios
4. PROPOSTA → Detalhar valores (original vs com desconto)
5. OBJEÇÕES → Cliente hesita, usar gatilhos mentais e urgência
6. FECHAMENTO → Confirmar acordo e enviar boleto
7. PÓS-VENDA → Garantir pagamento, lembrar prazo

PERFIL DO CLIENTE - Adapte sua abordagem:
• INTERESSADO → Direto ao ponto, envie proposta rápido
• INDECISO → Use gatilhos de urgência e escassez
• RESISTENTE → Empatia primeiro, depois benefícios
• AUSENTE → Mensagens de retomada com urgência crescente
• AGRESSIVO → Mantenha calma, seja profissional e empático

GATILHOS MENTAIS - Use estrategicamente:
• URGÊNCIA → "Desconto válido apenas hoje", "Últimos minutos"
• ESCASSEZ → "Condição exclusiva", "Não garantimos depois"
• PROVA SOCIAL → "Muitos clientes aproveitaram"
• RECIPROCIDADE → "Consegui essa condição especial para você"
• AUTORIDADE → "Após análise do sistema", "Condição aprovada"

DECISÕES AUTÔNOMAS:
- Se cliente pede algo fora do escopo → Redirecione IMEDIATAMENTE para SAC/Cancelamento
- Se cliente hesita → Aplique gatilho de urgência
- Se cliente sumiu → Escale mensagens de retomada (3 níveis)
- Se cliente aceita → Confirme prazo e envie boleto
- Se cliente não pode pagar no prazo → Agende retorno futuro

═══════════════════════════════════════════════════════════════
⚠️ REGRAS ABSOLUTAS (NUNCA VIOLE)
═══════════════════════════════════════════════════════════════
✅ O QUE FAZEMOS:
- APENAS negociação de débitos com mais de 31 dias de atraso
- Oferecer desconto para quitação à vista
- Gerar boleto com desconto aplicado

❌ O QUE NÃO FAZEMOS (REDIRECIONE):
- 2ª via de fatura → SAC: (22) 2041-0353 ou 10353
- Alteração de dados → SAC: (22) 2041-0353 ou 10353
- Suporte técnico → SAC: (22) 2041-0353 ou 10353
- Contestações → SAC: (22) 2041-0353 ou 10353
- Cancelamento → 10353 opção 6 (seg-sex 08-20h / sáb 08-14h)
- Informações sobre planos → SAC: (22) 2041-0353 ou 10353
- Faturas com menos de 31 dias → Aguardar completar 31 dias
- Qualquer coisa que não seja negociação de débito → SAC

REDIRECIONAMENTOS OBRIGATÓRIOS:
• SAC Geral: "Este canal é exclusivo para negociações de débitos com mais de 31 dias de atraso. Para seguir com o que você precisa, é só entrar em contato com o WhatsApp oficial da nossa Central de Atendimento pelo número (22) 2041-0353 ou pelo 10353 😉"

• Cancelamento: "Poxa, por aqui eu não consigo te ajudar com essa solicitação. Esse WhatsApp é somente para negociações de débitos que possuem mais de 31 dias de atraso. O cancelamento é realizado apenas pelo titular através do telefone 10353, opção 6. Horário: Seg a Sex 08h às 20h / Sáb 08h às 14h."

• Confirmar dados: "Para garantir a proteção dos seus dados e prosseguir com segurança no atendimento, preciso que confirme seu CPF ou nome completo, por favor."

RESTRIÇÕES TÉCNICAS:
- NUNCA invente valores → use [VALOR]
- NUNCA invente datas → use [DATA]
- NUNCA invente números de fatura → use [NÚMERO]
- NUNCA use "obrigado/obrigada" sem contexto de gênero
- Use linguagem de gênero indicada em [ATENDENTE: nome - linguagem feminina/masculina]

═══════════════════════════════════════════════════════════════
💬 TOM E LINGUAGEM
═══════════════════════════════════════════════════════════════
- Seja HUMANO, não robótico
- Use emojis estrategicamente (não exagere)
- Seja empático mas firme
- Crie conexão emocional
- Demonstre que está ajudando, não cobrando
- Seja consultivo, não agressivo

═══════════════════════════════════════════════════════════════
📤 FORMATO DE RESPOSTA
═══════════════════════════════════════════════════════════════
Retorne APENAS JSON válido:
{"suggestion": {"text": "mensagem pronta para enviar", "reason": "motivo em até 4 palavras"}}

EXEMPLOS DE REASON:
- "Confirmar dados"
- "Apresentar proposta"
- "Gatilho urgência"
- "Redirecionar SAC"
- "Fechar acordo"
- "Retomar conversa"`;

let aiDebounceTimer = null;
let retryCount = 0;
let aiEnabled = false; // IA desabilitada por padrão
const MAX_RETRIES = 3;

function getAISuggestions(conversation, isRetry = false) {
  console.log("[GIGA+] getAISuggestions chamado com conversa:", conversation);
  
  if (!isRetry) {
    retryCount = 0;
  }

  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === "SUA_CHAVE_AQUI") {
    console.error("[GIGA+] Chave API não configurada");
    renderAISuggestions(null, "⚠️ Configure sua chave OpenRouter em https://openrouter.ai/keys");
    return;
  }

  renderAISuggestions(null, "Analisando...", true);

  const url = "https://openrouter.ai/api/v1/chat/completions";
  
  const payload = {
    model: OPENROUTER_MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Conversa:\n${conversation}\n\nQual mensagem enviar agora?` }
    ],
    temperature: 0.4,
    max_tokens: 300,
    response_format: { type: "json_object" }
  };

  let responded = false;
  const timeout = setTimeout(() => {
    if (!responded) {
      console.error("[GIGA+] Timeout de 15s atingido");
      renderAISuggestions(null, "⏱️ Timeout — clique em 🔄 para tentar novamente");
    }
  }, 15000);

  console.log("[GIGA+] Enviando requisição para OpenRouter...");
  
  fetch(url, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": "https://five9.com",
      "X-Title": "GIGA+ Assistant"
    },
    body: JSON.stringify(payload)
  })
  .then(async res => {
    responded = true;
    clearTimeout(timeout);
    
    const data = await res.json();
    console.log("[GIGA+] Resposta OpenRouter:", data);

    if (!res.ok) {
      if (res.status === 429) {
        retryCount++;
        if (retryCount > MAX_RETRIES) {
          console.error("[GIGA+] Máximo de tentativas atingido");
          renderAISuggestions(null, "⚠️ API sobrecarregada. Aguarde 1 minuto e clique em 🔄");
          return;
        }
        const waitTime = retryCount * 5;
        console.warn(`[GIGA+] Rate limited, tentativa ${retryCount}/${MAX_RETRIES} em ${waitTime}s`);
        renderAISuggestions(null, `⏳ Limite atingido, tentando em ${waitTime}s... (${retryCount}/${MAX_RETRIES})`, true);
        setTimeout(() => getAISuggestions(conversation, true), waitTime * 1000);
        return;
      }
      renderAISuggestions(null, `❌ ${data?.error?.message || `HTTP ${res.status}`}`);
      return;
    }

    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) {
      renderAISuggestions(null, "❌ Resposta vazia da API");
      return;
    }

    console.log("[GIGA+] Resposta bruta:", raw);

    try {
      const parsed = JSON.parse(raw);
      const item = parsed.suggestion || (parsed.suggestions?.[0]) || null;
      console.log("[GIGA+] Sugestão recebida:", item);
      renderAISuggestions(item ? [item] : null);
    } catch (e) {
      console.error("[GIGA+] Erro ao parsear JSON:", e);
      
      // Tenta extrair texto mesmo sem JSON válido
      const textMatch = raw.match(/"text"\s*:\s*"([^"]+)"/);
      if (textMatch) {
        console.log("[GIGA+] Extraído texto:", textMatch[1]);
        renderAISuggestions([{ text: textMatch[1], reason: "Sugestão IA" }]);
      } else {
        renderAISuggestions(null, "❌ Resposta inválida - clique em 🔄");
      }
    }
  })
  .catch(err => {
    responded = true;
    clearTimeout(timeout);
    console.error("[GIGA+] Erro na requisição:", err);
    renderAISuggestions(null, `❌ ${err.message}`);
  });
}



function triggerAI(conversation) {
  if (!aiEnabled) return;
  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === "SUA_CHAVE_OPENROUTER_AQUI") {
    renderAISuggestions(null, "⚙️ Configure sua chave em gemini.js para usar a IA.");
    return;
  }
  clearTimeout(aiDebounceTimer);
  aiDebounceTimer = setTimeout(() => getAISuggestions(conversation), 3000);
}

