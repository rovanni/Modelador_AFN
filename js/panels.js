/* Modais, tabela de transição, validador, determinização (AFN -> AFD) e configuração de transições */
// ----------------- MODAL DE PROMPT CUSTOMIZADO E RENOMEAÇÃO -----------------
function openPromptModal(title, desc, defaultValue, action, targetId = null) {
    document.getElementById('prompt-modal-title').textContent = title;
    document.getElementById('prompt-modal-desc').innerHTML = desc;
    
    const input = document.getElementById('prompt-modal-input');
    input.value = defaultValue;
    
    promptAction = action;
    promptTargetId = targetId;
    
    document.getElementById('prompt-modal').classList.remove('hidden');
    
    setTimeout(() => {
        input.focus();
        input.select();
    }, 50);
}

function closePromptModal() {
    document.getElementById('prompt-modal').classList.add('hidden');
    promptAction = null;
    promptTargetId = null;
}

function confirmPromptModal() {
    const inputVal = document.getElementById('prompt-modal-input').value.trim();
    
    if (promptAction === 'rename') {
        const success = renameState(promptTargetId, inputVal);
        if (success) {
            closePromptModal();
        }
    } else if (promptAction === 'add') {
        if (!inputVal) {
            showAlert("Erro ao adicionar", "O nome do estado não pode ser vazio.");
            return;
        }
        const regex = /^[a-zA-Z0-9_-]+$/;
        if (!regex.test(inputVal)) {
            showAlert("Erro ao adicionar", "O nome do estado deve conter apenas letras, números, underlines (_) e hifens (-).");
            return;
        }
        if (states.some(s => s.id === inputVal)) {
            showAlert("Erro ao adicionar", `Já existe um estado chamado "${inputVal}".`);
            return;
        }
        
        stopSimulation();
        addNewState(null, null, inputVal);
        closePromptModal();
    }
}

function handleAddStateClick() {
    stopSimulation();
    let nextIndex = 0;
    while (states.some(s => s.id === `q${nextIndex}`)) {
        nextIndex++;
    }
    const defaultId = `q${nextIndex}`;
    
    openPromptModal(
        "Adicionar Estado",
        "Digite o nome do novo estado:",
        defaultId,
        'add'
    );
}

function contextRenameState() {
    if (contextNode) {
        stopSimulation();
        openPromptModal(
            "Renomear Estado",
            `Digite o novo nome para o estado <strong class="text-indigo-600 dark:text-indigo-400 font-mono">${contextNode.id}</strong>:`,
            contextNode.id,
            'rename',
            contextNode.id
        );
    }
    hideContextMenu();
}

function renameState(oldId, newId) {
    newId = newId.trim();
    if (!newId) {
        showAlert("Erro ao renomear", "O nome do estado não pode ser vazio.");
        return false;
    }

    const regex = /^[a-zA-Z0-9_-]+$/;
    if (!regex.test(newId)) {
        showAlert("Erro ao renomear", "O nome do estado deve conter apenas letras, números, underlines (_) e hifens (-).");
        return false;
    }

    if (oldId !== newId && states.some(s => s.id === newId)) {
        showAlert("Erro ao renomear", `Já existe um estado chamado "${newId}".`);
        return false;
    }

    saveHistory();
    stopSimulation();

    // 1. Atualizar o ID do estado na lista de estados
    const stateObj = states.find(s => s.id === oldId);
    if (stateObj) {
        stateObj.id = newId;
    }

    // 2. Atualizar o initialStateId se necessário
    if (initialStateId === oldId) {
        initialStateId = newId;
    }

    // 3. Atualizar o acceptingStateIds se necessário
    const idx = acceptingStateIds.indexOf(oldId);
    if (idx !== -1) {
        acceptingStateIds[idx] = newId;
    }

    // 4. Atualizar transições
    if (transitions[oldId]) {
        transitions[newId] = transitions[oldId];
        delete transitions[oldId];
    }

    // Atualiza destinos de transições que apontavam para este nó
    Object.keys(transitions).forEach(fromId => {
        const allSymbols = [...alphabet, 'ε'];
        allSymbols.forEach(sym => {
            if (transitions[fromId][sym]) {
                transitions[fromId][sym] = transitions[fromId][sym].map(dest => dest === oldId ? newId : dest);
            }
        });
    });

    // 5. Atualizar interface, canvas e salvar
    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
    return true;
}

