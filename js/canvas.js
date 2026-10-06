/* Desenho do grafo, arrastar/soltar, menu de contexto e modos do canvas */
// ----------------- MOTOR DE DRAWING (CANVAS) -----------------
function redrawGraph(simActiveState = null) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid(ctx);
    drawTransitions(ctx, simActiveState);
    drawStates(ctx, simActiveState);
}

function drawGrid(c) {
    const dark = isDarkTheme();
    c.strokeStyle = dark ? '#0f172a' : '#f1f5f9';
    c.lineWidth = 1;
    const gridSpacing = 40;
    const w = canvas.width / (window.devicePixelRatio || 1);
    const h = canvas.height / (window.devicePixelRatio || 1);

    for (let x = 0; x < w; x += gridSpacing) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
    }
    for (let y = 0; y < h; y += gridSpacing) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
    }
}

function drawTransitions(c, simActiveState) {
    states.forEach(fromNode => {
        // Agrupa transições por nó de destino
        const destMap = {}; // { 'destId': ['0', '1', 'ε'] }
        const allSymbols = [...alphabet, 'ε'];
        allSymbols.forEach(sym => {
            const dests = transitions[fromNode.id]?.[sym] || [];
            dests.forEach(toId => {
                if (!destMap[toId]) destMap[toId] = [];
                if (!destMap[toId].includes(sym)) {
                    destMap[toId].push(sym);
                }
            });
        });

        Object.keys(destMap).forEach(toId => {
            const toNode = states.find(s => s.id === toId);
            if (!toNode) return;

            const label = destMap[toId].join(', ');
            
            // Verifica se a transição está ativa no passo de simulação
            let isTransitionActive = false;
            if (simActiveState && simActiveState.activeTransitions) {
                isTransitionActive = simActiveState.activeTransitions.some(t => t.from === fromNode.id && t.to === toId);
            }

            if (fromNode.id === toId) {
                drawSelfLoop(c, fromNode, label, isTransitionActive);
            } else {
                // Verifica se existe transição bidirecional (em qualquer símbolo) para arquear a linha
                const reverseExists = transitions[toId] && Object.keys(transitions[toId]).some(sym => (transitions[toId][sym] || []).includes(fromNode.id));
                drawEdge(c, fromNode, toNode, label, reverseExists, isTransitionActive);
            }
        });
    });
}

function drawSelfLoop(c, node, label, isActive) {
    const dark = isDarkTheme();
    const x = node.x;
    const y = node.y - nodeRadius;

    // Roxo/Indigo em caso de ativação
    const lineStroke = isActive ? (dark ? '#a5b4fc' : '#4f46e5') : '#64748b';
    const textFill = isActive ? (dark ? '#a5b4fc' : '#4338ca') : (dark ? '#f8fafc' : '#334155');

    c.strokeStyle = lineStroke;
    c.lineWidth = isActive ? 3 : 1.5;
    c.fillStyle = textFill;

    c.beginPath();
    c.arc(x, y - 12, 17, Math.PI * 0.1, Math.PI * 0.9, true);
    c.stroke();

    const arrowAngle = Math.PI * 0.1;
    const arrowX = x + 15 * Math.cos(arrowAngle);
    const arrowY = y - 9 + 15 * Math.sin(arrowAngle);
    drawArrowHead(c, arrowX, arrowY, Math.PI * 0.62);

    c.font = "bold 13px 'Fira Code', monospace";
    c.textAlign = 'center';
    c.fillText(label, x, y - 32);
}

