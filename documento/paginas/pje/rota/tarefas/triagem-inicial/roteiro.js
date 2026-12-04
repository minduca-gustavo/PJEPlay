// dá problema quando o interceptador dá errado, ou seja, quando não tem gigs concluídos, por exemplo.
// o domicilio eletronico é outra api.
//     ?rotapje_tarefa=_



const dadosTriagemInicial = {
    partes: null,
    processo: null,
    gig: null,
    salas: null,
    salaJuizes: null,
    horariosVagosPorSala: null,
    juizSimetriaPeloGig: null,
    peticaoInicialId: null,
    execucaoAtual: null,
    origin: location.origin,
    tarefaMaisRecente: null,
    recursos: null,
    
}
//__________________________________________________
//                      FUNÇÃO INICIAL
//__________________________________________________
async function triagem_inicial_aoAbrirDetalhesDoProcesso(){
    let tarefa = 'triagem_inicial'
    let janela = confereJanela(JANELA.detalhes)
    if (!janela) return
    let armazenamento = await obterArmazenamento(['rotaExecucaoAtual'])
    if (!armazenamento) return
    let execucao = String(armazenamento?.rotaExecucaoAtual || '')
    if (!execucao) return
    let tarefaParam = rota_buscarParametros('rotapje_tarefaAtiva')
    if (tarefaParam && !window.name.includes(tarefa)) window.name = window.name + '-' + tarefaParam + '-' + execucao
    if (!window.name.includes('rota') || !window.name.includes(tarefa)) return
    if (execucao !== window.name.split('-').pop()) return
    dadosTriagemInicial.execucaoAtual = execucao
    NAVEGADOR.storage.onChanged.addListener(obedecer)
    await triagem_inicial_janelaDetalhes(execucao)
}

//__________________________________________________
//                      DETALHES DO PROCESSO 
//__________________________________________________

async function triagem_inicial_janelaDetalhes(sessao){
    await aguardarElemento('pje-descricao-processo .mat-tooltip-trigger')
    await suspender (500)
    if (!document.querySelector('.texto-tarefa-processo')){
        await aguardarElemento('#rotapje-irParaAOJDesteProcesso_botao')
        clicar('#rotapje-irParaAOJDesteProcesso_botao')
    }
    await triagem_inicial_enviarParaRoteiroAssistente()
    let executar = await obterArmazenamento(['rota_triagem_inicial_janelaDetalhes'])
    if (executar.rota_triagem_inicial_janelaDetalhes === sessao) return

    
    await aguardarElemento('.tl-documento')
    let peticoes = [...document.getElementsByClassName('tl-documento')]
    let peticaoInicial = peticoes.find(p => p.textContent.includes('Petição Inicial('))
    let botaoAnexos    = document.querySelectorAll(seletorPorVersao('detalhesDoProcessoBotaoAbrirAnexos'))
    if (!peticaoInicial) return
    await suspender(1000)
    clicar(peticaoInicial)
    let encontrouCabecalho = false
    for (let i = 0; i < 100; i++) {
        let cabecalho = await rota_aguardarElemento('.mat-card-title')
        if (cabecalho.textContent.includes(dadosTriagemInicial.peticaoInicialId)) {
            encontrouCabecalho = true
            break
        }
        await suspender(300)
    }
    if (!encontrouCabecalho) return
    if (botaoAnexos[botaoAnexos.length - 1]){
        await suspender(1000)
        clicar(botaoAnexos[botaoAnexos.length - 1])
    }
    await rota_aguardarElemento('[aria-label*="Anexos"]')
    let ultimoDoc = await selecionar('.tl-documento', '', true) || []
    ultimoDoc[ultimoDoc.length - 1]?.scrollIntoView({ block: 'nearest' })
    await armazenar({rota_triagem_inicial_janelaDetalhes: sessao})
    await removerArmazenamento('rotapje_tarefa')
}

//__________________________________________________
//        OBTER DADOS E ENVIAR PARA ROTEIRO ASSISTENTE
//__________________________________________________

async function triagem_inicial_enviarParaRoteiroAssistente(){
    let idURLMatch = location.href.match(/\/processo\/(\d+)\/detalhe/);
    let idURL = idURLMatch?.[1]; // "2992885"
    let [timeline, gigs, gigs_concluidos, processo, recursos] = await Promise.all([
        interceptador_aguardar('timeline', 8000).then(()        => interceptador_lerTimeline()          || []),
        interceptador_aguardar('gigs', 8000).then(()            => interceptador_lerGigs()              || []),
        interceptador_aguardar('gigs_concluidos', 8000).then(() => interceptador_lerGigsConcluidos()    || []),
        interceptador_aguardar('processo', 8000).then(()        => interceptador_lerProcesso()          || {}),
        interceptador_aguardar('recursos', 8000).then(()        => interceptador_lerRecursos()          || []),
    ])
    gigs.push(...gigs_concluidos)
    let gig = gigs.find(gig => /GAB.*JU.*/i.test(gig?.tipoAtividade?.descricaoConsulta || '')) ?? {}
    if (!gig?.tipoAtividade) {
        let gigsAPI = await buscarGigsPorId(idURL) || []
        gig = gigsAPI.find(g => /GAB.*JU.*/i.test(g?.tipoAtividade?.descricaoConsulta || '')) ?? {}
    }
    if (!timeline.length) timeline = buscarDocumentos(idURL) || []
    if (!processo.id) processo = await buscarProcesso(idURL) || {}
    if (!recursos.length) recursos = await rota_fetch(location.origin + '/pje-seguranca/api/token/permissoes/recursos')
    let gigNormalizado = normalizar(gig?.tipoAtividade?.descricao)
    let juizSimetriaPeloGig = gigNormalizado.split(/ju[ií]za?/i, 2)[1]?.trim() || ''
    console.log('%c[Rota PJE]%c juizSimetriaPeloGig 106: ' + JSON.stringify(juizSimetriaPeloGig), LOG.rosa, 'color:inherit')
    let peticaoInicialId = timeline[timeline.length - 1]?.idUnicoDocumento || ''
    let salas = await buscarSalas(processo?.orgaoJulgador?.id) || []
    let salaJuizes = []
    let sala = juizSimetriaPeloGig ? salas.find(sala => normalizar(sala?.nome).includes(normalizar(juizSimetriaPeloGig))) : null
    console.log('%c[Rota PJE]%c sala 106: ' + JSON.stringify(sala), LOG.rosa, 'color:inherit')
    console.log('%c[Rota PJE]%c recursos: ' + JSON.stringify(recursos), LOG.rosa, 'color:inherit')
    let horariosVagos = []
    if (sala) {
        horariosVagos = await buscarSalasHorariosVagos(sala.id) || []
    }
    let idBusca = processo.id || idURL
    if (!idBusca) return
    let partes = await buscarProcesso(idBusca, '/partes?retornaEndereco=true') || []
    
    dadosTriagemInicial.partes                  = partes
    dadosTriagemInicial.processo                = processo
    dadosTriagemInicial.gig                     = gig
    dadosTriagemInicial.salas                   = salas
    dadosTriagemInicial.sala                    = sala
    dadosTriagemInicial.salaJuizes              = salaJuizes
    dadosTriagemInicial.horariosVagos           = horariosVagos
    dadosTriagemInicial.juizSimetriaPeloGig     = juizSimetriaPeloGig
    dadosTriagemInicial.peticaoInicialId        = peticaoInicialId
    dadosTriagemInicial.recursos                = recursos
    
    await armazenar({ rota_dadosTriagemInicial: dadosTriagemInicial })
    await armazenar({ rota_dadosTriagemInicialNumero: processo.numero })
    await armazenar({ rota_dadosProntos: true })
}

