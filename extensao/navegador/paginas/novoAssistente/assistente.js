async function novoAssistente() {
    let janela = location.href.includes('navegador/paginas/novoAssistente/assistente.htm')
    if (!janela) {
        return
    }
    window.addEventListener('beforeunload', () => {
        armazenar({rotapje_filaEmExecucao: false})
    })
    

    //document.querySelector('#rota_corpo_assistente').style.marginTop = '8px'
    criaFila()

    // UM único ouvinte por janela: registrado aqui, e não a cada processo aberto
    let ultimoAvanco = 0
    NAVEGADOR.storage.onChanged.addListener(mudancas => {
        let escolha = mudancas['rotapje_proximoEncerrar']?.newValue
        if (typeof escolha == 'string') proximoOuEncerrar(escolha)
    })

    window.addEventListener('focus', () => {
        criaFila(false, true)
	})
    let textoContador = ''
    async function criaFila(primeiro = true, foco = false) {
        if (foco){
            await criaSecaoTarefa()
            return
        }
        let dadosFila = await obterArmazenamento(['rotapje_fila', 'rotapje_filaPosicao']) || {}
        let fila = dadosFila?.rotapje_fila
        let posicao = dadosFila?.rotapje_filaPosicao
        let corpo = document.getElementById('rota_corpo_assistente')
        corpo.replaceChildren('')
        corpo.style.overflowY = 'hidden'
        corpo.style.display = 'flex'
        corpo.style.flexDirection = 'column'
        
        
        let checks = []
        let divTarefa = criaDiv({
            id: 'corpoTarefa',
            ancestral: 'rota_corpo_assistente',
            rowColumn: 'row'
        })
        divTarefa.style.background = '#002d5b'
        await criaSecaoTarefa()
        
        async function criaSecaoTarefa(){
            let secao = document.getElementById('corpoTarefa')
            secao.replaceChildren('')
            let tarefasArmazenadas = await obterArmazenamento(['tarefas', 'tarefaAtiva', 'tarefasDoSistema'])
            let {tarefas, tarefaAtiva, tarefasDoSistema} = tarefasArmazenadas
            //console.log('%c[Rota PJE]%c tarefasSistema' + JSON.stringify(tarefasDoSistema), LOG.aviso, 'color:inherit', tarefasDoSistema)
            //console.log('%c[Rota PJE]%c tarefas' + JSON.stringify(tarefas), LOG.aviso, 'color:inherit')
            //console.log('%c[Rota PJE]%c tarefaAtiva' + JSON.stringify(tarefaAtiva), LOG.aviso, 'color:inherit')
            let tarefasOpcoes = [...tarefasDoSistema.map(d=> '🤖 ' + d.label), ...tarefas.map(d=> '🧑‍🦱 ' + d.nome)]
            let titulo = criaSubTitulo({
                id: 'tarefaTitulo',
                ancestral: 'corpoTarefa',
                texto: 'TAREFA ATIVA:'
            })
            titulo.style.alignSelf = 'center'
            let menu = criaMenuSuspenso({
                id: 'tarefaMenu',
                ancestral: 'corpoTarefa',
                opcoes: tarefasOpcoes,
                valorInicial: resolverTarefa(tarefaAtiva),
                
            })
            menu.style.width = '160px'
            menu.addEventListener('change', () => trocaTarefa(document.getElementById(menu.id).value))
            //console.log('%c[Rota PJE]%c resolverTarefa(tarefaAtiva)' + JSON.stringify(resolverTarefa(tarefaAtiva)), LOG.aviso, 'color:inherit')
            titulo.style.color = '#feb81c'

            let contador = criaSubTitulo({
                id: 'contadorFila',
                ancestral: 'corpoTarefa',
                texto: textoContador
            })
            contador.style.color = '#feb81c'

            function resolverTarefa(tarefaAtiva){
                //console.log('%c[Rota PJE]%c 58' + JSON.stringify(58), LOG.aviso, 'color:inherit')
                let tarefaSistema = tarefasDoSistema.find(d=> d.id == tarefaAtiva)
                if (tarefaSistema) return ('🤖 ' + tarefaSistema.label)
                let tarefaUsuario = tarefas.find(d=> d.nome == tarefaAtiva)
                return ('🧑‍🦱 ' + tarefaUsuario.nome)
            }
            function trocaTarefa(tarefa) {
                let ehSistema = tarefasDoSistema.some(d=> normalizar(tarefa).includes(normalizar(d.label)))
                let tarefaAtiva = tarefasDoSistema.find(d=> normalizar(tarefa).includes(normalizar(d.label)))?.id || tarefas.find(d=> normalizar(tarefa).includes(normalizar(d.nome))).nome
                armazenar({ tarefaAtiva, tarefaAtivaIsSistema: ehSistema })
            }
        }
        let divFila = criaDiv({
            id: 'divFila',
            ancestral: 'rota_corpo_assistente'
        })
        divFila.style.height = '100%'
        divFila.style.overflowY = 'auto'
        if (!fila.length) {
            await editarFila(false)
            return
        }
        let botFilas = []
        for (let item of fila){
            let {numProc} = item
            console.log('%c[Rota PJE]%c numProc: ' + JSON.stringify(numProc), LOG.info, 'color:inherit')
            let ancestral = 'fila_' + numProc.replace(/\.?\-?/g, '')
            let itemId = 'fila_' + numProc.replace(/\.?\-?/g, '')
            if (document.getElementById(itemId)) continue
            let div = criaDiv({
                id: itemId,
                ancestral: 'divFila',
                rowColumn: 'row'
            })
            div.style.marginLeft = '15px'
            let chk = await criaCheckBox({
                id: ancestral + '_check',
                ancestral
            })
            chk.dataset.processo = numProc
            chk.style.marginBottom = '0px'
            checks.push(ancestral + '_check')
            let texto = criaTexto({
                id: ancestral + '_texto',
                ancestral,
                texto: numProc
            })
            chk.addEventListener('click', () => corDoTexto(chk, ancestral + '_texto'))
            texto.style.alignSelf = 'center'
            
            let botRemover = criaBotaoAzul({
                id: ancestral + '_remover',
                ancestral,
                texto: '❌',
                acao: () => removerDaFila(numProc)
            })
            botRemover.style.padding = '2px 4px'
            trocarCorDoBotao(botRemover, '#dddddd', '#999999')
            criaTooltip({
                id: ancestral + '_remover_tip',
                texto: 'Remover da fila',
                elemento: botRemover
            })
            let botFila = criaTexto({
                id: ancestral + '_fila',
                ancestral,
                texto: '📍',
                // acao: () => alert('Armazenar o novo da fila e recriar')
            })
            botFilas.push(ancestral + '_fila')
            botFila.style.padding = '2px 4px'
            botFila.style.borderRadius = '6px'
            botFila.style.cursor = 'pointer'
            botFila.dataset.marcado = 0
            botFila.dataset.processo = numProc
            botFila.classList.add('botaoFila')
            trocarCorDoBotao(botFila, '#dddddd', '#999999')
            
            let anotacao = criaTexto({
                id: ancestral + '_anotacao',
                ancestral,
                texto: '',
            })
            anotacao.style.padding = '2px 4px'
            anotacao.style.cursor = 'default'
            anotacao.style.borderRadius = '6px'
            anotacao.dataset.processoAnotacao = numProc
            
            
            criaTooltip({
                id: ancestral + '_fila_tip',
                texto: 'Executar este',
                elemento: botFila
            })
        }
        for (let botao of botFilas){
            let bot = document.getElementById(botao)
            bot.addEventListener('click', () => {
                if (bot.dataset.marcado == 1){
                    bot.dataset.marcado = 0
                    trocarCorDoBotao(bot, '#dddddd', '#999999')
                    //['#81d55a', '#51a851'] : ['#dddddd', '#999999']
                } else {
                    bot.dataset.marcado = 1
                    trocarCorDoBotao(bot, '#81d55a', '#51a851')
                    armazenar({rotapje_filaPosicao: bot.dataset.processo})
                    abrirProcessoFila(bot.dataset.processo)
                }
                alternaCheckBox(botao, ...botFilas)
            })
        }
        if (primeiro){
            document.getElementById(botFilas[0]).click()
        } else {
            let armazenamento = await obterArmazenamento(['rotapje_filaPosicao', 'rotapje_fila'])
            let fila = armazenamento?.rotapje_fila || []
            let posicao = armazenamento?.rotapje_filaPosicao || null
            let filaPos = fila.findIndex(d => d.numProc == posicao)
            if (!posicao || !fila.length || filaPos == -1) document.getElementById(botFilas[0]).click()
            document.getElementById(botFilas[filaPos]).click()
        }
        
        
        function corDoTexto (chk, texto){
            let marcado = document.getElementById(chk.id)?.dataset.marcado || 0
            if (marcado==1){
                document.getElementById(texto).style.background = '#dddddd'
            } else {
                document.getElementById(texto).style.background = '#ffffff'
            }
        }
        let remover = document.getElementById('rota_corpo_acoesFila')?.remove()
        let divAcoes = criaDiv({
            id: 'rota_corpo_acoesFila',
            ancestral: 'rota_corpo_assistente',
            rowColumn: 'row'
        })
        divAcoes.style.flexWrap = 'wrap'
        let botoesFila = ['Remover selecionados', 'Remover todos', 'Copiar todos', 'Copiar anotados', 'Copiar selecionados', 'Editar fila']
        for (let botao of botoesFila){
            let removeEspacos = botao.replace(/\s/g, '_')
            let bot = criaBotaoAzul({
                ancestral: 'rota_corpo_acoesFila',
                id: normalizar(removeEspacos),
                texto: botao,
                acao: () => acoesFila(normalizar(removeEspacos), checks)
            })
            bot.style.flex = 'auto'
            let cores = {
                remover: ['#c1121f', '#780000'],
                copiar: ['#38b000', '#008000']
            }
            for (let [chave, valor] of Object.entries(cores)){
                if (normalizar(botao).includes(chave)){
                    trocarCorDoBotao(bot, ...valor)
                }
            }
            
        }
    }
    async function abrirProcessoFila(numProc) {
        // mandar sinal para fechar todas as janelas
        let botoesFila = [...document.querySelectorAll('.botaoFila')]
        let indice = botoesFila.findIndex(d=> d.dataset.processo == numProc)
        document.getElementById('contadorFila').textContent = (indice + 1) + ' / ' + botoesFila.length
        textoContador = (indice + 1) + ' / ' + botoesFila.length
        await armazenar({rotapje_fecharJanelas: true})
        await armazenar({rotapje_proximoEncerrar: false})
        await suspender()

        // obtém informações do armazenamento

        let armazenamento = await obterArmazenamento(['rotapje_dados_orgaos_julgadores', 'tarefaAtiva', 'tarefas', 'rotapje_ultimaOrigem'])
        let orgaosJulgadores = armazenamento?.rotapje_dados_orgaos_julgadores || null
        let tarefaAtiva = armazenamento?.tarefaAtiva || null
        let tarefas = armazenamento?.tarefas || null
        let rotapje_ultimaOrigem = armazenamento?.rotapje_ultimaOrigem || 'https://pje.trt15.jus.br'
        
        // obtém dados do processo, e confirma a OJ para posterior troca, se necessário
        
        let dadosBasicos = await requisicoesAssistente({requisicao: 'dadosBasicos', numProc})
        if (!dadosBasicos.sucesso){
            console.log('%c[Rota PJE]%c dadosBasicos' + JSON.stringify(dadosBasicos), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        if (!orgaosJulgadores){
            console.log('%c[Rota PJE]%c orgaosJulgadores' + JSON.stringify(orgaosJulgadores), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        let processo = await requisicoesAssistente({requisicao: 'processo', id: dadosBasicos?.dados[0].id})
        if (!processo.sucesso){
            console.log('%c[Rota PJE]%c processo' + JSON.stringify(processo), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        let orgaoJulgador = processo?.dados?.orgaoJulgador
        console.log('%c[Rota PJE]%c processo' + JSON.stringify(processo), LOG.info, 'color:inherit', orgaoJulgador)
        console.log('%c[Rota PJE]%c orgaosJulgadores' + JSON.stringify(orgaosJulgadores), LOG.info, 'color:inherit', orgaosJulgadores)
        
        // se precisar trocar o perfil, lança uma promise para ser resolvida posteriormente aguardando a troca de perfil na janela de detalhes
        
        let perfilTrocar = null
        if (!String(orgaoJulgador?.id).includes(String(orgaosJulgadores?.id))){
            console.log('%c[Rota PJE]%c String(orgaoJulgador?.id)' + JSON.stringify(String(orgaoJulgador?.id)), 'background:#ffb730;color:black', 'color:inherit')
            console.log('%c[Rota PJE]%c String(orgaosJulgadores?.id)' + JSON.stringify(String(orgaosJulgadores?.id)), 'background:#ffb730;color:black', 'color:inherit')
            perfilTrocar = orgaoJulgador?.id
        }
        let aguardar = null
        if (perfilTrocar){
            await armazenar({rota_trocaPerfil: false})
            aguardar = new Promise(resolver => {
                NAVEGADOR.storage.onChanged.addListener(function ouvirDados(mudancas) {
                    if (mudancas['rota_trocaPerfil']?.newValue === true) {
                        NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
                        resolver()
                    }
                })
            })
        }

        // armazena a execução, e o fechamento de janelas

        let execucao = Date.now()
        await armazenar({rotapje_execucaoAtual: execucao, rotapje_fecharJanelas: false})

        // abre a url de detalhes primeiro e aguarda a resposta da troca de perfil, se o caso
        let sistemaArmazenado = await obterArmazenamento('tarefaAtivaIsSistema')
		let sistema = sistemaArmazenado?.tarefaAtivaIsSistema || false
        let dimensao = sistema ? 'esquerdaAssistida' : 'telaCheia'
		let complementoPerfil = perfilTrocar ? '&rotapje_perfilTrocar=' + perfilTrocar : ''
        let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(dimensao)
        let janelaPje = '&rotapje_janela=detalhe'
        let complementoUrl = '?rotapje_execucaoAtual=' + execucao + '&rotapje_novoAssistente=true&rotapje_widget=true' + '&rotapje_tarefaAtiva=' + encodeURIComponent(tarefaAtiva)
        let url = rotapje_ultimaOrigem + '/pjekz/processo/' + dadosBasicos?.dados[0].id + '/detalhe' + complementoUrl + janelaPje + complementoPerfil
        abrirURL({url, largura, altura, horizontal, vertical})
        if (aguardar) await aguardar
        
        // busca a tarefa ativa e os slots
        
        let tarefa = tarefas.find(d=> d.nome == tarefaAtiva) || {}
        if (tarefa?.slots?.length){
            console.log('%c[Rota PJE]%c 331, tá dentro do slot' + JSON.stringify(331), 'background:#ffb730;color:black', 'color:inherit')
            console.log('%c[Rota PJE]%c sistema' + JSON.stringify(sistema), 'background:#ffb730;color:black', 'color:inherit')
            for (let slot of tarefa?.slots){
                let {posicao, tipo, tipoDoc, selecao} = slot
                await suspender(200)
                let urlSlot = await definirURLDoSlot(tipo, {ultimaOrigem: rotapje_ultimaOrigem, idProc: dadosBasicos?.dados[0].id, numProc, tipoDoc, selecao}) || null
                if (!urlSlot) continue
                console.log('%c[Rota PJE]%c urlSlot' + JSON.stringify(urlSlot), 'background:#ffb730;color:black', 'color:inherit', urlSlot)
                let janelaPje = '&rotapje_janela=' + tipo
                if (Array.isArray(urlSlot)){
                    for (let u of urlSlot){
                        let url = u + complementoUrl + janelaPje
                        let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(posicao || 'esquerda')
                        abrirURL({url, largura, altura, horizontal, vertical})        
                        await suspender(200)
                    }
                } else {
                    let complemento = urlSlot.includes('?') ? complementoUrl.replace('?', '&') : complementoUrl
                    let url = urlSlot + complemento + janelaPje
                    let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(posicao || 'esquerda')
                    abrirURL({url, largura, altura, horizontal, vertical})
                }
            }
        }
        console.log('%c[Rota PJE]%c sistema' + JSON.stringify(sistema), 'background:#ffb730;color:black', 'color:inherit')
        if(sistema){
            await armazenar({dadosProntos: null})
            let url = location.origin + '/documento/paginas/pje/rota/assistente-tarefas/pagina.htm' + '?rotapje_execucaoAtual=' + execucao + '&rotapje_tarefaAtiva=' + encodeURIComponent(tarefaAtiva)
            let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela('assistente')
            console.log(JSON.stringify(url),{url, largura, altura, horizontal, vertical})
            abrirURL({url, largura, altura, horizontal, vertical})
        }
        

        
        

        
    }
    async function irParaAOJDoProcesso(orgaoJulgador) {
        let perfis = await requisicoesAssistente({requisicao: 'perfis'})
        if (!perfis.sucesso) return null
        let dados = perfis?.dados
        let perfil = dados.find(d=> d.idOrgaoJulgador == orgaoJulgador.id) || null
        if (!perfil) return null
        let body = {id_perfil: perfil.idPerfil}
        let troca = await requisicoesAssistente({requisicao: 'perfisTrocar', body})
        alert('irParaAOJDoProcesso')
    }
    async function acoesFila(parametro, checks) {
        if (parametro == 'remover_selecionados'){
            let checksSelecionados = checks.filter(d => 
                document.getElementById(d).dataset.marcado == 1
            ).map(d=> document.getElementById(d).dataset.processo)
            await removerDaFila(...checksSelecionados)
        }
        if (parametro == 'remover_todos'){
            let checksSelecionados = checks.map(d=> document.getElementById(d).dataset.processo)
            await removerDaFila(...checksSelecionados)
            await editarFila(true)
        }
        if (parametro == 'editar_fila'){
            editarFila(true)
        }
        if (parametro.includes('copiar')){
            let elementos = [...document.querySelectorAll('div [data-processo-anotacao]')].filter(d=> !!d)
            let copiados = []
            if (parametro.includes('todos')) {
                navigator.clipboard.writeText(elementos.map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n'))
                let texto = elementos.length ? '✅ Copiados' : '❌ Não há itens para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar todos'
            }
            if (parametro.includes('anotados')) {
                console.log('%c[Rota PJE]%c elementos[0]?.dataset?.anotacao' + JSON.stringify(elementos[0]?.dataset?.anotacao), 'background:#ffb730;color:black', 'color:inherit')
                let anotados = elementos.filter(d=> !!d?.dataset?.anotacao).map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n')
                if (anotados){
                    navigator.clipboard.writeText(anotados)
                }
                let texto = !!anotados ? '✅ Copiados' : '❌ Não há itens anotados para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar anotados'
            }
            if (parametro.includes('selecionados')) {
                let checksSelecionados = checks.filter(d => 
                    document.getElementById(d).dataset.marcado == 1
                    ).map(d=> document.getElementById(d).dataset.processo)
                let selecionados = elementos.filter(d=> checksSelecionados.some(c=> d?.dataset?.processoAnotacao.includes(c))).map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n')
                if (selecionados){
                    navigator.clipboard.writeText(selecionados)
                }
                let texto = !!selecionados ? '✅ Copiados' : '❌ Não há itens selecionados para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar selecionados'
            }
        }
    }
    criaDiv({
        id: 'rota-rodape_proximoEncerrar',
        ancestral: 'rota-rodape_assistente',
        rowColumn: 'row'
    })
    let rodape = document.getElementById('rota-rodape_assistente')
    rodape.style.flexDirection = 'column'
    rodape.style.gap = '4px'
    let botoes = ['■ Encerrar', '▶ Próximo']
    for (let botao of botoes){
        let sohTexto = botao.split(' ')[1]
        let bot = criaBotaoLaranja({
            ancestral: 'rota-rodape_proximoEncerrar',
            id: normalizar(sohTexto),
            texto: botao,
            acao: async () => await proximoOuEncerrar(normalizar(sohTexto))
        })
    }

    async function removerDaFila(...processos) {
        let filaArmazenada = await obterArmazenamento('rotapje_fila') || {}
        let fila = filaArmazenada?.rotapje_fila
        console.log('%c[Rota PJE]%c [...processos]' + JSON.stringify([...processos]), LOG.aviso, 'color:inherit')
        fila = fila.filter(d=> ![...processos].some(c=> d.numProc.includes(c)))
        await armazenar({rotapje_fila: fila})
        criaFila(false)
        
    }

    async function proximoOuEncerrar(escolha){
        // ignora clique duplo / sinal repetido
        if (Date.now() - ultimoAvanco < 1500) return
        ultimoAvanco = Date.now()

        console.log('%c[Rota PJE]%c escolha' + JSON.stringify(escolha), LOG.info, 'color:inherit')
        
        let armazenamento = await obterArmazenamento(['rotapje_filaPosicao', 'rotapje_fila'])
        let fila = armazenamento?.rotapje_fila || []
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', fila)
        let posicao = armazenamento?.rotapje_filaPosicao || null
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', posicao)
        if (!posicao || !fila.length) return
        let filaPos = fila.findIndex(d => d.numProc == posicao)
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', filaPos)
        if (fila[filaPos].anotacao){
            let divFila = document.getElementById('divFila')
            let anotacao = [...divFila.querySelectorAll('div')].find(d => d?.dataset?.processoAnotacao == posicao)
            anotacao.textContent = '📒'
            anotacao.dataset.anotacao = fila[filaPos].anotacao
            criaTooltip({
                id: 'anotacao_' + posicao.replace(/\.\-/g,'') + '_tip',
                texto: fila[filaPos].anotacao,
                elemento: anotacao
            })
        }
        console.log('%c[Rota PJE]%c filaPos' + JSON.stringify(filaPos), LOG.info, 'color:inherit')
        console.log('%c[Rota PJE]%c fila.length' + JSON.stringify(fila.length), LOG.info, 'color:inherit')
        if (filaPos + 1 == fila.length){
            await armazenar({rotapje_fecharJanelas: true})
            return
        }
        if (escolha == 'proximo'){
            let proximo = fila[filaPos + 1].numProc
            armazenar({rotapje_filaPosicao: proximo})
            let botao = [...document.querySelectorAll('.botaoFila')].find(d=> d.dataset.processo == proximo)
            botao.click()
            //abrirProcessoFila(proximo)
        } else {
            await armazenar({rotapje_fecharJanelas: true})
            return
        }
    }

    async function editarFila(limpaDivFila){
        let divFila = document.getElementById('divFila')
        if (limpaDivFila) divFila.replaceChildren('')
        //divFila.style.flex = '1 1 0'
        //divFila.style.height = ''
        //divFila.style.minHeight = '0'
        //divFila.style.overflowY = 'hidden'
        let armazenamento = await obterArmazenamento('rotapje_fila')
        let fila = armazenamento?.rotapje_fila || []
        let ancestral = 'divEditarFila'
        let div = criaDiv({
            id: ancestral,
            ancestral: 'divFila'
        })
        //div.style.display = 'flex'
        let texto = criaTexto({
            id: 'editarFila_texto',
            ancestral,
            texto: 'Inclua/exclua processos (um por linha) e depois clique em salvar.'
        })
        let input = criaInputAnotacao({
            id: 'editarFila_input',
            ancestral
        })
        let conteudoFila = fila.map(d=> Object.values(d).map(c=> c).join('\t')).join('\n')
        input.textarea.value = conteudoFila
        divFila.style.flex = '1 1 0';
        divFila.style.minHeight = '0';
        divFila.style.height = '';             // remove o 100%
        divFila.style.overflowY = 'hidden';    // quem rola é o textarea, não o bloco
        divFila.style.display = 'flex';
        divFila.style.flexDirection = 'column';
        div.style.flex = '1 1 0';
        div.style.minHeight = '0';
        div.style.display = 'flex';
        div.style.flexDirection = 'column';
        input.style.flex = '1 1 0';
        input.style.minHeight = '0';
        input.style.height = '';      // remove o 100%
        input.style.display = 'flex';
        input.style.flexDirection = 'column';
        input.textarea.style.flex = '1 1 0';
        input.textarea.style.minHeight = '34px';     // ok manter
        input.textarea.style.overflowY = 'auto';
        criaBotaoAzul({
            id: 'editarFila_salvar',
            texto: 'Salvar',
            ancestral,
            acao: async () => {
                let filaNova = document.getElementById('editarFila_input').value?.split(/\r?\n/)
                let linhasFila = filaNova.map(d => {
                    let processo = d.match(/\d{7}-\d{2}\.\d{4}\.\d\.\d\d\.\d{4}/)?.[0] || (/\d{20}/)?.[0] || ''
                    let resto = d.replace(processo, '').trim() || ''
                    if (processo) return {numProc: processo, anotacao: resto}
                }).filter(d=>!!d)
                await armazenar({rotapje_fila: linhasFila})
                criaFila(false)
            }
        })
        //rota_corpo_assistente
    }
}

novoAssistente()

/*
async function novoAssistente() {
    let janela = location.href.includes('navegador/paginas/novoAssistente/assistente.htm')
    if (!janela) {
        return
    }
    window.addEventListener('beforeunload', () => {
        armazenar({rotapje_filaEmExecucao: false})
    })
    

    //document.querySelector('#rota_corpo_assistente').style.marginTop = '8px'
    criaFila()

    window.addEventListener('focus', () => {
        criaFila(false, true)
	})
    let textoContador = ''
    async function criaFila(primeiro = true, foco = false) {
        if (foco){
            await criaSecaoTarefa()
            return
        }
        let dadosFila = await obterArmazenamento(['rotapje_fila', 'rotapje_filaPosicao']) || {}
        let fila = dadosFila?.rotapje_fila
        let posicao = dadosFila?.rotapje_filaPosicao
        let corpo = document.getElementById('rota_corpo_assistente')
        corpo.replaceChildren('')
        corpo.style.overflowY = 'hidden'
        corpo.style.display = 'flex'
        corpo.style.flexDirection = 'column'
        
        
        let checks = []
        let divTarefa = criaDiv({
            id: 'corpoTarefa',
            ancestral: 'rota_corpo_assistente',
            rowColumn: 'row'
        })
        divTarefa.style.background = '#002d5b'
        await criaSecaoTarefa()
        
        async function criaSecaoTarefa(){
            let secao = document.getElementById('corpoTarefa')
            secao.replaceChildren('')
            let tarefasArmazenadas = await obterArmazenamento(['tarefas', 'tarefaAtiva', 'tarefasDoSistema'])
            let {tarefas, tarefaAtiva, tarefasDoSistema} = tarefasArmazenadas
            //console.log('%c[Rota PJE]%c tarefasSistema' + JSON.stringify(tarefasDoSistema), LOG.aviso, 'color:inherit', tarefasDoSistema)
            //console.log('%c[Rota PJE]%c tarefas' + JSON.stringify(tarefas), LOG.aviso, 'color:inherit')
            //console.log('%c[Rota PJE]%c tarefaAtiva' + JSON.stringify(tarefaAtiva), LOG.aviso, 'color:inherit')
            let tarefasOpcoes = [...tarefasDoSistema.map(d=> '🤖 ' + d.label), ...tarefas.map(d=> '🧑‍🦱 ' + d.nome)]
            let titulo = criaSubTitulo({
                id: 'tarefaTitulo',
                ancestral: 'corpoTarefa',
                texto: 'TAREFA ATIVA:'
            })
            titulo.style.alignSelf = 'center'
            let menu = criaMenuSuspenso({
                id: 'tarefaMenu',
                ancestral: 'corpoTarefa',
                opcoes: tarefasOpcoes,
                valorInicial: resolverTarefa(tarefaAtiva),
                
            })
            menu.style.width = '160px'
            menu.addEventListener('change', () => trocaTarefa(document.getElementById(menu.id).value))
            //console.log('%c[Rota PJE]%c resolverTarefa(tarefaAtiva)' + JSON.stringify(resolverTarefa(tarefaAtiva)), LOG.aviso, 'color:inherit')
            titulo.style.color = '#feb81c'

            let contador = criaSubTitulo({
                id: 'contadorFila',
                ancestral: 'corpoTarefa',
                texto: textoContador
            })
            contador.style.color = '#feb81c'

            function resolverTarefa(tarefaAtiva){
                //console.log('%c[Rota PJE]%c 58' + JSON.stringify(58), LOG.aviso, 'color:inherit')
                let tarefaSistema = tarefasDoSistema.find(d=> d.id == tarefaAtiva)
                if (tarefaSistema) return ('🤖 ' + tarefaSistema.label)
                let tarefaUsuario = tarefas.find(d=> d.nome == tarefaAtiva)
                return ('🧑‍🦱 ' + tarefaUsuario.nome)
            }
            function trocaTarefa(tarefa) {
                let ehSistema = tarefasDoSistema.some(d=> normalizar(tarefa).includes(normalizar(d.label)))
                let tarefaAtiva = tarefasDoSistema.find(d=> normalizar(tarefa).includes(normalizar(d.label)))?.id || tarefas.find(d=> normalizar(tarefa).includes(normalizar(d.nome))).nome
                armazenar({ tarefaAtiva, tarefaAtivaIsSistema: ehSistema })
            }
        }
        let divFila = criaDiv({
            id: 'divFila',
            ancestral: 'rota_corpo_assistente'
        })
        divFila.style.height = '100%'
        divFila.style.overflowY = 'auto'
        if (!fila.length) {
            await editarFila(false)
            return
        }
        let botFilas = []
        for (let item of fila){
            let {numProc} = item
            console.log('%c[Rota PJE]%c numProc: ' + JSON.stringify(numProc), LOG.info, 'color:inherit')
            let ancestral = 'fila_' + numProc.replace(/\.?\-?/g, '')
            let itemId = 'fila_' + numProc.replace(/\.?\-?/g, '')
            if (document.getElementById(itemId)) continue
            let div = criaDiv({
                id: itemId,
                ancestral: 'divFila',
                rowColumn: 'row'
            })
            div.style.marginLeft = '15px'
            let chk = await criaCheckBox({
                id: ancestral + '_check',
                ancestral
            })
            chk.dataset.processo = numProc
            chk.style.marginBottom = '0px'
            checks.push(ancestral + '_check')
            let texto = criaTexto({
                id: ancestral + '_texto',
                ancestral,
                texto: numProc
            })
            chk.addEventListener('click', () => corDoTexto(chk, ancestral + '_texto'))
            texto.style.alignSelf = 'center'
            
            let botRemover = criaBotaoAzul({
                id: ancestral + '_remover',
                ancestral,
                texto: '❌',
                acao: () => removerDaFila(numProc)
            })
            botRemover.style.padding = '2px 4px'
            trocarCorDoBotao(botRemover, '#dddddd', '#999999')
            criaTooltip({
                id: ancestral + '_remover_tip',
                texto: 'Remover da fila',
                elemento: botRemover
            })
            let botFila = criaTexto({
                id: ancestral + '_fila',
                ancestral,
                texto: '📍',
                // acao: () => alert('Armazenar o novo da fila e recriar')
            })
            botFilas.push(ancestral + '_fila')
            botFila.style.padding = '2px 4px'
            botFila.style.borderRadius = '6px'
            botFila.style.cursor = 'pointer'
            botFila.dataset.marcado = 0
            botFila.dataset.processo = numProc
            botFila.classList.add('botaoFila')
            trocarCorDoBotao(botFila, '#dddddd', '#999999')
            
            let anotacao = criaTexto({
                id: ancestral + '_anotacao',
                ancestral,
                texto: '',
            })
            anotacao.style.padding = '2px 4px'
            anotacao.style.cursor = 'default'
            anotacao.style.borderRadius = '6px'
            anotacao.dataset.processoAnotacao = numProc
            
            
            criaTooltip({
                id: ancestral + '_fila_tip',
                texto: 'Executar este',
                elemento: botFila
            })
        }
        for (let botao of botFilas){
            let bot = document.getElementById(botao)
            bot.addEventListener('click', () => {
                if (bot.dataset.marcado == 1){
                    bot.dataset.marcado = 0
                    trocarCorDoBotao(bot, '#dddddd', '#999999')
                    //['#81d55a', '#51a851'] : ['#dddddd', '#999999']
                } else {
                    bot.dataset.marcado = 1
                    trocarCorDoBotao(bot, '#81d55a', '#51a851')
                    armazenar({rotapje_filaPosicao: bot.dataset.processo})
                    abrirProcessoFila(bot.dataset.processo)
                }
                alternaCheckBox(botao, ...botFilas)
            })
        }
        if (primeiro){
            document.getElementById(botFilas[0]).click()
        } else {
            let armazenamento = await obterArmazenamento(['rotapje_filaPosicao', 'rotapje_fila'])
            let fila = armazenamento?.rotapje_fila || []
            let posicao = armazenamento?.rotapje_filaPosicao || null
            let filaPos = fila.findIndex(d => d.numProc == posicao)
            if (!posicao || !fila.length || filaPos == -1) document.getElementById(botFilas[0]).click()
            document.getElementById(botFilas[filaPos]).click()
        }
        
        
        function corDoTexto (chk, texto){
            let marcado = document.getElementById(chk.id)?.dataset.marcado || 0
            if (marcado==1){
                document.getElementById(texto).style.background = '#dddddd'
            } else {
                document.getElementById(texto).style.background = '#ffffff'
            }
        }
        let remover = document.getElementById('rota_corpo_acoesFila')?.remove()
        let divAcoes = criaDiv({
            id: 'rota_corpo_acoesFila',
            ancestral: 'rota_corpo_assistente',
            rowColumn: 'row'
        })
        divAcoes.style.flexWrap = 'wrap'
        let botoesFila = ['Remover selecionados', 'Remover todos', 'Copiar todos', 'Copiar anotados', 'Copiar selecionados', 'Editar fila']
        for (let botao of botoesFila){
            let removeEspacos = botao.replace(/\s/g, '_')
            let bot = criaBotaoAzul({
                ancestral: 'rota_corpo_acoesFila',
                id: normalizar(removeEspacos),
                texto: botao,
                acao: () => acoesFila(normalizar(removeEspacos), checks)
            })
            bot.style.flex = 'auto'
            let cores = {
                remover: ['#c1121f', '#780000'],
                copiar: ['#38b000', '#008000']
            }
            for (let [chave, valor] of Object.entries(cores)){
                if (normalizar(botao).includes(chave)){
                    trocarCorDoBotao(bot, ...valor)
                }
            }
            
        }
    }
    async function abrirProcessoFila(numProc) {
        // mandar sinal para fechar todas as janelas
        let botoesFila = [...document.querySelectorAll('.botaoFila')]
        let indice = botoesFila.findIndex(d=> d.dataset.processo == numProc)
        document.getElementById('contadorFila').textContent = (indice + 1) + ' / ' + botoesFila.length
        textoContador = (indice + 1) + ' / ' + botoesFila.length
        await armazenar({rotapje_fecharJanelas: true})
        await armazenar({rotapje_proximoEncerrar: false})
        await suspender()
        NAVEGADOR.storage.onChanged.addListener(async function ouvirDados(mudancas) {
            let mudanca = mudancas['rotapje_proximoEncerrar']?.newValue
            //console.log('%c[Rota PJE]%c mudanca' + JSON.stringify(mudanca), LOG.info, 'color:inherit')
            if (typeof mudanca == 'string') {
                NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
                let armazenamento = await obterArmazenamento('rotapje_proximoEncerrar')
                //console.log('%c[Rota PJE]%c 224' + JSON.stringify(224), LOG.info, 'color:inherit', armazenamento)
                let parametro = armazenamento?.rotapje_proximoEncerrar || null
                proximoOuEncerrar(parametro)
            }
        })
        
        // obtém informações do armazenamento

        let armazenamento = await obterArmazenamento(['rotapje_dados_orgaos_julgadores', 'tarefaAtiva', 'tarefas', 'rotapje_ultimaOrigem'])
        let orgaosJulgadores = armazenamento?.rotapje_dados_orgaos_julgadores || null
        let tarefaAtiva = armazenamento?.tarefaAtiva || null
        let tarefas = armazenamento?.tarefas || null
        let rotapje_ultimaOrigem = armazenamento?.rotapje_ultimaOrigem || 'https://pje.trt15.jus.br'
        
        // obtém dados do processo, e confirma a OJ para posterior troca, se necessário
        
        let dadosBasicos = await requisicoesAssistente({requisicao: 'dadosBasicos', numProc})
        if (!dadosBasicos.sucesso){
            console.log('%c[Rota PJE]%c dadosBasicos' + JSON.stringify(dadosBasicos), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        if (!orgaosJulgadores){
            console.log('%c[Rota PJE]%c orgaosJulgadores' + JSON.stringify(orgaosJulgadores), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        let processo = await requisicoesAssistente({requisicao: 'processo', id: dadosBasicos?.dados[0].id})
        if (!processo.sucesso){
            console.log('%c[Rota PJE]%c processo' + JSON.stringify(processo), 'background:#ffb730;color:black', 'color:inherit')
            confirm('Ocorreu um erro. Verifique se está conectado ao PJE, atualize a página e tente novamente.', 4)
            return
        }
        let orgaoJulgador = processo?.dados?.orgaoJulgador
        console.log('%c[Rota PJE]%c processo' + JSON.stringify(processo), LOG.info, 'color:inherit', orgaoJulgador)
        console.log('%c[Rota PJE]%c orgaosJulgadores' + JSON.stringify(orgaosJulgadores), LOG.info, 'color:inherit', orgaosJulgadores)
        
        // se precisar trocar o perfil, lança uma promise para ser resolvida posteriormente aguardando a troca de perfil na janela de detalhes
        
        let perfilTrocar = null
        if (!String(orgaoJulgador?.id).includes(String(orgaosJulgadores?.id))){
            console.log('%c[Rota PJE]%c String(orgaoJulgador?.id)' + JSON.stringify(String(orgaoJulgador?.id)), 'background:#ffb730;color:black', 'color:inherit')
            console.log('%c[Rota PJE]%c String(orgaosJulgadores?.id)' + JSON.stringify(String(orgaosJulgadores?.id)), 'background:#ffb730;color:black', 'color:inherit')
            perfilTrocar = orgaoJulgador?.id
        }
        let aguardar = null
        if (perfilTrocar){
            await armazenar({rota_trocaPerfil: false})
            aguardar = new Promise(resolver => {
                NAVEGADOR.storage.onChanged.addListener(function ouvirDados(mudancas) {
                    if (mudancas['rota_trocaPerfil']?.newValue === true) {
                        NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
                        resolver()
                    }
                })
            })
        }

        // armazena a execução, e o fechamento de janelas

        let execucao = Date.now()
        await armazenar({rotapje_execucaoAtual: execucao, rotapje_fecharJanelas: false})

        // abre a url de detalhes primeiro e aguarda a resposta da troca de perfil, se o caso
        let sistemaArmazenado = await obterArmazenamento('tarefaAtivaIsSistema')
		let sistema = sistemaArmazenado?.tarefaAtivaIsSistema || false
        let dimensao = sistema ? 'esquerdaAssistida' : 'telaCheia'
		let complementoPerfil = perfilTrocar ? '&rotapje_perfilTrocar=' + perfilTrocar : ''
        let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(dimensao)
        let janelaPje = '&rotapje_janela=detalhe'
        let complementoUrl = '?rotapje_execucaoAtual=' + execucao + '&rotapje_novoAssistente=true&rotapje_widget=true' + '&rotapje_tarefaAtiva=' + encodeURIComponent(tarefaAtiva)
        let url = rotapje_ultimaOrigem + '/pjekz/processo/' + dadosBasicos?.dados[0].id + '/detalhe' + complementoUrl + janelaPje + complementoPerfil
        abrirURL({url, largura, altura, horizontal, vertical})
        if (aguardar) await aguardar
        
        // busca a tarefa ativa e os slots
        
        let tarefa = tarefas.find(d=> d.nome == tarefaAtiva) || {}
        if (tarefa?.slots?.length){
            console.log('%c[Rota PJE]%c 331, tá dentro do slot' + JSON.stringify(331), 'background:#ffb730;color:black', 'color:inherit')
            console.log('%c[Rota PJE]%c sistema' + JSON.stringify(sistema), 'background:#ffb730;color:black', 'color:inherit')
            for (let slot of tarefa?.slots){
                let {posicao, tipo, tipoDoc, selecao} = slot
                await suspender(200)
                let urlSlot = await definirURLDoSlot(tipo, {ultimaOrigem: rotapje_ultimaOrigem, idProc: dadosBasicos?.dados[0].id, numProc, tipoDoc, selecao})
                console.log('%c[Rota PJE]%c urlSlot' + JSON.stringify(urlSlot), 'background:#ffb730;color:black', 'color:inherit', urlSlot)
                let janelaPje = '&rotapje_janela=' + tipo
                if (Array.isArray(urlSlot)){
                    for (let u of urlSlot){
                        let url = u + complementoUrl + janelaPje
                        let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(posicao || 'esquerda')
                        abrirURL({url, largura, altura, horizontal, vertical})        
                        await suspender(200)
                    }
                } else {
                    let url = urlSlot + complementoUrl + janelaPje
                    let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela(posicao || 'esquerda')
                    abrirURL({url, largura, altura, horizontal, vertical})
                }
            }
        }
        console.log('%c[Rota PJE]%c sistema' + JSON.stringify(sistema), 'background:#ffb730;color:black', 'color:inherit')
        if(sistema){
            await armazenar({dadosProntos: null})
            let url = location.origin + '/documento/paginas/pje/rota/assistente-tarefas/pagina.htm' + '?rotapje_execucaoAtual=' + execucao + '&rotapje_tarefaAtiva=' + encodeURIComponent(tarefaAtiva)
            let {largura, altura, horizontal, vertical} = calcularDimensoesDaJanela('assistente')
            console.log(JSON.stringify(url),{url, largura, altura, horizontal, vertical})
            abrirURL({url, largura, altura, horizontal, vertical})
        }
        

        
        

        
    }
    async function irParaAOJDoProcesso(orgaoJulgador) {
        let perfis = await requisicoesAssistente({requisicao: 'perfis'})
        if (!perfis.sucesso) return null
        let dados = perfis?.dados
        let perfil = dados.find(d=> d.idOrgaoJulgador == orgaoJulgador.id) || null
        if (!perfil) return null
        let body = {id_perfil: perfil.idPerfil}
        let troca = await requisicoesAssistente({requisicao: 'perfisTrocar', body})
        alert('irParaAOJDoProcesso')
    }
    async function acoesFila(parametro, checks) {
        if (parametro == 'remover_selecionados'){
            let checksSelecionados = checks.filter(d => 
                document.getElementById(d).dataset.marcado == 1
            ).map(d=> document.getElementById(d).dataset.processo)
            await removerDaFila(...checksSelecionados)
        }
        if (parametro == 'remover_todos'){
            let checksSelecionados = checks.map(d=> document.getElementById(d).dataset.processo)
            await removerDaFila(...checksSelecionados)
            await editarFila(true)
        }
        if (parametro == 'editar_fila'){
            editarFila(true)
        }
        if (parametro.includes('copiar')){
            let elementos = [...document.querySelectorAll('div [data-processo-anotacao]')].filter(d=> !!d)
            let copiados = []
            if (parametro.includes('todos')) {
                navigator.clipboard.writeText(elementos.map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n'))
                let texto = elementos.length ? '✅ Copiados' : '❌ Não há itens para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar todos'
            }
            if (parametro.includes('anotados')) {
                console.log('%c[Rota PJE]%c elementos[0]?.dataset?.anotacao' + JSON.stringify(elementos[0]?.dataset?.anotacao), 'background:#ffb730;color:black', 'color:inherit')
                let anotados = elementos.filter(d=> !!d?.dataset?.anotacao).map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n')
                if (anotados){
                    navigator.clipboard.writeText(anotados)
                }
                let texto = !!anotados ? '✅ Copiados' : '❌ Não há itens anotados para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar anotados'
            }
            if (parametro.includes('selecionados')) {
                let checksSelecionados = checks.filter(d => 
                    document.getElementById(d).dataset.marcado == 1
                    ).map(d=> document.getElementById(d).dataset.processo)
                let selecionados = elementos.filter(d=> checksSelecionados.some(c=> d?.dataset?.processoAnotacao.includes(c))).map(d=> d?.dataset?.processoAnotacao + '\t' + (d?.dataset?.anotacao || '')).join('\n')
                if (selecionados){
                    navigator.clipboard.writeText(selecionados)
                }
                let texto = !!selecionados ? '✅ Copiados' : '❌ Não há itens selecionados para copiar'
                document.getElementById(parametro).textContent = texto
                await suspender (2000)
                document.getElementById(parametro).textContent = 'Copiar selecionados'
            }
        }
    }
    criaDiv({
        id: 'rota-rodape_proximoEncerrar',
        ancestral: 'rota-rodape_assistente',
        rowColumn: 'row'
    })
    let rodape = document.getElementById('rota-rodape_assistente')
    rodape.style.flexDirection = 'column'
    rodape.style.gap = '4px'
    let botoes = ['■ Encerrar', '▶ Próximo']
    for (let botao of botoes){
        let sohTexto = botao.split(' ')[1]
        let bot = criaBotaoLaranja({
            ancestral: 'rota-rodape_proximoEncerrar',
            id: normalizar(sohTexto),
            texto: botao,
            acao: async () => await proximoOuEncerrar(normalizar(sohTexto))
        })
    }

    async function removerDaFila(...processos) {
        let filaArmazenada = await obterArmazenamento('rotapje_fila') || {}
        let fila = filaArmazenada?.rotapje_fila
        console.log('%c[Rota PJE]%c [...processos]' + JSON.stringify([...processos]), LOG.aviso, 'color:inherit')
        fila = fila.filter(d=> ![...processos].some(c=> d.numProc.includes(c)))
        await armazenar({rotapje_fila: fila})
        criaFila(false)
        
    }

    async function proximoOuEncerrar(escolha){
        console.log('%c[Rota PJE]%c escolha' + JSON.stringify(escolha), LOG.info, 'color:inherit')
        
        let armazenamento = await obterArmazenamento(['rotapje_filaPosicao', 'rotapje_fila'])
        let fila = armazenamento?.rotapje_fila || []
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', fila)
        let posicao = armazenamento?.rotapje_filaPosicao || null
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', posicao)
        if (!posicao || !fila.length) return
        let filaPos = fila.findIndex(d => d.numProc == posicao)
        console.log('%c[Rota PJE]%c 533' + JSON.stringify(533), LOG.info, 'color:inherit', filaPos)
        if (fila[filaPos].anotacao){
            let divFila = document.getElementById('divFila')
            let anotacao = [...divFila.querySelectorAll('div')].find(d => d?.dataset?.processoAnotacao == posicao)
            anotacao.textContent = '📒'
            anotacao.dataset.anotacao = fila[filaPos].anotacao
            criaTooltip({
                id: 'anotacao_' + posicao.replace(/\.\-/g,'') + '_tip',
                texto: fila[filaPos].anotacao,
                elemento: anotacao
            })
        }
        console.log('%c[Rota PJE]%c filaPos' + JSON.stringify(filaPos), LOG.info, 'color:inherit')
        console.log('%c[Rota PJE]%c fila.length' + JSON.stringify(fila.length), LOG.info, 'color:inherit')
        if (filaPos + 1 == fila.length){
            await armazenar({rotapje_fecharJanelas: true})
            return
        }
        if (escolha == 'proximo'){
            let proximo = fila[filaPos + 1].numProc
            armazenar({rotapje_filaPosicao: proximo})
            let botao = [...document.querySelectorAll('.botaoFila')].find(d=> d.dataset.processo == proximo)
            botao.click()
            //abrirProcessoFila(proximo)
        } else {
            await armazenar({rotapje_fecharJanelas: true})
            return
        }
    }

    async function editarFila(limpaDivFila){
        let divFila = document.getElementById('divFila')
        if (limpaDivFila) divFila.replaceChildren('')
        //divFila.style.flex = '1 1 0'
        //divFila.style.height = ''
        //divFila.style.minHeight = '0'
        //divFila.style.overflowY = 'hidden'
        let armazenamento = await obterArmazenamento('rotapje_fila')
        let fila = armazenamento?.rotapje_fila || []
        let ancestral = 'divEditarFila'
        let div = criaDiv({
            id: ancestral,
            ancestral: 'divFila'
        })
        //div.style.display = 'flex'
        let texto = criaTexto({
            id: 'editarFila_texto',
            ancestral,
            texto: 'Inclua/exclua processos (um por linha) e depois clique em salvar.'
        })
        let input = criaInputAnotacao({
            id: 'editarFila_input',
            ancestral
        })
        let conteudoFila = fila.map(d=> Object.values(d).map(c=> c).join('\t')).join('\n')
        input.textarea.value = conteudoFila
        divFila.style.flex = '1 1 0';
        divFila.style.minHeight = '0';
        divFila.style.height = '';             // remove o 100%
        divFila.style.overflowY = 'hidden';    // quem rola é o textarea, não o bloco
        divFila.style.display = 'flex';
        divFila.style.flexDirection = 'column';
        div.style.flex = '1 1 0';
        div.style.minHeight = '0';
        div.style.display = 'flex';
        div.style.flexDirection = 'column';
        input.style.flex = '1 1 0';
        input.style.minHeight = '0';
        input.style.height = '';      // remove o 100%
        input.style.display = 'flex';
        input.style.flexDirection = 'column';
        input.textarea.style.flex = '1 1 0';
        input.textarea.style.minHeight = '34px';     // ok manter
        input.textarea.style.overflowY = 'auto';
        criaBotaoAzul({
            id: 'editarFila_salvar',
            texto: 'Salvar',
            ancestral,
            acao: async () => {
                let filaNova = document.getElementById('editarFila_input').value?.split(/\r?\n/)
                let linhasFila = filaNova.map(d => {
                    let processo = d.match(/\d{7}-\d{2}\.\d{4}\.\d\.\d\d\.\d{4}/)?.[0] || (/\d{20}/)?.[0] || ''
                    let resto = d.replace(processo, '').trim() || ''
                    if (processo) return {numProc: processo, anotacao: resto}
                }).filter(d=>!!d)
                await armazenar({rotapje_fila: linhasFila})
                criaFila(false)
            }
        })
        //rota_corpo_assistente
    }
}

novoAssistente()

*/