function drawEdge(c, from, to, label, curved, isActive) {
    const dark = isDarkTheme();
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const ux = dx / dist;
    const uy = dy / dist;

    const px = -uy;
    const py = ux;

    const lineStroke = isActive ? (dark ? '#a5b4fc' : '#4f46e5') : '#64748b';
    const textFill = isActive ? (dark ? '#a5b4fc' : '#4338ca') : (dark ? '#f8fafc' : '#334155');

    c.strokeStyle = lineStroke;
    c.lineWidth = isActive ? 3 : 1.5;
    c.fillStyle = textFill;

    if (curved) {
        const bend = 24; 
        const midX = (from.x + to.x) / 2 + px * bend;
        const midY = (from.y + to.y) / 2 + py * bend;

        const targetX = to.x - ux * nodeRadius + px * 6;
        const targetY = to.y - uy * nodeRadius + py * 6;
        const startX = from.x + ux * nodeRadius + px * 6;
        const startY = from.y + uy * nodeRadius + py * 6;

        c.beginPath();
        c.moveTo(startX, startY);
        c.quadraticCurveTo(midX, midY, targetX, targetY);
        c.stroke();

        const angle = Math.atan2(targetY - midY, targetX - midX);
        drawArrowHead(c, targetX, targetY, angle);

        c.font = "bold 13px 'Fira Code', monospace";
        c.textAlign = 'center';
        c.fillText(label, midX + px * 4, midY + py * 4 + 4);
    } else {
        const startX = from.x + ux * nodeRadius;
        const startY = from.y + uy * nodeRadius;
        const endX = to.x - ux * nodeRadius;
        const endY = to.y - uy * nodeRadius;

        c.beginPath();
        c.moveTo(startX, startY);
        c.lineTo(endX, endY);
        c.stroke();

        const angle = Math.atan2(endY - startY, endX - startX);
        drawArrowHead(c, endX, endY, angle);

        const textX = (startX + endX) / 2 - px * 10;
        const textY = (startY + endY) / 2 - py * 10 + 4;
        c.font = "bold 13px 'Fira Code', monospace";
        c.textAlign = 'center';
        c.fillText(label, textX, textY);
    }
}

function drawArrowHead(c, x, y, angle) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 10 * Math.cos(angle - 0.35), y - 10 * Math.sin(angle - 0.35));
    c.lineTo(x - 8 * Math.cos(angle), y - 8 * Math.sin(angle));
    c.lineTo(x - 10 * Math.cos(angle + 0.35), y - 10 * Math.sin(angle + 0.35));
    c.closePath();
    c.fill();
}

function drawStates(c, simActiveState) {
    const dark = isDarkTheme();
    states.forEach(node => {
        const isCurrent = simActiveState && simActiveState.currentStates && simActiveState.currentStates.includes(node.id);
        const isInitial = (node.id === initialStateId);
        const isFinal = acceptingStateIds.includes(node.id);

        let strokeStyle = '#64748b';
        let glowColor = 'transparent';

        if (isCurrent) {
            strokeStyle = dark ? '#a5b4fc' : '#4f46e5';
            glowColor = dark ? 'rgba(165, 180, 252, 0.25)' : 'rgba(79, 70, 229, 0.15)';
        } else if (isFinal) {
            strokeStyle = dark ? '#34d399' : '#047857';
        }

        // Desenhar anel de brilho
        if (isCurrent) {
            c.beginPath();
            c.arc(node.x, node.y, nodeRadius + 5, 0, Math.PI * 2);
            c.fillStyle = glowColor;
            c.fill();
        }

        // Desenhar anel de seleção
        const isSelected = selectedStateIds.includes(node.id);
        if (isSelected) {
            c.save();
            c.beginPath();
            c.arc(node.x, node.y, nodeRadius + 5, 0, Math.PI * 2);
            c.strokeStyle = dark ? '#818cf8' : '#4f46e5';
            c.lineWidth = 2;
            c.setLineDash([4, 3]);
            c.stroke();
            c.restore();
        }

        // Círculo principal
        c.beginPath();
        c.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);
        c.fillStyle = dark ? '#1e293b' : '#ffffff';
        c.fill();
        c.strokeStyle = strokeStyle;
        c.lineWidth = isCurrent ? 3 : (isInitial ? 2.5 : 1.5);
        c.stroke();

        // Desenha círculo duplo se for de aceitação
        if (isFinal) {
            c.beginPath();
            c.arc(node.x, node.y, nodeRadius - 5, 0, Math.PI * 2);
            c.strokeStyle = strokeStyle;
            c.lineWidth = 1;
            c.stroke();
        }

        // Seta de estado inicial
        if (isInitial) {
            c.strokeStyle = dark ? '#64748b' : '#475569';
            c.lineWidth = 2;
            c.fillStyle = dark ? '#64748b' : '#475569';
            
            const startX = node.x - nodeRadius - 30;
            const endX = node.x - nodeRadius;
            c.beginPath();
            c.moveTo(startX, node.y);
            c.lineTo(endX, node.y);
            c.stroke();
            
            drawArrowHead(c, endX, node.y, 0);
        }

        // Rótulo do estado
        c.fillStyle = isCurrent ? (dark ? '#a5b4fc' : '#4338ca') : (dark ? '#ffffff' : '#0f172a');
        const fontSize = getNodeFontSize(c, node.id, 14, nodeRadius);
        c.font = `bold ${fontSize}px 'Fira Code', monospace`;
        c.textAlign = 'center';
        c.fillText(node.id, node.x, node.y + (fontSize / 3));
    });
}

