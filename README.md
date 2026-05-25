# 💻 Modelador de AFN Interativo (e AFN-ε)

> Um editor e simulador visual moderno, interativo e de alta fidelidade para **Autômatos Finitos Não Determinísticos (AFN)** e **Autômatos Finitos Não Determinísticos com Transições Vazias (AFN-ε)**.

Este projeto foi desenvolvido com foco em acessibilidade pedagógica, riqueza estética e robustez teórica para auxiliar estudantes e professores nas disciplinas de **Teoria da Computação**, **Linguagens Formais e Autômatos** e **Compiladores**. 

O sistema funciona inteiramente no navegador (*client-side*), dispensando instalações complexas, servidores ou dependências externas — basta abrir o arquivo no seu navegador!

---

## ✨ Principais Funcionalidades

### 🧠 1. Modelagem Completa de AFN & AFN-ε
*   **Transições Não Determinísticas**: Suporte nativo para múltiplos caminhos a partir de um mesmo símbolo.
*   **Transições Vazias (ε-Epsilon)**: Permite a modelagem de transições livres e espontâneas sem consumo de símbolos.
*   **Determinisação Automática (AFN ➔ AFD)**: Um motor algorítmico integrado que converte seu autômato não determinístico em um Autômato Finito Determinístico equivalente com um único clique.

### 📊 2. Simulação Interativa e Multicaminhos
O simulador foi desenhado para expor visualmente o comportamento não determinístico do autômato:
*   **Aba "Única Cadeia"**:
    *   Execução **passo a passo** com controle de reprodução (*Play/Pause/Avançar/Voltar*).
    *   **Grade de Caminhos Ativos (Trace Grid)**: Uma exibição visual detalhada mostrando todas as ramificações ativas de estados a cada caractere lido.
    *   **Destaque do Fecho-Epsilon (ε-closure)**: Estados ativados por transições vazias são sinalizados com bordas tracejadas e efeitos visuais únicos na simulação.
*   **Aba "Testar Lote"**:
    *   Insira várias cadeias simultaneamente (uma por linha) para validar testes em massa de forma instantânea.
    *   Resultados em tabela organizada com badges coloridos de sucesso/falha e os estados finais ativos.

### 🎨 3. Design Visual Premium & Canvas Inteligente
*   **Tema Híbrido Dinâmico**: Alternância instantânea entre **Modo Claro** e **Modo Escuro** adaptativos.
*   **Edição Totalmente Visual**:
    *   **Criação Rápida de Estados**: Dê um duplo clique em qualquer espaço vazio do canvas para posicionar um novo estado.
    *   **Conexão de Transições por Arraste**: Segure a tecla **Shift** (ou ative o botão "Criar Transições" na barra de ferramentas) e arraste de um estado de origem até o de destino para criar conexões.
    *   **Menu de Contexto Customizado (Botão Direito)**: Clique com o botão direito sobre um estado para marcá-lo como inicial, alternar seu status de aceitação, renomeá-lo ou excluí-lo.
*   **Ferramentas Avançadas de Layout & Alinhamento**:
    *   Organização geométrica instantânea em **Círculo** ou **Grade**.
    *   Alinhamento horizontal/vertical e distribuição espacial homogênea dos nós selecionados.
    *   Suporte completo a **Desfazer (Ctrl+Z)** e **Refazer (Ctrl+Y)** para todas as ações do canvas.

### 💾 4. Persistência de Dados & Exportação Científica
*   **LocalStorage Integrado**: Seu progresso (estados, posições no canvas, alfabeto e transições) é salvo automaticamente a cada alteração.
*   **Importação e Exportação JSON**: Salve o modelo estruturado em arquivos locais para compartilhamento ou arquivamento de tarefas acadêmicas.
*   **Exportações Gráficas Avançadas**:
    *   **PNG de Alta Definição**: Exportação com DPI escalado para fundos escuros, claros ou transparentes — ideal para relatórios.
    *   **LaTeX (TikZ)**: Exportação direta do diagrama completo para código LaTeX usando a biblioteca `tikz-automata`, pronto para ser compilado em artigos científicos.

---

## 🎮 Guia de Atalhos & Interação no Canvas

| Ação | Atalho / Gesto | Descrição |
| :--- | :--- | :--- |
| **Criar Estado** | Clique duplo no vazio | Cria um novo estado no local exato do cursor. |
| **Mover Estado** | Clique simples e arraste | Reposiciona o estado de forma livre pelo canvas. |
| **Criar Transição** | Shift + Arraste entre nós | Cria uma nova ligação e abre o modal de seleção de símbolos. |
| **Alternar Aceitação** | Clique duplo no estado | Define se o estado é final (círculo duplo) ou não. |
| **Opções do Estado** | Botão direito no estado | Abre o menu de contexto moderno para o estado selecionado. |
| **Desfazer Ação** | `Ctrl + Z` | Desfaz a última ação realizada no canvas. |
| **Refazer Ação** | `Ctrl + Y` | Refaz a última ação desfeita no canvas. |

---

## 🛠️ Tecnologias Utilizadas

O projeto foi construído utilizando tecnologias web puras e otimizadas para garantir longevidade, máxima performance e portabilidade offline:
*   **HTML5** (Estrutura semântica)
*   **CSS3 & Tailwind CSS** (Estilização responsiva personalizada, variáveis de cor dinâmicas e transições fluidas)
*   **JavaScript (ES6+)** (Manipulação de canvas bidimensional, lógica matemática de autômatos, cálculo de ε-closure, determinisação por subconjuntos e persistência offline)

---

## 🚀 Como Executar Localmente

Não há processos de build ou instalação necessários.

1.  Clone este repositório:
    ```bash
    git clone https://github.com/seu-usuario/modelador-afn.git
    ```
2.  Navegue até a pasta do projeto:
    ```bash
    cd modelador-afn
    ```
3.  Abra o arquivo `index.html` em qualquer navegador moderno (Chrome, Firefox, Safari, Edge):
    *   No Windows/macOS/Linux: Clique duas vezes sobre o arquivo no explorador de arquivos.
    *   Ou execute a página localmente via terminal se possuir o Python instalado:
        ```bash
        python -m http.server 8000
        ```
        Em seguida, acesse `http://localhost:8000/index.html`.

---

## 📄 Licença

Este projeto está licenciado sob a licença **MIT** — sinta-se livre para usar, estudar, modificar e distribuir em suas próprias salas de aula ou projetos pessoais. Consulte o arquivo [LICENSE](./LICENSE) para mais detalhes.
