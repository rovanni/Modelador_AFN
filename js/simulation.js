/* Motor do AFN e simulação de cadeias (passo a passo e lote) */
// ----------------- MOTOR E ALGORITMOS DE AFN -----------------
function epsilonClosure(stateIds) {
    let closure = new Set(stateIds);
    let queue = [...stateIds];
    
    while(queue.length > 0) {
        let current = queue.shift();
        let epsTrans = transitions[current]?.['ε'] || [];
        for(let next of epsTrans) {
            if(!closure.has(next)) {
                closure.add(next);
                queue.push(next);
            }
        }
    }
    return Array.from(closure);
}

function stepNFA(currentStates, symbol) {
    let nextStates = new Set();
    for (let state of currentStates) {
        let targets = transitions[state]?.[symbol] || [];
        for (let target of targets) {
            nextStates.add(target);
        }
    }
    return epsilonClosure(Array.from(nextStates));
}

// ----------------- SIMULAÇÃO E TESTES DE CADEIAS -----------------
function runFastSimulation() {
    const inputVal = document.getElementById('simulation-input').value.trim();
    const feedback = document.getElementById('simulation-feedback');
    
    if (states.length === 0) return;
    if (!initialStateId || !states.some(s => s.id === initialStateId)) {
        showAlert("Erro de Validação", "Por favor, defina um estado inicial antes de simular.");
        return;
    }

    // Validar símbolos da cadeia contra o alfabeto
    for (let char of inputVal) {
        if (!alphabet.includes(char)) {
            feedback.classList.remove('hidden');
            feedback.className = "mt-4 p-4 rounded-xl text-center font-bold text-sm bg-rose-500/10 text-rose-600 border border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20";
            feedback.innerHTML = `✗ Cadeia rejeitada: O símbolo '${char}' não faz parte do alfabeto.`;
            return;
        }
    }

    let current = epsilonClosure([initialStateId]);
    for (let char of inputVal) {
        current = stepNFA(current, char);
    }

    const accepted = current.some(s => acceptingStateIds.includes(s));
    feedback.classList.remove('hidden');
    
    if (accepted) {
        feedback.className = "mt-4 p-4 rounded-xl text-center font-bold text-sm bg-emerald-500/10 text-emerald-650 border border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20";
        feedback.innerHTML = `✔ Cadeia aceita! O autômato terminou nos estados: {${current.join(', ')}} (pelo menos um é de aceitação).`;
    } else {
        feedback.className = "mt-4 p-4 rounded-xl text-center font-bold text-sm bg-rose-500/10 text-rose-600 border border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20";
        if (current.length === 0) {
            feedback.innerHTML = `✗ Cadeia rejeitada: Sem caminhos ativos restantes (travou).`;
        } else {
            feedback.innerHTML = `✗ Cadeia rejeitada: O autômato terminou nos estados: {${current.join(', ')}} (nenhum é de aceitação).`;
        }
    }
}

function precomputeSimulationTrace() {
    stepHistory = [];
    
    // Passo 0 (inicial)
    const initDirect = initialStateId ? [initialStateId] : [];
    const initClosure = epsilonClosure(initDirect);
    const initEpsilon = initClosure.filter(s => !initDirect.includes(s));
    
    stepHistory.push({
        currentStates: [...initClosure],
        directStates: [...initDirect],
        epsilonStates: [...initEpsilon],
        activeTransitions: []
    });

    let current = [...initClosure];

    for (let i = 0; i < stepString.length; i++) {
        const symbol = stepString[i];
        const direct = [];
        const activeTrans = [];

        current.forEach(fromId => {
            const dests = transitions[fromId]?.[symbol] || [];
            dests.forEach(toId => {
                if (!direct.includes(toId)) {
                    direct.push(toId);
                }
                activeTrans.push({ from: fromId, to: toId });
            });
        });

        const closure = epsilonClosure(direct);
        const epsilonOnly = closure.filter(s => !direct.includes(s));

        // Coletar as transições ε ativas
        const queue = [...direct];
        const closureSet = new Set(direct);
        while (queue.length > 0) {
            const curr = queue.shift();
            const epsDests = transitions[curr]?.[ 'ε' ] || [];
            epsDests.forEach(toId => {
                if (!closureSet.has(toId)) {
                    closureSet.add(toId);
                    queue.push(toId);
                    activeTrans.push({ from: curr, to: toId });
                }
            });
        }

        stepHistory.push({
            currentStates: [...closure],
            directStates: [...direct],
            epsilonStates: [...epsilonOnly],
            activeTransitions: activeTrans
        });

        current = [...closure];
    }
}

