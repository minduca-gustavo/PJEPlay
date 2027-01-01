async function janelaDetalhesTarefas(tarefa) {
    let armazenamento = await obterArmazenamento('rotapje_execucaoAtual')
    let {rotapje_execucaoAtual} = armazenamento
    if (!window.name.includes('rotapje_execucaoAtual')) return
    if (tarefa == 'triagem_inicial'){
        triagem_inicial_tarefas()
    }
    if (tarefa == 'con2_prazo_vencido'){
        con2_prazo_vencido_tarefas()
    }
    if (tarefa == 'visualizador_de_documentos'){
        visualizador_de_documentos_tarefas()
    }
}

async function janelaDetalhesObedecer(dados){
    let {acao, parametros} = dados
    let observadorAcoes = parametros?.observadorAcoes || null
    console.log('%c[Rota PJE]%c dados' + JSON.stringify(dados), LOG.info, 'color:inherit', dados)
    console.log('%c[Rota PJE]%c parametros' + JSON.stringify(parametros), LOG.info, 'color:inherit', parametros)
    if (acao == 'apreciarTodasAsPeticoes'){
        await apreciarTodasAsPeticoes()
        await suspender()
        if (observadorAcoes) await armazenar({observadorAcoes})
    }
    if (acao == 'atualizarPagina'){
        window.location.reload()
    }
    if (acao == 'clicarEmDocumento'){
        // parametros necessários: {id, idUnicoDocumento, idDocumentoPai, soAnexo} o soAnexo precisa ir pra dentro dos dados do documento, se mandar o documento inteiro
        await clicarEmDocumento(parametros)
        await suspender()
        if (observadorAcoes) await armazenar({observadorAcoes})
    }
    if (acao == 'cancelarAudiencia'){
        cancelarAudienciaDesignada(parametros?.confirmar)
        await suspender()
        if (observadorAcoes) await armazenar({observadorAcoes})
    }
    if (acao == 'inserirComentario'){
        let mostrarOuEsconder = await aguardarElemento('.botao-esconder-gigs')
        if (mostrarOuEsconder.ariaLabel == 'Mostrar o GIGS') {
            await suspender(1000)
            clicar('.botao-esconder-gigs')
        }
        // ({tipoAtividade = '', dataPrazo = null, dias = null, responsavel = '', observacao = '', salvar = false, corridosOuUteis = 'diasUteis', destaque = false, hoje = false, clicarEmNovaAtividade = true, dataInicio = '', soma = false})
        await inserirComentarioNaTelaDeDetalhesDoProcesso(parametros)
        await suspender()
        if (observadorAcoes) await armazenar({observadorAcoes})
    }
    if (acao == 'inserirGig'){
        let mostrarOuEsconder = await aguardarElemento('.botao-esconder-gigs')
        if (mostrarOuEsconder.ariaLabel == 'Mostrar o GIGS') {
            await suspender(1000)
            clicar('.botao-esconder-gigs')
        }
        // ({tipoAtividade = '', dataPrazo = null, dias = null, responsavel = '', observacao = '', salvar = false, corridosOuUteis = 'diasUteis', destaque = false, hoje = false, clicarEmNovaAtividade = true, dataInicio = '', soma = false})
        await inserirGigsNaTelaDeDetalhesDoProcesso(parametros)
        await suspender()
        if (observadorAcoes) await armazenar({observadorAcoes})
    }
    
    
    if (acao == 'mensagemDeErro'){
        rota_avisoObrigatorio(parametros?.mensagem, parametros?.tempo)
    }
}

async function apreciarTodasAsPeticoes() {
    await Promise.all([
        aguardarElemento('#apreciarTodos'),
        aguardarCarregamento()
    ])
    if (!document.querySelector('[style*="khaki"]')) {
        rota_avisoObrigatorio('Não há petições para apreciar', 2)
        return
    }
    await suspender()
    clicar('#apreciarTodos')
    await Promise.race([
        pje_aguardarMensagem('Não há petições para apreciar'),
        enquantoTemPeticaoNaoApreciada()
    ])
    return

    async function enquantoTemPeticaoNaoApreciada(){
        while(document.querySelector('[style*="khaki"]')){
            await suspender()
        }
        return
    }
}

async function cancelarAudienciaDesignada(confirmar = false, observadorAcoes = null){
    await aguardarElemento('pje-resumo-processo .mat-card')
    let botao = document.querySelector('pje-link-cancelamento-pauta-audiencia a') || null
    if (!botao){
        rota_avisoObrigatorio('Não há audiência designada.', 2)
        if (observadorAcoes) await armazenar({observadorAcoes})
        return
    }
    await suspender(500)
    clicar('pje-link-cancelamento-pauta-audiencia a')
    let dialogo = await aguardarElemento('mat-dialog-container .mat-dialog-actions')
    await suspender(500)
    let botaoSim = [...document.querySelectorAll('mat-dialog-container button')].find(d=> d.textContent.includes('Sim'))
    if (confirmar) {
        clicar(botaoSim)
        while(dialogo.isConnected){
            await suspender(1000)
        }
        await aguardarElemento('mat-dialog-container .icone-sucesso')
        await suspender(500)
        clicar([...document.querySelectorAll('mat-dialog-container button')].find(d=> d.textContent.includes('OK')))
        await suspender(500)
    }
    if (observadorAcoes) await armazenar({observadorAcoes})
}


