// ============================================================
// SCRIPTS ORGANIZADOS POR CATEGORIA - GIGA+ FIBRA
// ============================================================

// Retorna "Bom dia", "Boa tarde" ou "Boa noite" conforme o horário atual
function getSaudacao() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12)  return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

const SCRIPT_CATEGORIES = {
  "🚀 INICIALIZAÇÃO": [
    {
      id: "boas_vindas",
      get suggestion() { return `${getSaudacao()}! Seja bem-vindo ao setor de negociação da GIGA+ FIBRA! 🚀🐉 Como posso lhe ajudar hoje?\n\nReforço que não consigo ver mensagens marcadas, históricos de conversa e nem áudio 🙃`; },
      label: "Boas-vindas"
    },
    {
      id: "confirmacao_dados",
      suggestion: "Para garantir a proteção dos seus dados e prosseguir com segurança no atendimento, preciso que confirme seu CPF ou nome completo, por favor.",
      label: "Confirmar dados"
    }
  ],

  "💰 OFERTA NEGOCIAÇÃO": [
    {
      id: "oferta_inicial",
      suggestion: "Estou entrando em contato porque identificamos uma condição exclusiva para você regularizar todas as faturas em aberto do seu contrato, com um benefício especial por tempo limitado.",
      label: "Oferta inicial 1"
    },

    {
      id: "oferta_inicial2",
      suggestion: "Antes de qualquer decisão, veja como sua proposta ficaria:\n\nValor original (com encargos, juros e multa): ➡️ R$ \n✅ Valor com desconto especial (sem juros, sem multa e com abatimento aplicado): ➡️ R$ \nEssa é uma ótima oportunidade para quitar seus débitos com economia e tranquilidade.\nPosso aplicar o desconto e encaminhar o boleto já atualizado para você? 😊",
      label: "Oferta Inicial2"
    },
    {
      id: "oferta_detalhada",
      suggestion: "Estamos entrando em contato pois conseguimos um desconto para quitação à vista do seu contrato. Teria o interesse?\n\nAntes de qualquer decisão, veja como sua proposta ficaria:\n💰 Valor original (com encargos, juros e multa): ➡️ R$ \n✅ Valor com desconto especial (sem juros, sem multa e com abatimento aplicado): ➡️ R$ \nEssa é uma ótima oportunidade para quitar seus débitos com economia e tranquilidade.\nPosso aplicar o desconto e encaminhar o boleto já atualizado para você? 😊",
      label: "Oferta completa"
    },
    {
      id: "organizando_proposta",
      suggestion: "Só um instante enquanto organizo sua proposta especial 💼✨\nPosso aplicar e encaminhar aqui o boleto já com desconto? 😊",
      label: "Organizando proposta"
    },
    {
      id: "enviando_boleto",
      suggestion: "Enviando boleto atualizado 📤",
      label: "Enviando boleto"
    }
  ],

  "📋 CONFIRMAÇÃO & ENVIO": [
    {
      id: "confirmacao_prazo",
      suggestion: "Ao efetivar a negociação, o vencimento ficará para o próximo dia útil, com possibilidade de pagamento até DATA — garantindo assim a manutenção das condições acordadas.\n\nAcha que vai conseguir efetuar o pagamento até o dia informado?",
      label: "Confirmar prazo"
    },
    {
      id: "boleto_enviado",
      suggestion: "Boleto enviado com sucesso! 🫰\nE não se esqueça do nosso combinado 😉\nPosso te auxiliar em mais alguma coisa ou ficou alguma dúvida? 🤔",
      label: "Boleto enviado"
    },
    {
      id: "envio_fatura",
      suggestion: "Consigo enviar sua fatura por e-mail ou WhatsApp. Também ficará disponível no aplicativo e para retirada em loja, se preferir.\nMe informa qual é a melhor opção para você? 💬",
      label: "Enviar fatura"
    },
    {
      id: "quebra_acordo",
      suggestion: "O desconto será aplicado e encaminhado em até 5 minutos. Caso o prazo informado não seja respeitado, a fatura poderá retornar ao valor original, podendo ficar indisponível para nova negociação com redução de valor, parcelamento ou remoção de juros.\nVocê confirma que está de acordo com essas condições?\nDigite: Sim ✅ | Não ❎",
      label: "Quebra de acordo"
    }
  ],

  "👤 CLIENTE AUSENTE": [
    {
      id: "ausente_1",
      suggestion: "Estava finalizando algumas demandas quando lembrei de você. Resolvi entrar em contato para garantir que possamos fechar a melhor condição possível para você 😊 Podemos dar continuidade?",
      label: "Retomada 1"
    },
    {
      id: "ausente_2",
      suggestion: "Enquanto finalizava minhas demandas, lembrei da sua situação e quis falar com você para garantir a melhor oportunidade e condição exclusiva. Podemos retomar nossa conversa?",
      label: "Retomada 2"
    },
    {
      id: "urgencia",
      suggestion: "Percebi que já faz um tempinho desde nosso último contato 😊\nEssa conversa será encerrada em até 10 minutos ⏱️, e não conseguimos garantir que o mesmo desconto continuará disponível depois disso.\nSe você ainda tem interesse, esse é o momento! Me responda agora para aproveitar 😉",
      label: "Urgência"
    },
    {
      id: "ultimo_chamado",
      suggestion: "Olá, você está por aí? 🤔🤔🤔 ÚLTIMO CHAMADO!",
      label: "Último chamado"
    }
  ],

  "🏁 FINALIZAÇÃO": [
    {
      id: "finalizacao_1",
      suggestion: "Consigo te ajudar em algo mais ou tem mais alguma dúvida referente ao nosso atendimento?",
      label: "Sem pendências"
    },
    {
      id: "finalizacao_2",
      suggestion: "Espero ter contribuído de alguma forma para te ajudar. Ficamos felizes em poder atender você!\nSendo assim, conte sempre conosco. Que sua semana seja produtiva e repleta de boas conquistas 🙌",
      label: "Despedida"
    },
    {
      id: "finalizacao_ausente",
      suggestion: "Percebemos que você precisou se ausentar e, por isso, o chat foi encerrado. Mas fique tranquilo, estaremos por aqui quando quiser continuar 😊 Será um prazer falar com você novamente! 🙌✨",
      label: "Cliente ausente"
    }
  ],

  "📞 REDIRECIONAMENTOS": [
    {
      id: "sac_geral",
      suggestion: "Este canal é exclusivo para negociações de débitos com mais de 31 dias de atraso. Para seguir com o que você precisa, é só entrar em contato com o WhatsApp oficial da nossa Central de Atendimento pelo número (22) 2041-0353 ou pelo 10353 😉\nEles vão conseguir dar uma solução melhor que qualquer outro setor para resolver seu problema!\nPosso auxiliar você em mais alguma coisa por aqui? ❤",
      label: "SAC geral"
    },
    {
      id: "sac_24h",
      suggestion: "Para resolver essa situação, vou te orientar a entrar em contato direto com o nosso SAC, que funciona 24h - Seg a Seg. Incluindo finais de semana e feriado. Pelo número 10353 sendo por ligação e (22) 2041-0353 sendo pelo WhatsApp.\nSomente eles mesmo podem verificar, passar as informações necessárias e te ajudar com essa solicitação. Pode entrar em contato, eles já estão no seu aguardo :)",
      label: "SAC 24h"
    },
    {
      id: "cancelamento",
      suggestion: "Poxa, por aqui eu não consigo te ajudar com essa solicitação.\nEsse WhatsApp é somente para negociações de débitos que possuem mais de 31 dias de atraso.\nO cancelamento é realizado apenas pelo titular através do telefone 10353.\nPara resolver essa situação, vou te orientar a entrar em contato direto com o nosso setor de cancelamento, que funciona das 08:00 às 20:00 - Seg a Sex. E de 08:00 às 14:00 - Sáb pelo número: 10353 na opção 6.\nSomente eles mesmo podem verificar, passar as informações necessárias e te ajudar com essa solicitação. Pode entrar em contato, eles já estão no seu aguardo :)",
      label: "Cancelamento"
    },
    {
      id: "transferencia",
      suggestion: "Vou transferir para o setor responsável verificar. Só um momento ⏳😉",
      label: "Transferência"
    }
  ],

  "🧐 OUTROS SAC": [
  {
    id: "hab_sac_outros",
    suggestion: "Identificamos em nosso sistema que você já utilizou o nosso bônus de habilitação em confiança 2 vezes, referente à(s) fatura(s) em aberto. Devido a isso, não conseguimos realizar essa habilitação manualmente. Nosso sistema só conseguirá habilitar automaticamente seu contrato após identificar a compensação bancária referente ao débito. Agradecemos a sua compreensão.",
    label: "Habilitado + de 2x"
  },
  {
    id: "inoperancia_sac",
    suggestion: "A sua região está passando por uma anormalidade (Problema geral), onde no momento temos mais de 8.000 clientes sendo impactados. Peço que aguarde um prazo de 6 a 12 horas para a normalização do seu sinal. Nesse caso, não será necessário encaminhar técnico, pois o problema é externo (no poste). Pode ficar tranquila, dentro desse período o serviço será normalizado automaticamente.",
    label: "Inoperância/Anormalidade"
  }
  ],


  "⚠️ SITUAÇÕES ESPECIAIS": [
    {
      id: "fatura_menos_31",
      suggestion: "Infelizmente após análise, vi que a fatura: [NÚMERO]\nAinda não completou 31 dias de vencida. Negociações só são possíveis após o dia [DATA].\nPerdão pelo incômodo. Por hora... Consigo te auxiliar em algo mais ou tem alguma dúvida para sanar? 👀",
      label: "Fatura <31 dias"
    },
    {
      id: "audio",
      suggestion: "Desculpe, mas não consigo ouvir áudio por aqui. Fique à vontade para descrever o assunto que eu prometo verificar com atenção. E se não puder te ajudar de imediato, te oriento da melhor forma ❗🚀",
      label: "Cliente mandou áudio"
    },
    {
      id: "sistema_fora",
      suggestion: "Olá! 😊\nNo momento, nosso sistema está temporariamente indisponível. Pedimos, por gentileza, que retorne o contato mais tarde para que possamos dar continuidade ao seu atendimento.\nAgradecemos pela compreensão!\nGiga+ Fibra 🚀",
      label: "Sistema fora"
    },
    {
      id: "nao_paga_prazo",
      suggestion: "Verifiquei aqui e notei que a negociação anterior não foi paga dentro do prazo informado.\nPor esse motivo, a fatura retornou automaticamente ao valor original, incluindo os encargos, juros e multa.\nPara que possamos abrir uma nova negociação, é necessário que a(s) fatura(s) [NÚMERO] seja(m) paga(s) primeiro.\nAssim que o pagamento for confirmado, posso verificar a melhor condição disponível para você novamente.\nSe precisar da fatura atualizada, posso enviar agora mesmo!\nPosso te ajudar com mais alguma dúvida? 👀",
      label: "Negociação não paga"
    },
    {
      id: "habilitacao",
      suggestion: "Olá!\nContrato já habilitado!!!\nSe ainda não voltou a internet, retire o equipamento da tomada e põe novamente que volta 😉\nPosso te ajudar com mais alguma dúvida? 👀",
      label: "Habilitação"
    },
    {
      id: "novo_contrato",
      suggestion: "Pra poder voltar a ser cliente, é preciso que essas faturas sejam pagas primeiro.\nPasso a passo:\n1 - Você paga a fatura\n2 - Você retorna o contato\n3 - Faz um novo contrato com o time de vendas e pronto!\nE pronto!!",
      label: "Novo contrato"
    },
    {
      id: "nao_paga_prazo_cliente",
      suggestion: "Entendo perfeitamente! Nesse caso, para que possamos te atender da melhor forma possível, o ideal é que você retorne o contato quando estiver mais próximo da data do seu pagamento ou no momento que achar mais conveniente para você, tudo bem? Assim conseguimos dar continuidade com mais precisão e agilidade. Ficamos à disposição 😊",
      label: "Não pode pagar no prazo"
    },
    {
      id: "fatura_inicial",
      suggestion: "Olá! 👋\nVerifiquei aqui e notei que a primeira fatura do seu contrato ainda não foi paga.\nNesse caso, é necessário que a fatura inicial seja quitada primeiro para que possamos liberar qualquer negociação das demais parcelas. 💡\nAssim que o pagamento da primeira for confirmado, posso te ajudar com as demais, garantindo a melhor condição disponível.\nPor hora, posso te ajudar com mais alguma dúvida ou informação? 👀",
      label: "Fatura inicial"
    },
    {
      id: "portal_ipanema",
      suggestion: "Para poder negociar essas pendências, você precisa entrar em contato com a empresa reguladora que está com suas dívidas:\nSite: https://www.negocieipanema.com.br/\nTelefone: 0800 025 0000\nWhatsApp: 0800 025 0000",
      label: "Portal Ipanema"
    }
  ],

  "⚙ GERENCIAS | SUPORTE":[
    {
      id: "gerencia_suporte_huawei_sumicity",
      type: "link",
      url: "https://172.20.10.246:31943/unisso/login.action?service=%2Funisess%2Fv1%2Fauth%3Fservice%3D%252Fnmsnetworkmgrwebsite%252Fv1%252Fwebswing%252Findexforwebswing.html%2523page%253DRkxBTVNKR1AxKDE3Mi4yMC4xMDEuMjI2KSUyNiUyNmlzU3dpbmdPcGVuJTI2JTI2Mg%253D%253D",
      suggestion: "",
      label: "Gerência HUAWEI Sumicity"
    },
    {
      id: "gerencia_fiberhome_sumicity",
      type: "link",
      url: "http://10.99.1.121:8080/webstart/",
      suggestion: "",
      label: "Gerência Fiberhome"
    },
    {
      id: "gerencia_univox",
      type: "link",
      url: "https://univox.com.br",
      suggestion: "",
      label: "Gerência Univox"
    },
    {
      id: "gerencia_click",
      type: "link",
      url: "https://univox.com.br",
      suggestion: "",
      label: "Gerência Click"
    },
    {
      id: "gerencia_huawei_mob",
      type: "link",
      url: "https://172.20.10.246:31943/unisso/login.action?service=%2Funisess%2Fv1%2Fauth%3Fservice%3D%252Fnmsnetworkmgrwebsite%252Fv1%252Fwebswing%252Findexforwebswing.html#page=SHJlZiUzRCUyRnBoeWludm1ncndlYnNpdGUlMkZ2MSUyRmZ1bGx0ZXh0c2VhcmNoJTJGZGlzdCUyRmluZGV4Lmh0bWwlM0Z2YWx1ZSUzRFRLMDE1NDBGNEYyMCUyNnJlZnItZmxhZ3MlM0RlJTI2dGl0bGUlM0RmdWxsdGV4dHNlYXJjaCUyNm9wZW5UeXBlJTNEcmVsb2FkJTI2c3BhVGFiSWQlM0RSZXNvdXJjZSUyMFNlYXJjaCUyNnNwYVRhYlRpdGxlJTNEUmVzb3VyY2UlMjBTZWFyY2g=",
      suggestion: "",
      label: "Gerência Huawei MOB"
    }
  ]


};