function renderTraceGrid() {
    const container = document.getElementById('simulation-trace-container');
    const wrapper = document.getElementById('trace-columns-wrapper');
    if (!container || !wrapper) return;

    wrapper.innerHTML = "";
    container.classList.remove('hidden');

    stepHistory.forEach((step, idx) => {
        const col = document.createElement('div');
        col.id = 'trace-col-' + idx;
        col.style.cursor = 'pointer';
        col.title = 'Clique para ir até este passo';
        col.onclick = () => jumpToStep(idx);
        col.className = `flex flex-col items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all min-w-[75px] ${
                    idx === stepIndex 
                    ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-500/5 shadow-md shadow-indigo-500/10 scale-105 z-10' 
                    : 'border-transparent bg-slate-100/50 dark:bg-slate-950/40'
                }`;

        // Header da coluna
        const header = document.createElement('div');
        header.className = "flex flex-col items-center text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider";
        
        if (idx === 0) {
            header.innerHTML = '<span>Início</span><span class="text-xs mt-0.5 font-bold">➔</span>';
        } else {
            const symbol = stepString[idx - 1];
            header.innerHTML = '<span>Lê ' + symbol + '</span><span class="text-xs mt-0.5 font-bold">↓</span>';
        }
        col.appendChild(header);

        // Lista de estados ativos
        const statesContainer = document.createElement('div');
        statesContainer.className = "flex flex-col gap-2 items-center w-full";

        if (step.currentStates.length === 0) {
            const empty = document.createElement('span');
            empty.className = "text-[10px] text-rose-500 font-semibold italic";
            empty.textContent = "travou";
            statesContainer.appendChild(empty);
        } else {
            // Ordenar IDs dos estados para exibição consistente
            const sortedStates = [...step.currentStates].sort();
            sortedStates.forEach(stateId => {
                const cell = document.createElement('div');
                const isEpsilon = step.epsilonStates.includes(stateId);
                const isFinal = acceptingStateIds.includes(stateId);

                let borderClass = isEpsilon 
                    ? "border-2 border-dashed border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-900 text-indigo-500 dark:text-indigo-400"
                    : "border-2 border-indigo-600 dark:border-indigo-400 bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300";

                if (isFinal) {
                    borderClass += " ring-2 ring-emerald-500 dark:ring-emerald-400 ring-offset-1 dark:ring-offset-slate-950";
                }

                cell.className = 'w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-all shadow-sm ' + borderClass;
                cell.textContent = stateId;
                cell.title = isEpsilon 
                    ? stateId + ' (Ativado via transição ε)' 
                    : stateId + ' (Ativado via transição direta)';
                statesContainer.appendChild(cell);
            });
        }

        col.appendChild(statesContainer);
        wrapper.appendChild(col);
    });
}

function updateTraceGridHighlight() {
    stepHistory.forEach((_, idx) => {
        const col = document.getElementById('trace-col-' + idx);
        if (col) {
            if (idx === stepIndex) {
                col.className = 'flex flex-col items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all min-w-[75px] border-indigo-500 dark:border-indigo-400 bg-indigo-500/5 shadow-md shadow-indigo-500/10 scale-105 z-10';
                col.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            } else {
                col.className = 'flex flex-col items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all min-w-[75px] border-transparent bg-slate-100/50 dark:bg-slate-950/40';
            }
        }
    });
}