async function triagem_inicial_tarefas(){
    triagem_inicial_dadosProntos()
    //triagem_inicial_acoesIniciais()
}

async function triagem_inicial_dadosProntos(){
    // envia os dados para o armazenamento, avisa dadosProntos
    //obedecer provisório para testes
    //NAVEGADOR.storage.onChanged.addListener(obedecer) // provisório
    await triagem_inicial_acoesIniciais()
    let dadosTriagemInicial = {
        partes: null,
        processo: null,
        gig: null,
        salas: null,
        salaJuizes: null,
        horariosVagosPorSala: null,
        juizSimetriaPeloGig: null,
        peticaoInicialId: null,
        timeline: null,
        execucaoAtual: null,
        origin: location.origin,
        tarefaMaisRecente: null,
        recursos: null,
    }
    let idURLMatch = location.href.match(/\/processo\/(\d+)\/detalhe/);
    let idURL = idURLMatch?.[1]; // "2992885"
    let espera = 5000
    let [timeline, gigs, gigs_concluidos, processo, recursos] = await Promise.all([
        interceptador_aguardar('timeline', espera).then(()        => interceptador_lerTimeline()          || []),
        interceptador_aguardar('gigs', espera).then(()            => interceptador_lerGigs()              || []),
        interceptador_aguardar('gigs_concluidos', espera).then(() => interceptador_lerGigsConcluidos()    || []),
        interceptador_aguardar('processo', espera).then(()        => interceptador_lerProcesso()          || {}),
        interceptador_aguardar('recursos', espera).then(()        => interceptador_lerRecursos()          || []),
    ])
    gigs.push(...gigs_concluidos)
    let gig = gigs.find(gig => /GAB.*JU.*/i.test(gig?.tipoAtividade?.descricaoConsulta || '')) ?? {}
    if (!gig?.tipoAtividade) {
        let gigsAPI = await buscarGigsPorId(idURL) || []
        gig = gigsAPI.find(g => /GAB.*JU.*/i.test(g?.tipoAtividade?.descricaoConsulta || '')) ?? {}
    }
    if (!timeline.length) timeline = await buscarDocumentos(idURL) || []
    if (!processo.id) processo = await buscarProcesso(idURL) || {}
    if (!recursos.length) recursos = await rota_fetch(location.origin + '/pje-seguranca/api/token/permissoes/recursos')
    let gigNormalizado = normalizar(gig?.tipoAtividade?.descricao)
    let juizSimetriaPeloGig = gigNormalizado.split(/ju[ií]za?/i, 2)[1]?.trim() || ''
    console.log('%c[Rota PJE]%c juizSimetriaPeloGig 106: ' + JSON.stringify(juizSimetriaPeloGig), LOG.rosa, 'color:inherit')
    let peticaoInicialId = timeline[timeline.length - 1]?.idUnicoDocumento || ''
    if(!normalizar(processo?.orgaoJulgador?.descricao).includes('con1')){
        rota_avisoObrigatorio('Esta funcionalidade só está disponível para processos que estão na CON1.', 4)
        await armazenar({rota_dadosTriagemInicial: 'Processo não está na CON1'})
        await armazenar({dadosProntos: true})
        return
    }
    //let salas = await buscarSalas(processo?.orgaoJulgador?.id) || []
    //let salaJuizes = []
    //let sala = juizSimetriaPeloGig ? salas.find(sala => normalizar(sala?.nome).includes(normalizar(juizSimetriaPeloGig))) : null
    //console.log('%c[Rota PJE]%c sala 106: ' + JSON.stringify(sala), LOG.rosa, 'color:inherit')
    //console.log('%c[Rota PJE]%c recursos: ' + JSON.stringify(recursos), LOG.rosa, 'color:inherit')
    //let horariosVagos = []
    //if (sala) {
    //    horariosVagos = await buscarSalasHorariosVagos(sala.id) || []
    //}
    let idBusca = processo.id || idURL
    if (!idBusca) return
    let partes = await buscarProcesso(idBusca, '/partes?retornaEndereco=true') || []
    
    dadosTriagemInicial.partes                = partes
    dadosTriagemInicial.processo              = processo
    dadosTriagemInicial.gig                   = gig
    //dadosTriagemInicial.salas                 = salas
    //dadosTriagemInicial.sala                  = sala
    //dadosTriagemInicial.salaJuizes            = salaJuizes
    //dadosTriagemInicial.horariosVagos         = horariosVagos
    dadosTriagemInicial.juizSimetriaPeloGig   = juizSimetriaPeloGig
    dadosTriagemInicial.peticaoInicialId      = peticaoInicialId
    dadosTriagemInicial.recursos              = recursos
    dadosTriagemInicial.timeline              = timeline
    
    await armazenar({ rota_dadosTriagemInicial: dadosTriagemInicial })
    await armazenar({ rota_dadosTriagemInicialNumero: processo.numero })
    await armazenar({ dadosProntos: true })
}

