async function tarefaAcoes(acao, parametros) {
    if (acao == 'movimentar'){
        let {destino, opcoes} = parametros.parametro
        await movimentar(destino, opcoes)
    }
}