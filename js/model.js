/* Estado global do AFN, persistência (localStorage/JSON) e histórico desfazer/refazer */
// ----------------- ESTADO GLOBAL DA APLICAÇÃO -----------------
let alphabet = ['0', '1'];
let states = [];
let initialStateId = "";
let acceptingStateIds = [];
// transitions[fromStateId][sym] = [destStateId1, destStateId2, ...]
let transitions = {};

// Identificação de visualização
const nodeRadius = 24;

// Histórico de Desfazer/Refazer (Mapeia strings JSON do estado global)
let historyStack = [];
let redoStack = [];

// Controle de Layout Compacto da Barra de Ferramentas
let isToolbarCompact = false;

// Visual State no Canvas
const canvas = document.getElementById('automaton-canvas');
const ctx = canvas.getContext('2d');
let selectedNode = null;
let selectedStateIds = [];
let isDragging = false;
let dragStartPos = { x: 0, y: 0 };
let initialSelectedPositions = [];

// Modo do Canvas: 'drag' (Mover) ou 'transition' (Criar Transições por arraste)
let canvasMode = 'drag'; 
let isDrawingTransition = false;
let transitionSourceNode = null;
let transitionTempTargetPos = { x: 0, y: 0 };

// Variável de Contexto do Canvas (Nó clicado pelo botão direito)
let contextNode = null;

// Ações Dinâmicas do Prompt Modal
let promptAction = null; // 'rename' ou 'add'
let promptTargetId = null;

// Lógica do Modal de Configuração de Transição
let modalFromState = null;
let modalToState = null;
let modalSelectedSymbols = [];

// Estado do Player de Simulação Passo a Passo
let stepString = "";
let stepIndex = 0;
let stepActiveStates = []; // Lista de IDs de estados ativos
let stepHistory = []; // [{ states: [...], transitions: [...] }]
let isPlaying = false;
let playIntervalTimer = null;

// Dados para o AFD gerado por determinisação
let determinizedJsonString = "";

// Track de toques (Mobile)
let lastTouchPos = { x: 0, y: 0 };
let hasUserDragged = false;

// ----------------- PERSISTÊNCIA (LOCAL STORAGE / JSON) -----------------
function saveToLocalStorage() {
    const data = {
        alphabet,
        states,
        initialStateId,
        acceptingStateIds,
        transitions,
        hasManualLayout: hasUserDragged
    };
    localStorage.setItem('modelador_afn_state', JSON.stringify(data));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('modelador_afn_state');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            alphabet = data.alphabet || ['0', '1'];
            document.getElementById('alphabet-input').value = alphabet.join(', ');
            states = data.states || [];
            initialStateId = data.initialStateId || "";
            acceptingStateIds = data.acceptingStateIds || [];
            transitions = data.transitions || {};
            hasUserDragged = data.hasManualLayout || false;
            
            // Garante que a estrutura das transições esteja correta
            states.forEach(s => {
                if (!transitions[s.id]) transitions[s.id] = {};
                [...alphabet, 'ε'].forEach(sym => {
                    if (!transitions[s.id][sym]) {
                        transitions[s.id][sym] = [];
                    }
                });
            });

            if (states.length > 0) {
                buildStateTable();
                redrawGraph();
                return true;
            }
        } catch (e) {
            console.error("Erro ao carregar do localStorage", e);
        }
    }
    return false;
}

function exportToJSON() {
    const data = {
        alphabet,
        states,
        initialStateId,
        acceptingStateIds,
        transitions,
        hasManualLayout: hasUserDragged
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `automato-afn.json`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importFromJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            if (!data.alphabet || !data.states || !data.transitions) {
                throw new Error("Formato inválido de arquivo JSON.");
            }

            stopSimulation();
            alphabet = data.alphabet;
            document.getElementById('alphabet-input').value = alphabet.join(', ');
            states = data.states;
            initialStateId = data.initialStateId || "";
            acceptingStateIds = data.acceptingStateIds || [];
            transitions = data.transitions;
            hasUserDragged = data.hasManualLayout || false;

            // Normalizar transições para garantir arrays de destino
            states.forEach(s => {
                if (!transitions[s.id]) transitions[s.id] = {};
                [...alphabet, 'ε'].forEach(sym => {
                    if (!Array.isArray(transitions[s.id][sym])) {
                        transitions[s.id][sym] = transitions[s.id][sym] ? [transitions[s.id][sym]] : [];
                    }
                });
            });

            buildStateTable();
            redrawGraph();
            saveToLocalStorage();
            showAlert("Projeto Carregado", "O autômato foi importado com sucesso!");
        } catch (err) {
            showAlert("Erro de Importação", "Arquivo JSON inválido: " + err.message);
        }
    };
    reader.readAsText(file);
    event.target.value = ''; // Limpar input
}

function closeAlert() {
    document.getElementById('custom-alert').classList.add('hidden');
}

// ----------------- HISTÓRICO UNDO / REDO -----------------
function saveHistory() {
    const stateSnapshot = {
        alphabet: [...alphabet],
        states: JSON.parse(JSON.stringify(states)),
        initialStateId,
        acceptingStateIds: [...acceptingStateIds],
        transitions: JSON.parse(JSON.stringify(transitions)),
        hasManualLayout: hasUserDragged
    };
    
    historyStack.push(JSON.stringify(stateSnapshot));
    redoStack = [];
    updateUndoRedoButtons();
}

function undo() {
    if (historyStack.length === 0) return;
    stopSimulation();

    const currentSnapshot = {
        alphabet: [...alphabet],
        states: JSON.parse(JSON.stringify(states)),
        initialStateId,
        acceptingStateIds: [...acceptingStateIds],
        transitions: JSON.parse(JSON.stringify(transitions)),
        hasManualLayout: hasUserDragged
    };
    redoStack.push(JSON.stringify(currentSnapshot));

    const prevStr = historyStack.pop();
    const prev = JSON.parse(prevStr);

    alphabet = prev.alphabet;
    document.getElementById('alphabet-input').value = alphabet.join(', ');
    states = prev.states;
    initialStateId = prev.initialStateId;
    acceptingStateIds = prev.acceptingStateIds;
    transitions = prev.transitions;
    hasUserDragged = prev.hasManualLayout || false;

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
    updateUndoRedoButtons();
}

function redo() {
    if (redoStack.length === 0) return;
    stopSimulation();

    const currentSnapshot = {
        alphabet: [...alphabet],
        states: JSON.parse(JSON.stringify(states)),
        initialStateId,
        acceptingStateIds: [...acceptingStateIds],
        transitions: JSON.parse(JSON.stringify(transitions)),
        hasManualLayout: hasUserDragged
    };
    historyStack.push(JSON.stringify(currentSnapshot));

    const nextStr = redoStack.pop();
    const next = JSON.parse(nextStr);

    alphabet = next.alphabet;
    document.getElementById('alphabet-input').value = alphabet.join(', ');
    states = next.states;
    initialStateId = next.initialStateId;
    acceptingStateIds = next.acceptingStateIds;
    transitions = next.transitions;
    hasUserDragged = next.hasManualLayout || false;

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
    updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    if (undoBtn) undoBtn.disabled = (historyStack.length === 0);
    if (redoBtn) redoBtn.disabled = (redoStack.length === 0);
}