function updateAlphabet() {
    const val = document.getElementById('alphabet-input').value;
    const parsed = val.split(',')
                     .map(s => s.trim())
                     .filter(s => s.length > 0 && s !== 'ε'); // Impede 'ε' no alfabeto regular
    
    if (parsed.length === 0) {
        showAlert("Erro de Alfabeto", "O alfabeto precisa conter pelo menos um símbolo válido.");
        return;
    }

    saveHistory();
    alphabet = parsed;

    // Ajustar transições para se adequar ao novo alfabeto (mantendo ε e limpando símbolos removidos)
    states.forEach(node => {
        const oldTrans = transitions[node.id] || {};
        transitions[node.id] = {};
        
        // Copia transições dos símbolos que permaneceram no alfabeto
        alphabet.forEach(sym => {
            transitions[node.id][sym] = oldTrans[sym] || [];
        });
        
        // Mantém ε
        transitions[node.id]['ε'] = oldTrans['ε'] || [];
    });

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}

// Cria e adiciona um novo nó ao array de estados
function addNewState(x = null, y = null, customId = null) {
    saveHistory();
    let id = customId;
    if (!id) {
        let nextIndex = 0;
        while (states.some(s => s.id === `q${nextIndex}`)) {
            nextIndex++;
        }
        id = `q${nextIndex}`;
    }
    
    const container = document.getElementById('canvas-container');
    const padX = 35;
    const padYTop = 55;
    const padYBottom = 35;
    const w = container.clientWidth;
    const h = container.clientHeight;

    if (x === null) {
        x = (w / 2) + (Math.random() * 100 - 50);
    }
    if (y === null) {
        y = (h / 2) + (Math.random() * 100 - 50);
    }

    x = Math.max(padX, Math.min(w - padX, x));
    y = Math.max(padYTop, Math.min(h - padYBottom, y));

    const newState = { id, x, y };
    states.push(newState);

    // Inicializar transições vazias (sem conexões iniciais no AFN)
    transitions[id] = {};
    [...alphabet, 'ε'].forEach(sym => {
        transitions[id][sym] = [];
    });

    if (states.length === 1 || !initialStateId) {
        initialStateId = id;
    }

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}

function removeState(id) {
    if (states.length <= 1) {
        showAlert("Ação Negada", "O autômato precisa conter pelo menos um estado.");
        return;
    }

    saveHistory();
    selectedStateIds = selectedStateIds.filter(selId => selId !== id);
    states = states.filter(s => s.id !== id);

    acceptingStateIds = acceptingStateIds.filter(fId => fId !== id);

    if (initialStateId === id && states.length > 0) {
        initialStateId = states[0].id;
    }

    // Remover regras associadas do nó de origem
    delete transitions[id];

    // Remover referências a este estado em todas as transições de destino
    Object.keys(transitions).forEach(fromId => {
        const allSymbols = [...alphabet, 'ε'];
        allSymbols.forEach(sym => {
            if (transitions[fromId][sym]) {
                transitions[fromId][sym] = transitions[fromId][sym].filter(dest => dest !== id);
            }
        });
    });

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}

function toggleAcceptance(id) {
    saveHistory();
    const index = acceptingStateIds.indexOf(id);
    if (index > -1) {
        acceptingStateIds.splice(index, 1);
    } else {
        acceptingStateIds.push(id);
    }
    redrawGraph();
    saveToLocalStorage();
}

function setInitialState(id) {
    saveHistory();
    initialStateId = id;
    redrawGraph();
    saveToLocalStorage();
}

function toggleTransitionTarget(fromId, sym, toId) {
    saveHistory();
    if (!transitions[fromId]) {
        transitions[fromId] = {};
    }
    if (!transitions[fromId][sym]) {
        transitions[fromId][sym] = [];
    }
    
    const idx = transitions[fromId][sym].indexOf(toId);
    if (idx > -1) {
        // Remove
        transitions[fromId][sym].splice(idx, 1);
    } else {
        // Add
        transitions[fromId][sym].push(toId);
    }
    
    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}

