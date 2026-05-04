// Firebase Client (Compat SDK) - autenticação e operações no Firestore
class FirebaseClientCompat {
  constructor() {
    this.currentUser = null;
    this.authInitialized = false;
    this.auth = window.firebaseAuth;
    this.db = window.firebaseFirestore;
  }

  /**
   * Autentica e retorna o usuário Firebase atual
   * @returns {Promise<Object>} O usuário autenticado
   */
  async authenticate() {
    return new Promise((resolve, reject) => {
      if (this.authInitialized && this.currentUser) {
        resolve(this.currentUser);
        return;
      }

      const unsubscribe = this.auth.onAuthStateChanged(
        (user) => {
          unsubscribe();
          if (user) {
            this.currentUser = user;
            this.authInitialized = true;
            console.log('✅ Firebase autenticado:', user.uid);
            resolve(user);
          } else {
            this.currentUser = null;
            this.authInitialized = true;
            reject(new Error('Nenhum usuário autenticado. Faça login no Firebase.'));
          }
        },
        (error) => {
          unsubscribe();
          this.authInitialized = true;
          reject(new Error(`Erro de autenticação: ${error.message}`));
        }
      );
    });
  }

  /** @returns {string} UID do usuário autenticado */
  getOperatorUID() {
    if (!this.currentUser) throw new Error('Usuário não autenticado.');
    return this.currentUser.uid;
  }

  /** @returns {string} Nome ou email do usuário autenticado */
  getOperatorName() {
    if (!this.currentUser) throw new Error('Usuário não autenticado.');
    return this.currentUser.displayName || this.currentUser.email || 'Usuário sem nome';
  }

  /**
   * Busca negociações no Firestore por status
   * Caminho: cobranca/acessooperador/NovoScopo/{UID}/negociacoes (subcoleção)
   * @param {string} status
   * @returns {Promise<Array>}
   */
  async fetchNegotiations(status = 'Não pagou a fatura') {
    const uid = this.getOperatorUID();
    const path = `cobranca/acessooperador/NovoScopo/${uid}/negociacoes`;

    console.log(`🔍 Buscando negociações com status "${status}" em: ${path}`);

    const snapshot = await this.db
      .collection('cobranca')
      .doc('acessooperador')
      .collection('NovoScopo')
      .doc(uid)
      .collection('negociacoes')
      .where('statusPagamento', '==', status)
      .get();

    if (snapshot.empty) {
      console.log('⚠️ Nenhuma negociação encontrada');
      return [];
    }

    const negotiations = [];
    snapshot.forEach((doc) => {
      negotiations.push({ id: doc.id, ...doc.data() });
    });

    console.log(`✅ ${negotiations.length} negociação(ões) encontrada(s)`);
    return negotiations;
  }

  /**
   * Mapeia status do CRM para o status do Firestore
   * @param {string} crmStatus
   * @returns {string}
   */
  _mapCRMStatus(crmStatus) {
    const s = crmStatus.toLowerCase().trim();
    if (s === 'paga') return 'Cliente pagou a fatura';
    if (s === 'emitida' || s === 'não paga' || s === 'nao_paga') return 'Não pagou a fatura';
    if (s.includes('expirado') || s.includes('vencido') || s === 'cancelada' || s === 'cancelado') return 'Prazo de pagamento expirado';
    console.warn(`⚠️ Status não mapeado: "${crmStatus}". Usando valor original.`);
    return crmStatus;
  }

  /**
   * Atualiza o status de pagamento de uma negociação no Firestore
   * @param {string} negotiationId - ID do documento no Firestore
   * @param {string} crmStatus - Status extraído do CRM
   * @param {Object} additionalData - Dados extras opcionais
   */
  async updateInvoiceStatus(negotiationId, crmStatus, additionalData = {}) {
    const uid = this.getOperatorUID();
    const firebaseStatus = this._mapCRMStatus(crmStatus);

    console.log(`📝 Atualizando negociação ${negotiationId}: "${crmStatus}" → "${firebaseStatus}"`);

    const updates = {
      statusPagamento: firebaseStatus,
      lastChecked: firebase.firestore.FieldValue.serverTimestamp(),
      ...additionalData
    };

    await this.retryOperation(async () => {
      await this.db
        .collection('cobranca')
        .doc('acessooperador')
        .collection('NovoScopo')
        .doc(uid)
        .collection('negociacoes')
        .doc(negotiationId)
        .update(updates);
      console.log('✅ Status atualizado no Firestore');
    });
  }

  /**
   * Executa uma operação com retry e backoff linear
   */
  async retryOperation(operation, maxRetries = 3, baseDelay = 2000) {
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Tentativa ${attempt}/${maxRetries}`);
        return await operation();
      } catch (error) {
        lastError = error;
        console.error(`❌ Tentativa ${attempt} falhou:`, error.message);
        if (attempt < maxRetries) {
          const delay = baseDelay * attempt;
          console.log(`⏳ Aguardando ${delay}ms...`);
          await new Promise(r => setTimeout(r, delay));
        }
      }
    }
    throw new Error(`Operação falhou após ${maxRetries} tentativas: ${lastError.message}`);
  }
}

// Expor globalmente para uso no content.js
window.FirebaseClientCompat = FirebaseClientCompat;
console.log('✅ FirebaseClientCompat disponível');
