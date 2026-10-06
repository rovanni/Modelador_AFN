/* Exemplos clássicos e organização do layout */
// ----------------- CARREGADOR DE EXEMPLOS E LAYOUT -----------------
const examples = {
    ends01: {
        alphabet: ['0', '1'],
        states: [
            { id: 'q0', x: 130, y: 180 },
            { id: 'q1', x: 320, y: 180 },
            { id: 'q2', x: 510, y: 180 }
        ],
        initialState: 'q0',
        accepting: ['q2'],
        transitions: {
            'q0': { '0': ['q0', 'q1'], '1': ['q0'], 'ε': [] },
            'q1': { '0': [], '1': ['q2'], 'ε': [] },
            'q2': { '0': [], '1': [], 'ε': [] }
        }
    },
    contains010: {
        alphabet: ['0', '1'],
        states: [
            { id: 'q0', x: 120, y: 180 },
            { id: 'q1', x: 280, y: 180 },
            { id: 'q2', x: 440, y: 180 },
            { id: 'q3', x: 600, y: 180 }
        ],
        initialState: 'q0',
        accepting: ['q3'],
        transitions: {
            'q0': { '0': ['q0', 'q1'], '1': ['q0'], 'ε': [] },
            'q1': { '0': [], '1': ['q2'], 'ε': [] },
            'q2': { '0': ['q3'], '1': [], 'ε': [] },
            'q3': { '0': ['q3'], '1': ['q3'], 'ε': [] }
        }
    },
    unionEpsilon: {
        alphabet: ['0', '1'],
        states: [
            { id: 'q0', x: 100, y: 180 },
            { id: 'qA0', x: 260, y: 100 },
            { id: 'qA1', x: 440, y: 100 },
            { id: 'qB0', x: 260, y: 260 },
            { id: 'qB1', x: 440, y: 260 }
        ],
        initialState: 'q0',
        accepting: ['qA1', 'qB1'],
        transitions: {
            'q0': { '0': [], '1': [], 'ε': ['qA0', 'qB0'] },
            'qA0': { '0': ['qA1'], '1': [], 'ε': [] },
            'qA1': { '0': ['qA1'], '1': ['qA1'], 'ε': [] },
            'qB0': { '0': [], '1': ['qB1'], 'ε': [] },
            'qB1': { '0': ['qB1'], '1': ['qB1'], 'ε': [] }
        }
    }
};

function loadExample(key) {
    saveHistory();
    stopSimulation();
    const ex = examples[key];
    if (!ex) return;

    alphabet = [...ex.alphabet];
    document.getElementById('alphabet-input').value = alphabet.join(', ');

    states = JSON.parse(JSON.stringify(ex.states));
    initialStateId = ex.initialState;
    acceptingStateIds = [...ex.accepting];
    transitions = JSON.parse(JSON.stringify(ex.transitions));

    centerGraphCoordinates();

    buildStateTable();
    redrawGraph();
    saveToLocalStorage();
}

function centerGraphCoordinates() {
    if (states.length === 0) return;
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    states.forEach(s => {
        if (s.x < minX) minX = s.x;
        if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.y > maxY) maxY = s.y;
    });
    const graphW = maxX - minX;
    const graphH = maxY - minY;
    const graphCX = minX + graphW / 2;
    const graphCY = minY + graphH / 2;

    const w = canvas.clientWidth > 100 ? canvas.clientWidth : 500;
    const h = canvas.clientHeight > 100 ? canvas.clientHeight : 300;
    const canvasCX = w / 2;
    const canvasCY = h / 2;

    let dx = canvasCX - graphCX;
    let dy = canvasCY - graphCY;

    const padX = 35;
    const padYTop = 55;
    const padYBottom = 35;

    if (graphW <= w - 2 * padX) {
        const minDx = padX - minX;
        const maxDx = w - padX - maxX;
        dx = Math.max(minDx, Math.min(maxDx, dx));
    }
    if (graphH <= h - padYTop - padYBottom) {
        const minDy = padYTop - minY;
        const maxDy = h - padYBottom - maxY;
        dy = Math.max(minDy, Math.min(maxDy, dy));
    }

    states.forEach(s => {
        s.x += dx;
        s.y += dy;
    });
}