function clearAutomaton() {
    saveHistory();
    states = [];
    acceptingStateIds = [];
    initialStateId = "";
    transitions = {};
    addNewState();
    saveToLocalStorage();
}

// ----------------- RENDERIZAÇÃO DA TABELA (UI) -----------------
function buildStateTable() {
    const tbody = document.getElementById('state-table-body');
    tbody.innerHTML = "";
    document.getElementById('state-count').textContent = states.length;

    states.forEach(node => {
        const tr = document.createElement('tr');
        tr.className = "border-b border-slate-100 dark:border-slate-900/40 hover:bg-slate-100/50 dark:hover:bg-slate-900/20 transition duration-150";
        tr.dataset.state = node.id;

        // Nome do nó com botão de renomear
        const tdName = document.createElement('td');
        tdName.className = "py-3 text-slate-800 dark:text-slate-200 code-font font-bold";
        
        const nameContainer = document.createElement('div');
        nameContainer.className = "flex items-center gap-1.5";
        
        const spanName = document.createElement('span');
        spanName.textContent = node.id;
        nameContainer.appendChild(spanName);
        
        const renameBtn = document.createElement('button');
        renameBtn.className = "text-slate-400 hover:text-indigo-500 transition-colors p-0.5";
        renameBtn.title = "Renomear estado";
        renameBtn.onclick = () => {
            stopSimulation();
            openPromptModal(
                "Renomear Estado",
                `Digite o novo nome para o estado <strong class="text-indigo-600 dark:text-indigo-400 font-mono">${node.id}</strong>:`,
                node.id,
                'rename',
                node.id
            );
        };
        renameBtn.innerHTML = `
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                    </svg>
                `;
        nameContainer.appendChild(renameBtn);
        tdName.appendChild(nameContainer);
        tr.appendChild(tdName);

        // Checkbox Inicial
        const tdInit = document.createElement('td');
        tdInit.className = "py-3 text-center";
        tdInit.innerHTML = `
                    <input type="radio" name="initial-node" ${initialStateId === node.id ? 'checked' : ''} 
                           onchange="setInitialState('${node.id}')"
                           class="w-4 h-4 rounded-full text-indigo-500 focus:ring-indigo-500 bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 cursor-pointer">
                `;
        tr.appendChild(tdInit);

        // Checkbox Final (Aceitação)
        const tdFinal = document.createElement('td');
        tdFinal.className = "py-3 text-center";
        tdFinal.innerHTML = `
                    <input type="checkbox" ${acceptingStateIds.includes(node.id) ? 'checked' : ''} 
                           onchange="toggleAcceptance('${node.id}')"
                           class="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 cursor-pointer">
                `;
        tr.appendChild(tdFinal);

        // Coluna das transições (badges interativos por símbolo, incluindo ε)
        const tdTrans = document.createElement('td');
        tdTrans.className = "py-3 pl-3";
        
        const wrapper = document.createElement('div');
        wrapper.className = "flex flex-col gap-2";
        
        const allSymbols = [...alphabet, 'ε'];
        allSymbols.forEach(sym => {
            const row = document.createElement('div');
            row.className = "flex flex-col sm:flex-row sm:items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 py-1.5 border-b border-slate-100/50 dark:border-slate-900/20";
            row.dataset.sym = sym;
            row.innerHTML = `<span class="min-w-[80px]">Ao ler <strong class="text-indigo-600 dark:text-indigo-400 font-mono">${sym}</strong>:</span>`;
            
            const pillsContainer = document.createElement('div');
            pillsContainer.className = "flex flex-wrap gap-1";
            
            states.forEach(s => {
                const pill = document.createElement('button');
                const isTarget = (transitions[node.id]?.[sym] || []).includes(s.id);
                pill.type = "button";
                pill.className = `px-2 py-0.5 rounded text-[10px] font-bold font-mono transition-all ${
                            isTarget 
                            ? "bg-indigo-500 text-white dark:bg-indigo-600 shadow-sm" 
                            : "bg-slate-100 dark:bg-slate-950 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/40"
                        }`;
                pill.textContent = s.id;
                pill.onclick = () => {
                    toggleTransitionTarget(node.id, sym, s.id);
                };
                pillsContainer.appendChild(pill);
            });
            row.appendChild(pillsContainer);
            wrapper.appendChild(row);
        });
        tdTrans.appendChild(wrapper);
        tr.appendChild(tdTrans);

        // Ações de exclusão
        const tdActions = document.createElement('td');
        tdActions.className = "py-3 text-center";
        tdActions.innerHTML = `
                    <button onclick="removeState('${node.id}')" class="text-rose-600 dark:text-rose-500 hover:text-rose-400 transition" title="Excluir nó">
                        Excluir
                    </button>
                `;
        tr.appendChild(tdActions);

        tbody.appendChild(tr);
    });
    runDiagnostics();
}

