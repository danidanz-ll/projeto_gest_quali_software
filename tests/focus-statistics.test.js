import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularEstatisticas, formatarTempoFoco } from '../src/focus-statistics.js';
import { FocusHistoryStore } from '../src/focus-history.js';
import { PomodoroTimer } from '../src/pomodoro.js';

const registro = (extras = {}) => ({
  sessionId: 's1', taskId: 't1', taskTitle: 'Estudar',
  completedAt: 10000, actualDurationMs: 60000, taskCompleted: false, ...extras,
});

test('resumo distingue sessões de tarefas e agrupa por identidade', () => {
  const resultado = calcularEstatisticas([
    registro({ taskCompleted: true }),
    registro({ sessionId: 's2', actualDurationMs: 120000 }),
    registro({ sessionId: 's3', taskId: 't2', taskTitle: 'Estudar' }),
  ]);
  assert.equal(resultado.sessoesConcluidas, 3);
  assert.equal(resultado.tempoTotalMs, 240000);
  assert.equal(resultado.tarefasConcluidas, 1);
  assert.deepEqual(resultado.porTarefa[0], {
    taskId: 't1', titulo: 'Estudar', sessoes: 2, tempoTotalMs: 180000, concluida: true,
  });
  assert.equal(resultado.porTarefa.length, 2);
});

test('ignora descansos, reinícios, interrupções e registros inválidos', () => {
  const invalidos = [null, {}, registro({ type: 'shortBreak' }),
    registro({ type: 'longBreak' }), registro({ status: 'paused' }),
    registro({ status: 'running' }), registro({ status: 'idle' }),
    registro({ status: 'interrupted' }), registro({ completedAt: null }),
    registro({ completedAt: 'inválida' }), registro({ actualDurationMs: -1 }),
    registro({ actualDurationMs: NaN }), registro({ actualDurationMs: undefined }),
    registro({ sessionId: '' })];
  assert.equal(calcularEstatisticas(invalidos).sessoesConcluidas, 0);
  assert.equal(calcularEstatisticas(invalidos).tempoTotalMs, 0);
});

test('deduplica sessões e tarefas, inclusive confirmação posterior duplicada', () => {
  const original = registro();
  const dados = [original, registro({ taskCompleted: true }),
    registro({ sessionId: 's2', taskCompleted: true })];
  const antes = JSON.stringify(dados);
  const resultado = calcularEstatisticas(dados);
  assert.equal(resultado.sessoesConcluidas, 2);
  assert.equal(resultado.tempoTotalMs, 120000);
  assert.equal(resultado.tarefasConcluidas, 1);
  assert.equal(JSON.stringify(dados), antes);
});

test('conclusão da sessão não implica confirmação da tarefa', () => {
  assert.equal(calcularEstatisticas([registro()]).tarefasConcluidas, 0);
  assert.equal(calcularEstatisticas([registro({ taskCompleted: 'true' })]).tarefasConcluidas, 0);
});

test('conta tarefas concluídas atuais e evita duplicá-las com o histórico', () => {
  const resultado = calcularEstatisticas(
    [registro({ taskCompleted: true })],
    [
      { id: 't1', concluida: true },
      { id: 't2', concluida: true },
      { id: 't3', concluida: false },
    ],
  );
  assert.equal(resultado.tarefasConcluidas, 2);
});

test('inclui o tempo decorrido da sessão ativa após a conclusão da tarefa', () => {
  const sessao = {
    sessionId: 's-current',
    type: 'focus',
    status: 'running',
    durationMs: 60000,
    remainingMs: 42000,
    taskCompletedAt: '2026-11-29T21:00:00Z',
  };
  const resultado = calcularEstatisticas([], [], sessao);

  assert.equal(resultado.tempoTotalMs, 18000);
  assert.equal(resultado.sessoesConcluidas, 0);
});

test('não soma novamente a sessão atual depois de registrá-la no histórico', () => {
  const sessao = {
    sessionId: 's1',
    type: 'focus',
    status: 'completed',
    durationMs: 60000,
    remainingMs: 0,
    taskCompletedAt: '2026-11-29T21:00:00Z',
  };
  const resultado = calcularEstatisticas(
    [registro({ actualDurationMs: 60000 })],
    [],
    sessao,
  );

  assert.equal(resultado.tempoTotalMs, 60000);
});

test('não depende do TodoStore nem de tarefas ainda existentes', () => {
  const resultado = calcularEstatisticas([registro({ taskCompleted: true }),
    registro({ sessionId: 's2', taskId: null })]);
  assert.equal(resultado.sessoesConcluidas, 2);
  assert.equal(resultado.porTarefa[0].titulo, 'Estudar');
  assert.equal(resultado.tarefasConcluidas, 1);
});

test('estado vazio e entrada inesperada produzem indicadores zerados', () => {
  for (const entrada of [[], null, {}]) {
    assert.deepEqual(calcularEstatisticas(entrada), {
      sessoesConcluidas: 0, tempoTotalMs: 0, tarefasConcluidas: 0, porTarefa: [],
    });
  }
});

test('atualização posterior e recarga usam apenas o histórico persistido', () => {
  const dados = new Map();
  const storage = { getItem: (k) => dados.get(k), setItem: (k, v) => dados.set(k, v) };
  const historico = new FocusHistoryStore(storage);
  historico.registrar(registro());
  assert.equal(calcularEstatisticas(historico.carregar()).tarefasConcluidas, 0);
  historico.atualizarConclusaoTarefa('s1', '2026-11-28T10:00:00Z');
  const aposRecarga = new FocusHistoryStore(storage);
  assert.equal(aposRecarga.carregar().length, 1);
  assert.equal(calcularEstatisticas(aposRecarga.carregar()).tarefasConcluidas, 1);
  assert.equal(dados.size, 1);
});

test('tempo efetivo exclui pausa e espera após o término; mantém confirmação antecipada na recarga', () => {
  let agora = 1000;
  const timer = new PomodoroTimer({ clock: () => agora, validarTarefa: () => true });
  timer.associarTarefa('t1', 'Estudar');
  timer.iniciar();
  agora += 60000;
  timer.pausar();
  timer.registrarConclusaoTarefa('2026-11-28T10:00:00Z');
  agora += 300000;
  const recuperado = new PomodoroTimer({ clock: () => agora, session: timer.obterEstado() });
  recuperado.retomar();
  agora += 30 * 60000;
  const sessao = recuperado.obterEstado();
  const resultado = calcularEstatisticas([{ ...sessao, taskCompleted: Boolean(sessao.taskCompletedAt) }]);
  assert.equal(resultado.tempoTotalMs, 25 * 60000);
  assert.equal(resultado.tarefasConcluidas, 1);
});

test('formata duração sem perder horas ou segundos', () => {
  assert.equal(formatarTempoFoco(3661000), '1 h 1 min 1 s');
});