function startStepByStep() {
    const inputVal = document.getElementById('simulation-input').value.trim();
    if (states.length === 0) return;
    if (!initialStateId || !states.some(s => s.id === initialStateId)) {
        showAlert("Erro de Validação", "Por favor, defina um estado inicial antes de simular.");
        return;
    }

    // Validar símbolos da cadeia contra o alfabeto
    for (let char of inputVal) {
        if (!alphabet.includes(char)) {
            showAlert("Símbolo Inválido", 'O símbolo \'' + char + '\' não faz parte do alfabeto.');
            return;
        }
    }

    // Reset do estado de simulação
    stepString = inputVal;
    stepIndex = 0;
    isPlaying = false;
    stopPlayTimer();

    precomputeSimulationTrace();
    renderTraceGrid();

    document.getElementById('simulation-feedback').classList.add('hidden');
    document.getElementById('step-panel').classList.remove('hidden');

    updateStepDisplay();
    updatePlayerButtons();
    redrawGraph(stepHistory[stepIndex]);
    highlightTableStep();
}

function updateStepDisplay() {
    const display = document.getElementById('step-string-display');
    if (!display) return;
    
    display.innerHTML = "";
    for (let i = 0; i < stepString.length; i++) {
        const span = document.createElement('span');
        span.textContent = stepString[i];
        span.className = "px-0.5 font-mono";
        if (i === stepIndex - 1) {
            span.className = "px-1 bg-indigo-500 text-white rounded font-extrabold scale-110 inline-block transition-transform";
        } else if (i === stepIndex) {
            span.className = "px-0.5 text-indigo-600 dark:text-indigo-400 font-extrabold underline decoration-2";
        } else if (i < stepIndex) {
            span.className = "px-0.5 text-slate-400 dark:text-slate-600 line-through";
        }
        display.appendChild(span);
    }
    if (stepString.length === 0) {
        display.innerHTML = "<span class='text-slate-400 italic text-xs'>Cadeia Vazia (&epsilon;)</span>";
    }

    const status = document.getElementById('step-status');
    const current = stepHistory[stepIndex].currentStates;
    status.innerHTML = 'Estados ativos: {' + current.join(', ') + '}';
}

function updatePlayerButtons() {
    const prevBtn = document.getElementById('prev-step-btn');
    const nextBtn = document.getElementById('next-step-btn');
    const playBtn = document.getElementById('play-pause-btn');

    if (prevBtn) prevBtn.disabled = (stepIndex === 0);
    if (nextBtn) nextBtn.disabled = (stepIndex >= stepString.length);
    
    if (playBtn) {
        if (isPlaying) {
            playBtn.innerHTML = "⏸ Pause";
            playBtn.className = "bg-amber-500 hover:bg-amber-400 text-white text-xs font-extrabold py-1.5 px-4 rounded-xl transition flex items-center gap-1 shadow-sm shadow-amber-500/10";
        } else {
            playBtn.innerHTML = "▶ Play";
            playBtn.className = "bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-extrabold py-1.5 px-4 rounded-xl transition flex items-center gap-1 shadow-sm shadow-indigo-500/10";
        }
        if (stepIndex >= stepString.length) {
            playBtn.disabled = true;
            playBtn.className = "bg-slate-300 dark:bg-slate-800 text-slate-400 dark:text-slate-600 text-xs font-bold py-1.5 px-4 rounded-xl cursor-not-allowed flex items-center gap-1";
        } else {
            playBtn.disabled = false;
        }
    }
}

function stopPlayTimer() {
    if (playIntervalTimer) {
        clearInterval(playIntervalTimer);
        playIntervalTimer = null;
    }
}

function togglePlayPause() {
    if (isPlaying) {
        isPlaying = false;
        stopPlayTimer();
        updatePlayerButtons();
    } else {
        if (stepIndex >= stepString.length) return;
        isPlaying = true;
        updatePlayerButtons();
        playIntervalTimer = setInterval(() => {
            if (stepIndex < stepString.length) {
                nextStep();
            } else {
                isPlaying = false;
                stopPlayTimer();
                updatePlayerButtons();
            }
        }, 1000);
    }
}

