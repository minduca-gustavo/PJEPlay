async function demaisJanelasObedecer(tarefa){
    console.log('%c[Rota PJE]%c tarefa' + JSON.stringify(tarefa), 'background:#ffb730;color:black', 'color:inherit')
    let {janela, acao, parametros} = tarefa
    if (janela == 'retificaAutuacao'){
        retificaAutuacaoAcoes(acao, parametros)
    }
    if (janela == 'tarefa'){
        tarefaAcoes(acao, parametros)
    }
    if (janela == 'pautaAudiencias'){
        pautaAudienciasAcoes(acao, parametros)
    }
    if (janela == 'anexar_documentos'){
        certificarAcoes(acao, parametros)
    }
    if (janela == 'comunicacoes_e_expedientes'){
        intimarAcoes(acao, parametros)
    }
}