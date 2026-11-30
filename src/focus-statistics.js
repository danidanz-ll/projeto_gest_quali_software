// FOCUS-07 stores only completed focus sessions. Explicit type/status fields,
// when present, must agree with that contract (including imported records).
function sessaoConcluida(sessao) {
  return sessao && typeof sessao.sessionId === 'string' && sessao.sessionId.trim()
    && (sessao.type === undefined || sessao.type === 'focus')
    && (sessao.status === undefined || sessao.status === 'completed')
    && sessao.completedAt !== null && sessao.completedAt !== undefined
    && Number.isFinite(new Date(sessao.completedAt).getTime())
    && Number.isFinite(sessao.actualDurationMs) && sessao.actualDurationMs > 0;
}

export function calcularEstatisticas(historico = [], tarefasAtuais = [], sessaoAtual = null) {
  const sessoes = new Map();
  for (const sessao of Array.isArray(historico) ? historico : []) {
    if (!sessaoConcluida(sessao)) continue;
    const anterior = sessoes.get(sessao.sessionId);
    // A duplicate can carry a later explicit task confirmation, but never time.
    if (!anterior || sessao.taskCompleted === true && anterior.taskCompleted !== true) {
      sessoes.set(sessao.sessionId, sessao);
    }
  }
  const tarefas = new Map();
  let tempoTotalMs = 0;
  for (const sessao of sessoes.values()) {
    tempoTotalMs += sessao.actualDurationMs;
    if (typeof sessao.taskId !== 'string' || !sessao.taskId.trim()) continue;
    const tarefa = tarefas.get(sessao.taskId) ?? {
      taskId: sessao.taskId,
      titulo: sessao.taskTitle || 'Tarefa sem título',
      sessoes: 0,
      tempoTotalMs: 0,
      concluida: false,
    };
    tarefa.sessoes += 1;
    tarefa.tempoTotalMs += sessao.actualDurationMs;
    tarefa.concluida ||= sessao.taskCompleted === true;
    tarefas.set(sessao.taskId, tarefa);
  }
  if (
    sessaoAtual
    && sessaoAtual.type === 'focus'
    && ['running', 'paused'].includes(sessaoAtual.status)
    && typeof sessaoAtual.sessionId === 'string'
    && sessaoAtual.sessionId.trim()
    && typeof sessaoAtual.taskCompletedAt === 'string'
    && sessaoAtual.taskCompletedAt.trim()
    && Number.isFinite(sessaoAtual.durationMs)
    && sessaoAtual.durationMs > 0
    && Number.isFinite(sessaoAtual.remainingMs)
    && sessaoAtual.remainingMs >= 0
    && sessaoAtual.remainingMs <= sessaoAtual.durationMs
    && !sessoes.has(sessaoAtual.sessionId)
  ) {
    tempoTotalMs += sessaoAtual.durationMs - sessaoAtual.remainingMs;
  }
  const tarefasConcluidas = new Set(
    [...tarefas.values()]
    .filter((tarefa) => tarefa.concluida)
    .map((tarefa) => tarefa.taskId),
  );
  for (const tarefa of Array.isArray(tarefasAtuais) ? tarefasAtuais : []) {
    if (
    tarefa?.concluida === true
    && typeof tarefa.id === 'string'
    && tarefa.id.trim()
    ) {
    tarefasConcluidas.add(tarefa.id);
    }
  }
  return {
    sessoesConcluidas: sessoes.size,
    tempoTotalMs,
    tarefasConcluidas: tarefasConcluidas.size,
    porTarefa: [...tarefas.values()],
  };
}

export function formatarTempoFoco(ms) {
  const segundos = Math.floor(ms / 1000);
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(segundos % 3600 / 60);
  return `${horas} h ${minutos} min ${segundos % 60} s`;
}