// ----------------- VALIDADOR DE DIAGNÓSTICOS DE CONSISTÊNCIA -----------------
function runDiagnostics() {
    const container = document.getElementById('validator-status');
    if (!container) return;
    container.innerHTML = "";

    const errors = [];
    const warnings = [];

    // 1. Verificar Estado Inicial
    if (!initialStateId || !states.some(s => s.id === initialStateId)) {
        errors.push("Nenhum estado inicial definido.");
    }

    // 2. Verificar Estados de Aceitação
    const validAccepting = acceptingStateIds.filter(fId => states.some(s => s.id === fId));
    if (validAccepting.length === 0) {
        warnings.push("Nenhum estado final (de aceitação) definido.");
    }

    // 3. Conectividade / Estados Inalcançáveis no AFN
    if (initialStateId && states.some(s => s.id === initialStateId)) {
        const reachable = new Set();
        const queue = [initialStateId];
        
        // Aplica epsilon-closure inicial
        const initialClosure = epsilonClosure([initialStateId]);
        initialClosure.forEach(s => {
            reachable.add(s);
            if (s !== initialStateId) queue.push(s);
        });
        reachable.add(initialStateId);

        while (queue.length > 0) {
            const curr = queue.shift();
            const allSymbols = [...alphabet, 'ε'];
            allSymbols.forEach(sym => {
                const dests = transitions[curr]?.[sym] || [];
                dests.forEach(dest => {
                    if (states.some(s => s.id === dest)) {
                        // Aplica fechamento-ε do destino
                        const closure = epsilonClosure([dest]);
                        closure.forEach(cl => {
                            if (!reachable.has(cl)) {
                                reachable.add(cl);
                                queue.push(cl);
                            }
                        });
                    }
                });
            });
        }

        const unreachable = states.filter(s => !reachable.has(s.id));
        if (unreachable.length > 0) {
            const names = unreachable.map(s => `<b>${s.id}</b>`).join(", ");
            warnings.push(`Estado(s) inalcançável(is) a partir do inicial (incluindo caminhos ε): ${names}.`);
        }
    }

    // Renderizar resultados
    if (errors.length === 0 && warnings.length === 0) {
        const item = document.createElement('div');
        item.className = "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 rounded-xl text-xs flex items-center gap-2 font-medium";
        item.innerHTML = `
                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <span>AFN estruturado corretamente! Pronto para simulação.</span>
                `;
        container.appendChild(item);
    } else {
        errors.forEach(err => {
            const item = document.createElement('div');
            item.className = "text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl text-xs flex items-start gap-2 font-medium";
            item.innerHTML = `
                        <svg class="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                        <span>${err}</span>
                    `;
            container.appendChild(item);
        });

        warnings.forEach(warn => {
            const item = document.createElement('div');
            item.className = "text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-xl text-xs flex items-start gap-2 font-medium";
            item.innerHTML = `
                        <svg class="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <span>${warn}</span>
                    `;
            container.appendChild(item);
        });
    }
}