async function triagem_inicial_acoesIniciais(){
    await aguardarElemento('pje-descricao-processo .mat-tooltip-trigger')
    await suspender (500)
    if (!document.querySelector('.texto-tarefa-processo')){
        await aguardarElemento('#rotapje-irParaAOJDesteProcesso_botao')
        clicar('#rotapje-irParaAOJDesteProcesso_botao')
    }
}

async function con2_prazo_vencido_tarefas(){
    con2_prazo_vencido_dadosProntos()
    con2_prazo_vencido_acoesIniciais()
}

async function con2_prazo_vencido_dadosProntos(){
    // OBTENDO SOLUÇÕES
    let idURLMatch = location.href.match(/\/processo\/(\d+)\/detalhe/);
    let idURL = idURLMatch?.[1]; // "2992885"
    let movimentos = await buscarMovimentos(idURL) || null
    let solucaoMovimento = null
    let solucao = []
    let solucoesPossiveis = ['Julgado(s)', 'Extinto', 'Arquivado o processo', 'Não acolhidos']
    if (movimentos) {
        solucaoMovimento = movimentos.filter(m=> solucoesPossiveis.some(d=> m?.titulo.includes(d))) || null
    }
    let dataSolucaoMaisAntiga = new Date()
    console.log('%c[Rota PJE]%c solucaoMovimento: ' + JSON.stringify(solucaoMovimento), LOG.rosa, 'color:inherit')
    for (let mov of solucaoMovimento) {
        let {data} = mov
        dataSolucaoMaisAntiga = new Date(data) < dataSolucaoMaisAntiga ? new Date(data) : dataSolucaoMaisAntiga
        let movimento = ''
        if (mov?.titulo.includes('Julgado(s) ')){
            movimento = (mov?.titulo.split('Julgado(s) ')[1])
                .replace("o(s) pedido(s) (", "- ")
                .replaceAll(')', '')
                .replaceAll('(', '')
                .replaceAll('/', '')
                .replaceAll(/\d*/g, '')
                .replace(/\s+/g, ' ')
                .trim().toUpperCase()
        } else {
            movimento = mov?.titulo
        }
        solucao.push({movimento, data: new Date(data).toLocaleDateString()})
    }
    console.log('%c[Rota PJE]%c solucao: ' + JSON.stringify(solucao), LOG.rosa, 'color:inherit')
    
    console.log('%c[Rota PJE]%c movimentos: ' + JSON.stringify(movimentos), LOG.rosa, 'color:inherit')
    let [timeline, processo, recursos] = await Promise.all([
        interceptador_aguardar('timeline').then(() => interceptador_lerTimeline() || []),
        interceptador_aguardar('processo').then(() => interceptador_lerProcesso() || {}),
        interceptador_aguardar('recursos').then(() => interceptador_lerRecursos() || {}),
    ])
    let idBusca = processo.id || idURL
    if (!idBusca) return
    let partes = await buscarProcesso(idBusca, '/partes?retornaEndereco=true') || []
    let buscaExpedientes = await buscarProcesso(idBusca, '/expedientes?pagina=1&tamanhoPagina=1000&instancia=1') || {}
    let expedientes = buscaExpedientes?.resultado?.filter(d => new Date(d.fimDoPrazoLegal) > dataSolucaoMaisAntiga) || []
    movimentos = movimentos?.filter(d => new Date(d.data) > dataSolucaoMaisAntiga)
    console.log('%c[Rota PJE]%c dataSolucaoMaisAntiga' + JSON.stringify(dataSolucaoMaisAntiga), LOG.aviso, 'color:inherit')
    console.log('%c[Rota PJE]%c expedientes' + JSON.stringify(expedientes), LOG.aviso, 'color:inherit', expedientes)
    
    let dados = {
        solucao:        solucao,
        movimentos:     movimentos,
        timeline:       timeline,
        partes:         partes,
        processo:       processo,
        recursos:       recursos,
        expedientes:    expedientes,
    }
    
    await armazenar({ rota_dadosCon2PrazoVencido: dados })
    await armazenar({ rota_dadosCon2PrazoVencidoNumero: processo.numero })
    await armazenar({ dadosProntos: true })
}


async function visualizador_de_documentos_tarefas(){
    // OBTENDO SOLUÇÕES
    let idURLMatch = location.href.match(/\/processo\/(\d+)\/detalhe/);
    let idURL = idURLMatch?.[1]; // "2992885"
    
    let [timeline, processo, recursos] = await Promise.all([
        interceptador_aguardar('timeline').then(() => interceptador_lerTimeline() || []),
    ])
    let dados = {timeline}
    await armazenar({ rota_dadosVisualizadorDeDocumentos: dados })
    await armazenar({ dadosProntos: true })
}