async function tarefaAcoes(acao, parametros) {
    if (acao == 'movimentar'){
        let {destino, opcoes, observadorAcoes, fechar} = parametros.parametro
        await movimentar(destino, opcoes)
        if (observadorAcoes){
            await armazenar({observadorAcoes})
        }
        if (fechar){
            fecharEstaAba()
        }
    }
    if (acao == 'devolverParaVaraDeOrigem'){
        await devolverParaVaraDeOrigem(parametros)
    }
    if (acao == 'despachar'){
        await despachar(parametros.parametro)
    }

    async function despachar({destino, opcoes, observadorAcoes, assinar = false, fechar = false}) {
        await movimentar(destino, opcoes)
        await suspender()
        if (assinar) {
            while(document.querySelector('button[aria-label^="Enviar para assinatura"]').disabled){
                await suspender()
            }
            clicar('button[aria-label^="Enviar para assinatura"]')
            while(!normalizar(document.querySelector('.titulo-tarefa').textContent).includes('assinar')){
                await suspender()
            }
            await suspender()
        }
        if (observadorAcoes){
            await armazenar({observadorAcoes})
        }
        if (fechar){
            fecharEstaAba()
        }
    }
    
    async function devolverParaVaraDeOrigem(parametro) {
        let {observadorAcoes} = parametro
        await aguardarElemento('meta[id="rotapje-processo"]')
        let processo = interceptador_lerProcesso()
        if (processo?.orgaoJulgador?.descricao.includes('Vara do Trabalho')) {
            await rota_avisoObrigatorio('Fechando.', 2)
            if (observadorAcoes) await armazenar({observadorAcoes})
            fecharEstaAba()
        }
        await movimentar('Devolver processo para vara de origem')
    }
}