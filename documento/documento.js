// ============================================================
// documento/documento.js
// Ponto de entrada dos content scripts do Rota PJE.
//
// Espelha documento/documento.js do SISE: carrega o storage na
// global CONFIGURACAO, roda definicoesGlobais() (que popula
// LINK, EXPRESSAO, CONTEXTO e semeia as chaves padrão), respeita
// o interruptor `ativa` e só então otimiza a página.
//
// Deve ser o ÚLTIMO script da lista do manifest.
// ============================================================

/*
Vou construir a ideia do novo assistente.
Ao abrir a página de detalhes, o novo assistente continua precisando dos dados prontos.
Então, precisa (setar dados prontos = null ou remover se for tarefa do sistema) E incluir listener no assistente.
O novo dados prontos pode ser com a CHAVE do que ele vai buscar tipo {dadosProntos: 'triagem_inicial'}
Quando abrir a página de detalhes, resolvida a questão da OJ, identificada a tarefa, pela window.name, chama a função que vai encaminhar os dados com await.
Dados prontos vai ser automaticamente lido no listener do assistente.
Prontos os dados, insere o listener de TAREFAEXECUTAR.

SETEI DADOS PRONTOS


*/

obterArmazenamento().then(async armazenamento => {

	// modulos/definicoes.js
	CONFIGURACAO = armazenamento

	await definicoesGlobais()

	// Traduz o antigo booleano modoDev para CONFIGURACAO.diagnostico.*
	// (nucleo/rota-nucleo.js)
	rota_nucleo_definirModoDev(CONFIGURACAO?.modoDev)

	relatar('Armazenamento local:', CONFIGURACAO, 'configuracao')

	if(!CONFIGURACAO.ativa){
		relatar('Extensão desativada pelo menu.', '', 'execucao')
		return
	}
	await limparArmazenamento(CONFIGURACAO)
	otimizar()

})



async function otimizar(){

	relatar('Iniciando o Rota PJE…', LOCAL, 'execucao')

	// modulos/definicoes.js — expõe os ícones como custom properties
	definirIcones()
	
	// documento/paginas/pje/pje.js
	rota()

	// modulos/janela.js — botão de memorizar dimensões da janela
	janela()

}

async function novoAssistenteAoAbrir(){
	let url = new URL(location.href)
	let params = Object.fromEntries(url.searchParams)
	if (params.rotapje_novoAssistente == 'true' && !window.name.includes('rotapje_novoAssistente')){
		window.name = JSON.stringify(params)
	}
	if (!window.name.includes('rotapje_novoAssistente')) return
	NAVEGADOR.storage.onChanged.addListener(async function ouvirDados(mudancas) {
		console.log('%c[Rota PJE]%c mudancas' + JSON.stringify(mudancas), 'background:#ffb730;color:black', 'color:inherit', mudancas)
		if (mudancas['rotapje_fecharJanelas']?.newValue === true) {
			console.log('%c[Rota PJE]%c 76' + JSON.stringify(76), 'background:#ffb730;color:black', 'color:inherit')
			NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
			let armazenamento = await obterArmazenamento('rotapje_execucaoAtual')
			let execucao = armazenamento?.rotapje_execucaoAtual || null
			console.log('%c[Rota PJE]%c execucao' + JSON.stringify(execucao), 'background:#ffb730;color:black', 'color:inherit')
			if (execucao && window.name.includes(execucao)){
				fecharEstaAba()
			}
		}
		if (mudancas['rotapje_tarefaExecutar']){
			let tarefa = mudancas['rotapje_tarefaExecutar'].newValue
			executarTarefa(tarefa)
			await removerArmazenamento('rotapje_tarefaExecutar')
			console.log('%c[Rota PJE]%c tarefa' + JSON.stringify(tarefa), 'background:#ffb730;color:black', 'color:inherit', tarefa)
		}
	})
	let novo = JSON.parse(window.name)
	novo = acertarValores(novo)
	// garante OJ se estiver trocada
    if (novo?.rotapje_perfilTrocar){
		let idOj = novo?.rotapje_perfilTrocar
		novo.rotapje_perfilTrocar = false
		window.name = JSON.stringify(novo)
		irParaAOJDesteProcesso(novo?.idOj)
    }
	console.log('%c[Rota PJE]%c novo 78:' + JSON.stringify(novo), LOG.info, 'color:inherit', novo)
	// dupla garantia
	if (novo?.rotapje_janela == 'detalhe'){
		console.log('%c[Rota PJE]%c novo?.rotapje_janela' + JSON.stringify(novo?.rotapje_janela), LOG.info, 'color:inherit')
		await Promise.race([
			await aguardarElemento('pje-timeline'),
			await suspender(2000)
		])
		await suspender()
		if (!document.querySelector('.texto-tarefa-processo')){
			novo.rotapje_perfilTrocar = false
			window.name = JSON.stringify(novo)
			irParaAOJDesteProcesso()
		}
		await armazenar({rota_trocaPerfil: true})
	}

	novoInjetarWidget({id: novo?.rotapje_janela})

	// JANELA DETALHES - deixa os dadosProntos e chama as funcoes iniciais
	if (novo?.rotapje_janela == 'detalhe'){
		janelaDetalhesTarefas(novo?.rotapje_tarefaAtiva)
	}

	
	
	console.log('%c[Rota PJE]%c novo: ' + JSON.stringify(novo), LOG.info, 'color:inherit', novo)
	function executarTarefa(tarefa){
		//rotapje_tarefaExecutar
		if (tarefa?.janela == 'detalhe'){
			(janelaDetalhesObedecer(tarefa))
		}
	}
	function acertarValores(objeto){
		let resultado = {}
		for(let [chave, valor] of Object.entries(objeto)){
			console.log('%c[Rota PJE]%c chave' + JSON.stringify(chave), LOG.info, 'color:inherit')
			console.log('%c[Rota PJE]%c valor' + JSON.stringify(valor), LOG.info, 'color:inherit')
			if (valor == 'true') {resultado[chave] = true; continue}
			if (valor == 'false') {resultado[chave]= false; continue}
			if (Number(valor)) {resultado[chave]= Number(valor); continue}
			resultado[chave]= valor
		}
		return resultado
	}
}

