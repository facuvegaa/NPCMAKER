// ===========================================
// CLASE PRINCIPAL DE LA APLICACIÓN
// ===========================================
class NPCAssistant {
    constructor() {
        this.currentNPC = null;
        this.currentPC = null;
        this.lastAudioFile = null;
        this.isRecording = false;
        this.audioPlayer = document.getElementById('audio-player');
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.setupTabs();
        await this.loadInitialData();
        this.showToast('¡Aplicación iniciada correctamente!', 'success');
    }

    // ===========================================
    // CONFIGURACIÓN DE EVENTOS
    // ===========================================
    setupEventListeners() {
        // Navegación de tabs
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // NPC Selection
        document.getElementById('current-npc').addEventListener('change', (e) => {
            this.selectNPC(e.target.value);
        });

        document.getElementById('current-pc').addEventListener('change', (e) => {
            this.selectPC(e.target.value);
        });

        document.getElementById('refresh-npcs').addEventListener('click', () => {
            this.loadNPCs();
        });

        // Chat controls
        document.getElementById('send-text').addEventListener('click', () => {
            this.sendTextMessage();
        });

        document.getElementById('text-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendTextMessage();
            }
        });

        document.getElementById('record-voice').addEventListener('click', () => {
            this.toggleVoiceRecording();
        });

        document.getElementById('play-last').addEventListener('click', () => {
            this.playLastAudio();
        });

        // NPC Management
        document.getElementById('add-npc-btn').addEventListener('click', () => {
            this.openNPCModal();
        });

        document.getElementById('npc-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createNPC();
        });

        // PC Management
        document.getElementById('add-pc-btn').addEventListener('click', () => {
            this.openPCModal();
        });

        document.getElementById('pc-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createPC();
        });

        // Modal controls
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => this.closeModals());
        });

        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeModals();
            });
        });

        // Memory controls
        document.getElementById('refresh-memory').addEventListener('click', () => {
            this.loadMemory();
        });

        document.getElementById('memory-npc-filter').addEventListener('change', () => {
            this.filterMemory();
        });

        document.getElementById('memory-pc-filter').addEventListener('change', () => {
            this.filterMemory();
        });

        // Text confirmation controls
        document.getElementById('confirm-text').addEventListener('click', () => {
            this.confirmTranscribedText();
        });

        document.getElementById('edit-text').addEventListener('click', () => {
            this.editTranscribedText();
        });

        document.getElementById('cancel-text').addEventListener('click', () => {
            this.cancelTranscribedText();
        });
    }

    setupTabs() {
        // Activar el primer tab por defecto
        this.switchTab('chat');
    }

    // ===========================================
    // NAVEGACIÓN DE TABS
    // ===========================================
    switchTab(tabName) {
        // Desactivar todos los tabs
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));

        // Activar el tab seleccionado
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Cargar datos específicos del tab
        switch(tabName) {
            case 'npcs':
                this.loadNPCs();
                break;
            case 'pcs':
                this.loadPCs();
                break;
            case 'memory':
                this.loadMemory();
                break;
        }
    }

    // ===========================================
    // CARGA DE DATOS INICIAL
    // ===========================================
    async loadInitialData() {
        await Promise.all([
            this.loadNPCs(),
            this.loadPCs()
        ]);
    }

    async loadNPCs() {
        try {
            this.showLoading(true);
            const response = await fetch('/api/npcs');
            const npcs = await response.json();
            
            this.updateNPCSelects(npcs);
            this.updateNPCsGrid(npcs);
            this.updateMemoryFilters(npcs, 'npc');
            
        } catch (error) {
            this.showToast('Error al cargar NPCs: ' + error.message, 'error');
            console.error('Error loading NPCs:', error);
        } finally {
            this.showLoading(false);
        }
    }

    async loadPCs() {
        try {
            const response = await fetch('/api/pcs');
            const pcs = await response.json();
            
            this.updatePCSelects(pcs);
            this.updateMemoryFilters(pcs, 'pc');
            
        } catch (error) {
            this.showToast('Error al cargar PCs: ' + error.message, 'error');
            console.error('Error loading PCs:', error);
        }
    }

    // ===========================================
    // ACTUALIZACIÓN DE UI
    // ===========================================
    updateNPCSelects(npcs) {
        const npcSelect = document.getElementById('current-npc');
        const currentValue = npcSelect.value;
        
        npcSelect.innerHTML = '<option value="">Selecciona un NPC...</option>';
        npcs.forEach(npc => {
            const option = document.createElement('option');
            option.value = npc.id;
            option.textContent = npc.name;
            npcSelect.appendChild(option);
        });
        
        // Mantener selección si aún existe
        if (currentValue) {
            npcSelect.value = currentValue;
        }
    }

    updatePCSelects(pcs) {
        const pcSelect = document.getElementById('current-pc');
        const currentValue = pcSelect.value;
        
        pcSelect.innerHTML = '<option value="">Selecciona tu personaje...</option>';
        pcs.forEach(pc => {
            const option = document.createElement('option');
            option.value = pc.id;
            option.textContent = `${pc.name} (${pc.race || 'Sin raza'} ${pc.class || 'Sin clase'})`;
            pcSelect.appendChild(option);
        });
        
        if (currentValue) {
            pcSelect.value = currentValue;
        }
    }

    updateNPCsGrid(npcs) {
        const grid = document.getElementById('npcs-grid');
        
        if (npcs.length === 0) {
            grid.innerHTML = `
                <div class="welcome-message">
                    <i class="fas fa-users"></i>
                    <h3>No hay NPCs creados</h3>
                    <p>Crea tu primer NPC para comenzar</p>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = npcs.map(npc => this.createNPCCard(npc)).join('');
        
        // Agregar event listeners a los botones de las tarjetas
        grid.querySelectorAll('.select-npc').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const npcId = e.target.dataset.npcId;
                this.selectNPCFromCard(npcId);
            });
        });
    }

    updatePCsGrid(pcs) {
        const grid = document.getElementById('pcs-grid');
        
        if (pcs.length === 0) {
            grid.innerHTML = `
                <div class="welcome-message">
                    <i class="fas fa-user-shield"></i>
                    <h3>No hay Personajes creados</h3>
                    <p>Crea tu primer Personaje Jugable para comenzar</p>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = pcs.map(pc => this.createPCCard(pc)).join('');
        
        // Agregar event listeners a los botones de las tarjetas
        grid.querySelectorAll('.select-pc').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const pcId = e.target.dataset.pcId;
                this.selectPCFromCard(pcId);
            });
        });
    }

    createNPCCard(npc) {
        const voiceIcons = {
            'hombre': 'fas fa-mars',
            'mujer': 'fas fa-venus',
            'anciano': 'fas fa-user-tie',
            'anciana': 'fas fa-user-tie',
            'joven': 'fas fa-child',
            'joven_f': 'fas fa-child'
        };

        return `
            <div class="npc-card">
                <div class="npc-header">
                    <div>
                        <div class="npc-name">${npc.name}</div>
                        <div class="npc-voice">
                            <i class="${voiceIcons[npc.voice_type] || 'fas fa-user'}"></i>
                            ${npc.voice_type}
                        </div>
                    </div>
                    <div class="npc-actions">
                        <button class="btn-small select-npc" data-npc-id="${npc.id}" title="Seleccionar NPC">
                            <i class="fas fa-comments"></i>
                        </button>
                    </div>
                </div>
                <div class="npc-personality">
                    ${npc.personality || 'Sin personalidad definida'}
                </div>
            </div>
        `;
    }

    createPCCard(pc) {
        const raceIcons = {
            'Humano': 'fas fa-user',
            'Elfo': 'fas fa-leaf',
            'Enano': 'fas fa-mountain',
            'Halfling': 'fas fa-seedling',
            'Mediano': 'fas fa-seedling',
            'Dragonborn': 'fas fa-dragon',
            'Gnomo': 'fas fa-hat-wizard',
            'Semielfo': 'fas fa-star-half-alt',
            'Semiorco': 'fas fa-fist-raised',
            'Tiefling': 'fas fa-fire'
        };

        const classIcons = {
            'Bárbaro': 'fas fa-hammer',
            'Bardo': 'fas fa-music',
            'Clérigo': 'fas fa-cross',
            'Druida': 'fas fa-tree',
            'Explorador': 'fas fa-compass',
            'Guerrero': 'fas fa-sword',
            'Hechicero': 'fas fa-magic',
            'Mago': 'fas fa-hat-wizard',
            'Monje': 'fas fa-fist-raised',
            'Paladín': 'fas fa-shield-alt',
            'Pícaro': 'fas fa-mask',
            'Brujo': 'fas fa-eye'
        };

        return `
            <div class="pc-card">
                <div class="pc-header">
                    <div>
                        <div class="pc-name">${pc.name}</div>
                        <div class="pc-stats">
                            <div class="pc-stat race">
                                <i class="${raceIcons[pc.race] || 'fas fa-user'}"></i>
                                ${pc.race || 'Sin raza'}
                            </div>
                            <div class="pc-stat class">
                                <i class="${classIcons[pc.class] || 'fas fa-user-cog'}"></i>
                                ${pc.class || 'Sin clase'}
                            </div>
                            ${pc.level ? `<div class="pc-stat level">
                                <i class="fas fa-star"></i>
                                Nv. ${pc.level}
                            </div>` : ''}
                            ${pc.background ? `<div class="pc-stat background">
                                <i class="fas fa-book"></i>
                                ${pc.background}
                            </div>` : ''}
                        </div>
                    </div>
                    <div class="pc-actions">
                        <button class="btn-small select-pc" data-pc-id="${pc.id}" title="Seleccionar Personaje">
                            <i class="fas fa-comments"></i>
                        </button>
                    </div>
                </div>
                ${pc.notes ? `<div class="pc-notes">
                    ${pc.notes}
                </div>` : ''}
            </div>
        `;
    }

    updateMemoryFilters(items, type) {
        const select = document.getElementById(`memory-${type}-filter`);
        const currentValue = select.value;
        
        // Limpiar options existentes (excepto el primero)
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }
        
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = type === 'npc' ? item.name : 
                `${item.name} (${item.race || 'Sin raza'} ${item.class || 'Sin clase'})`;
            select.appendChild(option);
        });
        
        if (currentValue) {
            select.value = currentValue;
        }
    }

    // ===========================================
    // SELECCIÓN DE NPCs Y PCs
    // ===========================================
    selectNPC(npcId) {
        this.currentNPC = npcId;
        this.updateChatState();
        
        if (npcId) {
            this.showToast(`NPC seleccionado: ${this.getNPCName(npcId)}`, 'success');
        }
    }

    selectPC(pcId) {
        this.currentPC = pcId;
        this.updateChatState();
        
        if (pcId) {
            this.showToast(`Personaje seleccionado: ${this.getPCName(pcId)}`, 'success');
        }
    }

    selectNPCFromCard(npcId) {
        document.getElementById('current-npc').value = npcId;
        this.selectNPC(npcId);
        this.switchTab('chat');
    }

    selectPCFromCard(pcId) {
        document.getElementById('current-pc').value = pcId;
        this.selectPC(pcId);
        this.switchTab('chat');
    }

    updateChatState() {
        const hasNPC = !!this.currentNPC;
        const hasPC = !!this.currentPC;
        const isReady = hasNPC && hasPC;
        
        // Habilitar/deshabilitar controles
        document.getElementById('text-input').disabled = !isReady;
        document.getElementById('send-text').disabled = !isReady;
        document.getElementById('record-voice').disabled = !isReady;
        document.getElementById('play-last').disabled = !this.lastAudioFile;
        
        // Actualizar mensaje de bienvenida
        this.updateWelcomeMessage(hasNPC, hasPC);
    }

    updateWelcomeMessage(hasNPC, hasPC) {
        const messagesContainer = document.getElementById('chat-messages');
        const welcomeMessage = messagesContainer.querySelector('.welcome-message');
        
        if (!welcomeMessage) return;
        
        let message = '';
        if (!hasNPC && !hasPC) {
            message = 'Selecciona un NPC y tu personaje para comenzar';
        } else if (!hasNPC) {
            message = 'Selecciona un NPC para continuar';
        } else if (!hasPC) {
            message = 'Selecciona tu personaje para continuar';
        } else {
            welcomeMessage.style.display = 'none';
            return;
        }
        
        welcomeMessage.querySelector('p').textContent = message;
        welcomeMessage.style.display = 'block';
    }

    // ===========================================
    // CHAT FUNCTIONALITY
    // ===========================================
    async sendTextMessage() {
        const textInput = document.getElementById('text-input');
        const message = textInput.value.trim();
        
        if (!message || !this.currentNPC || !this.currentPC) return;
        
        try {
            this.showChatLoading(true, 'Generando respuesta...');
            
            // Agregar mensaje del jugador al chat
            this.addMessageToChat(message, 'player', this.getPCName(this.currentPC));
            textInput.value = '';
            
            // Generar respuesta del NPC
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    npc_id: this.currentNPC,
                    pc_id: this.currentPC,
                    player_text: message
                })
            });
            
            const data = await response.json();
            
            this.showChatLoading(false);
            
            // Mostrar panel de edición de respuesta NPC
            this.showNPCResponsePanel(data.response, this.currentNPC);
            
        } catch (error) {
            this.showToast('Error al enviar mensaje: ' + error.message, 'error');
            console.error('Error sending message:', error);
        } finally {
            this.showChatLoading(false);
        }
    }

    async toggleVoiceRecording() {
        const recordBtn = document.getElementById('record-voice');
        const statusIndicator = document.querySelector('.status-indicator');
        
        if (this.isRecording) {
            this.isRecording = false;
            recordBtn.classList.remove('recording');
            recordBtn.innerHTML = '<i class="fas fa-microphone"></i><span>Grabar</span>';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i><span>Listo</span>';
            this.showChatLoading(false);
            return;
        }
        
        try {
            this.isRecording = true;
            recordBtn.classList.add('recording');
            recordBtn.innerHTML = '<i class="fas fa-stop"></i><span>Detener</span>';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i><span>Grabando...</span>';
            
            this.showChatLoading(true, 'Grabando... Haz clic en "Detener" cuando termines');
            
            // Llamar al endpoint de transcripción
            const response = await fetch('/api/transcribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            
            const data = await response.json();
            
            if (data.text && data.text.trim()) {
                // Poner el texto transcrito directamente en el input de texto
                const textInput = document.getElementById('text-input');
                textInput.value = data.text;
                textInput.focus();
                this.showToast('Texto transcrito. Puedes editarlo antes de enviar.', 'success');
            } else {
                this.showToast('No se detectó voz. Intenta de nuevo.', 'warning');
            }
            
        } catch (error) {
            this.showToast('Error en la grabación: ' + error.message, 'error');
            console.error('Error recording:', error);
        } finally {
            this.isRecording = false;
            recordBtn.classList.remove('recording');
            recordBtn.innerHTML = '<i class="fas fa-microphone"></i><span>Grabar</span>';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i><span>Listo</span>';
            this.showChatLoading(false);
        }
    }

    async speakText(text) {
        try {
            const response = await fetch('/api/speak', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });
            
            const data = await response.json();
            this.lastAudioFile = data.file;
            
            // Reproducir automáticamente
            if (this.lastAudioFile) {
                this.audioPlayer.src = `/temp_audio/tts_output/${this.lastAudioFile}`;
                this.audioPlayer.play();
                document.getElementById('play-last').disabled = false;
            }
            
        } catch (error) {
            this.showToast('Error en síntesis de voz: ' + error.message, 'error');
            console.error('Error speaking:', error);
        }
    }

    playLastAudio() {
        if (this.lastAudioFile) {
            this.audioPlayer.src = `/temp_audio/tts_output/${this.lastAudioFile}`;
            this.audioPlayer.play();
        }
    }

    addMessageToChat(message, type, sender) {
        const messagesContainer = document.getElementById('chat-messages');
        const welcomeMessage = messagesContainer.querySelector('.welcome-message');
        
        // Ocultar mensaje de bienvenida si existe
        if (welcomeMessage) {
            welcomeMessage.style.display = 'none';
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        
        const timestamp = new Date().toLocaleTimeString();
        
        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="fas fa-${type === 'player' ? 'user-shield' : 'user-tie'}"></i>
                <span>${sender}</span>
            </div>
            <div class="message-content">${message}</div>
            <div class="message-time">${timestamp}</div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // ===========================================
    // GESTIÓN DE CONFIRMACIÓN DE TEXTO
    // ===========================================
    showTextConfirmation(text) {
        const panel = document.getElementById('text-confirmation');
        const textArea = document.getElementById('transcribed-text');
        
        textArea.value = text;
        panel.classList.remove('hidden');
        textArea.focus();
    }

    hideTextConfirmation() {
        const panel = document.getElementById('text-confirmation');
        const textArea = document.getElementById('transcribed-text');
        
        panel.classList.add('hidden');
        textArea.value = '';
    }

    // ===========================================
    // GESTIÓN DEL PANEL DE RESPUESTA NPC
    // ===========================================
    showNPCResponsePanel(npcResponse, npcId) {
        console.log('showNPCResponsePanel called with:', npcResponse, npcId); // Debug
        
        // Almacenar datos temporales
        this.currentNPCResponse = npcResponse;
        this.currentEditingNPC = npcId;
        
        // Crear elemento de mensaje especial para edición
        const messagesContainer = document.getElementById('chat-messages');
        const editMessageDiv = document.createElement('div');
        editMessageDiv.className = 'message npc-editing';
        editMessageDiv.id = 'npc-editing-message';
        
        editMessageDiv.innerHTML = `
            <div class="message-avatar npc">
                <i class="fas fa-dragon"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-author">NPC - Respuesta Pendiente</span>
                    <div class="message-time">${new Date().toLocaleTimeString()}</div>
                </div>
                <div class="npc-edit-panel">
                    <div class="edit-header">
                        <i class="fas fa-edit"></i>
                        <span>Edita la respuesta antes de generar la voz:</span>
                    </div>
                    <textarea id="npc-response-text" rows="3" class="edit-textarea">${npcResponse}</textarea>
                    <div class="edit-actions">
                        <button id="confirm-npc-response" class="btn-primary">
                            <i class="fas fa-volume-up"></i>
                            Generar Voz
                        </button>
                        <button id="cancel-npc-response" class="btn-secondary">
                            <i class="fas fa-times"></i>
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(editMessageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // Configurar event listeners para este panel específico
        this.setupNPCEditListeners();
        
        // Enfocar el textarea
        document.getElementById('npc-response-text').focus();
    }

    hideNPCResponsePanel() {
        const editMessage = document.getElementById('npc-editing-message');
        if (editMessage) {
            editMessage.remove();
        }
    }

    setupNPCEditListeners() {
        // Configurar listeners específicos para este panel
        const confirmBtn = document.getElementById('confirm-npc-response');
        const cancelBtn = document.getElementById('cancel-npc-response');
        
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                console.log('Confirm button clicked from chat panel'); // Debug
                this.confirmNPCResponse();
            };
        }
        
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                console.log('Cancel button clicked from chat panel'); // Debug
                this.cancelNPCResponse();
            };
        }
    }

    async confirmNPCResponse() {
        console.log('confirmNPCResponse called'); // Debug
        const textarea = document.getElementById('npc-response-text');
        const editedResponse = textarea.value.trim();
        
        console.log('Edited response:', editedResponse); // Debug
        
        if (!editedResponse) {
            this.showToast('La respuesta no puede estar vacía', 'warning');
            return;
        }
        
        try {
            // Ocultar panel de edición
            this.hideNPCResponsePanel();
            
            // Añadir respuesta del NPC al chat
            this.addMessageToChat(editedResponse, 'npc', this.getNPCName(this.currentEditingNPC));
            
            this.showChatLoading(true, 'Generando audio...');
            
            // Generar TTS
            await this.speakText(editedResponse);
            
        } catch (error) {
            this.showToast('Error al procesar la respuesta', 'error');
            console.error('Error:', error);
        } finally {
            this.showChatLoading(false);
            // Limpiar datos temporales
            this.currentNPCResponse = null;
            this.currentEditingNPC = null;
        }
    }

    cancelNPCResponse() {
        this.hideNPCResponsePanel();
        // Limpiar datos temporales
        this.currentNPCResponse = null;
        this.currentEditingNPC = null;
        this.showToast('Respuesta cancelada', 'info');
    }

    async confirmTranscribedText() {
        const textArea = document.getElementById('transcribed-text');
        const text = textArea.value.trim();
        
        if (!text) {
            this.showToast('El texto no puede estar vacío', 'warning');
            return;
        }
        
        this.hideTextConfirmation();
        
        // Enviar el mensaje usando la función existente
        const textInput = document.getElementById('text-input');
        textInput.value = text;
        await this.sendTextMessage();
    }

    editTranscribedText() {
        const textArea = document.getElementById('transcribed-text');
        const textInput = document.getElementById('text-input');
        
        // Mover el texto al input principal para editar
        textInput.value = textArea.value;
        this.hideTextConfirmation();
        textInput.focus();
        this.showToast('Texto movido al editor principal', 'info');
    }

    cancelTranscribedText() {
        this.hideTextConfirmation();
        this.showToast('Transcripción cancelada', 'info');
    }

    // ===========================================
    // GESTIÓN DE NPCs
    // ===========================================
    openNPCModal() {
        document.getElementById('npc-modal').classList.add('active');
        document.getElementById('npc-name').focus();
    }

    // ===========================================
    // GESTIÓN DE PCs
    // ===========================================
    openPCModal() {
        document.getElementById('pc-modal').classList.add('active');
        document.getElementById('pc-name').focus();
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
        
        // Limpiar formularios
        document.getElementById('npc-form').reset();
        document.getElementById('pc-form').reset();
    }

    async createNPC() {
        const formData = {
            name: document.getElementById('npc-name').value.trim(),
            voice_type: document.getElementById('npc-voice').value,
            personality: document.getElementById('npc-personality').value.trim()
        };
        
        if (!formData.name) {
            this.showToast('El nombre del NPC es requerido', 'error');
            return;
        }
        
        try {
            this.showLoading(true);
            
            const response = await fetch('/api/npc', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            const newNPC = await response.json();
            
            this.closeModals();
            this.showToast(`NPC "${formData.name}" creado exitosamente`, 'success');
            
            // Recargar lista de NPCs
            await this.loadNPCs();
            
        } catch (error) {
            this.showToast('Error al crear NPC: ' + error.message, 'error');
            console.error('Error creating NPC:', error);
        } finally {
            this.showLoading(false);
        }
    }

    async createPC() {
        const formData = {
            name: document.getElementById('pc-name').value.trim(),
            race: document.getElementById('pc-race').value,
            class: document.getElementById('pc-class').value,
            level: document.getElementById('pc-level').value,
            background: document.getElementById('pc-background').value,
            notes: document.getElementById('pc-notes').value.trim()
        };
        
        if (!formData.name) {
            this.showToast('El nombre del personaje es requerido', 'error');
            return;
        }
        
        try {
            this.showLoading(true);
            
            const response = await fetch('/api/pc', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            const newPC = await response.json();
            
            this.closeModals();
            this.showToast(`Personaje "${formData.name}" creado exitosamente`, 'success');
            
            // Recargar lista de PCs
            await this.loadPCs();
            
        } catch (error) {
            this.showToast('Error al crear personaje: ' + error.message, 'error');
            console.error('Error creating PC:', error);
        } finally {
            this.showLoading(false);
        }
    }

    // ===========================================
    // MEMORIA
    // ===========================================
    async loadMemory() {
        try {
            this.showLoading(true);
            
            // Por ahora, simular datos de memoria
            // En el futuro, esto llamará a un endpoint real
            const mockMemory = await this.getMockMemoryData();
            this.updateMemoryList(mockMemory);
            
        } catch (error) {
            this.showToast('Error al cargar memoria: ' + error.message, 'error');
            console.error('Error loading memory:', error);
        } finally {
            this.showLoading(false);
        }
    }

    async getMockMemoryData() {
        // Simular datos de memoria para demostración
        return [
            {
                id: 1,
                npc_name: 'Grunk el Herrero',
                pc_name: 'Aragorn',
                player_text: '¿Cuánto cuesta esta espada?',
                npc_response: 'Esta espada élfica te costará 150 monedas de oro, pero viendo que eres un guerrero experimentado, te haré un descuento.',
                timestamp: new Date().toISOString()
            },
            {
                id: 2,
                npc_name: 'Elara la Sabia',
                pc_name: 'Gandalf',
                player_text: 'Necesito información sobre el dragón de las montañas.',
                npc_response: 'Ah, hablas de Smaug. Es una criatura antigua y poderosa. Tengo un mapa que podría interesarte...',
                timestamp: new Date(Date.now() - 3600000).toISOString()
            }
        ];
    }

    updateMemoryList(memoryEntries) {
        const memoryList = document.getElementById('memory-list');
        
        if (memoryEntries.length === 0) {
            memoryList.innerHTML = `
                <div class="welcome-message">
                    <i class="fas fa-brain"></i>
                    <h3>No hay interacciones registradas</h3>
                    <p>Las conversaciones aparecerán aquí automáticamente</p>
                </div>
            `;
            return;
        }
        
        memoryList.innerHTML = memoryEntries.map(entry => this.createMemoryEntry(entry)).join('');
    }

    createMemoryEntry(entry) {
        const date = new Date(entry.timestamp);
        const timeStr = date.toLocaleString();
        
        return `
            <div class="memory-entry">
                <div class="memory-header">
                    <div class="memory-participants">
                        <div class="participant npc">
                            <i class="fas fa-user-tie"></i>
                            <span>${entry.npc_name}</span>
                        </div>
                        <div class="participant pc">
                            <i class="fas fa-user-shield"></i>
                            <span>${entry.pc_name}</span>
                        </div>
                    </div>
                    <div class="memory-time">${timeStr}</div>
                </div>
                <div class="memory-conversation">
                    <div class="memory-message player">
                        <div class="memory-speaker">${entry.pc_name}</div>
                        <div>${entry.player_text}</div>
                    </div>
                    <div class="memory-message npc">
                        <div class="memory-speaker">${entry.npc_name}</div>
                        <div>${entry.npc_response}</div>
                    </div>
                </div>
            </div>
        `;
    }

    filterMemory() {
        // Implementar filtrado de memoria por NPC/PC
        const npcFilter = document.getElementById('memory-npc-filter').value;
        const pcFilter = document.getElementById('memory-pc-filter').value;
        
        // Por ahora, solo recargar toda la memoria
        // En una implementación real, esto filtraría los datos
        this.loadMemory();
    }

    // ===========================================
    // UTILIDADES
    // ===========================================
    getNPCName(npcId) {
        const select = document.getElementById('current-npc');
        const option = select.querySelector(`option[value="${npcId}"]`);
        return option ? option.textContent : 'NPC Desconocido';
    }

    getPCName(pcId) {
        const select = document.getElementById('current-pc');
        const option = select.querySelector(`option[value="${pcId}"]`);
        return option ? option.textContent.split(' (')[0] : 'Personaje Desconocido';
    }

    showLoading(show, message = 'Procesando...') {
        const overlay = document.getElementById('loading-overlay');
        const text = overlay.querySelector('p');
        
        text.textContent = message;
        
        if (show) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }

    showChatLoading(show, message = 'Procesando...') {
        const chatLoading = document.getElementById('chat-loading');
        const messageText = document.getElementById('loading-message-text');
        
        messageText.textContent = message;
        
        if (show) {
            chatLoading.classList.remove('hidden');
        } else {
            chatLoading.classList.add('hidden');
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;
        
        container.appendChild(toast);
        
        // Auto-remove después de 5 segundos
        setTimeout(() => {
            if (toast.parentNode) {
                container.removeChild(toast);
            }
        }, 5000);
    }

    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
}

// ===========================================
// INICIALIZACIÓN DE LA APLICACIÓN
// ===========================================
document.addEventListener('DOMContentLoaded', () => {
    // Verificar que todos los elementos necesarios estén presentes
    const requiredElements = [
        'current-npc', 'current-pc', 'text-input', 'send-text',
        'record-voice', 'play-last', 'chat-messages', 'npcs-grid'
    ];
    
    const missingElements = requiredElements.filter(id => !document.getElementById(id));
    
    if (missingElements.length > 0) {
        console.error('Elementos faltantes:', missingElements);
        return;
    }
    
    // Inicializar la aplicación
    window.npcAssistant = new NPCAssistant();
});

// ===========================================
// MANEJO DE ERRORES GLOBALES
// ===========================================
window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
    if (window.npcAssistant) {
        window.npcAssistant.showToast('Ha ocurrido un error inesperado', 'error');
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Promesa rechazada:', event.reason);
    if (window.npcAssistant) {
        window.npcAssistant.showToast('Error en la comunicación con el servidor', 'error');
    }
});

// ===========================================
// FUNCIONES AUXILIARES
// ===========================================
function formatTime(timestamp) {
    return new Date(timestamp).toLocaleString();
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Función para validar respuestas de la API
function validateApiResponse(response) {
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response;
}

// Función para formatear errores
function formatError(error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return 'No se puede conectar con el servidor. Verifica tu conexión.';
    }
    return error.message || 'Error desconocido';
}