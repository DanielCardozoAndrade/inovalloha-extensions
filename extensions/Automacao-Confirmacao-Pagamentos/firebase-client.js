// Firebase Client - Handles authentication and database operations
import { auth, database } from './firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, query, orderByChild, equalTo, get, update } from 'firebase/database';

/**
 * FirebaseClient class manages Firebase authentication and database operations
 * for the Sydle One Invoice Automation extension.
 * 
 * Responsibilities:
 * - Authenticate users via Firebase Auth
 * - Retrieve UID for path-based security
 * - Query negotiations with specific status
 * - Update invoice statuses with timestamps
 * - Handle retry logic for failed operations
 */
class FirebaseClient {
  constructor() {
    this.currentUser = null;
    this.authInitialized = false;
  }

  /**
   * Authenticate and get the current Firebase Auth user
   * @returns {Promise<Object>} The authenticated user object
   * @throws {Error} If authentication fails or no user is logged in
   */
  async authenticate() {
    return new Promise((resolve, reject) => {
      // If already authenticated, return current user
      if (this.authInitialized && this.currentUser) {
        resolve(this.currentUser);
        return;
      }

      // Set up auth state listener
      const unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
          unsubscribe(); // Clean up listener after first call
          
          if (user) {
            this.currentUser = user;
            this.authInitialized = true;
            console.log('✅ Firebase authentication successful:', user.uid);
            resolve(user);
          } else {
            this.currentUser = null;
            this.authInitialized = true;
            const error = new Error(
              'Nenhum usuário autenticado. Por favor, faça login no Firebase.'
            );
            console.error('❌ Firebase authentication failed:', error.message);
            reject(error);
          }
        },
        (error) => {
          unsubscribe(); // Clean up listener on error
          this.authInitialized = true;
          console.error('❌ Firebase authentication error:', error);
          reject(new Error(`Erro de autenticação: ${error.message}`));
        }
      );
    });
  }

  /**
   * Get the authenticated user's UID
   * @returns {string} The user's UID
   * @throws {Error} If user is not authenticated
   */
  getOperatorUID() {
    if (!this.currentUser) {
      throw new Error(
        'Usuário não autenticado. Execute authenticate() primeiro.'
      );
    }
    return this.currentUser.uid;
  }

  /**
   * Get the authenticated user's display name
   * @returns {string} The user's display name or email if name is not set
   * @throws {Error} If user is not authenticated
   */
  getOperatorName() {
    if (!this.currentUser) {
      throw new Error(
        'Usuário não autenticado. Execute authenticate() primeiro.'
      );
    }
    
    // Return display name if available, otherwise return email
    return this.currentUser.displayName || this.currentUser.email || 'Usuário sem nome';
  }

  /**
   * Fetch negotiations from Firebase for the authenticated user
   * @param {string} status - The status to filter by (default: "Não pagou a fatura")
   * @returns {Promise<Array>} Array of negotiation objects
   * @throws {Error} If user is not authenticated or database query fails
   */
  async fetchNegotiations(status = 'Não pagou a fatura') {
    const uid = this.getOperatorUID();
    const negotiationsPath = `/cobranca/acessooperador/NovoScopo/${uid}/negociacoes`;
    
    try {
      console.log(`🔍 Buscando negociações em: ${negotiationsPath}`);
      console.log(`📋 Filtro: statusPagamento = "${status}"`);
      
      const negotiationsRef = ref(database, negotiationsPath);
      const negotiationsQuery = query(
        negotiationsRef,
        orderByChild('statusPagamento'),
        equalTo(status)
      );
      
      const snapshot = await get(negotiationsQuery);
      
      if (!snapshot.exists()) {
        console.log('⚠️ Nenhuma negociação encontrada com o status especificado');
        return [];
      }
      
      const negotiations = [];
      snapshot.forEach((childSnapshot) => {
        negotiations.push({
          id: childSnapshot.key,
          ...childSnapshot.val()
        });
      });
      
      console.log(`✅ ${negotiations.length} negociação(ões) encontrada(s)`);
      return negotiations;
      
    } catch (error) {
      console.error('❌ Erro ao buscar negociações:', error);
      throw new Error(`Falha ao buscar negociações: ${error.message}`);
    }
  }

  /**
   * Map CRM status to Firebase statusPagamento
   * @param {string} crmStatus - The status from CRM (e.g., "Paga", "Emitida", "Não Paga")
   * @returns {string} The mapped Firebase status
   * @private
   */
  _mapCRMStatusToFirebase(crmStatus) {
    const statusLower = crmStatus.toLowerCase().trim();
    
    // Map "Paga" to "Paga"
    if (statusLower === 'paga') {
      return 'Paga';
    }
    
    // Map "Emitida" or "Não Paga" to "Não pagou a fatura"
    if (statusLower === 'emitida' || statusLower === 'não paga') {
      return 'Não pagou a fatura';
    }
    
    // Map expired status to "Prazo de pagamento expirado"
    if (statusLower.includes('expirado') || statusLower.includes('vencido')) {
      return 'Prazo de pagamento expirado';
    }
    
    // Default: return original status if no mapping found
    console.warn(`⚠️ Status CRM não mapeado: "${crmStatus}". Usando valor original.`);
    return crmStatus;
  }

  /**
   * Update invoice status in Firebase with retry logic
   * @param {string} negotiationId - The negotiation ID to update
   * @param {string} crmStatus - The status from CRM (will be mapped to Firebase status)
   * @param {Object} additionalData - Additional data to update (optional)
   * @returns {Promise<void>}
   * @throws {Error} If user is not authenticated or update fails after retries
   */
  async updateInvoiceStatus(negotiationId, crmStatus, additionalData = {}) {
    const uid = this.getOperatorUID();
    const negotiationPath = `/cobranca/acessooperador/NovoScopo/${uid}/negociacoes/${negotiationId}`;
    
    // Map CRM status to Firebase status
    const firebaseStatus = this._mapCRMStatusToFirebase(crmStatus);
    
    console.log(`📝 Atualizando negociação: ${negotiationId}`);
    console.log(`📊 Status CRM: "${crmStatus}" → Firebase: "${firebaseStatus}"`);
    
    // Define the update operation
    const updateOperation = async () => {
      const updates = {
        statusPagamento: firebaseStatus,
        lastChecked: Date.now(),
        ...additionalData
      };
      
      const negotiationRef = ref(database, negotiationPath);
      await update(negotiationRef, updates);
      
      console.log('✅ Status atualizado com sucesso');
    };
    
    // Execute with retry logic (3 attempts, 2-second delays)
    try {
      await this.retryOperation(updateOperation, 3, 2000);
    } catch (error) {
      console.error('❌ Erro ao atualizar status após todas as tentativas:', error);
      throw error;
    }
  }

  /**
   * Retry an operation with exponential backoff
   * @param {Function} operation - The async operation to retry
   * @param {number} maxRetries - Maximum number of retry attempts (default: 3)
   * @param {number} baseDelay - Base delay in milliseconds (default: 2000)
   * @returns {Promise<any>} The result of the operation
   * @throws {Error} If all retry attempts fail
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
          const delay = baseDelay * attempt; // Linear backoff
          console.log(`⏳ Aguardando ${delay}ms antes de tentar novamente...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw new Error(
      `Operação falhou após ${maxRetries} tentativas: ${lastError.message}`
    );
  }
}

export default FirebaseClient;