async function novoInjetarWidget({id}) {
	let armazenamento = await obterArmazenamento(['tarefas', 'tarefaAtiva'])
	let tarefas = armazenamento?.tarefas || []
	let tarefaAtiva = armazenamento?.tarefaAtiva || []
	let valor = tarefas.find(d=> d.nome == tarefaAtiva)?.tarefaUnica || null
	let idWidget = 'rotapje_widget_' + id
	let widget = await criaDivFlutuante({
		id: idWidget,
		titulo: '▶ ROTA PJE',
		largura: '220px',
		ancestral: document.body
	})
	widget.corpo.style.background = '#0078AA'
	let input = criaInput({
		id: idWidget + '_input',
		ancestral: widget.corpo.id,
		placeholder: 'Anotação...'
	})
	input.style.width = 'auto'
	input.style.marginLeft = '5px'
	input.style.marginRight = '5px'
	input.value = valor ? valor : ''
	criaDiv({
		id: idWidget + '_botoes',
		ancestral: widget.corpo.id,
		rowColumn: 'row'
	})
	let botoes = ['■ Encerrar', '▶ Próximo']
	for (let botao of botoes){
		let bot = criaBotaoLaranja({
			id: idWidget + '_' + normalizar(botao.split(' ')[1]),
			ancestral: idWidget + '_botoes',
			texto: botao,
			acao: () => proximoOuEncerrarContent(normalizar(botao.split(' ')[1]), idWidget + '_input')
		})
		if (botao == '■ Encerrar'){
			trocarCorDoBotao(bot, '#dddddd', '#aaaaaa')
			bot.style.color = '#333333'
		}
		bot.style.width = '50%'
	}
	async function proximoOuEncerrarContent(proxOuEnc, idInput) {
		let valor = document.getElementById(idInput)?.value || ''
		console.log('%c[Rota PJE]%c idInput' + JSON.stringify(idInput), LOG.info, 'color:inherit')
		console.log('%c[Rota PJE]%c valor' + JSON.stringify(valor), LOG.info, 'color:inherit')
		if (valor) {
			await buscarFilaEAnotar(valor)
		}
		armazenar({rotapje_proximoEncerrar: proxOuEnc})
	}

	async function buscarFilaEAnotar(valor){
		let armazenamento = await obterArmazenamento(['rotapje_fila', 'rotapje_filaPosicao'])
		let fila = armazenamento?.rotapje_fila || []
		console.log('%c[Rota PJE]%c 175' + JSON.stringify(175), LOG.info, 'color:inherit', fila)
		let posicao = armazenamento.rotapje_filaPosicao || ''
		console.log('%c[Rota PJE]%c 175' + JSON.stringify(175), LOG.info, 'color:inherit', posicao)
		if (!fila.length || !posicao) return
		let filaPos = fila.find(d=> d.numProc == posicao)
		filaPos.anotacao = valor
		armazenar({rotapje_fila: fila})
	}
}