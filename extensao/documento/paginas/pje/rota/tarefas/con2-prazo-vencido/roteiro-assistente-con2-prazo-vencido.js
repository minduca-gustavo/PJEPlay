// ============================================================
// tarefas/con2-prazo-vencido/roteiro-assistente.js
// Roteiro da janela assistente para a Con2 Prazo Vencido.
//
// Roda no contexto do assistente.html.
// Filtra pelo parâmetro rotapje_tarefa da URL.
//
// Por ora: aguarda os dados chegarem via storage e remove
// o carregando. A interface será montada aqui futuramente.
// ============================================================



async function con2_prazo_vencido_assistente_iniciar() {
    console.log('%c[Rota PJE]%c 15' + JSON.stringify(15), LOG.info, 'color:inherit')
    let tarefaNome = 'con2_prazo_vencido'
    
    // ── Filtra pelo parâmetro da URL ──────────────────────────
    const tarefa = new URL(location.href).searchParams.get('rotapje_tarefaAtiva')
    console.log('%c[Rota PJE]%c tarefa' + JSON.stringify(tarefa), LOG.info, 'color:inherit')
    if (tarefa !== 'con2_prazo_vencido') return
    console.log('%c[Rota PJE]%c 13', LOG.teste, 'color:inherit')
    // ── Aguarda sinal de dados prontos via storage ────────────
    //
    // O roteiro.js da página de detalhes salva dadosProntos: true
    // quando termina de coletar todos os dados do processo.
    // Aqui ficamos ouvindo até esse sinal chegar.

    

    // ── Remove o carregando ───────────────────────────────────
    removerCarregando()
    let armazenamento = await obterArmazenamento(['rota_dadosCon2PrazoVencido'])
    let dados = armazenamento?.rota_dadosCon2PrazoVencido
    await removerArmazenamento('rota_dadosCon2PrazoVencido')
    let idProc =    dados?.processo?.id
    let numProc =   dados?.processo?.numero
    console.log('%c[Rota PJE]%c dados' + JSON.stringify(dados), LOG.rosa, 'color:inherit', dados)
    let bloco = 'inicial'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Con2 Prazo Vencido', ancestral: idg(tarefaNome, bloco) })
    criaTextoQueAbrePassandoOMouse({
        id: idg(tarefaNome, bloco, 'instrucao_longa'),
        texto: `Passe o mouse para ver a instrução completa da tarefa.
Clique para fixar/desafixar.`,
        textoBox: `Como utilizar este assistente:
    - Anote no campo abaixo o que precisar. Esta anotação é local, e será perdida ao fechar a janela.
    - O assistente traz informações que podem ser confrontadas com o processo lado a lado. Passe o mouse e clique no box para fixar as informações e fazer a confrontação.
    - Esta tarefa foi pensada para o prazo vencido da CON2, portanto, contempla o prazo vencido de sentença (admissibilidade de RO), e também de contrarrazões (remessa ao TRT).
    - Esta primeira seção traz informações úteis a ambas as tarefas. No bloco de soluções, todas as soluções existentes são mostradas. Passe o mouse para maiores detalhes.
    - No bloco de documentos, ao clicar em cada opção, o assistente buscará o próximo documento daquele tipo (sentença, recurso, procuração, etc.), se houver.
    - As instruções e tarefas referentes à admissibilidade de recursos e remessa ao TRT ficam abaixo.
`,
        ancestral: idg(tarefaNome, bloco)
    })
    criaInputAnotacao({ id: idg(tarefaNome, bloco, 'anotacao'), placeholder: 'Utilize este campo para suas anotações. As informações não serão salvas e não aparecerão em lugar algum.', ancestral: idg(tarefaNome, bloco) })

    // ── Bloco: autuacao ───────────────────────────────────────
    bloco = 'solucao'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Solução(ões) do Processo', ancestral: idg(tarefaNome, bloco) })
    let i = 0
    
    let solucoes = dados?.solucao || []
    let expedientes = dados?.expedientes || []
    console.log('%c[Rota PJE]%c solucoes.length: ' + JSON.stringify(solucoes.length), LOG.rosa, 'color:inherit')
    if (solucoes.length) {
        criaTabelaDeSolucoes(solucoes)
    } else {
        criaTexto({
            id: idg(tarefaNome, bloco, 'sem_solucao'),
            texto: 'Não foram encontradas sentenças.',
            ancestral: idg(tarefaNome, bloco),
        })
    }

    

    bloco = 'documentos'
    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Documentos do Processo', ancestral: idg(tarefaNome, bloco) })
    
    let documentosTimeline = dados?.timeline || []
    let sentenca = documentosTimeline.filter(p => p.tipo.includes('Sentença'))
    if (sentenca.length) enviar('detalhe', 'clicarEmDocumento', sentenca[0])
    let valores = 'sentenca, recurso, deposito, custas, seguro, fianca, procuracao, substabelecimento, contrarrazoes, contrarrazao'
    criaVisualizadorDeDocumentos({
        id: idg(tarefaNome, bloco, 'visualizador'),
        ancestral: idg(tarefaNome, bloco),
        timeline: documentosTimeline,
        termos: valores,
        abrir: (documento) => enviar('detalhe', 'clicarEmDocumento', documento)//comandar(['con2_prazo_vencido_abrir_documentos'],[documento]),
    })

    bloco = 'partes'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Partes do Processo', ancestral: idg(tarefaNome, bloco) })
    criaTextoQueAbrePassandoOMouse({
        id: idg(tarefaNome, bloco, 'dados_das_partes'),
        texto: `Passe o mouse para ver os dados das partes.
Clique para fixar/desafixar.`,
        textoBox: `Dados das partes:
${formatarPartes(dados?.partes)}`,
        ancestral: idg(tarefaNome, bloco)
    })
    console.log('%c[Rota PJE]%c dados?.partes: ' + JSON.stringify(dados?.partes), LOG.info, 'color:inherit')
    criaBotaoAzul({
         id: idg(tarefaNome, bloco, 'retificar_partes'),
         texto: 'Retificar autuação',
         ancestral: idg(tarefaNome, bloco),
         acao: () => enviar('retificaAutuacao', 'abrirAba', {idProc, numProc, parametro: 'partes'})//comandar(['con2_prazo_vencido_retificar'], [{tipo: 'Partes'}])
    })

    bloco = 'prazos'

    criaTitulo({
        id: idg(tarefaNome, bloco, 'titulo'),
        texto: 'Prazos Vencidos pós-sentença',
        ancestral: 'rota_corpo'
    })
    let datas = []
    let partes = []
    let data = null
    let tipoPrazo = null
    let prazoLegal = null
    let partesProcesso = dados?.partes
    for (let expediente of expedientes){
        if (expediente.fimDoPrazoLegal != data){
            if (data){
                datas.push({data, partes, tipoPrazo, prazoLegal})
                partes = []
            }
            data = expediente.fimDoPrazoLegal
            tipoPrazo = expediente.tipoPrazo
            prazoLegal = expediente.prazoLegal
        }
        let parteTipo = partesProcesso?.ATIVO?.find(d=> d.nome == expediente.nomePessoaParte)?.tipo || partesProcesso?.PASSIVO?.find(d=> d.nome == expediente.nomePessoaParte)?.tipo || partesProcesso?.TERCEIROS?.find(d=> d.nome == expediente.nomePessoaParte)?.tipo || ''
        partes.push({nomePessoaParte: expediente.nomePessoaParte, tipo: parteTipo})
    }
    datas.push({data, partes, tipoPrazo, prazoLegal})
    console.log('%c[Rota PJE]%c datas' + JSON.stringify(datas), LOG.aviso, 'color:inherit')
    
    for (let i = 0; i < datas.length; i++){
        let {data, partes, tipoPrazo, prazoLegal} = datas[datas.length - i - 1]
        criaTexto({
            id: idg(tarefaNome, bloco, String(i), 'texto'),
            ancestral: 'rota_corpo',
            texto: `🗓️ ${new Date(data).toLocaleDateString()}:
    🧑 partes: ${partes.map(p => p.nomePessoaParte + ' - ' + p.tipo).join(', ')}
    📅 dias: ${prazoLegal} ${tipoPrazo}

`
        })
    }

    bloco = 'recursos'

    criaTitulo({
        id: idg(tarefaNome, bloco, 'titulo'),
        texto: 'Recursos',
        ancestral: 'rota_corpo'
    })
    let recursosPrimeiroGrau = documentosTimeline.filter(d => (normalizar(d?.tipo).includes('recurso') || normalizar(d?.titulo).includes('recurso')) && (['autor', 'reu', 'procurador', 'advogado'].some(c=> normalizar(d?.participacaoProcesso).includes(c))) && normalizar(d?.instancia).includes(normalizar('1º Grau')) && !normalizar(d?.tipo).includes('contrarraz') && !normalizar(d?.titulo).includes('contrarraz')) || []
    console.log('%c[Rota PJE]%c recursosUm' + JSON.stringify(recursosPrimeiroGrau), LOG.aviso, 'color:inherit', recursosPrimeiroGrau)
    let dataPreparo = recursosPrimeiroGrau.find(d=> d.participacaoProcesso.includes('RÉU'))?.data || null
    let caixas = []
    for(let i = 0; i < recursosPrimeiroGrau.length; i++){
        let recurso = recursosPrimeiroGrau[i]
        let {id, idUnicoDocumento, data, participacaoProcesso, titulo, idSignatario, tipo, nomeResponsavel} = recurso || {}
        let ancestral = idg(tarefaNome, bloco, JSON.stringify(i))
        let coluna = idg(tarefaNome, bloco, JSON.stringify(i), 'coluna')
        criaDiv({
            id: coluna,
            ancestral: 'rota_corpo'
        })
        criaDiv({
            id: ancestral,
            ancestral: coluna,
            rowColumn: 'row'
        })
        let check = await criaCheckBox({
            id: ancestral + '_check',
            ancestral,
        })
        caixas.push(ancestral + '_check')
        check.style.gap = '0px'
        check.dataset.recurso = JSON.stringify({id, idUnicoDocumento, idSignatario, participacaoProcesso, tipo})
        clicar('#' + ancestral + '_check')
        check.addEventListener('click', async () => await definirPreparo(ancestral, check, coluna))
        let textoAoLado = criaTexto({
            id: ancestral + '_texto',
            ancestral,
            texto: idUnicoDocumento + ' - ' + new Date(data).toLocaleDateString() + ' - ' + participacaoProcesso.split(',')[0] + ' - ' + titulo + ' - Assinado por ' + nomeResponsavel
        })
        textoAoLado.style.padding = '0px 0px 0px 0px'
        textoAoLado.style.cursor = 'pointer'
        criaTooltip({
            id: ancestral + '_tip',
            texto: 'Clique para abrir este recurso na janela do processo.',
            elemento: textoAoLado
        })
        //let textoAoLado = document.querySelector('#' + ancestral + ' span')
        textoAoLado.addEventListener('click', () => enviar('detalhe', 'clicarEmDocumento', recurso))//comandar(['con2_prazo_vencido_abrir_documentos'],[recurso]))
        await definirPreparo(ancestral, check, coluna)
        
        

        let anexos = recurso?.anexos?.length ? recurso?.anexos : []
        if (anexos.length){
            let div = criaDiv({
                id: ancestral + '_anexos',
                ancestral: coluna,
            })
        }
        for (let anexo of anexos){
            let {idUnicoDocumento, data, participacaoProcesso, titulo} = anexo || {}
            let texto = criaTexto({
                id: ancestral + '_anexos_texto',
                ancestral: ancestral + '_anexos',
                texto: 'Anexo - ' + idUnicoDocumento + ' - ' + new Date(data).toLocaleDateString() + ' - ' + participacaoProcesso.split(',')[0] + ' - ' + titulo
            })
            texto.style.padding = '0px 0px 0px 0px'
            texto.style.marginLeft = '35px'
            texto.style.cursor = 'pointer'
            texto.addEventListener('click', () => enviar('detalhe', 'clicarEmDocumento', anexo))//comandar(['con2_prazo_vencido_abrir_documentos'],[anexo]))
            criaTooltip({
                id: ancestral + '_tip',
                texto: 'Clique para abrir este anexo na janela do processo.',
                elemento: texto
            })
        }

        async function definirPreparo(ancestral, check, coluna){
            console.log('%c[Rota PJE]%c check: ' + JSON.stringify(check), LOG.info, 'color:inherit', check)
            if (!document.getElementById(ancestral + '_preparo')) {
                let div = criaDiv({
                    id: ancestral + '_preparo',
                    ancestral: coluna,
                    rowColumn: 'row'
                })
                div.style.marginLeft = '70px'
                div.style.flexWrap = 'wrap'
            }
            let remover = [...document.getElementById(ancestral + '_preparo').childNodes].map( d=> d.remove())
            if (check.dataset.marcado == 0){
                let chkTempestividade = await criaCheckBox({
                    id: ancestral + '_tempestividade',
                    ancestral: ancestral + '_preparo',
                    textoAoLado: 'Intempestivo'
                })
                let chkCustas = await criaCheckBox({
                    id: ancestral + '_custas',
                    ancestral: ancestral + '_preparo',
                    textoAoLado: 'Sem custas'
                })
                let chkDeposito = await criaCheckBox({
                    id: ancestral + '_deposito',
                    ancestral: ancestral + '_preparo',
                    textoAoLado: 'Sem depósito / fiança'
                })
                let chkAlcada = await criaCheckBox({
                    id: ancestral + '_alcada',
                    ancestral: ancestral + '_preparo',
                    textoAoLado: 'Alçada'
                })
                let chkNaoProcessar = await criaCheckBox({
                    id: ancestral + '_naoProcessar',
                    ancestral: ancestral + '_preparo',
                    textoAoLado: 'Não processar'
                })
                chkTempestividade.addEventListener('click', () => {
                    let recurso = JSON.parse(check.dataset.recurso)
                    recurso.intempestivo = !recurso.intempestivo
                    check.dataset.recurso = JSON.stringify(recurso)
                })
                chkCustas.addEventListener('click', () => {
                    let recurso = JSON.parse(check.dataset.recurso)
                    recurso.custasAusentes = !recurso.custasAusentes
                    check.dataset.recurso = JSON.stringify(recurso)
                })
                chkDeposito.addEventListener('click', () => {
                    let recurso = JSON.parse(check.dataset.recurso)
                    recurso.depositoAusente = !recurso.depositoAusente
                    check.dataset.recurso = JSON.stringify(recurso)
                })
                chkAlcada.addEventListener('click', () => {
                    let recurso = JSON.parse(check.dataset.recurso)
                    recurso.alcada = !recurso.alcada
                    check.dataset.recurso = JSON.stringify(recurso)
                })
                chkNaoProcessar.addEventListener('click', () => {
                    let recurso = JSON.parse(check.dataset.recurso)
                    recurso.naoProcessar = !recurso.naoProcessar
                    check.dataset.recurso = JSON.stringify(recurso)
                })
                
            } else {
                let dados = JSON.parse(check.dataset.recurso)
                if (normalizar(dados?.participacaoProcesso).includes('reu')){
                    let chkRecolhidas = await criaCheckBox({
                        id: ancestral + '_recolhidas',
                        ancestral: ancestral + '_preparo',
                        textoAoLado: 'Custas e depósito/fiança OK'
                    })
                    let chkDispensadas = await criaCheckBox({
                        id: ancestral + '_dispensadas',
                        ancestral: ancestral + '_preparo',
                        textoAoLado: 'Dispensados'
                    })
                    chkRecolhidas.addEventListener('click', () => {
                        let recurso = JSON.parse(check.dataset.recurso)
                        if (document.getElementById(ancestral + '_recolhidas').dataset.marcado == 1){
                            recurso.preparo = 'recolhidas'
                        }
                        check.dataset.recurso = JSON.stringify(recurso)
                        alternaCheckBox(chkRecolhidas.id, chkRecolhidas, chkDispensadas)
                    })
                    chkDispensadas.addEventListener('click', () => {
                        let recurso = JSON.parse(check.dataset.recurso)
                        if (document.getElementById(ancestral + '_dispensadas').dataset.marcado == 1){
                            recurso.preparo = 'dispensadas'
                        }
                        check.dataset.recurso = JSON.stringify(recurso)
                        alternaCheckBox(chkDispensadas.id, chkRecolhidas, chkDispensadas)
                    })
                    clicar('#' + ancestral + '_recolhidas')
                    
                }
            }
        }
        
        
    }
    let botaoProcessar = criaBotaoLaranja({
        id: idg(tarefaNome, 'processarRecursos'),
        texto: 'Processar Recursos Selecionados',
        ancestral: 'rota_corpo',
        acao: () => processarRecursosSelecionados(caixas)
    })
    botaoProcessar.style.width = '100%'
    botaoProcessar.style.marginBottom = '4px'
    criaTooltip({
        id: idg(tarefaNome, 'processar_tip'),
        texto: 'Somente os recursos selecionados serão processados. Aos demais será denegado seguimento.',
        elemento: botaoProcessar
    })

    criaTitulo({
        id: idg(tarefaNome, bloco, 'depositos'),
        texto: 'Depósitos e custas',
        ancestral: 'rota_corpo'
    })

    criaDiv({
        id: 'custasDepositos',
        ancestral: 'rota_corpo'
    })

    criaInput({
        id: 'inputCustas',
        textoEmCima: 'Custas Processuais',
        ancestral: 'custasDepositos',
        placeholder: 'Ex: 500,00'
    })
    criaInput({
        id: 'inputDeposito',
        textoEmCima: 'Depósito Judicial',
        ancestral: 'custasDepositos',
        placeholder: 'Ex: 2.500,00'
    })
    criaInput({
        id: 'inputFianca',
        textoEmCima: 'Fiança/Seguro',
        ancestral: 'custasDepositos',
        placeholder: 'Ex: 3.500,00'
    })
    criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'IASolicitar'),
        texto: 'Buscar custas, depósito e fiança usando IA',
        ancestral: 'rota_corpo',
        acao: async () => {
            document.getElementById(idg(tarefaNome, bloco, 'IASolicitar')).textContent = 'Aguarde. Consulta ao CHAT-JT em andamento.'
            await buscarCustasDepositoIA('inputCustas', 'inputDeposito', 'inputFianca')
            document.getElementById(idg(tarefaNome, bloco, 'IASolicitar')).textContent = 'Buscar custas, depósito e fiança usando IA'
            
        }
    })
    criaBotaoLaranja({
        id: 'salvarComoComentario',
        texto: 'Salvar depósitos e custas como comentário',
        ancestral: 'custasDepositos',
        acao: ()=> {
            let custas = document.getElementById('inputCustas').value || '0,00'
            let deposito = document.getElementById('inputDeposito').value || '0,00'
            let fianca = document.getElementById('inputFianca').value || '0,00'
            let descricao = `Para posterior lançamento automático de custas e depósito na remessa.
Custas: ${custas}.
Depósito: ${deposito}.
Fiança: ${fianca}`
            enviar('detalhe', 'inserirComentario', {descricao, salvar: true})
        }
    })
    let preparoIAAutomatico = CONFIGURACAO?.preparoIAAutomatico || false
    let textoIAAutomatico = preparoIAAutomatico ? 'Buscar com IA automaticamente - ATIVADO' : 'Buscar com IA automaticamente - DESATIVADO'
    let botaoIAAutomatico = criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'IAAutomatico'),
        texto: textoIAAutomatico,
        ancestral: 'rota_corpo',
        acao: async () => {
            preparoIAAutomatico = !preparoIAAutomatico
            await armazenar({preparoIAAutomatico})
            if (preparoIAAutomatico) {
                trocarCorDoBotao(document.getElementById(idg(tarefaNome, bloco, 'IAAutomatico')), 'verde')
                document.getElementById(idg(tarefaNome, bloco, 'IAAutomatico')).textContent = 'Buscar com IA automaticamente - ATIVADO'
            } else {
                trocarCorDoBotao(document.getElementById(idg(tarefaNome, bloco, 'IAAutomatico')), 'vermelho')
                document.getElementById(idg(tarefaNome, bloco, 'IAAutomatico')).textContent = 'Buscar com IA automaticamente - DESATIVADO'
            }
        }
    })
    if (!preparoIAAutomatico) trocarCorDoBotao(botaoIAAutomatico, 'vermelho')
    else trocarCorDoBotao(botaoIAAutomatico, 'verde')

    criaTitulo({
        id: idg(tarefaNome, bloco, 'titulo_processados'),
        texto: 'Recursos processados',
        ancestral: 'rota_corpo'
    })

    let movimentos = dados?.movimentos
    let processados = movimentos.filter(d=> d.titulo.includes('Recebido(s) o(s)'))
    console.log('%c[Rota PJE]%c processados: ' + JSON.stringify(processados), LOG.info, 'color:inherit')
    let k = 0
    console.log('%c[Rota PJE]%c Object.values(partesProcesso): ' + JSON.stringify(Object.values(partesProcesso)), LOG.info, 'color:inherit', Object.values(partesProcesso))
    let recorrentes = []
    for (let processado of processados){
        let parte = Object.values(partesProcesso).map(d => d.find(d => normalizar(processado?.titulo).includes(normalizar(d?.nome).trim())))
        let chk = await criaCheckBox({
            id: idg(tarefaNome, bloco, 'processados', String(k)),
            ancestral: 'rota_corpo',
            textoAoLado: '    🟢 ' + processado?.titulo + ' - ' + new Date(processado?.data).toLocaleDateString() + '\n'
        })
        if (((new Date() - new Date(processado?.data)) / 1000 / 60 / 60 / 24) < 365) chk.click()
        recorrentes.push(parte)
        k++
    }

    let botaoDevolver = criaBotaoAzul({
        id: idg(tarefaNome, 'devolver'),
        texto: 'Devolver para a vara de origem',
        ancestral: 'rota_corpo',
        acao: async () => {
            await armazenar({observadorAcoes: null})
            await enviar('tarefa', 'devolverParaVaraDeOrigem', {idProc, numProc, parametro: '', observadorAcoes: 'devolverParaVaraDeOrigem'})//comandar(['con2_prazo_vencido_devolverRemeter'], ['devolver'])
            await observador('devolverParaVaraDeOrigem')
            await enviar('detalhe', 'atualizarPagina', '')
        }
    })
    botaoDevolver.style.width = '100%'
    botaoDevolver.style.marginBottom = '4px'

    criaTooltip({
        id: idg(tarefaNome, 'processar_tip'),
        texto: 'Devolve o processo para a vara de origem (para remeter o recurso).',
        elemento: botaoDevolver
    })
    
    let botaoRemeter = criaBotaoAzul({
        id: idg(tarefaNome, 'remeter'),
        texto: 'Remeter para a instância superior',
        ancestral: 'rota_corpo',
        acao: async () => {
            await armazenar({observadorAcoes: null})
            await enviar('detalhe', 'apreciarTodasAsPeticoes', {observadorAcoes: 'apreciarTodasAsPeticoes'})
            await observador('apreciarTodasAsPeticoes')
            console.log('%c[Rota PJE]%c 400' + JSON.stringify(400), 'background:#ffb730;color:black', 'color:inherit')
            let preparo = obterCamposCustasEDepositos()
            await armazenar({observadorAcoes: null})
            await enviar('tarefa', 'remeterSegundoGrau', {idProc, numProc, parametro: {processados, preparo, dataPreparo, observadorAcoes: 'remeterSegundoGrau'}})//comandar(['con2_prazo_vencido_devolverRemeter'], ['remeter'])
            await observador('remeterSegundoGrau')
        }
    })
    botaoRemeter.style.width = '100%'
    botaoRemeter.style.marginBottom = '4px'
    
    criaTooltip({
        id: idg(tarefaNome, 'remeter_tip'),
        texto: 'Remete para a instância superior, considerando os recursos já processados.',
        elemento: botaoRemeter
    })

    async function buscarCustasDepositoIA(idCustas, idDeposito, idFianca) {
        let tipos = ['das custas processuais recolhidas (as custas processuais são pagas através de GRU)', 'do depósito judicial comprovado', 'da fiança ou seguro bancário apresentados']
        let resultado = []
        for (let tipo of tipos){
            let prompt = `Você receberá um número de processo. Seu dever é consultar o processo, e responder, apenas com números, qual o valor ${tipo} pagas por ocasião da interposição do recurso ordinário. Você deve responder APENAS COM NÚMEROS. Em hipótese alguma acrescente caractere que não seja número. Caso não encontre, responda 0,00. Processo: ` + numProc
            let resposta = await rota_IAConsulta('', prompt) || ''
            resultado.push(resposta)
        }
        document.getElementById(idCustas).value = resultado[0] || '0,00'
        document.getElementById(idDeposito).value = resultado[1] || '0,00'
        document.getElementById(idFianca).value = resultado[2] || '0,00'
        console.log('%c[Rota PJE]%c resultado' + JSON.stringify(resultado), LOG.info, 'color:inherit')
    }

    function criaTabelaDeSolucoes(solucoes){
        let nomeTabela = 'tabelaSolucoes'
        let divTabela = criaDiv({
            id: idg(tarefaNome, bloco, nomeTabela),
            ancestral: idg(tarefaNome, bloco),
            rowColumn: 'column'
        })
        let colunas = solucoes.length == 1 ? 1 : 2
        let linhas = solucoes.length == 1 ? 1: Math.ceil(solucoes.length / 2)
        console.log('%c[Rota PJE]%c linhas: ' + JSON.stringify(linhas), LOG.erro, 'color:inherit')
        for (let i = 0; i < linhas; i++){
            let div = criaDiv({
                id: idg(tarefaNome, bloco, nomeTabela, 'linha' + i),
                ancestral: idg(tarefaNome, bloco, nomeTabela),
                rowColumn: 'row'
            })
        }
        let i = 0
        for (let solucao of solucoes){
            let linha = Math.floor(i / 2)
            let celula = criaDiv({
                id: idg(tarefaNome, bloco, nomeTabela, 'celula' + i),
                ancestral: idg(tarefaNome, bloco, nomeTabela, 'linha' + linha),
            })
            celula.style.width = '100%'
            let possiveis = [
                {
                    solucao: 'arquivado o processo',
                    label: 'Arquivado o processo'
                },
                {
                    solucao: 'nao acolhidos',
                    label: 'Não acolhidos os Embargos de Declaração'
                }
            ]
            let solucaoAjustada = possiveis.find(p => normalizar(solucao?.movimento).includes(p.solucao))?.label || null
            let plaquinha = criaPlaquinhaComTooltip({
                id: idg(tarefaNome, bloco, nomeTabela, 'plaquinha' + i),
                texto: solucaoAjustada ? solucaoAjustada : solucao?.movimento.split('-', 2)[0].trim(),
                cor: corDaSolucao(solucao?.movimento),
                tooltip: solucao?.movimento + ' - ' + solucao?.data,
                ancestral: idg(tarefaNome, bloco, nomeTabela, 'celula' + i)
            })
            let pl = document.querySelector('#' + idg(tarefaNome, bloco, nomeTabela, 'plaquinha' + i))
            pl.style.width = '100%'
            pl.style.height = '100%'
            pl.style.textAlign = 'center'
            i++

        }

        function corDaSolucao(solucao) {
            let vermelho = ['improcedentes', 'extinto', 'nao acolhidos', 'arquivado o processo']
            if (vermelho.some(c => normalizar(solucao).includes(c))) return 'vermelho'
            if (normalizar(solucao).includes('em parte'))    return 'amarelo'
            let verde = ['procedentes', 'acolhidos']
            if (verde.some(c=> normalizar(solucao).includes(c))) return 'verde'
            return ''
        }

    }

    function obterCamposCustasEDepositos(){
        let custas = document.getElementById('inputCustas')?.value || '0,00'
        let deposito = document.getElementById('inputDeposito')?.value || '0,00'
        let fianca = document.getElementById('inputFianca')?.value || '0,00'
        return({custas, deposito, fianca})
    }

    async function processarRecursosSelecionados(caixas) {
        let recursos = []
        let recorrente = []
        let movimentos = []
        for (caixa of caixas){
            let elemento = document.getElementById(caixa)
            let marcado = elemento.dataset.marcado == 1 ? true : false
            let dataset = JSON.parse(elemento.dataset.recurso)
            recursos.push({marcado, ...dataset})
        }
        //console.log('%c[Rota PJE]%c recursos' + JSON.stringify(recursos), LOG.info, 'color:inherit', recursos)
        //console.log('%c[Rota PJE]%c requisicao' + JSON.stringify(requisicao), 'background:#ffb730;color:black', 'color:inherit')
        let recursosProcessar = recursos.filter(d => d?.marcado && !d?.naoProcessar)
        let tipos = [
            {
                label: 'recurso ordinario (69)',
                nome: 'Recurso Ordinário'
            },
            {
                label: 'recurso adesivo (63)',
                nome: 'Recurso Adesivo'
            },
        ]
        console.log('%c[Rota PJE]%c recursosProcessar: ', LOG.info, 'color:inherit', recursosProcessar)
        for (let recurso of recursosProcessar){
            let requisicao = await requisicoesAssistente({requisicao: 'processo', id: dados?.processo?.id, complemento: '/partes/representadas?idRepresentante=' + recurso.idSignatario})
            let reco = requisicao.sucesso ? requisicao.dados[0].nome : ''
            let tipo = tipos.find(d => d.nome == recurso.tipo)?.label
            recorrente.push('id ' + recurso.idUnicoDocumento + ',  por ' + reco)
            movimentos.push({checkbox: {incluir: 'recebido', naoIncluir: 'nao'}, opcoes: [{nomeDoCampo: 'nome do recurso', selecionar: tipo}, {nomeDoCampo: 'nome da parte', selecionar: reco}]})
        }
        if (recursosProcessar.some(d => d.preparo == 'recolhidas')){
            preparo = 'Regular a representação, recolhidas as custas e efetivado o depósito recursal.'
        } else if (recursosProcessar.some(d => d.preparo == 'dispensadas') && !recursosProcessar.some(d => d.preparo == 'recolhidas')){
            preparo = 'Regular a representação, custas e depósito recursal dispensados.'
        } else {
            preparo = 'Regular a representação.'
        }
        let textoProcessar = `<p>Pressupostos extrínsecos:</p>
<p>O(s) recurso(s) interposto(s), ` + recorrente.join(', ') + `, é(são) tempestivo(s).</p>
<p>` + preparo + `</p>
<p>Pressupostos intrínsecos:</p>
<p>Todas as matérias debatidas preenchem o requisito de admissibilidade.</p>
<p>Apresente(m) o(s) recorrido(s) contrarrazões no prazo legal e, após, remetam-se os autos ao segundo grau.</p>
<p>Intimem-se ainda os patronos das partes para que efetuem, se for o caso, seu cadastramento junto ao sistema PJe na 2ª instância.</p>
`
        let recursosDenegar = recursos.filter(d => !d?.marcado && !d?.naoProcessar)
        let recorrenteDenegar = []
        for (let recurso of recursosDenegar){
            let motivo = []
            let tipo = tipos.find(d => d.nome == recurso.tipo)?.label
            if (recurso.intempestivo){
                motivo.push('intempestivo')
            }
            if (recurso.custasAusentes){
                motivo.push('ausente o pagamento das custas')
            }
            if (recurso.depositoAusente){
                motivo.push('ausente a comprovação do depósito recursal/seguro fiança')
            }
            if (recurso.alcada){
                motivo.push('de alçada exclusiva de Vara do Trabalho, nos termos dos §§ 3º e 4º do art. 2º da Lei 5.584/1970')
            }
            recorrenteDenegar.push('id ' + recurso.idUnicoDocumento + ',  interposto por ' + recurso.recorrente[0]?.nome + ', pois ' + motivo.join(','))
            movimentos.push({checkbox: {incluir: 'nao recebido'}, opcoes: [{nomeDoCampo: 'nome do recurso', selecionar: tipo}, {nomeDoCampo: 'nome da parte', selecionar: recurso.recorrente[0]?.nome}]})
        }
        let textoDenegar = `<p>Denego seguimento ao(s) recurso(s) ordinário(s) ` + recorrenteDenegar.join(', ') + `.</p>`
        let texto = (recursos.some(d => d?.marcado) ? textoProcessar : '') + '\n' + (recursos.some(d => !d?.marcado && !d?.naoProcessar) ? textoDenegar : '')

        enviar('tarefa', 'movimentar', {idProc, numProc, parametro: {
            destino: 'Admissibilidade de Recursos', opcoes: {
                'Elaborar decisão':{texto, movimentos, descricao: 'Decisão - Admissibilidade de Recursos', prazo: 8}
            }
        }})
    
        return
        comandar(['con2_prazo_vencido_processar_recursos'], [recursos])
        
    }


    
    return
    
    
}

