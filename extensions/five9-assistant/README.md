# 🚀 GIGA+ Assistant - Extensão Chrome para Five9

## 📋 Visão Geral

Assistente inteligente para atendimento de negociação de débitos da GIGA+ FIBRA, integrado ao sistema Five9. Utiliza IA avançada (OpenRouter) para sugestões contextuais e possui interface profissional inspirada em GTA V.

## ✨ Funcionalidades

### 🤖 IA Autônoma e Inteligente
- **OpenRouter API** com modelo `openai/gpt-4o-mini`
- **Funil de vendas** automatizado (7 etapas)
- **Perfil de cliente** adaptativo (5 tipos)
- **Gatilhos mentais** estratégicos (urgência, escassez, prova social)
- **Decisões autônomas** baseadas no contexto
- **Toggle on/off** para economizar créditos (desabilitado por padrão)

### 🎯 Scripts Rápidos Organizados
**30+ scripts** divididos em 7 categorias:
- 🚀 **INICIALIZAÇÃO** (2 scripts)
- 💰 **OFERTA NEGOCIAÇÃO** (4 scripts)
- 📋 **CONFIRMAÇÃO & ENVIO** (4 scripts)
- 👤 **CLIENTE AUSENTE** (4 scripts)
- 🏁 **FINALIZAÇÃO** (3 scripts)
- 📞 **REDIRECIONAMENTOS** (4 scripts)
- ⚠️ **SITUAÇÕES ESPECIAIS** (9 scripts)

### 🎨 Interface Profissional
- **Modal estilo GTA V** com animações suaves
- **Design dark premium** com gradientes
- **Scroll otimizado** em todos os painéis
- **Hover effects** e transições fluidas
- **Responsivo** e adaptável

### 🔍 Detecção Automática
- **Gênero do atendente** (masculino/feminino)
- **Palavras-chave** para sugestões instantâneas
- **Contexto de transferência** do bot

## 🛠️ Instalação

1. Clone ou baixe este repositório
2. Abra Chrome → `chrome://extensions/`
3. Ative "Modo do desenvolvedor"
4. Clique em "Carregar sem compactação"
5. Selecione a pasta `five9-assistant`

## ⚙️ Configuração

### API Key OpenRouter
Edite `gemini.js` linha 6:
```javascript
const OPENROUTER_API_KEY = "sua-chave-aqui";
```

Obtenha sua chave em: https://openrouter.ai/keys
- **Crédito grátis**: $5 (≈2500 requisições)
- **Modelo usado**: `openai/gpt-4o-mini`

## 📖 Como Usar

1. **Abra o Five9** e inicie um chat
2. **Clique no ícone flutuante** (canto inferior direito)
3. **Ative a IA** se desejar sugestões inteligentes
4. **Use Scripts Rápidos** para respostas prontas
5. **Copie sugestões** com um clique

### Atalhos
- **Scripts Rápidos**: Botão azul → Categoria → Script
- **Refresh IA**: Botão 🔄 (só funciona com IA ativada)
- **Fechar painel**: Clique fora ou no X

## 🧠 Sistema de IA

### Funil de Vendas
1. **IDENTIFICAÇÃO** → Confirmar CPF/nome
2. **APRESENTAÇÃO** → Mostrar proposta
3. **INTERESSE** → Reforçar benefícios
4. **PROPOSTA** → Detalhar valores
5. **OBJEÇÕES** → Usar gatilhos mentais
6. **FECHAMENTO** → Confirmar e enviar boleto
7. **PÓS-VENDA** → Garantir pagamento

### Perfis de Cliente
- **INTERESSADO** → Direto ao ponto
- **INDECISO** → Urgência e escassez
- **RESISTENTE** → Empatia primeiro
- **AUSENTE** → Retomada com urgência
- **AGRESSIVO** → Calma e profissionalismo

### Gatilhos Mentais
- **Urgência**: "Desconto válido apenas hoje"
- **Escassez**: "Condição exclusiva"
- **Prova Social**: "Muitos clientes aproveitaram"
- **Reciprocidade**: "Consegui essa condição especial"
- **Autoridade**: "Após análise do sistema"

## 🚫 Regras de Negócio

### ✅ O que fazemos
- Negociação de débitos com **+31 dias de atraso**
- Desconto para quitação à vista
- Geração de boleto com desconto

### ❌ O que NÃO fazemos (redirecionar)
- 2ª via → SAC: (22) 2041-0353 ou 10353
- Suporte técnico → SAC
- Cancelamento → 10353 opção 6
- Alteração de dados → SAC
- Faturas <31 dias → Aguardar

## 📁 Estrutura de Arquivos

```
five9-assistant/
├── manifest.json          # Configuração da extensão
├── background.js          # Service worker
├── content.js            # Observa chat do Five9
├── gemini.js             # IA OpenRouter
├── panel.js              # Lógica do painel
├── panel.css             # Estilos profissionais
├── rules.js              # Scripts organizados
├── GigaIconA.png         # Ícone personalizado
└── README.md             # Esta documentação
```

## 🎨 Personalização

### Adicionar Scripts
Edite `rules.js` → `SCRIPT_CATEGORIES`:
```javascript
"CATEGORIA": [
  {
    id: "id_unico",
    suggestion: "Texto do script",
    label: "Nome exibido"
  }
]
```

### Modificar Cores
Edite `panel.css` → `:root`:
```css
--color-accent: #58a6ff;  /* Cor principal */
--color-bg: #0d1117;      /* Fundo */
```

## 🐛 Troubleshooting

### IA não responde
- Verifique se o toggle está **ativado**
- Confirme a **API key** no `gemini.js`
- Veja o console: `F12` → Console → procure `[GIGA+]`

### Scripts não aparecem
- Verifique sintaxe do `rules.js`
- Recarregue a extensão em `chrome://extensions/`

### Scroll não funciona
- Limpe cache do navegador
- Recarregue a página do Five9

## 📊 Estatísticas

- **30+ scripts** prontos
- **7 categorias** organizadas
- **5 perfis** de cliente
- **7 etapas** do funil
- **$5 grátis** de crédito IA

## 🔄 Atualizações

### v3.0 Enterprise (Atual)
- ✅ IA autônoma com funil de vendas
- ✅ Modal estilo GTA V profissional
- ✅ 30+ scripts organizados
- ✅ Detecção de gênero automática
- ✅ Scroll otimizado
- ✅ Toggle IA on/off

### v2.0
- ✅ Migração para OpenRouter
- ✅ Scripts por categoria
- ✅ Interface dark premium

### v1.0
- ✅ Versão inicial com Groq

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique o console do navegador (`F12`)
2. Revise esta documentação
3. Teste com IA desabilitada primeiro

## 📝 Licença

Uso interno GIGA+ FIBRA. Todos os direitos reservados.

---

**Desenvolvido com 💙 para GIGA+ FIBRA**