/* Vai direto a um passo qualquer (usado pelo rastreamento clicável e pelos botões de início/fim). */
function jumpToStep(target) {
    if (stepHistory.length === 0) return;
    isPlaying = false;
    stopPlayTimer();
    stepIndex = Math.max(0, Math.min(stepString.length, target));
    stepActiveStates = stepHistory[stepIndex].currentStates;
    updateStepDisplay();
    updatePlayerButtons();
    updateTraceGridHighlight();
    redrawGraph(stepHistory[stepIndex]);
    highlightTableStep();
    document.getElementById('simulation-feedback').classList.add('hidden');
    if (stepIndex === stepString.length) showFinalVerdict();
}
function firstStep() { jumpToStep(0); }
function lastStep() { jumpToStep(stepString.length); }

/* Confere a tabela: destaca as linhas dos estados ativos e a regra (símbolo) que será lida a seguir. */
function highlightTableStep() {
    const active = !document.getElementById('step-panel').classList.contains('hidden') && stepHistory.length > 0 && stepHistory[stepIndex];
    const current = active ? stepHistory[stepIndex].currentStates : [];
    const nextSym = (active && stepIndex < stepString.length) ? stepString[stepIndex] : null;
    const rowOn = ['bg-indigo-500/10', 'ring-1', 'ring-inset', 'ring-indigo-500/50'];
    const symOn = ['bg-indigo-500/25', 'rounded-md', 'px-1'];
    document.querySelectorAll('#state-table-body tr').forEach((tr) => {
        const isCurrent = current.includes(tr.dataset.state);
        rowOn.forEach((c) => tr.classList.toggle(c, isCurrent));
        tr.querySelectorAll('[data-sym]').forEach((el) => {
            const on = isCurrent && nextSym !== null && el.dataset.sym === nextSym;
            symOn.forEach((c) => el.classList.toggle(c, on));
        });
    });
}

function prevStep() {
    if (stepIndex > 0) {
        stepIndex--;
        stepActiveStates = stepHistory[stepIndex].currentStates;
        updateStepDisplay();
        updatePlayerButtons();
        updateTraceGridHighlight();
        highlightTableStep();
        redrawGraph(stepHistory[stepIndex]);
        document.getElementById('simulation-feedback').classList.add('hidden');
    }
}

function nextStep() {
    if (stepIndex >= stepString.length) return;

    stepIndex++;
    const stepInfo = stepHistory[stepIndex];
    stepActiveStates = stepInfo.currentStates;

    updateStepDisplay();
    updatePlayerButtons();
    updateTraceGridHighlight();
    redrawGraph(stepInfo);

    highlightTableStep();
    if (stepIndex === stepString.length) showFinalVerdict();
}

/* Mostra o resultado final (aceita/rejeita) quando a leitura chegou ao fim da cadeia. */
function showFinalVerdict() {
    const stepInfo = stepHistory[stepIndex];
    const accepted = stepInfo.currentStates.some(s => acceptingStateIds.includes(s));
    const feedback = document.getElementById('simulation-feedback');
    feedback.classList.remove('hidden');
    
    if (accepted) {
        feedback.className = "mt-4 p-4 rounded-xl text-center font-bold text-sm bg-emerald-500/10 text-emerald-650 border border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20";
        feedback.innerHTML = '✔ Cadeia aceita! O autômato terminou nos estados: {' + stepInfo.currentStates.join(', ') + '} (pelo menos um é de aceitação).';
    } else {
        feedback.className = "mt-4 p-4 rounded-xl text-center font-bold text-sm bg-rose-500/10 text-rose-600 border border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20";
        if (stepInfo.currentStates.length === 0) {
            feedback.innerHTML = '✗ Cadeia rejeitada: Sem caminhos ativos restantes (travou).';
        } else {
            feedback.innerHTML = '✗ Cadeia rejeitada: O autômato terminou nos estados: {' + stepInfo.currentStates.join(', ') + '} (nenhum é de aceitação).';
        }
    }
}