function manualCenterGraph() {
    saveHistory();
    centerGraphCoordinates();
    redrawGraph();
    saveToLocalStorage();
}

function getNodesToLayout() {
    if (selectedStateIds.length > 0) {
        return states.filter(s => selectedStateIds.includes(s.id));
    }
    return states;
}

function alignHorizontal() {
    let targets;
    let targetY;
    
    if (selectedStateIds.length === 0) {
        targets = states;
        if (targets.length <= 1) return;
        const sumY = targets.reduce((sum, s) => sum + s.y, 0);
        targetY = sumY / targets.length;
    } else if (selectedStateIds.length === 1) {
        const referenceNode = states.find(s => s.id === selectedStateIds[0]);
        if (!referenceNode) return;
        targets = states;
        targetY = referenceNode.y;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
        const sumY = targets.reduce((sum, s) => sum + s.y, 0);
        targetY = sumY / targets.length;
    }
    
    saveHistory();
    targets.forEach(s => {
        s.y = targetY;
    });
    hasUserDragged = true;
    redrawGraph();
    saveToLocalStorage();
}

function alignVertical() {
    let targets;
    let targetX;
    
    if (selectedStateIds.length === 0) {
        targets = states;
        if (targets.length <= 1) return;
        const sumX = targets.reduce((sum, s) => sum + s.x, 0);
        targetX = sumX / targets.length;
    } else if (selectedStateIds.length === 1) {
        const referenceNode = states.find(s => s.id === selectedStateIds[0]);
        if (!referenceNode) return;
        targets = states;
        targetX = referenceNode.x;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
        const sumX = targets.reduce((sum, s) => sum + s.x, 0);
        targetX = sumX / targets.length;
    }
    
    saveHistory();
    targets.forEach(s => {
        s.x = targetX;
    });
    hasUserDragged = true;
    redrawGraph();
    saveToLocalStorage();
}

function distributeHorizontal() {
    let targets;
    if (selectedStateIds.length <= 2) {
        targets = states;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
    }
    
    if (targets.length <= 2) return;
    
    saveHistory();
    targets.sort((a, b) => a.x - b.x);
    
    const minX = targets[0].x;
    const maxX = targets[targets.length - 1].x;
    const step = (maxX - minX) / (targets.length - 1);
    
    targets.forEach((s, idx) => {
        s.x = minX + idx * step;
    });
    hasUserDragged = true;
    redrawGraph();
    saveToLocalStorage();
}

function distributeVertical() {
    let targets;
    if (selectedStateIds.length <= 2) {
        targets = states;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
    }
    
    if (targets.length <= 2) return;
    
    saveHistory();
    targets.sort((a, b) => a.y - b.y);
    
    const minY = targets[0].y;
    const maxY = targets[targets.length - 1].y;
    const step = (maxY - minY) / (targets.length - 1);
    
    targets.forEach((s, idx) => {
        s.y = minY + idx * step;
    });
    hasUserDragged = true;
    redrawGraph();
    saveToLocalStorage();
}

function layoutGrid() {
    let targets;
    if (selectedStateIds.length <= 1) {
        targets = states;
    } else {
        targets = states.filter(s => selectedStateIds.includes(s.id));
    }
    
    if (targets.length <= 1) return;
    saveHistory();

    targets.sort((a, b) => a.id.localeCompare(b.id));

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    targets.forEach(s => {
        if (s.x < minX) minX = s.x;
        if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.y > maxY) maxY = s.y;
    });
    const startX = minX === Infinity ? 100 : minX;
    const startY = minY === Infinity ? 100 : minY;
    const endX = maxX === -Infinity ? 500 : maxX;
    const endY = maxY === -Infinity ? 350 : maxY;

    const n = targets.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);

    const dx = cols > 1 ? (endX - startX) / (cols - 1) : 0;
    const dy = rows > 1 ? (endY - startY) / (rows - 1) : 0;

    targets.forEach((s, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        s.x = startX + c * (dx === 0 ? 120 : dx);
        s.y = startY + r * (dy === 0 ? 120 : dy);
    });

    if (targets.length === states.length) {
        hasUserDragged = false;
    } else {
        hasUserDragged = true;
    }

    redrawGraph();
    saveToLocalStorage();
}