// ----------------- ARRASTAR E SOLTAR E GESTOS NO CANVAS -----------------
canvas.addEventListener('mousedown', handleMouseDown);
canvas.addEventListener('mousemove', handleMouseMove);
canvas.addEventListener('mouseup', handleMouseUp);
canvas.addEventListener('mouseleave', handleMouseUp);
canvas.addEventListener('dblclick', handleDoubleClick);
canvas.addEventListener('contextmenu', handleContextMenu);

canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
canvas.addEventListener('touchend', handleTouchEnd);

function getCanvasMousePos(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
}

function handleMouseDown(evt) {
    const pos = getCanvasMousePos(evt);
    const clickedNode = states.find(s => {
        const dist = Math.sqrt((s.x - pos.x) ** 2 + (s.y - pos.y) ** 2);
        return dist <= nodeRadius + 10;
    });

    if (clickedNode) {
        saveHistory();
        if (evt.shiftKey || canvasMode === 'transition') {
            isDrawingTransition = true;
            transitionSourceNode = clickedNode;
            transitionTempTargetPos = { x: pos.x, y: pos.y };
        } else {
            const isCtrl = evt.ctrlKey || evt.metaKey;
            if (isCtrl) {
                if (selectedStateIds.includes(clickedNode.id)) {
                    selectedStateIds = selectedStateIds.filter(id => id !== clickedNode.id);
                } else {
                    selectedStateIds.push(clickedNode.id);
                }
            } else {
                if (!selectedStateIds.includes(clickedNode.id)) {
                    selectedStateIds = [clickedNode.id];
                }
            }
            
            selectedNode = clickedNode;
            isDragging = true;
            dragStartPos = { x: pos.x, y: pos.y };
            initialSelectedPositions = states
                .filter(s => selectedStateIds.includes(s.id))
                .map(s => ({ id: s.id, x: s.x, y: s.y }));
        }
        hideContextMenu();
    } else {
        selectedStateIds = [];
        hideContextMenu();
    }
    redrawGraph();
}

function handleMouseMove(evt) {
    const pos = getCanvasMousePos(evt);
    
    if (isDrawingTransition && transitionSourceNode) {
        transitionTempTargetPos = { x: pos.x, y: pos.y };
        redrawGraph();
        return;
    }

    if (!isDragging || !selectedNode) return;
    
    hasUserDragged = true;
    
    const padX = 35;
    const padYTop = 55;
    const padYBottom = 35;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    const dx = pos.x - dragStartPos.x;
    const dy = pos.y - dragStartPos.y;

    initialSelectedPositions.forEach(initPos => {
        const s = states.find(node => node.id === initPos.id);
        if (s) {
            s.x = Math.max(padX, Math.min(w - padX, initPos.x + dx));
            s.y = Math.max(padYTop, Math.min(h - padYBottom, initPos.y + dy));
        }
    });

    redrawGraph();
}

