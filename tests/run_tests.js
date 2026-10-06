const { loadApp, makeRunner } = require('./_harness.js');
const { test, eq, summary } = makeRunner();

const NAMES = ['loadExample', 'epsilonClosure', 'stepNFA', 'startStepByStep', 'nextStep', 'prevStep', 'firstStep', 'lastStep',
    'jumpToStep', 'stepIndex', 'stepHistory', 'stepString', 'exportToTikZ', 'buildFullTeX', 'saveToLocalStorage',
    'loadFromLocalStorage', 'states', 'transitions', 'alphabet', 'initialStateId', 'acceptingStateIds', 'undo',
    'determinizeAutomaton', 'exportToPNG', 'runBatchSimulation', 'examples', 'runFastSimulation'];
const { app, documentStub, storage, fire } = loadApp(NAMES, {});
const el = (id) => documentStub.getElementById(id);
fire('load');

/* aceitação do AFN: conjunto de estados ativos (com fecho-ε) termina com algum estado final */
function accepts(word) {
    let cur = app.epsilonClosure([app.initialStateId]);
    for (const c of word) cur = app.stepNFA(cur, c);
    return cur.some((s) => app.acceptingStateIds.includes(s));
}

const ex = {
    ends01: { acc: ['01', '001', '1101', '0101'], rej: ['', '0', '1', '10', '011'] },
    contains010: { acc: ['010', '1010', '00100', '0101'], rej: ['', '01', '0110', '101', '00'] },
    unionEpsilon: { acc: ['0', '1', '01', '110', '000'], rej: [''] }
};
for (const [key, c] of Object.entries(ex)) {
    app.loadExample(key);
    for (const w of c.acc) test(`${key}: aceita "${w}"`, () => eq(accepts(w), true));
    for (const w of c.rej) test(`${key}: rejeita "${w}"`, () => eq(accepts(w), false));
}

test('transições ε: fecho e aceitação', () => {
    app.states = ['q0', 'q1', 'q2'].map((id, i) => ({ id, x: 100 + i * 100, y: 200 }));
    app.alphabet = ['a'];
    app.transitions = { q0: { 'ε': ['q1'] }, q1: { a: ['q2'] }, q2: {} };
    app.initialStateId = 'q0';
    app.acceptingStateIds = ['q2'];
    return JSON.stringify(app.epsilonClosure(['q0']).sort()) === '["q0","q1"]' && accepts('a') && !accepts('') && !accepts('aa');
});

app.loadExample('ends01');
test('determinização roda sem erro', () => { app.determinizeAutomaton(); return true; });

function startTrace(w) {
    el('simulation-input').value = w;
    app.loadExample('ends01');
    app.startStepByStep();
}
test('passo a passo: pré-calcula n+1 passos', () => { startTrace('1101'); return app.stepHistory.length === 5; });
test('passo a passo: ir ao fim mostra o veredito', () => {
    startTrace('1101'); app.lastStep();
    return app.stepIndex === 4 && el('simulation-feedback').innerHTML.includes('aceita');
});
test('passo a passo: ir ao início volta ao passo 0', () => { startTrace('1101'); app.nextStep(); app.nextStep(); app.firstStep(); return app.stepIndex === 0; });
test('passo a passo: saltar para um passo (rastreamento clicável)', () => { startTrace('1101'); app.jumpToStep(3); return app.stepIndex === 3; });
test('passo a passo: voltar 1 passo', () => { startTrace('1101'); app.nextStep(); app.nextStep(); app.prevStep(); return app.stepIndex === 1; });

test('salvar e restaurar o trabalho', () => {
    app.loadExample('contains010');
    app.saveToLocalStorage();
    const n = app.states.length;
    app.loadExample('ends01');
    storage.store.modelador_afn_state = JSON.stringify({ alphabet: ['0', '1'], states: [{ id: 'qa', x: 10, y: 10 }, { id: 'qb', x: 50, y: 50 }], initialStateId: 'qa', acceptingStateIds: ['qb'], transitions: { qa: { '1': ['qb'] }, qb: {} } });
    return app.loadFromLocalStorage() === true && app.states.length === 2 && n > 0;
});

app.loadExample('contains010');
app.exportToTikZ();
const tex = el('latex-code-textarea').value;
test('TikZ: sem cor inválida (slate-800)', () => !tex.includes('slate-'));
test('TikZ: estados com índice em modo matemático', () => tex.includes('$q_{0}$'));
test('TikZ: laços usam loop above', () => tex.includes('loop above'));
test('TikZ: ε nunca aparece como caractere solto', () => !tex.replace(/\$[^$]*\$/g, '').includes('ε'));
test('documento .tex completo (standalone)', () => { const t = app.buildFullTeX(tex); return t.includes('\\documentclass') && t.includes('\\begin{tikzpicture}') && t.includes('\\end{document}'); });
test('TikZ com transição ε usa \\varepsilon em modo matemático', () => {
    app.states = ['q0', 'q1'].map((id, i) => ({ id, x: 100 + i * 100, y: 200 }));
    app.transitions = { q0: { 'ε': ['q1'] }, q1: {} };
    app.initialStateId = 'q0'; app.acceptingStateIds = ['q1'];
    app.exportToTikZ();
    const t = el('latex-code-textarea').value;
    return t.includes('$\\varepsilon$') && !t.replace(/\$[^$]*\$/g, '').includes('ε');
});
test('PNG claro: exporta sem erro', () => { app.exportToPNG('light'); return true; });

summary();
