async function retificaAutuacaoAcoes(acao, parametros){
    if (acao == 'abrirAba'){
        abrirAba(parametros?.parametro)
    }
    if (acao == 'alternar100'){
        alternar100()
    }
    
    async function abrirAba(aba) {
        await aguardarElemento('mat-step-header')
        await suspender()
        let abaEncontrada = [...selecionar('mat-step-header', '', true)]?.find(d=> normalizar(d?.textContent).includes(normalizar(aba)))
        console.log('%c[Rota PJE]%c abaEncontrada?.ariaSelected' + JSON.stringify(abaEncontrada?.ariaSelected), LOG.info, 'color:inherit')
        clicar(abaEncontrada)
    }

    async function alternar100() {
        await abrirAba('caracteristicas')
        await aguardarElemento('.campo-caracteristica mat-slide-toggle')
        await suspender()
        let botao100 = selecionar('mat-slide-toggle[formcontrolname="juizoDigital"] input')
        if (!botao100) {
            rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente', 4)
            return
        }
        clicar(botao100)
        await aguardarElemento('pje-modal-juizo-digital mat-expansion-panel-header[aria-expanded="true"]')
        await suspender()
        let panels = [...selecionar('pje-modal-juizo-digital mat-expansion-panel-header', '', true)]
        for (let panel of panels){
            await aguardarElemento('pje-modal-juizo-digital mat-expansion-panel-header[aria-expanded="true"]')
            await suspender(500)            
            let botao = [...[...document.querySelectorAll('pje-modal-juizo-digital mat-expansion-panel')].find(d => d.querySelector('[aria-expanded="true"]')).querySelectorAll('button')].find(b => normalizar(b.textContent).includes('sim'))
            console.log('%c[Rota PJE]%c 34' + JSON.stringify(34), LOG.info, 'color:inherit', botao)
            clicar(botao)
            await suspender(500)
        }
        await enviar('detalhe', 'atualizarPagina', '')
        fecharEstaAba()
    }
    
    console.log('%c[Rota PJE]%c parametros' + JSON.stringify(parametros), 'background:#ffb730;color:black', 'color:inherit')
    return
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