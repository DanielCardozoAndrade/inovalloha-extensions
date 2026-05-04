// ============================================================
// BACKGROUND SERVICE WORKER - GIGA+ Assistant
// ============================================================

// Mantém o service worker acordado respondendo pings
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

  // Ping de keepalive — responde imediatamente
  if (request.type === "PING") {
    sendResponse({ alive: true });
    return true;
  }

  if (request.type !== "GROQ_REQUEST") return true;

  const { apiKey, model, systemPrompt, conversation } = request;

  fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: `Conversa:\n${conversation}\n\nQual mensagem enviar agora?` }
      ],
      temperature: 0.4,
      max_tokens: 200,
      response_format: { type: "json_object" }
    })
  })
  .then(async res => {
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 429) {
        sendResponse({ success: false, rateLimited: true });
        return;
      }
      sendResponse({ success: false, error: data?.error?.message || `HTTP ${res.status}` });
      return;
    }

    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) {
      sendResponse({ success: false, error: "Resposta vazia da API" });
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const item   = parsed.suggestion || (parsed.suggestions?.[0]) || null;
      sendResponse({ success: true, item });
    } catch (e) {
      sendResponse({ success: false, error: "JSON inválido: " + raw.substring(0, 60) });
    }
  })
  .catch(err => {
    sendResponse({ success: false, error: err.message });
  });

  return true; // mantém canal aberto para resposta assíncrona
});