// ----------------- DETERMINISAÇÃO DE AFN (CONVERSÃO PARA AFD) -----------------
function determinizeAutomaton() {
    if (states.length === 0) return;
    if (!initialStateId || !states.some(s => s.id === initialStateId)) {
        showAlert("Erro de Validação", "Por favor, defina um estado inicial antes de realizar a determinisação.");
        return;
    }

    // Fechamento-ε do estado inicial como estado inicial do AFD
    const dfaInitialSet = epsilonClosure([initialStateId]);
    dfaInitialSet.sort();
    const dfaInitialKey = dfaInitialSet.join(',');

    const dfaStates = []; // Lista de conjuntos de estados (ordenados)
    const dfaStatesMap = {}; // key -> { id: "p0", label: "q0,q1", set: [...] }
    const dfaTransitions = {}; // sourceId -> { symbol: destId }
    
    const queue = [dfaInitialSet];
    dfaStatesMap[dfaInitialKey] = {
        id: 'p0',
        label: dfaInitialKey || '{}',
        set: dfaInitialSet
    };
    dfaStates.push(dfaInitialSet);

    let stateCounter = 1;

    while (queue.length > 0) {
        const currentSet = queue.shift();
        const currentKey = currentSet.join(',');
        const currentDfaState = dfaStatesMap[currentKey];

        dfaTransitions[currentDfaState.id] = {};

        // Para cada símbolo regular do alfabeto (não inclui ε)
        alphabet.forEach(sym => {
            const reached = new Set();
            currentSet.forEach(s => {
                const targets = transitions[s]?.[sym] || [];
                targets.forEach(t => reached.add(t));
            });

            const closure = epsilonClosure(Array.from(reached));
            closure.sort();
            const destKey = closure.join(',');

            if (closure.length > 0) {
                if (!dfaStatesMap.hasOwnProperty(destKey)) {
                    const newId = `p${stateCounter++}`;
                    dfaStatesMap[destKey] = {
                        id: newId,
                        label: destKey,
                        set: closure
                    };
                    dfaStates.push(closure);
                    queue.push(closure);
                }
                dfaTransitions[currentDfaState.id][sym] = dfaStatesMap[destKey].id;
            }
        });
    }

    // Montar a estrutura de dados JSON compatível com o modelador de AFD
    const generatedDfaStates = [];
    const keys = Object.keys(dfaStatesMap);
    const numStates = keys.length;
    const cx = 350, cy = 200, r = 150;
    
    keys.forEach((key, idx) => {
        const ds = dfaStatesMap[key];
        const theta = (2 * Math.PI * idx) / numStates - Math.PI / 2;
        generatedDfaStates.push({
            id: ds.id,
            label: ds.label,
            x: Math.round(cx + r * Math.cos(theta)),
            y: Math.round(cy + r * Math.sin(theta))
        });
    });

    // Mapeia estados de aceitação: qualquer subconjunto que contenha pelo menos um final do AFN
    const generatedDfaAccepting = [];
    keys.forEach(key => {
        const ds = dfaStatesMap[key];
        const containsAccepting = ds.set.some(s => acceptingStateIds.includes(s));
        if (containsAccepting) {
            generatedDfaAccepting.push(ds.id);
        }
    });

    const dfaData = {
        alphabet: [...alphabet],
        states: generatedDfaStates.map(s => ({ id: s.id, x: s.x, y: s.y })),
        initialStateId: dfaStatesMap[dfaInitialKey].id,
        acceptingStateIds: generatedDfaAccepting,
        transitions: {},
        hasManualLayout: false
    };

    // Preenche transições completas. Caso falte destino, redireciona para um estado lixeira 'pTrap'
    let needsTrap = false;
    generatedDfaStates.forEach(s => {
        dfaData.transitions[s.id] = {};
        alphabet.forEach(sym => {
            const dest = dfaTransitions[s.id]?.[sym];
            if (dest) {
                dfaData.transitions[s.id][sym] = dest;
            } else {
                needsTrap = true;
                dfaData.transitions[s.id][sym] = 'pTrap';
            }
        });
    });

    if (needsTrap) {
        dfaData.states.push({ id: 'pTrap', x: 350, y: 380 });
        dfaData.transitions['pTrap'] = {};
        alphabet.forEach(sym => {
            dfaData.transitions['pTrap'][sym] = 'pTrap';
        });
    }

    // Exibir código JSON
    const jsonStr = JSON.stringify(dfaData, null, 2);
    document.getElementById('determinize-code-textarea').value = jsonStr;
    determinizedJsonString = jsonStr;

    // Abrir modal de determinisação
    document.getElementById('determinize-modal').classList.remove('hidden');
}

