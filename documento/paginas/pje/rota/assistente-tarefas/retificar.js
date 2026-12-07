async function triagem_inicial_acoesRetificar(){
    let tipos = await obterArmazenamento(['rotapje_triagem_inicial_retificar_tipo']) || await rota_buscarParametros('rotapje_triagem_inicial_retificar_tipo')
    if (!tipos) return
    let tipo = tipos?.rotapje_triagem_inicial_retificar_tipo ?? tipos
    let i = 0
    let elemento = null
    let seletor = null
    let seletorNome = null
    if (tipo == '100_Digital'){
        tipo = 'Características'
        seletorNome = 'retificacaoAutuacaoSeletorJuizoDigitalForm'
    }
    while (!elemento) {
        i++
        if (i > 10) break
        let elementos = [...await sel('retificacaoAutuacaoPrimeirosBotoes', '', true)]
        elemento = elementos.find(e => e.textContent.includes(tipo))
        if (!elemento) await suspender(1000)
    }
    if (!elemento) return
    await suspender(1000)
    clicar(elemento)
    if (!seletorNome) return
    seletor = await aguardarElementoNovo(seletorNome)
    let seletorClique = await sel('retificacaoAutuacaoSeletorJuizoDigitalSlide', seletor)
    if (!seletorClique) return
    await suspender(1000)
    clicar(seletorClique)
    let quadroJuizoDigital = await aguardarElementoNovo('retificacaoAutuacaoSeletorJuizoDigitalQuadro')
    let botoesContagem = 0
    let segundos = 30
    for (let i = 0; i < segundos * 2; i++){
        console.log('%c[Rota PJE]%c i' + JSON.stringify(i), LOG.rosa, 'color:inherit')
        await suspender(1000)
        let botoesConfirmaJuizoDigital = await sel('retificacaoAutuacaoSeletorJuizoDigitalBotoes', quadroJuizoDigital, true)
        quadroJuizoDigital = await sel('retificacaoAutuacaoSeletorJuizoDigitalQuadro')
        if (!quadroJuizoDigital) await atualizaJanelaDetalhes(4000)
        for(let botao of botoesConfirmaJuizoDigital){
            if (botao.textContent ==='Sim'){
                botoesContagem++
                await suspender(1000)
                clicar(botao)
                if (botoesContagem == 2){
                    await atualizaJanelaDetalhes(4000)
                }
                if (i == segundos * 2) {
                    rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
                    return
                }
                quadroJuizoDigital = await sel('retificacaoAutuacaoSeletorJuizoDigitalQuadro')
                if (i > 7 && !quadroJuizoDigital) await atualizaJanelaDetalhes()
            }
        }
    }
    async function atualizaJanelaDetalhes(timeout = 0){
        await suspender(timeout)
        comandar(['triagem_inicial_atualiza_janela_detalhes'], {triagem_inicial_atualiza_janela_detalhes: true})
        window.close()
        return
    }
}