// Regras de detecção automática por palavra-chave
const AUTO_RULES = [
  {
    id: "audio",
    keywords: ["🎤", "áudio", "audio", "gravação"],
    suggestion: "Desculpe, mas não consigo ouvir áudio por aqui. Fique à vontade para descrever o assunto que eu prometo verificar com atenção. E se não puder te ajudar de imediato, te oriento da melhor forma ❗🚀"
  },
  {
    id: "cancelamento",
    keywords: ["cancelar", "cancelamento", "cancela", "quero cancelar"],
    suggestion: "Poxa, por aqui eu não consigo te ajudar com essa solicitação.\nEsse WhatsApp é somente para negociações de débitos que possuem mais de 31 dias de atraso.\nO cancelamento é realizado apenas pelo titular através do telefone 10353, opção 6.\nHorário: Seg a Sex 08h às 20h / Sáb 08h às 14h.\nPode entrar em contato, eles já estão no seu aguardo :)"
  },
  {
    id: "fatura_menos_31",
    keywords: ["menos de 31", "não venceu", "acabou de vencer", "venceu hoje", "venceu ontem"],
    suggestion: "Infelizmente após análise, vi que a fatura ainda não completou 31 dias de vencida. Negociações só são possíveis após esse prazo.\nPerdão pelo incômodo. Consigo te auxiliar em algo mais ou tem alguma dúvida para sanar? 👀"
  }
];

// Função para buscar sugestões automáticas
function getSuggestions(messageText) {
  if (!messageText) return [];
  const lower = messageText.toLowerCase();
  return AUTO_RULES.filter(rule =>
    rule.keywords && rule.keywords.some(kw => lower.includes(kw))
  );
}
