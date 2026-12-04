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
		if (mudancas['rotapje_fecharJanelas']?.newValue === true) {
			NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
			let armazenamento = await obterArmazenamento('rotapje_execucaoAtual')
			let execucao = armazenamento?.rotapje_execucaoAtual || null
			if (execucao && window.name.includes(execucao)){
				window.close()
			}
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

	let funcoes = [
		{
			tarefa: 'triagem_inicial',
			janelaFuncao: [
				{
					janela: 'detalhe',
					funcao: 'triagem_inicial_aoAbrirDetalhesDoProcesso'
				}
			]
		},
	]

	
	for (let par of mapaParams){
		console.log('%c[Rota PJE]%c par' + JSON.stringify(par), LOG.info, 'color:inherit')
		if (novo[par.parametro]){
			console.log('%c[Rota PJE]%c par.parametro' + JSON.stringify(par.parametro), LOG.info, 'color:inherit')
			console.log('%c[Rota PJE]%c par.funcao' + JSON.stringify(par.funcao), LOG.info, 'color:inherit')
			mFuncoes[par.funcao]()
		}
	}
	console.log('%c[Rota PJE]%c novo: ' + JSON.stringify(novo), LOG.info, 'color:inherit', novo)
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