function handleMouseUp(evt) {
    if (isDrawingTransition && transitionSourceNode) {
        isDrawingTransition = false;
        const pos = getCanvasMousePos(evt);
        const targetNode = states.find(s => {
            const dist = Math.sqrt((s.x - pos.x) ** 2 + (s.y - pos.y) ** 2);
            return dist <= nodeRadius + 10;
        });
        
        if (targetNode) {
            openTransitionConfigModal(transitionSourceNode.id, targetNode.id);
        }
        
        transitionSourceNode = null;
        redrawGraph();
    }

    if (isDragging) {
        isDragging = false;
        selectedNode = null;
        saveToLocalStorage();
    }
}

function handleDoubleClick(evt) {
    const pos = getCanvasMousePos(evt);
    const clickedNode = states.find(s => {
        const dist = Math.sqrt((s.x - pos.x) ** 2 + (s.y - pos.y) ** 2);
        return dist <= nodeRadius + 10;
    });

    if (clickedNode) {
        toggleAcceptance(clickedNode.id);
        buildStateTable();
    } else {
        addNewState(pos.x, pos.y);
    }
}

// ----------------- MENU DE CONTEXTO DO CANVAS (BOTÃO DIREITO) -----------------
function handleContextMenu(evt) {
    evt.preventDefault();
    const pos = getCanvasMousePos(evt);
    const clickedNode = states.find(s => {
        const dist = Math.sqrt((s.x - pos.x) ** 2 + (s.y - pos.y) ** 2);
        return dist <= nodeRadius + 10;
    });

    const menu = document.getElementById('canvas-context-menu');
    if (clickedNode) {
        contextNode = clickedNode;
        menu.style.left = `${evt.clientX + 5}px`;
        menu.style.top = `${evt.clientY + 5}px`;
        menu.classList.remove('hidden');
    } else {
        hideContextMenu();
    }
}

function hideContextMenu() {
    const menu = document.getElementById('canvas-context-menu');
    menu.classList.add('hidden');
    contextNode = null;
}

document.addEventListener('click', (e) => {
    const menu = document.getElementById('canvas-context-menu');
    if (menu && !menu.contains(e.target)) {
        hideContextMenu();
    }
});

function contextSetInitial() {
    if (contextNode) {
        setInitialState(contextNode.id);
        buildStateTable();
    }
    hideContextMenu();
}

function contextToggleAcceptance() {
    if (contextNode) {
        toggleAcceptance(contextNode.id);
        buildStateTable();
    }
    hideContextMenu();
}

function contextDeleteState() {
    if (contextNode) {
        removeState(contextNode.id);
    }
    hideContextMenu();
}

// ----------------- ALTERNADOR DE MODO DO CANVAS (DESENHAR/MOVER) -----------------
function toggleDrawMode() {
    const btn = document.getElementById('btn-draw-mode');
    const indicator = document.getElementById('draw-mode-indicator');
    const icon = document.getElementById('draw-mode-icon');
    const label = btn.querySelector('.btn-text');
    
    if (canvasMode === 'drag') {
        canvasMode = 'transition';
        indicator.className = "w-2 h-2 rounded-full bg-indigo-500 animate-pulse";
        btn.classList.add('border-indigo-500', 'text-indigo-500');
        btn.title = "Criar Transições (ou use Shift+Arrastar)";
        if (label) label.textContent = "Criar Transições";
        if (icon) {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>';
        }
    } else {
        canvasMode = 'drag';
        indicator.className = "w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500";
        btn.classList.remove('border-indigo-500', 'text-indigo-500');
        btn.title = "Mover Nós (ou use Shift+Arrastar)";
        if (label) label.textContent = "Mover Nós";
        if (icon) {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"></path>';
        }
    }
}

// Eventos móveis adaptados
function handleTouchStart(evt) {
    if (evt.touches.length === 0) return;
    const touch = evt.touches[0];
    lastTouchPos = getCanvasMousePos(touch);
    
    const clickedNode = states.find(s => {
        const dist = Math.sqrt((s.x - lastTouchPos.x) ** 2 + (s.y - lastTouchPos.y) ** 2);
        return dist <= nodeRadius + 15;
    });
    if (clickedNode) {
        evt.preventDefault();
        handleMouseDown(touch);
    }
}

