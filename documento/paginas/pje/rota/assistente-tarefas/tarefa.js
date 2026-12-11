async function tarefaAcoes(acao, parametros) {
    if (acao == 'movimentar'){
        let {destino, opcoes} = parametros.parametro
        await movimentar(destino, opcoes)
        if (parametros?.observadorAcoes){
            let {observadorAcoes} = parametros
            await armazenar({observadorAcoes})
        }
    }
    if (acao == 'devolverParaVaraDeOrigem'){
        await devolverParaVaraDeOrigem()
    }
    
    async function devolverParaVaraDeOrigem() {
        await aguardarElemento('meta[id="rotapje-processo"]')
        let processo = interceptador_lerProcesso()
        if (processo?.orgaoJulgador?.descricao.includes('Vara do Trabalho')) {
            await rota_avisoObrigatorio('Fechando.', 2)
            fecharEstaAba()
        }
        await movimentar('Devolver processo para vara de origem')
    }
}