function closeDeterminizeModal() {
    document.getElementById('determinize-modal').classList.add('hidden');
}

function copyDeterminizedJSON() {
    const textarea = document.getElementById('determinize-code-textarea');
    textarea.select();
    document.execCommand('copy');
    
    const btn = document.getElementById('copy-determinized-btn');
    if (btn) {
        btn.innerHTML = "✓ Copiado!";
        btn.className = "bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-2 px-5 rounded-xl transition text-xs shadow-md shadow-emerald-500/10";
        
        setTimeout(() => {
            btn.innerHTML = "Copiar JSON";
            btn.className = "bg-indigo-500 hover:bg-indigo-400 text-white font-bold py-2 px-5 rounded-xl transition text-xs shadow-md";
        }, 2000);
    }
}

function downloadDeterminizedJSON() {
    const blob = new Blob([determinizedJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `automato-afd-determinizado.json`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// ----------------- CONFIGURAÇÃO DE TRANSIÇÕES (MODAL) -----------------
function openTransitionConfigModal(fromId, toId) {
    modalFromState = fromId;
    modalToState = toId;
    
    const desc = document.getElementById('transition-modal-desc');
    desc.innerHTML = `Ligar transições de <b>${fromId}</b> para <b>${toId}</b>:`;
    
    const container = document.getElementById('transition-symbols-container');
    container.innerHTML = "";
    
    // Determina os símbolos já configurados
    const currentSyms = [];
    const allSymbols = [...alphabet, 'ε'];
    allSymbols.forEach(sym => {
        if ((transitions[fromId]?.[sym] || []).includes(toId)) {
            currentSyms.push(sym);
        }
    });
    
    modalSelectedSymbols = [...currentSyms];
    
    allSymbols.forEach(sym => {
        const btn = document.createElement('button');
        btn.type = "button";
        btn.className = getSymbolBtnClass(sym);
        btn.textContent = sym;
        btn.onclick = () => toggleModalSymbol(sym, btn);
        container.appendChild(btn);
    });
    
    document.getElementById('transition-modal').classList.remove('hidden');
}

function getSymbolBtnClass(sym) {
    const isSel = modalSelectedSymbols.includes(sym);
    return `px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition ${
                isSel 
                ? 'bg-indigo-500 text-white font-extrabold shadow-md shadow-indigo-500/25' 
                : 'bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`;
}

function toggleModalSymbol(sym, btn) {
    const idx = modalSelectedSymbols.indexOf(sym);
    if (idx > -1) {
        modalSelectedSymbols.splice(idx, 1);
    } else {
        modalSelectedSymbols.push(sym);
    }
    btn.className = getSymbolBtnClass(sym);
}

function closeTransitionModal() {
    document.getElementById('transition-modal').classList.add('hidden');
    modalFromState = null;
    modalToState = null;
    modalSelectedSymbols = [];
}

function confirmTransitionConfig() {
    saveHistory();
    
    const allSymbols = [...alphabet, 'ε'];
    allSymbols.forEach(sym => {
        const isSel = modalSelectedSymbols.includes(sym);
        if (!transitions[modalFromState]) {
            transitions[modalFromState] = {};
        }
        if (!transitions[modalFromState][sym]) {
            transitions[modalFromState][sym] = [];
        }
        
        const idx = transitions[modalFromState][sym].indexOf(modalToState);
        if (isSel) {
            if (idx === -1) {
                transitions[modalFromState][sym].push(modalToState);
            }
        } else {
            if (idx > -1) {
                transitions[modalFromState][sym].splice(idx, 1);
            }
        }
    });
    
    closeTransitionModal();
    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}
