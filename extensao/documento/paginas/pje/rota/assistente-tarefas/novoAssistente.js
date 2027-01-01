//const CONFIGURACAO = await obterArmazenamento('')

async function novoAssistenteIniciar(){
    let janela = location.href.includes('/documento/paginas/pje/rota/assistente-tarefas/pagina.htm')    
    if (!janela) {
        return
    }

    // LISTENER DO STORAGE
    let armazenamento = await obterArmazenamento()
    CONFIGURACAO = armazenamento
    let {rotapje_fila, rotapje_filaPosicao, tarefaAtivaIsSistema} = armazenamento
    
    let posicao = (rotapje_fila.findIndex(d=> d.numProc == rotapje_filaPosicao) + 1) + '/' + rotapje_fila.length
    
    document.getElementById('assistente-processo').textContent = rotapje_filaPosicao
    document.getElementById('nav-posicao').textContent = posicao
    let url = new URL(location.href)
	let params = Object.fromEntries(url.searchParams)
	let tarefaAtiva = params.rotapje_tarefaAtiva
    document.getElementById('assistente-tarefa').textContent = tarefaAtivaIsSistema ? tarefaAtiva.split('_').map(d=> d.slice(0,1).toUpperCase() + d.slice(1)).join(' ') : tarefaAtiva
    let execucao = params.rotapje_execucaoAtual
    let {dadosProntos} = armazenamento
    let prontos = dadosProntos ?? false
    if (prontos) montaAssistente(tarefaAtiva)
    NAVEGADOR.storage.onChanged.addListener(async function ouvirDados(mudancas) {
		if (mudancas['rotapje_fecharJanelas']?.newValue === true) {
			NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
			window.close()
		}
		if (mudancas['dadosProntos']?.newValue === true && !prontos){
            prontos = true
			montaAssistente(tarefaAtiva)
		}
	})

    function montaAssistente(tarefa){
        let corpo = document.getElementById('rota_corpo')
        corpo.replaceChildren('')
        if (tarefa == 'triagem_inicial') {
            triagem_assistente_iniciar()
        }
        if (tarefa == 'con2_prazo_vencido'){
            con2_prazo_vencido_assistente_iniciar()
        }
        if (tarefa == 'visualizador_de_documentos'){
            visualizador_de_documentos_assistente_iniciar()
        }
    }
    
    // RODAPE
    criaDiv({
        id: 'rota-rodape_proximoEncerrar',
        ancestral: 'rota-rodape_assistente',
        rowColumn: 'row'
    })
    document.getElementById('rota-rodape_proximoEncerrar').style.marginBottom = '0px'
    let rodape = document.getElementById('rota-rodape_assistente')
    rodape.style.flexDirection = 'column'
    rodape.style.gap = '4px'
    rodape.style.background = '#add8e6'
    let botoes = ['■ Encerrar', '▶ Próximo']
    for (let botao of botoes){
        let sohTexto = botao.split(' ')[1]
        let bot = criaBotaoLaranja({
            ancestral: 'rota-rodape_proximoEncerrar',
            id: normalizar(sohTexto),
            texto: botao,
            acao: async () => await armazenar({rotapje_proximoEncerrar: normalizar(sohTexto)})
        })
        if (botao.includes('ncerrar')){
            trocarCorDoBotao(bot, '#ddd', '#aaa')
            bot.style.color = '#333'
        }
    }
    let corpo = document.getElementById('rota_corpo')
    let texto = ''
    criaTexto({
        id: 'textoAguardando',
        ancestral: 'rota_corpo',
        texto
    })
    let erro = false
    for (let i = 0; i < 40; i++){
        if (!prontos){
            if (i % 4 == 0) texto = 'Aguarde. Carregando'
            texto += '.'
            document.getElementById('textoAguardando').textContent = texto
        } else {
            let remover = document.getElementById('textoAguardando')?.remove()
            break
        }
        await suspender(500)
        if (i == 39) erro = true
    }
    if (erro) confirm('Ocorreu um erro.')
}

novoAssistenteIniciar()