/*
async function con2_prazo_vencido_acoesDespachar(recursos){
    let movimentos = []
    let recorrente = []
    let preparo = ''
    let recursosProcessar = recursos.filter(d => d?.marcado && !d?.naoProcessar)
    let tipos = [
        {
            label: 'recurso ordinario (69)',
            nome: 'Recurso Ordinário'
        },
        {
            label: 'recurso adesivo (63)',
            nome: 'Recurso Adesivo'
        },
    ]
    console.log('%c[Rota PJE]%c recursosProcessar: ', LOG.info, 'color:inherit', recursosProcessar)
    for (let recurso of recursosProcessar){
        let tipo = tipos.find(d => d.nome == recurso.tipo)?.label
        recorrente.push('id ' + recurso.idUnicoDocumento + ',  por ' + recurso.recorrente[0]?.nome)
        movimentos.push({checkbox: {incluir: 'recebido', naoIncluir: 'nao'}, opcoes: [{nomeDoCampo: 'nome do recurso', selecionar: tipo}, {nomeDoCampo: 'nome da parte', selecionar: recurso.recorrente[0]?.nome}]})
    }
    if (recursosProcessar.some(d => d.preparo == 'recolhidas')){
        preparo = 'Regular a representação, recolhidas as custas e efetivado o depósito recursal.'
    } else if (recursosProcessar.some(d => d.preparo == 'dispensadas') && !recursosProcessar.some(d => d.preparo == 'recolhidas')){
        preparo = 'Regular a representação, custas e depósito recursal dispensados.'
    } else {
        preparo = 'Regular a representação.'
    }
    let textoProcessar = `<p>Pressupostos extrínsecos:</p>
<p>O(s) recurso(s) interposto(s), ` + recorrente.join(', ') + `, é(são) tempestivo(s).</p>
<p>` + preparo + `</p>
<p>Pressupostos intrínsecos:</p>
<p>Todas as matérias debatidas preenchem o requisito de admissibilidade.</p>
<p>Apresente(m) o(s) recorrido(s) contrarrazões no prazo legal e, após, remetam-se os autos ao segundo grau.</p>
<p>Intimem-se ainda os patronos das partes para que efetuem, se for o caso, seu cadastramento junto ao sistema PJe na 2ª instância.</p>
`
    let recursosDenegar = recursos.filter(d => !d?.marcado && !d?.naoProcessar)
    let recorrenteDenegar = []
    let motivo = []
    for (let recurso of recursosDenegar){
        let tipo = tipos.find(d => d.nome == recurso.tipo)?.label
        if (recurso.intempestivo){
            motivo.push('intempestivo')
        }
        if (recurso.custasAusentes){
            motivo.push('ausente o pagamento das custas')
        }
        if (recurso.depositoAusente){
            motivo.push('ausente a comprovação do depósito recursal/seguro fiança')
        }
        if (recurso.alcada){
            motivo.push('de alçada exclusiva de Vara do Trabalho, nos termos dos §§ 3º e 4º do art. 2º da Lei 5.584/1970')
        }
        recorrenteDenegar.push('id ' + recurso.idUnicoDocumento + ',  interposto por ' + recurso.recorrente[0]?.nome + ', pois ' + motivo.join(','))
        movimentos.push({checkbox: {incluir: 'nao recebido'}, opcoes: [{nomeDoCampo: 'nome do recurso', selecionar: tipo}, {nomeDoCampo: 'nome da parte', selecionar: recurso.recorrente[0]?.nome}]})
    }
    let textoDenegar = `<p>Denego seguimento ao(s) recurso(s) ordinário(s) ` + recorrenteDenegar.join(', ') + `.</p>`
    let texto = (recursos.some(d => d?.marcado) ? textoProcessar : '') + '\n' + (recursos.some(d => !d?.marcado && !d?.naoProcessar) ? textoDenegar : '')

    
    await movimentar('Admissibilidade de Recursos', {
        'Elaborar decisão':{texto, movimentos, descricao: 'Decisão - Admissibilidade de Recursos', prazo: 8}
    })
    
    return
    


}
*/



// Auto-executa ao carregar o script
//con2_prazo_vencido_assistente_iniciar()