async function triagem_inicial_atualizaJanelaDetalhes(){
    window.location.reload()
}

async function triagem_inicial_atualizaHorariosVagos(p){
    let novaSala = dadosTriagemInicial.salas?.find(sala => String(sala.id) === String(p?.salaId)) || {}
    let horariosVagos = []
    if (novaSala.id) {
        horariosVagos = await buscarSalasHorariosVagos(novaSala.id) || []
    }
    dadosTriagemInicial.sala          = novaSala
    dadosTriagemInicial.horariosVagos = horariosVagos

    await armazenar({ rota_dadosTriagemInicial: dadosTriagemInicial })
    // Sinal próprio (não reaproveita rota_dadosProntos, que dispara o carregamento completo
    // do assistente). Usamos Date.now() em vez de true/false pra garantir onChanged sempre disparar,
    // mesmo que duas trocas de sala terminem gerando o "mesmo" valor.
    await armazenar({ rota_triagem_inicial_horariosAtualizados: Date.now() })
}

//__________________________________________________
//                      RETIFICAR
//__________________________________________________

// RETIFICAR PASSO 1 - recebe os dados e abre a tela de retificação

async function triagem_inicial_retificarAutuacao(tipo) {
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    let envio = tipo.tipo
    await armazenar({
        'rotapje_triagem_inicial_retificar': dadosTriagemInicial.execucaoAtual,
        'rotapje_triagem_inicial_retificar_tipo': envio,
    })
    let parametros = '?rotapje_triagem_inicial_retificar=' + dadosTriagemInicial.execucaoAtual + 
                    '&rotapje_triagem_inicial_retificar_tipo=' + envio
    let nomeJanela = 'rotapje_triagem_inicial_retificar_' + dadosTriagemInicial.execucaoAtual
    let id = dadosTriagemInicial?.processo?.id
    let url = location.origin + '/pjekz/processo/' + id + '/retificar' + parametros
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
    //await alert(tipo + ' em desenvolvimento. ' + id)
}

// RETIFICAR PASSO 2 - verifica se a janela aberta é a da extensão