function stopSimulation() {
    stopPlayTimer();
    isPlaying = false;
    document.getElementById('step-panel').classList.add('hidden');
    document.getElementById('simulation-trace-container').classList.add('hidden');
    document.getElementById('simulation-feedback').classList.add('hidden');
    redrawGraph();
    highlightTableStep();
}

function switchSimTab(tab) {
    const singleBtn = document.getElementById('tab-sim-single');
    const batchBtn = document.getElementById('tab-sim-batch');
    const singlePanel = document.getElementById('sim-single-panel');
    const batchPanel = document.getElementById('sim-batch-panel');

    if (tab === 'single') {
        singleBtn.className = "px-4 py-2 text-xs font-bold border-b-2 border-indigo-500 text-indigo-650 dark:text-indigo-400 transition-all uppercase tracking-wider";
        batchBtn.className = "px-4 py-2 text-xs font-bold border-b-2 border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-350 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/40";
        singlePanel.classList.remove('hidden');
        batchPanel.classList.add('hidden');
    } else {
        batchBtn.className = "px-4 py-2 text-xs font-bold border-b-2 border-indigo-500 text-indigo-650 dark:text-indigo-400 transition-all uppercase tracking-wider";
        singleBtn.className = "px-4 py-2 text-xs font-bold border-b-2 border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-350 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/40";
        batchPanel.classList.remove('hidden');
        singlePanel.classList.add('hidden');
        stopSimulation();
    }
}

function runBatchSimulation() {
    const inputVal = document.getElementById('batch-input').value;
    const container = document.getElementById('batch-results-container');
    const tbody = document.getElementById('batch-results-body');
    
    if (states.length === 0) return;
    
    const lines = inputVal.split('\n')
                         .map(line => line.trim())
                         .filter(line => line.length > 0);
                         
    if (lines.length === 0) {
        showAlert("Entrada Vazia", "Insira pelo menos uma cadeia para realizar o teste em lote.");
        return;
    }

    tbody.innerHTML = "";
    container.classList.remove('hidden');

    lines.forEach(string => {
        let current = epsilonClosure([initialStateId]);
        let pathOk = true;
        let invalidChar = null;

        for (let char of string) {
            if (!alphabet.includes(char)) {
                pathOk = false;
                invalidChar = char;
                break;
            }
            current = stepNFA(current, char);
        }

        const accepted = pathOk && current.some(s => acceptingStateIds.includes(s));
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-100/50 dark:hover:bg-slate-900/20 transition duration-150 border-b border-slate-100 dark:border-slate-900/40";

        const tdString = document.createElement('td');
        tdString.className = "py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200 tracking-wider";
        tdString.textContent = string;
        tr.appendChild(tdString);

        const tdDetails = document.createElement('td');
        tdDetails.className = "py-3 px-4 text-slate-500 dark:text-slate-400";
        if (invalidChar) {
            tdDetails.innerHTML = `<span class="text-amber-500 font-semibold">Símbolo inválido: "${invalidChar}"</span>`;
        } else if (current.length === 0) {
            tdDetails.innerHTML = `<span class="text-rose-500 font-semibold">Sem caminhos ativos (travou)</span>`;
        } else {
            tdDetails.innerHTML = `Terminou nos estados: <strong class="font-mono text-slate-700 dark:text-slate-300 font-bold">{${current.join(', ')}}</strong>`;
        }
        tr.appendChild(tdDetails);

        const tdStatus = document.createElement('td');
        tdStatus.className = "py-3 px-4 text-center";
        if (accepted) {
            tdStatus.innerHTML = `
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                            Aceito
                        </span>
                    `;
        } else {
            tdStatus.innerHTML = `
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">
                            Rejeitado
                        </span>
                    `;
        }
        tr.appendChild(tdStatus);
        tbody.appendChild(tr);
    });
}
