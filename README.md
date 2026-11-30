# Vértice

> **Encontre seu ponto de foco.**

Vértice é um espaço simples para organizar tarefas, trabalhar em sessões de concentração e acompanhar o progresso ao longo do tempo. A aplicação reúne uma lista de tarefas e um timer Pomodoro para ajudar a transformar prioridades em períodos de trabalho intencional.

## O problema

Alternar entre listas de tarefas e ferramentas de foco separadas pode dificultar a conexão entre o que precisa ser feito e o tempo dedicado a cada atividade. O Vértice mantém tarefas, sessões de foco e seus registros em uma única interface, com dados salvos localmente no navegador.

## Funcionalidades

- Criar, editar, concluir e remover tarefas.
- Filtrar tarefas ativas e concluídas, concluir ou reabrir todas e limpar tarefas concluídas.
- Associar uma tarefa pendente a uma sessão de foco.
- Usar o timer Pomodoro com sessões de foco de 25 minutos, pausas curtas de 5 minutos e pausas longas de 15 minutos após quatro sessões de foco.
- Iniciar, pausar, retomar e reiniciar sessões; a sessão em andamento é recuperada após recarregar a página.
- Concluir explicitamente a tarefa associada e receber uma confirmação visual.
- Consultar o histórico de sessões e estatísticas de tempo de foco e tarefas concluídas.
- Persistir tarefas, sessão atual e histórico no `localStorage` do navegador.

## Tecnologias

- HTML5 e CSS3.
- JavaScript moderno com módulos ES nativos.
- Node.js para servir a aplicação localmente, executar testes e gerar o build.
- Testes automatizados com o test runner nativo do Node.js (`node:test`).

Não são utilizadas dependências externas nem frameworks de interface.

## Requisitos

- Node.js 20 ou superior, com `npm`.
- Navegador moderno com suporte a módulos JavaScript.

Não é necessária instalação de pacotes.

## Executar localmente

Na raiz do repositório, inicie o servidor de desenvolvimento:

```bash
npm run dev
```

Abra [http://localhost:4173](http://localhost:4173) no navegador. Para executar os testes:

```bash
npm test
```

O comando abaixo executa lint, build e testes:

```bash
npm run check
```

Para gerar apenas o build de produção em `dist/`:

```bash
npm run build
```

## Organização do projeto

```text
├── index.html                 # estrutura da aplicação
├── src/
│   ├── app.js                 # integração da interface e eventos
│   ├── styles.css             # identidade visual e layout responsivo
│   ├── store.js               # gerenciamento e persistência de tarefas
│   ├── pomodoro.js            # regras do timer Pomodoro
│   ├── focus-session.js       # validação e recuperação da sessão
│   ├── focus-store.js         # persistência da sessão atual
│   ├── focus-history.js       # registro do histórico de foco
│   ├── focus-statistics.js    # cálculo das estatísticas
│   └── task-celebration.js    # confirmação acessível de tarefa concluída
├── tests/                     # testes automatizados
├── scripts/                   # servidor local, lint e build
└── package.json               # scripts do projeto
```