async function triagem_inicial_aoAbrirRetificar(){
    let janela = confereJanela(JANELA.retificar)
    if (!janela) return
    let parametros = await rota_buscarParametros('rotapje_triagem_inicial_retificar')
    if (!parametros) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_retificar')
    if (!armazenamento) return
    let execucao = armazenamento?.rotapje_triagem_inicial_retificar
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_retificar')) return
    if(execucao !== parametros || execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesRetificar()
}

// RETIFICAR PASSO 3 - executa as ações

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

//__________________________________________________
//                      DESPACHAR
//__________________________________________________

// DESPACHAR PASSO 1 - recebe os dados e abre a tela de tarefa

async function triagem_inicial_despachar(tipo) {
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    console.log('%c[Rota PJE]%c tipo' + JSON.stringify(tipo), LOG.aviso, 'color:inherit', tipo)
    let envio = tipo
    await armazenar({
        'rotapje_triagem_inicial_despachar': dadosTriagemInicial.execucaoAtual,
        'rotapje_triagem_inicial_despachar_tipo': envio,
    })
    let parametros =    '?rotapje_triagem_inicial_despachar=' + dadosTriagemInicial.execucaoAtual + 
                        '&rotapje_triagem_inicial_despachar_tipo=' + envio?.tipo
    let nomeJanela =    'rotapje_triagem_inicial_despachar_' + dadosTriagemInicial.execucaoAtual
    let id =            dadosTriagemInicial?.processo?.id
    let audienciasMarcadas = await buscarAudienciasMarcadas(id) || null
    if (!audienciasMarcadas?.tipo && envio == 'triagem_inicial_despachar_designacao'){
        rota_avisoObrigatorio('Não há audiências marcadas.', 5)
        return
    }
    let tarefa =        await buscarTarefaMaisRecente(id)
    let idTarefa =      tarefa[0]?.idTarefa || ''
    let recurso =       tarefa[0]?.nomeRecurso || ''
    if (!recurso || !idTarefa){
        await rota_avisoObrigatorio('Ocorreu um erro. Tente novamente.', 5)
        return
    }
    let pageRecursos = dadosTriagemInicial?.recursos || await rota_fetch(location.origin + '/pje-seguranca/api/token/permissoes/recursos') || []
    if (!pageRecursos.length){
        await rota_avisoObrigatorio('Ocorreu um erro. Atualize a página.', 5)
        return
    }
    let page =         pageRecursos?.find(r => r?.nome === recurso) || []
    if (!page?.caminhoRecurso){
        await rota_avisoObrigatorio('Ocorreu um erro. Tente novamente.', 5)
        return
    }
    let url =           location.origin + '/pjekz/processo/' + id + '/tarefa/' + idTarefa + page?.caminhoRecurso.split('{idTarefa}')[1] + parametros
    let setorProcesso = await aguardarElementoNovo('detalhesDoProcessoOJDoProcesso')
    if (!setorProcesso.textContent.includes('CON1')) {
        await rota_avisoObrigatorio('Esta funcionalidade deve ser executada em processos que estão na CON1.', 5)
        return
    }
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
}

// DESPACHAR PASSO 2 - verifica se a janela aberta é a da extensão
async function triagem_inicial_aoAbrirDespachar(){
    let janela = confereJanela(JANELA.processoTarefa)
    if (!janela) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_despachar')
    let execucao = String(armazenamento?.rotapje_triagem_inicial_despachar || '')
    if (!armazenamento) return
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_despachar')) return
    if(execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesDespachar()
}

// DESPACHAR PASSO 3 - executa as ações

async function triagem_inicial_acoesDespachar(){
    let [tipo, juizEnvio, numeroProcesso, modeloEscolhido] = await Promise.all([
        obterArmazenamento('rotapje_triagem_inicial_despachar_tipo').then(dados => dados?.rotapje_triagem_inicial_despachar_tipo?.tipo || ''),
        obterArmazenamento('rota_dadosTriagemInicial').then(dados => dados?.rota_dadosTriagemInicial?.sala?.nome || ''),
        obterArmazenamento('rota_dadosTriagemInicial').then(dados => dados?.rota_dadosTriagemInicial?.processo?.numero || ''),
        obterArmazenamento('rotapje_triagem_inicial_despachar_tipo').then(dados => dados?.rotapje_triagem_inicial_despachar_tipo?.modelo || '')
    ])
    console.log('%c[Rota PJE]%c modeloEscolhido' + JSON.stringify(modeloEscolhido), LOG.aviso, 'color:inherit')
    //let modelos = await lerGit('rotapje_modelos_triagem.json') || []
    //let modelo = modelos?.find(d => d?.sala == juizEnvio) || {}
    //if(!juizEnvio) {
    //    juizEnvio = await modelo_buscarJuizesNoModelo(numeroProcesso) || ''
    //}
    let tarefa = await aguardarElementoNovo('tarefaDoProcessoTituloDaTarefa')
    let dados = await obterArmazenamento('rota_dadosTriagemInicial')
    let id = dados?.rota_dadosTriagemInicial?.processo?.id
    let audienciasMarcadas = await buscarAudienciasMarcadas(id) || {}
    let tipoAudiencia = audienciasMarcadas?.tipo?.descricao || ''
    let tiposAudiencia = {
        'Inicial por videoconferência': 'SCBAU_TI_INI_ORD',
        'Inicial por videoconferência (rito sumaríssimo)': 'SCBAU_TI_INI_SUM',
        'Una por videoconferência (rito sumaríssimo)': 'SCBAU_TI_INI_UNA',
    }
    //let modelosDespacho = await buscaModeloTriagem(juizEnvio, tipoAudiencia) || {}
    let modeloDespacho = ''
    let descricao = ''
    console.log('%c[Rota PJE]%c modeloEscolhido' + JSON.stringify(modeloEscolhido), LOG.aviso, 'color:inherit', modeloEscolhido)
    console.log('%c[Rota PJE]%c modeloDespacho: ' + JSON.stringify(modeloDespacho), LOG.teste, 'color:inherit')
    //console.log('%c[Rota PJE]%c modelo[tipoAudiencia]: ' + JSON.stringify(modelo), LOG.info, 'color:inherit')
    //console.log('%c[Rota PJE]%c modelo[tipoAudiencia]: ' + JSON.stringify(modelo[tipoAudiencia]), LOG.info, 'color:inherit')
    if (!modeloDespacho && tipo !== 'triagem_inicial_emendar'){
        if (tipo == 'triagem_inicial_despachar_redesignacao'){
            modeloDespacho = modeloEscolhido ? modeloEscolhido : 'SCBAU_TI_REDESIGNA'
            descricao = 'Despacho - Redesignação de audiência'
        } else {
            modeloDespacho = modeloEscolhido ? modeloEscolhido : (tiposAudiencia[tipoAudiencia] || 'SCBAU_TI_INI_ORD')
            descricao = 'Despacho - Designação de audiência'
        }
    }
    await movimentar('Despacho', {
        'Conclusão ao magistrado':{'juiz': juizEnvio},
        'Elaborar despacho':{'modelo': modeloDespacho, descricao}
    })
    if (modeloDespacho !== ''){
        await aguardarElemento('.botoes-acoes [aria-label^="Enviar"]')
        await suspender(1000)
        clicar('.botoes-acoes [aria-label^="Enviar"]')
        for(let i = 0; i < 30 * 2; i++){
            let assinar = await sel('tarefaDoProcessoTituloDaTarefa')
            if (assinar.textContent.includes('Assinar despacho')){
                break
            }
            await suspender(1000)
        }
        await suspender(2000)
        if (audienciasMarcadas?.dataInicio) {
            await armazenar({rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_despachar'})
            window.close()
            return
        } else{ 
            await rota_avisoObrigatorio('Não foi identificada audiência designada. Prossiga manualmente.', 5)
        }
        // chamada da ação conjunta
    }
    let emAndamento = await obterArmazenamento(['rota_acoes_conjuntas_triagem_inicial_em_andamento'])
    let chamadaPorAcaoConjunta = emAndamento?.rota_acoes_conjuntas_triagem_inicial_em_andamento === 'triagem_inicial_despachar'
    if (chamadaPorAcaoConjunta || tipo !== 'triagem_inicial_emendar') {
        await criaDivFlutuante({
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante',
            titulo: 'Execute o necessário e clique em próximo.'
        })
        await criaBotaoLaranja({
            texto: '▶️ Próximo',
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante_botao',
            ancestral: 'rota_triagem_inicial_acoes_conjuntas_flutuante',
            acao: () => armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_despachar' })
        })
    }
    // Se for ação conjunta, aqui tem que ter uma chamada pra uma função que vai criar o botão próximo, ou então a própria chamada da ação conjunta
    return

}

async function buscaModeloTriagem(sala, modo) {
    console.log('%c[Rota PJE]%c sala: ' + JSON.stringify(sala), LOG.info, 'color:inherit')
    console.log('%c[Rota PJE]%c modo: ' + JSON.stringify(modo), LOG.teste, 'color:inherit')
    let modelos = await lerGit('rotapje_modelos_triagem.json') || []
    let modelo = modelos?.find(d => d?.sala == sala)
    console.log('%c[Rota PJE]%c modelo[modo]: ' + JSON.stringify(modelo?.[modo]), LOG.info, 'color:inherit')
    return modelo?.[modo] ?? null
}

//__________________________________________________
//                      DESIGNAR AUDIÊNCIA
//__________________________________________________

// DESIGNAR AUDIÊNCIA PASSO 1 - recebe os dados e abre a tela de tarefa

async function triagem_inicial_designarAudiencia(tipo) {
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    //alert (JSON.stringify(tipo))
    //return
    await armazenar({
        'rotapje_triagem_inicial_designa_audiencia_tipo': tipo,
        'rotapje_triagem_inicial_designa_audiencia': dadosTriagemInicial.execucaoAtual
    })
    let parametros =    '?rotapje_triagem_inicial_designa_audiencia=' + dadosTriagemInicial.execucaoAtual
    let nomeJanela =    'rotapje_triagem_inicial_designa_audiencia_' + dadosTriagemInicial.execucaoAtual
    let setorProcesso = await aguardarElementoNovo('detalhesDoProcessoOJDoProcesso')
    if (!setorProcesso.textContent.includes('CON1')) {
        await rota_avisoObrigatorio('Esta funcionalidade deve ser executada em processos que estão na CON1.', 5)
        return
    }
    let url = location.origin + '/pjekz/pauta-audiencias' + parametros
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
}

/*
{"horario":{
    "idTipoAudiencia":21,
    "descricaoTipoAudiencia":"Inicial por videoconferência",
    "codigoTipoAudiencia":"7699",
    "horarioInicial":"2026-08-11T09:30:00",
    "horarioFinal":"2026-08-11T09:45:00",
    "qtdDias":47,"diaUtil":"2026-08-11",
    "processo":"0010861-27.2026.5.15.0055",
    "nomeDaSala":"ERIKA RODRIGUES PEDREUS MORETE"
    }
}
*/

// DESIGNAR AUDIÊNCIA PASSO 2 - verifica se a janela aberta é a da extensão
async function triagem_inicial_aoAbrirDesignarAudiencia(){
    
    let janela = confereJanela(JANELA.pautaAudiencias)
    if (!janela) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_designa_audiencia')
    let execucao = String(armazenamento?.rotapje_triagem_inicial_designa_audiencia || '')
    if (!armazenamento) return
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_designa_audiencia')) return
    if(execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesDesignarAudiencia()
}

// DESIGNAR AUDIÊNCIA PASSO 3 - executa as ações

async function triagem_inicial_acoesDesignarAudiencia(){
    let dados = await obterArmazenamento('rotapje_triagem_inicial_designa_audiencia_tipo')
    let buscaLink = await obterArmazenamento('rotapje_triagem_inicial_linkDaAudiencia')
    let linkArmazenado = buscaLink?.rotapje_triagem_inicial_linkDaAudiencia || {}
    let nomeDaSala = normalizar(dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario?.nomeDaSala) || null
    let link = nomeDaSala ? linkArmazenado[nomeDaSala] || '' : ''
    //if (!dados) return
    if (dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario?.tipo == 'manual'){
        await triagem_inicial_acoesDesignarAudienciaManual('manual')
        return
    }
    let horario = dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario || ''
    if (!horario) {
        await triagem_inicial_acoesDesignarAudienciaManual('erro')
        return
    }
    if (link) horario.link = link
    await aguardarElementoNovo('pautaDeAudienciaCelulaDaTabela')
    await aguardarElementoNovo('pautaDeAudienciaSeletorDeJuiz')
    
   
    await triagem_inicial_acoesDesignarAudienciaAutomaticamente(horario)
    

}

// DESIGNAR AUDIÊNCIA - AÇÕES AUXILIARES

async function triagem_inicial_acoesDesignarAudienciaManual(manualOuErro) {
    let [tipo, aviso] = [null, null]
    if (manualOuErro == 'erro') {
        tipo  = 'erro'
        aviso = 'Ocorreu um erro. Designe manualmente a audiência.'
    } else {
        tipo  = 'info'
        aviso = 'Designe manualmente a audiência.'
    }
    let dados = await obterArmazenamento('rotapje_triagem_inicial_designa_audiencia_tipo')
    let processo = dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario?.processo
    let sala = dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario?.sala
    let link = dados?.rotapje_triagem_inicial_designa_audiencia_tipo?.horario?.link
    let emAndamento = await obterArmazenamento(['rota_acoes_conjuntas_triagem_inicial_em_andamento'])
    let chamadaPorAcaoConjunta = emAndamento?.rota_acoes_conjuntas_triagem_inicial_em_andamento === 'triagem_inicial_designa_audiencia'
    if (chamadaPorAcaoConjunta) {
        await criaDivFlutuante({
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante',
            titulo: 'Execute o necessário e clique em próximo.'
        })
        await criaBotaoLaranja({
            texto: '▶️ Próximo',
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante_botao',
            ancestral: 'rota_triagem_inicial_acoes_conjuntas_flutuante',
            acao: async () => {
                await armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_designa_audiencia' })
                window.close()
            }
        })
    }
    let seletorJuiz = await aguardarElementoNovo('pautaDeAudienciaSeletorDeJuiz')
    let metaQuadroDeHorarios
    if (seletorJuiz.textContent != sala){
        await suspender(1000)
        clicar(seletorJuiz)
        await aguardarElementoNovo('pautaDeAudienciaSeletorDeJuizAberto')
        let juizes = [...(await sel ('pautaDeAudienciaSeletorDeJuizOpcoes', '', true))]
        let juizSelecionado = juizes.find(j => j.textContent?.trim() == sala)
        if (!juizSelecionado){
            await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
            return
        }
        metaQuadroDeHorarios = await sel('pautaDeAudienciaMetaQuadroHorariosVagos')
        await suspender(1000)
        clicar(juizSelecionado)
    }
    await suspender(1000)
    rota_avisoObrigatorio(aviso, 5)
    await aguardarElementoNovo(['pautaDeAudienciaInputNumeroProcessoDesignarAudiencia', 'pautaDeAudienciaInputLinkDesignarAudiencia'], {modo: 'e', timeout: 10 * 60 * 1000})
    let inputNumeroProcesso = await aguardarElementoNovo('pautaDeAudienciaInputNumeroProcessoDesignarAudiencia')
    await suspender(1000)
    preencherRota(inputNumeroProcesso, processo)
    let inputLinkAudiencia = await aguardarElementoNovo('pautaDeAudienciaInputLinkDesignarAudiencia')
    await suspender(1000)
    preencherRota(inputLinkAudiencia, link)
    return
}

async function triagem_inicial_acoesDesignarAudienciaAutomaticamente(horario) {    
    // selecionar juiz
    let seletorJuiz = await sel('pautaDeAudienciaSeletorDeJuiz')
    let metaQuadroDeHorarios
    let bodyTeste = false
    // se o juiz já é o que abriu, não faz nada
    if (seletorJuiz.textContent != horario.nomeDaSala){
        bodyTeste = true
        await suspender(1000)
        // clica no menu
        clicar(seletorJuiz)
        await aguardarElementoNovo('pautaDeAudienciaSeletorDeJuizAberto')
        let juizes = [...(await sel ('pautaDeAudienciaSeletorDeJuizOpcoes', '', true))]
        // procura o juiz
        let juizSelecionado = juizes.find(j => j.textContent?.trim() == horario.nomeDaSala)
        if (!juizSelecionado){
            await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
            return
        }
        // verifica se a sala que estava selecionada tem quadro
        metaQuadroDeHorarios = await sel('pautaDeAudienciaMetaQuadroHorariosVagos')
        // se ela tem quadro, registra a espera pro quadro mudar
        if (metaQuadroDeHorarios){
            let espera = aguardarMetaAtualizar('horarios_vagos')
            clicar(juizSelecionado)
            let horarios = await espera
        } else { // se não tem, clica e só aguarda o quadro aparecer
            clicar(juizSelecionado)
            await aguardarElementoNovo('pautaDeAudienciaMetaQuadroHorariosVagos')
        }
    }
    let body = document.body.textContent
    console.log('%c[Rota PJE]%c body: ' + JSON.stringify(body), LOG.rosa, 'color:inherit')
    // espera o nome da sala aparecer no body.
    if (body.includes(seletorJuiz.textContent) && bodyTeste) {
        console.log('%c[Rota PJE]%c body 547: ' + JSON.stringify(body), LOG.rosa, 'color:inherit')
        await suspender(2000)
    }
    let celulas = [...(await sel('pautaDeAudienciaCelulaDaTabela', '', true))]
    let celula = celulas.find(c=> c.ariaLabel && !c.ariaLabel.includes('não útil' || 'pauta'))
    if (!celula){
        await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
        return
    }
    await suspender(1000)
    clicar(celula)

    // clicar no botao de designar
    let botaoDesignar = await aguardarElementoNovo('pautaDeAudienciaBotaoDesignarAudiencia')
    await suspender(1000)
    clicar(botaoDesignar)

    //preencher dados do processo e da audiencia
    let confirmacaoSala = await aguardarElementoNovo('pautaDeAudienciaConfirmacaoSala')
    if (!confirmacaoSala.textContent.includes(horario.nomeDaSala)){
        await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
        return
    }
    let inputNumeroProcesso = await aguardarElementoNovo('pautaDeAudienciaInputNumeroProcessoDesignarAudiencia')
    await suspender(1000)
    preencher(inputNumeroProcesso, horario.processo)
    let dataAudiencia = new Date(horario.horarioInicial).toLocaleDateString('pt-BR')
    let pautaDeAudienciaInputDataDesignarAudiencia = await aguardarElementoNovo('pautaDeAudienciaInputDataDesignarAudiencia')
    let horarioInicial = horario.horarioInicial.split('T')[1].split(':')[0] + ':' + horario.horarioInicial.split('T')[1].split(':')[1]
    await suspender(1000)
    preencher(pautaDeAudienciaInputDataDesignarAudiencia, dataAudiencia)
    await suspender(1000)
    let pautaDeAudienciaInputHorarioDesignarAudiencia = await aguardarElementoNovo('pautaDeAudienciaInputHorarioDesignarAudiencia')
    await suspender(1000)
    preencher(pautaDeAudienciaInputHorarioDesignarAudiencia, horarioInicial)
    let pautaDeAudienciaInputTipoDesignarAudiencia = await aguardarElementoNovo('pautaDeAudienciaInputTipoDesignarAudiencia')
    clicar(pautaDeAudienciaInputTipoDesignarAudiencia)
    await aguardarElementoNovo('pautaDeAudienciaOpcoesTipoAudienciaDesignarAudienciaAberto')
    clicar('[name="' + horario.descricaoTipoAudiencia + '"]')
    let inputLinkAudiencia = await aguardarElementoNovo('pautaDeAudienciaInputLinkDesignarAudiencia')
    await suspender(1000)
    preencher(inputLinkAudiencia, horario.link)
    
    // clicar no botao de confirmar - alterar depois para CONFIRMAR

    let botoesDesignar = [...(await sel('pautaDeAudienciaBotoesConfirmarCancelarDesignarAudiencia', '', true))]
    let botaoConfirmar = botoesDesignar.find(b => b.textContent.includes('Confirmar'))
    if (!botaoConfirmar){
        await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
        return
    }
    //let botaoConfirmar = botoesDesignar.find(b => b.textContent.includes('Confirmar'))
    await suspender(1000)
    clicar(botaoConfirmar)
    await aguardarElementoNovo('pautaDeAudienciaBotaoFecharDesignacaoDeAudiencia')
    await suspender(2000)
    await armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_designa_audiencia' })
    window.close()
    
}

//__________________________________________________
//                      COLOCAR GIG DE ACOMPANHAMENTO
//__________________________________________________

async function triagem_inicial_acoesDetalhes(parametro) {
    let {tipo} = parametro
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    if (tipo == 'triagem_inicial_gig_acompanhamento'){
        await colocarGigAcompanhamento()
    }
    if (tipo == 'triagem_inicial_cancelarAudiencia'){
        await cancelarAudienciaDesignada()
    }
    
    await armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_detalhes' })

    async function cancelarAudienciaDesignada(){
        await aguardarElemento('pje-resumo-processo .mat-card')
        let botao = document.querySelector('pje-link-cancelamento-pauta-audiencia a') || null
        if (!botao){
            rota_avisoObrigatorio('Não há audiência designada.', 2)
            return
        }
        await suspender(500)
        clicar('pje-link-cancelamento-pauta-audiencia a')
        let dialogo = await aguardarElemento('mat-dialog-container .mat-dialog-actions')
        await suspender(500)
        let botaoSim = [...document.querySelectorAll('mat-dialog-container button')].find(d=> d.textContent.includes('Sim'))
        clicar(botaoSim)
        while(dialogo.isConnected){
            await suspender(1000)
        }
        await aguardarElemento('mat-dialog-container .icone-sucesso')
        await suspender(500)
        clicar([...document.querySelectorAll('mat-dialog-container button')].find(d=> d.textContent.includes('OK')))
        await suspender(500)
    }

    async function colocarGigAcompanhamento(){
        let id = await obterArmazenamento('rota_dadosTriagemInicial').then(dados => dados?.rota_dadosTriagemInicial?.processo?.id || '')
        let audienciaMarcadaHorario = await buscarAudienciasMarcadas(id).then(dados=> dados?.dataInicio || '')
        if (!audienciaMarcadaHorario){
            rota_avisoObrigatorio('Não há audiências marcadas.', 5)
            return
        }
        let audienciaMarcadaNumero = audienciaMarcadaHorario ? new Date(audienciaMarcadaHorario).getTime() : NaN
        let hoje = new Date().getTime()
        let trintaDiasAntes = audienciaMarcadaNumero - 30 * 24 * 60 * 60 * 1000
        let dataGig
        if (hoje < trintaDiasAntes) {
            dataGig = new Date(trintaDiasAntes).toLocaleDateString('pt-BR')
        } else if (audienciaMarcadaNumero - hoje < 10 * 24 * 60 * 60 * 1000) {
            dataGig = new Date(audienciaMarcadaNumero).toLocaleDateString('pt-BR')
        } else {
            dataGig = new Date(hoje + 10 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')
        }
        let usuarioObter = await obterArmazenamento('rotapje_usuario')
        let usuario = usuarioObter?.rotapje_usuario.nome || ''
        let mostrarOuEsconder = await aguardarElementoNovo('detalhesDoProcessoMostrarOuEsconderGigs')
        if (mostrarOuEsconder.ariaLabel == 'Mostrar o GIGS') {
            await suspender(1000)
            clicar(mostrarOuEsconder)
        }
        await aguardarElementoNovo('detalhesDoProcessoBotaoNovaAtividadeGigs')
        await inserirGigsNaTelaDeDetalhesDoProcesso({tipoAtividade: 'Audiência', dataPrazo: dataGig, dias: '', responsavel: usuario.trim().toUpperCase(), observacao: 'Acompanhamento - Triagem Inicial', salvar: true})
        await suspender(500)
        //rota_avisoTemporario(JSON.stringify(dataGig), tipo = 'info', ms = 2000)
    }
}


//__________________________________________________
//                      CERTIFICAR
//__________________________________________________

// CERTIFICAR PASSO 1 - recebe os dados e abre a tela de tarefa

async function triagem_inicial_certificar(tipo) {
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    let id =            dadosTriagemInicial?.processo?.id
    let audienciasMarcadas = await buscarAudienciasMarcadas(id) || null
    let envio = tipo.tipo
    if (!audienciasMarcadas?.tipo && envio == 'triagem_inicial_certificar_designacao'){
        rota_avisoObrigatorio('Não há audiências marcadas.', 5)
        return
    }
    await armazenar({
        'rotapje_triagem_inicial_certificar': dadosTriagemInicial.execucaoAtual,
        'rotapje_triagem_inicial_certificar_tipo': tipo,
        'rotapje_triagem_inicial_intimar_modelo': tipo?.modelo
    })
    let parametros =    '?rotapje_triagem_inicial_certificar=' + dadosTriagemInicial.execucaoAtual + 
                        '&rotapje_triagem_inicial_certificar_tipo=' + envio
    let nomeJanela =    'rotapje_triagem_inicial_certificar_' + dadosTriagemInicial.execucaoAtual
    let setorProcesso = await aguardarElementoNovo('detalhesDoProcessoOJDoProcesso')
    if (!setorProcesso.textContent.includes('CON1')) {
        await rota_avisoObrigatorio('Esta funcionalidade deve ser executada em processos que estão na CON1.', 5)
        return
    }
    let url =           location.origin + '/pjekz/processo/' + id + '/documento/anexar' + parametros
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
}

// CERTIFICAR PASSO 2 - verifica se a janela aberta é a da extensão
async function triagem_inicial_aoAbrirCertificar(){
    let janela = confereJanela(JANELA.certificar)
    if (!janela) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_certificar')
    let execucao = String(armazenamento?.rotapje_triagem_inicial_certificar || '')
    if (!armazenamento) return
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_certificar')) return
    if(execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesCertificar()
}

// CERTIFICAR PASSO 3 - executa as ações

async function triagem_inicial_acoesCertificar(){
    let tipos = await obterArmazenamento('rotapje_triagem_inicial_certificar_tipo')
    let tipoCertidao = tipos?.rotapje_triagem_inicial_certificar_tipo?.tipo
    let link = tipos?.rotapje_triagem_inicial_certificar_tipo?.link
    let dadosTI          = await obterArmazenamento('rota_dadosTriagemInicial')
    let juizEnvio        = dadosTI?.rota_dadosTriagemInicial?.sala?.nome || ''
    let numeroProcesso   = dadosTI?.rota_dadosTriagemInicial?.processo?.numero || ''
    let idProcesso       = dadosTI?.rota_dadosTriagemInicial?.processo?.id
    if (!juizEnvio) {
        juizEnvio = await modelo_buscarJuizesNoModelo(numeroProcesso) || ''
    }
    let audienciasMarcadas = await buscarAudienciasMarcadas(idProcesso) || {}
    let tipoAudiencia      = audienciasMarcadas?.tipo?.descricao || ''
    let modelosCertidao    = await buscaModeloTriagem(juizEnvio, tipoAudiencia) || {}
    let modeloCertidao     = modelosCertidao?.certidao || ''
    console.log('%c[Rota PJE]%c modeloCertidao: ' + JSON.stringify(modeloCertidao), LOG.teste, 'color:inherit')
    console.log('%c[Rota PJE]%c tipoCertidao: ' + JSON.stringify(tipoCertidao), LOG.rosa, 'color:inherit')
    let elementos = await aguardarElementoNovo(
        [
            'detalhesDoProcessoInputTipoDeDocumento',
            'detalhesDoProcessoInputDescricaoDeDocumento',
            'anexarDocumentosBuscarModelos'
        ],
        {modo: 'e', timeout: 10000}
    )
    
    if (!elementos) return
    let tipo = await sel('detalhesDoProcessoInputTipoDeDocumento')
    let descricao = await sel('detalhesDoProcessoInputDescricaoDeDocumento')
    let campoModelo = await sel('anexarDocumentosBuscarModelos')
    let certidoes = {
        'triagem_inicial_certificar_designacao': {
            modelo: modeloCertidao || 'SCBAU_TI_CERT', 
            tipo: 'Certidão', 
            descricao: 'Designação de audiência', 
            intimar: {tipo: 'triagem_inicial_intimar_designacao'}
        },
        'triagem_inicial_certificar_novo_link_e_intimar': {
            texto: 'Certifico o link da audiência, conforme segue:\n' + link, 
            tipo: 'Certidão', 
            descricao: 'Certifica LINK',
            intimar: {tipo: 'triagem_inicial_intimar_link', link: link}
        }
    }
    let dados = certidoes[tipoCertidao]
    await suspender(1000)
    await preencherCampoComEscolhaDeOpcao(tipo, dados.tipo)
    console.log('%c[Rota PJE]%c tipo 722: ' + JSON.stringify(tipo), LOG.info, 'color:inherit')
    await suspender(1000)
    preencherRota(descricao, dados.descricao)
    console.log('%c[Rota PJE]%c : descricao 722: ' + JSON.stringify(descricao), LOG.info, 'color:inherit')
    if (dados.modelo){
        await suspender(1000)
        await digitarNoInput(campoModelo, dados.modelo)
        await selecionarOpcaoDeModelo(dados.modelo)
        await esperarEClicar('elaborarDespachoInserirModelo')
    } else if (dados.texto){
        let campoTexto = await aguardarElemento('.area-conteudo[contenteditable]')
        await suspender(1000)
        await inserirTextoNoEditor('.area-conteudo[contenteditable]', dados.texto)
    } else {
        rota_avisoObrigatorio('Prossiga manualmente.', 5)
        return
    }
    await aguardarElemento('.botoes-acoes')
    await suspender (1000)
    if (dados.intimar){
        comandar(['triagem_inicial_intimar'], [{dados: dados.intimar}])
    }
    if (!document.querySelector('.botoes-acoes').children.length){
        let botaoSalvar = document.querySelector('.metadados button')
        clicar(botaoSalvar)
    } else {
        let botaoAssinar = document.querySelector('.botoes-acoes [aria-label^="Assinar"]')
        await suspender(1000)
        clicar(botaoAssinar)
    }
    await suspender(2000)
    return
}


//__________________________________________________
//                      INTIMAR
//__________________________________________________

// INTIMAR PASSO 1 - recebe os dados e abre a tela de tarefa

async function triagem_inicial_intimar(tipo) {
    //console.log('%c[Rota PJE]%c tipo: ' + JSON.stringify(tipo), LOG.info, 'color:inherit', tipo)
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    let id = dadosTriagemInicial?.processo?.id
    let audienciaMarcadaTipo = await buscarAudienciasMarcadas(id).then(dados=> dados?.tipo?.descricao || '')
    let envio = tipo?.dados?.tipo
    await armazenar({
        'rotapje_triagem_inicial_intimar': dadosTriagemInicial.execucaoAtual,
        'rotapje_triagem_inicial_intimar_tipo': tipo?.dados,
        'rotapje_triagem_inicial_intimar_audienciaMarcadaTipo': audienciaMarcadaTipo,
    })
    let parametros =    '?rotapje_triagem_inicial_intimar=' + dadosTriagemInicial.execucaoAtual + 
                        '&rotapje_triagem_inicial_intimar_tipo=' + envio
    let nomeJanela =    'rotapje_triagem_inicial_intimar_' + dadosTriagemInicial.execucaoAtual
    let url =           location.origin + '/pjekz/processo/' + id + '/comunicacoesprocessuais/minutas' + parametros
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
}



// INTIMAR PASSO 2 - verifica se a janela aberta é a da extensão
async function triagem_inicial_aoAbrirIntimar(){
    let janela = confereJanela(JANELA.pec)
    if (!janela) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_intimar')
    let execucao = String(armazenamento?.rotapje_triagem_inicial_intimar || '')
    if (!armazenamento) return
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_intimar')) return
    if(execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesIntimar()
}

// INTIMAR PASSO 3 - executa as ações

async function triagem_inicial_acoesIntimar(){
    let tiposIntimar = await obterArmazenamento('rotapje_triagem_inicial_intimar_tipo')
    let tipoIntimar = tiposIntimar?.rotapje_triagem_inicial_intimar_tipo?.tipo
    let linkIntimar = tiposIntimar?.rotapje_triagem_inicial_intimar_tipo?.link
    let modeloArmazenado = await obterArmazenamento('rotapje_triagem_inicial_intimar_modelo')
    let modeloEscolhido = modeloArmazenado?.rotapje_triagem_inicial_intimar_modelo || null
    let dadosTI            = await obterArmazenamento('rota_dadosTriagemInicial')
    let juizEnvio          = dadosTI?.rota_dadosTriagemInicial?.sala?.nome || ''
    let numeroProcesso     = dadosTI?.rota_dadosTriagemInicial?.processo?.numero || ''
    if (!juizEnvio) {
        juizEnvio = await modelo_buscarJuizesNoModelo(numeroProcesso) || ''
    }
    let tipoAudienciaIntimar = await obterArmazenamento('rotapje_triagem_inicial_intimar_audienciaMarcadaTipo')
        .then(d => d?.rotapje_triagem_inicial_intimar_audienciaMarcadaTipo || '')
    let modelosIntimacao   = await buscaModeloTriagem(juizEnvio, tipoAudienciaIntimar) || {}
    let modeloIntimacao    = modelosIntimacao?.intimacao || ''
    console.log('%c[Rota PJE]%c modeloIntimacao: ' + JSON.stringify(modeloIntimacao), LOG.teste, 'color:inherit')
    console.log('%c[Rota PJE]%c tipos: ' + JSON.stringify(tiposIntimar), LOG.rosa, 'color:inherit', tiposIntimar)
    console.log('%c[Rota PJE]%c tipos: ' + JSON.stringify(tipoIntimar), LOG.rosa, 'color:inherit', tipoIntimar)
    console.log('%c[Rota PJE]%c tipos: ' + JSON.stringify(linkIntimar), LOG.rosa, 'color:inherit', linkIntimar)
    //return
    await aguardarElementoNovo(
        [
            'prepararExpedientesSeletorTipoDeExpediente',
            'prepararExpedientesBotaoConfeccionarAtoAgrupado',
        ],
        {modo: 'e', timeout: 10000}
    )
    //logInterceptador = false
    let opcoesIntimar = {
        'triagem_inicial_intimar_link':{
            tipoExpediente: 'Intimação',
            descricao: 'Intimação - informa novo link',
            texto: '<p>Ficam as partes intimadas do link da audiência designada:</p><p>' + linkIntimar + '</p><p>Se o caso, será encaminhada por E-Carta.</p><p>NAO APAGAR NENHUM CARACTERE DESTA LINHA. ESTE DOCUMENTO SERA ENVIADO VIA ECARTA (TIPO CARTA_SIMPLES).</p>',
            textoConfirmacaoAto: 'Ato elaborado com sucesso. Tipo de documento selecionado: IntimaçãoX',
            textoConfirmacaoPolo: 'IntimaçãoTipo de Expediente',
            seletorBotaoPolo: 'prepararExpedientesBotaoPoloAtivoEPassivo',
            
        },
        'triagem_inicial_intimar_designacao':{
            tipoExpediente: 'Notificação inicial',
            descricao: 'Notificação Inicial - Designação de audiência',
            tipos:[
                {tipo: 'inicial', modelo: modeloEscolhido ? modeloEscolhido : 'SCBAU_TI_NOT_INI'},
                {tipo: 'una', modelo: modeloEscolhido ? modeloEscolhido : 'SCBAU_TI_NOT_UNA'}
            ],
            textoConfirmacaoAto: 'Modelo de documento inserido com sucesso no editorX',
            textoConfirmacaoPolo: 'Notificação inicialTipo de Expediente',
            seletorBotaoPolo: 'prepararExpedientesBotaoPoloAtivo',
            proximoPasso: {comando: ['triagem_inicial_aguardando_audiencia'], parametros:[{tipo: 'triagem_inicial_aguardando_audiencia'}]}
        }
    }
    let dados = opcoesIntimar[tipoIntimar]
    await suspender(1000)
    let seletor = await sel('prepararExpedientesSeletorTipoDeExpediente')
    clicar(seletor)
    await aguardarElementoNovo('prepararExpedientesSeletorTipoDeExpedienteAberto')
    let opcao = [...await sel('prepararExpedientesSeletorTipoDeExpedienteAberto', '', true)].find(o => o.textContent.trim().includes(dados.tipoExpediente))
    await suspender(1000)
    clicar(opcao)
    await aguardarElemento('.pec-ato-agrupado [name="btn-confeccionar-ato-agrupado"]')
    await suspender(1000)
    clicar('.pec-ato-agrupado [name="btn-confeccionar-ato-agrupado"]')
    await aguardarElementoNovo(
        [
            'elaborarAtoSeletorTipoDeDocumento',
            'elaborarAtoInputDescricao'
        ],
        {modo: 'e', timeout: 10000}
    )
    await suspender(1000)
    let descricao = await sel('elaborarAtoInputDescricao')
    let inputModelo = await sel('elaborarDespachoBuscarModelos')
    preencherRota(descricao, dados.descricao)
    await suspender(1000)
    await aguardarElemento('.editor-container')
    await suspender(1000)
    let placeholders = {assinatura: ['Assinatura (opcional)'], conteudo: ['Conteúdo principal']}
    let editor = [...selecionar('.editor-container', '', true)]
    let editorAssinatura = editor
        .find(e => {
            const texto = e.querySelector('.placeholder-conteudo')?.textContent ?? ''
            return placeholders.assinatura.some(p => texto.includes(p))
        })
        ?.querySelector('[contenteditable]')
    let editorConteudo = editor
        .find(e => {
            const texto = e.querySelector('.placeholder-conteudo')?.textContent ?? ''
            return placeholders.conteudo.some(p => texto.includes(p))
        })
        ?.querySelector('[contenteditable]')
    //let areaAssinatura = await aguardarElementoNovo('elaborarAtoCampoAssinaturaOpcional')
    await preencherCKEditorExecCommand(editorAssinatura, '.')
    await suspender(2000)
    //let conteudoPrincipal = await aguardarElementoNovo('elaborarAtoConteudoPrincipalDaMinuta')
    focar(editorConteudo)
    clicar(editorConteudo)
    await suspender(1000)
    if (!dados.tipos && !linkIntimar){
        await rota_avisoObrigatorio('Ocorreu um erro. Prossiga manualmente.', 5)
        window.addEventListener('beforeunload', () => {
            if (dados.proximoPasso) {
                comandar(dados.proximoPasso.comando, dados.proximoPasso.parametros)
            }
        })
        return
    }
    let modelo = ''
    if (linkIntimar){
        await suspender(1000)
        await inserirTextoNoEditor('.area-conteudo[contenteditable]', dados.texto)
    } else {
        modelo = modeloIntimacao 
                  || dados.tipos.find(t => tipoAudienciaIntimar.toLowerCase().includes(t.tipo))?.modelo 
                  || null
        await digitarNoInput(inputModelo, modelo)
        let modeloEncontrado = await selecionarOpcaoDeModelo(modelo, 15)
        if (!modeloEncontrado){
            await rotinaErro(modeloEncontrado)
            return
        }
        await suspender(1000)
        await esperarEClicar('elaborarDespachoInserirModelo')
    }
    await suspender(1000)
    await aguardarElemento('.botoes-acoes [aria-label="Finalizar minuta"]')
    let todosPreenchidos = false
    for (let i = 0; i < 2; i++){
        todosPreenchidos = ![...document.querySelectorAll('pje-editor-documento [contenteditable]')].some(d=> d.innerText == '\n')
        if (todosPreenchidos){
            break
        }
        await suspender ((i + 1) * 1000)
        inserirTextoNoEditor('assinatura', '.')
    }
    await suspender()
    if(todosPreenchidos){
        await suspender(1000)
        clicar('.botoes-acoes [aria-label="Finalizar minuta"]')
    } else {
        await rotinaErro(modelo)
        return
    }
    async function rotinaErro(modelo){
        await navigator.clipboard.writeText(JSON.stringify(modelo))
        rota_avisoObrigatorio('Houve um erro. O nome do modelo está salvo no CTRL + C. Utilize-o para inserir o modelo no editor e prossiga com a intimação das partes. Após finalizar, clique em "Próximo", no widget criado.', 5)
        await criaDivFlutuante({
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante_erro_editor',
            titulo: 'Complete a intimação, e clique em próximo.'
        })
        await criaBotaoLaranja({
            texto: '▶️ Próximo',
            id: 'rota_triagem_inicial_acoes_conjuntas_flutuante_botao_erro_editor',
            ancestral: 'rota_triagem_inicial_acoes_conjuntas_flutuante_erro_editor',
            acao: () => {
                comandar(dados.proximoPasso.comando, dados.proximoPasso.parametros)
                window.close()
            }
        })
    }
    await aguardarElementoNovo('prepararExpedientesMensagemModeloInserido', {texto: dados.textoConfirmacaoAto})
    let i = 0
    while (await sel('prepararExpedientesMensagemModeloInserido')){
        await suspender(1000)
        if (i++ > 3) break
    }
    let botaoPolo = await aguardarElementoNovo(dados.seletorBotaoPolo)
    let metaExpedientes = await interceptador_ler('expedientes_materia') || null
    await suspender(1000)
    clicar(await sel(dados.seletorBotaoPolo))
    let verificarCarregamentoDestinatario = await aguardarElementoNovo('prepararExpedientesVerificarCarregamentoDestinatario', {texto: dados.textoConfirmacaoPolo})
    i = 0
    while (verificarCarregamentoDestinatario.isConnected){
        await suspender(1000)
        if (i++ > 3) break
    }
    //await suspender(1000)
    await aguardarElementoNovo('prepararExpedientesBotaoSalvar')
    await aguardarElementoNovo('prepararExpedientesBotaoAssinar')
    
    await suspender(1000)
    clicar(await sel(('prepararExpedientesBotaoSalvar')))
    let verificarCarregamentoSalvar = await aguardarElementoNovo('prepararExpedientesRodinhaGirando')
    while (verificarCarregamentoSalvar.isConnected){
        await suspender(1000)
    }
    await suspender(1000)
    if (!document.querySelector('button[aria-label^=Assina]').disabled){
        clicar(await sel('prepararExpedientesBotaoAssinar'))
    } else {
        document.querySelector('button[aria-label^=Salva]').click()
    }
    window.addEventListener('beforeunload', () => {
        if (dados.proximoPasso) {
            comandar(dados.proximoPasso.comando, dados.proximoPasso.parametros)
        } 
        else {
            armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_certidao' })
        }
    })
    await aguardarElementoNovo('prepararExpedientesMensagemModeloInserido', {texto:'Expediente(s) assinado(s) com sucesso.X'})
    await suspender(1500)
    window.close()
    
}


//__________________________________________________
//                      ENCAMINHAR PARA AGUARDANDO AUDIÊNCIA
//__________________________________________________

// ENCAMINHAR PARA AGUARDANDO AUDIÊNCIA PASSO 1 - recebe os dados e abre a tela de tarefa

async function triagem_inicial_aguardandoAudiencia(tipo) {
    let wname = window.name
    let execArm = await obterArmazenamento('rotaExecucaoAtual')
    let execAtual = execArm?.rotaExecucaoAtual || ''
    if (!wname.includes(execAtual)) return
    let id =            dadosTriagemInicial?.processo?.id
    let tarefa =        await buscarTarefaMaisRecente(id)
    let idTarefa =      tarefa[0]?.idTarefa || ''
    let recurso =       tarefa[0]?.nomeRecurso || ''
    let parametros =    '?rotapje_triagem_inicial_aguardandoAudiencia=' + dadosTriagemInicial.execucaoAtual
    let nomeJanela =    'rotapje_triagem_inicial_aguardandoAudiencia_' + dadosTriagemInicial.execucaoAtual
    await armazenar({'rotapje_triagem_inicial_aguardandoAudiencia': dadosTriagemInicial.execucaoAtual})
    if (!recurso || !idTarefa){
        await rota_avisoObrigatorio('Ocorreu um erro. Tente novamente.', 5)
        return
    }
    let pageRecursos = dadosTriagemInicial?.recursos || await rota_fetch(location.origin + '/pje-seguranca/api/token/permissoes/recursos') || []
    if (!pageRecursos.length){
        await rota_avisoObrigatorio('Ocorreu um erro. Atualize a página.', 5)
        return
    }
    let page =          pageRecursos.find(r => r?.nome === recurso)
    if (!page?.caminhoRecurso){
        await rota_avisoObrigatorio('Ocorreu um erro. Tente novamente.', 5)
        return
    }
    let url =           location.origin + '/pjekz/processo/' + id + '/tarefa/' + idTarefa + page?.caminhoRecurso.split('{idTarefa}')[1] + parametros
    let setorProcesso = await aguardarElementoNovo('detalhesDoProcessoOJDoProcesso')
    if (!setorProcesso.textContent.includes('CON1')) {
        await rota_avisoObrigatorio('Esta funcionalidade deve ser executada em processos que estão na CON1.', 5)
        return
    }
    await abrirUrl(url, 'esquerdaAssistida', nomeJanela)
    
}



// ENCAMINHAR PARA AGUARDANDO AUDIÊNCIA PASSO 2 - verifica se a janela aberta é a da extensão
async function triagem_inicial_aoAbrirAguardandoAudiencia(){
    let janela = confereJanela(JANELA.processoTarefa)
    if (!janela) return
    let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_aguardandoAudiencia')
    let execucao = String(armazenamento?.rotapje_triagem_inicial_aguardandoAudiencia || '')
    if (!armazenamento) return
    let nomeJanela = window.name
    if (!nomeJanela.includes('rotapje_triagem_inicial_aguardandoAudiencia')) return
    if(execucao !== nomeJanela.split('_').pop()) return
    registrarListenerFechar(execucao)
    await triagem_inicial_acoesEncaminharAguardandoAudiencia()
}

// ENCAMINHAR PARA AGUARDANDO AUDIÊNCIA PASSO 3 - executa as ações

async function triagem_inicial_acoesEncaminharAguardandoAudiencia(){
    await movimentar('Aguardando audiência')
    await suspender(2000)
    await armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_certidao' })
    window.close()
    return
    
}



//__________________________________________________
//                      AÇÕES CONJUNTAS
//__________________________________________________

async function triagem_inicial_acoesConjuntas(p){
    let i = 0
    for (let c of p?.comandos){
        await armazenar({ rota_acoes_conjuntas_triagem_inicial_em_andamento: c })
        const concluiu = await Promise.race([
            new Promise(resolver => {
                NAVEGADOR.storage.onChanged.addListener(function ouvir(mudancas) {
                    if (mudancas['rota_acoes_conjuntas_triagem_inicial_pronta']?.newValue === c) {
                        NAVEGADOR.storage.onChanged.removeListener(ouvir)
                        resolver(true)
                    }
                })
                comandar([c], [p?.parametros[i]])
            }),
            new Promise(resolver => setTimeout(() => resolver(false), 10 * 60 * 1000)) // 10 minutos
        ])
        if (!concluiu) {
            rota_avisoTemporario('A ação expirou. Prossiga manualmente.', 'erro', 10000)
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            return
        }
        i++
    }
    await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
    await armazenar({rotapje_tramitarEmLoteClicarProximo: true})
    return
}

//let emAndamento = await obterArmazenamento(['rota_acoes_conjuntas_triagem_inicial_em_andamento'])
//let chamadaPorAcaoConjunta = emAndamento?.rota_acoes_conjuntas_triagem_inicial_em_andamento === 'triagem_inicial_despachar'
//
//if (chamadaPorAcaoConjunta) {
//    criaBotaoAzul({
//        texto: 'Próximo',
//        acao: () => armazenar({ rota_acoes_conjuntas_triagem_inicial_pronta: 'triagem_inicial_despachar' })
//    })
//}

//__________________________________________________
//                      COMANDAR
//__________________________________________________


rotaRegistrarAcoes({
    'triagem_inicial_designa_audiencia':        async (p) => await triagem_inicial_designarAudiencia(p),
    'triagem_inicial_despachar':                async (p) => await triagem_inicial_despachar(p),
    'triagem_inicial_atualiza_janela_detalhes': async (p) => await triagem_inicial_atualizaJanelaDetalhes(p),
    'triagem_inicial_atualiza_horarios_vagos':  async (p) => await triagem_inicial_atualizaHorariosVagos(p),
    'triagem_inicial_detalhes':                 async (p) => await triagem_inicial_acoesDetalhes(p),
    'triagem_inicial_certidao':                 async (p) => await triagem_inicial_certificar(p),
    'triagem_inicial_retificar':                async (p) => await triagem_inicial_retificarAutuacao(p),
    'triagem_inicial_intimar':                  async (p) => await triagem_inicial_intimar(p),
    'triagem_inicial_acoes_conjuntas':          async (p) => await triagem_inicial_acoesConjuntas(p),
    'triagem_inicial_aguardando_audiencia':     async (p) => await triagem_inicial_aguardandoAudiencia(p),
    
})


async function verificarOQueChegou(p) {
    rota_avisoTemporario(JSON.stringify(p), tipo = 'info', ms = 2000)
}

//__________________________________________________
//                      BUSCAR JUIZ NO MODELO - POSSÍVEL FUNÇÃO GLOBAL 
//__________________________________________________