function handleTouchMove(evt) {
    if (evt.touches.length === 0) return;
    const touch = evt.touches[0];
    lastTouchPos = getCanvasMousePos(touch);
    if (isDragging || isDrawingTransition) {
        evt.preventDefault();
        handleMouseMove(touch);
    }
}

function handleTouchEnd(evt) {
    if (isDrawingTransition && transitionSourceNode) {
        isDrawingTransition = false;
        const targetNode = states.find(s => {
            const dist = Math.sqrt((s.x - lastTouchPos.x) ** 2 + (s.y - lastTouchPos.y) ** 2);
            return dist <= nodeRadius + 15;
        });
        
        if (targetNode) {
            openTransitionConfigModal(transitionSourceNode.id, targetNode.id);
        }
        transitionSourceNode = null;
        redrawGraph();
    }

    if (isDragging) {
        isDragging = false;
        selectedNode = null;
        saveToLocalStorage();
    }
}

function autoLayoutCircle() {
    let targets;
    if (selectedStateIds.length <= 1) {
        targets = states;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
    }
    
    if (targets.length === 0) return;
    saveHistory();

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    targets.forEach(s => {
        if (s.x < minX) minX = s.x;
        if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.y > maxY) maxY = s.y;
    });
    const cx = minX === Infinity ? canvas.clientWidth / 2 : (minX + maxX) / 2;
    const cy = minY === Infinity ? canvas.clientHeight / 2 : (minY + maxY) / 2;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const layoutRadius = targets.length <= 1 ? 0 : Math.min(w, h) * 0.28;

    targets.sort((a, b) => a.id.localeCompare(b.id));

    targets.forEach((node, idx) => {
        const theta = (2 * Math.PI * idx) / targets.length - Math.PI / 2;
        node.x = cx + layoutRadius * Math.cos(theta);
        node.y = cy + layoutRadius * Math.sin(theta);
    });

    if (targets.length === states.length) {
        hasUserDragged = false;
    } else {
        hasUserDragged = true;
    }

    redrawGraph();
    saveToLocalStorage();
}

// ----------------- AUXILIARES DO MOTOR VISUAL -----------------
function isDarkTheme() {
    return document.documentElement.classList.contains('dark');
}

function toggleTheme() {
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
        html.classList.remove('dark');
        localStorage.setItem('theme', 'light');
    } else {
        html.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    }
    updateThemeIcons();
    redrawGraph();
}

function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
    updateThemeIcons();
}

function updateThemeIcons() {
    const dark = isDarkTheme();
    const sun = document.getElementById('theme-sun');
    const moon = document.getElementById('theme-moon');
    
    if (dark) {
        sun.classList.remove('hidden');
        moon.classList.add('hidden');
    } else {
        sun.classList.add('hidden');
        moon.classList.remove('hidden');
    }
}

function toggleToolbarSize() {
    isToolbarCompact = !isToolbarCompact;
    const controls = document.getElementById('graph-toolbar-controls');
    const toggleText = document.getElementById('compact-toggle-text');
    
    if (isToolbarCompact) {
        controls.classList.add('toolbar-compact');
        toggleText.textContent = "Modo Texto";
        localStorage.setItem('toolbar_compact', 'true');
    } else {
        controls.classList.remove('toolbar-compact');
        toggleText.textContent = "Modo Compacto";
        localStorage.setItem('toolbar_compact', 'false');
    }
}

function initToolbarSize() {
    const saved = localStorage.getItem('toolbar_compact');
    if (saved === 'true') {
        isToolbarCompact = true;
        document.getElementById('graph-toolbar-controls').classList.add('toolbar-compact');
        document.getElementById('compact-toggle-text').textContent = "Modo Texto";
    }
}

function getNodeFontSize(c, text, maxFontSize, radius) {
    let size = maxFontSize;
    c.font = `bold ${size}px 'Fira Code', monospace`;
    while (c.measureText(text).width > (radius * 1.6) && size > 9) {
        size--;
        c.font = `bold ${size}px 'Fira Code', monospace`;
    }
    return size;
}
