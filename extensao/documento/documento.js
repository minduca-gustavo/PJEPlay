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

const CARREGADA = '.sr-only[role="region"]'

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
				fecharEstaAba()
			}
		}
		if (mudancas['rotapje_tarefaExecutar']){
			let tarefa = mudancas['rotapje_tarefaExecutar'].newValue
			await executarTarefa(tarefa)
		}
	})
	console.log('%c[Rota PJE]%c window.name' + JSON.stringify(window.name), LOG.info, 'color:inherit')
	let novo = JSON.parse(window.name)
	novo = acertarValores(novo)
	// garante OJ se estiver trocada
    if (novo?.rotapje_perfilTrocar){
		let idOj = novo?.rotapje_perfilTrocar
		novo.rotapje_perfilTrocar = false
		window.name = JSON.stringify(novo)
		irParaAOJDesteProcesso(novo?.idOj)
    }
	// dupla garantia
	if (novo?.rotapje_janela == 'detalhe'){
		await Promise.race([
			aguardarCarregamento(),
			aguardarElemento('.texto-tarefa-processo')
		])
		await suspender()
		if (!document.querySelector('.texto-tarefa-processo') && !novo.rotapjeTentativa){
			novo.rotapje_perfilTrocar = false
			novo.rotapjeTentativa = true
			window.name = JSON.stringify(novo)
			await irParaAOJDesteProcesso()
		}
		await armazenar({rota_trocaPerfil: true})
		if (novo.rotapjeTentativa && !document.querySelector('.texto-tarefa-processo')){
			rota_avisoObrigatorio('Ocorreu um erro. Confira se o perfil está na mesma OJ do processo e tente novamente.', 2)
			return
		}
	}

	novoInjetarWidget({id: novo?.rotapje_janela})
	
	// JANELA DETALHES - deixa os dadosProntos e chama as funcoes iniciais
	if (novo?.rotapje_janela == 'detalhe'){
		janelaDetalhesTarefas(novo?.rotapje_tarefaAtiva)
	} else if (novo?.rotapje_tarefaExecutar == 'devolverParaVaraDeOrigem'){
		await executarTarefa({janela: 'tarefa', acao: 'devolverParaVaraDeOrigem', parametros: ''})
	} else {
		let armazenamento = await obterArmazenamento('rotapje_tarefaExecutar')
		let {janela, acao, parametros} = armazenamento?.rotapje_tarefaExecutar
		if(novo?.rotapje_janela == janela){
			await executarTarefa({janela, acao, parametros})
		}
	}

	
	
	async function executarTarefa(tarefa){
		let armazenamento = await obterArmazenamento('rotapje_execucaoAtual')
		let {rotapje_execucaoAtual} = armazenamento
		if (!window.name.includes('rotapje_execucaoAtual')) return
		//rotapje_tarefaExecutar
		if (tarefa?.janela == 'detalhe'){
			janelaDetalhesObedecer(tarefa)
			removerArmazenamento('rotapje_tarefaExecutar')
		} else {
			if (JSON.parse(window.name)?.rotapje_janela == tarefa?.janela){
				demaisJanelasObedecer(tarefa)
				removerArmazenamento('rotapje_tarefaExecutar')
			}
		}
	}
	function acertarValores(objeto){
		let resultado = {}
		for(let [chave, valor] of Object.entries(objeto)){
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
	let comParametros = CONFIGURACAO?.rotapje_params || null
	if (comParametros){
		let filaPosicao = CONFIGURACAO?.rotapje_filaPosicao || ''
		if (filaPosicao){
			let parametros = comParametros[filaPosicao]
			let i = 0
			for (let parametro of parametros){
				let id = idg('parametro', JSON.stringify(i++))
				let botao = criaBotaoAzul({
					id,
					ancestral: widget.corpo.id,
					texto: parametro,
					acao: async () => {
						navigator.clipboard.writeText(parametro)
						document.getElementById(id).textContent = 'Copiado ☑️'
						await suspender(2000)
						document.getElementById(id).textContent = parametro
					}
				})
				trocarCorDoBotao(botao, '#dddddd', '#aaaaaa')
				botao.style.color = '#333333'
			}
		}
	}
	async function proximoOuEncerrarContent(proxOuEnc, idInput) {
		let valor = document.getElementById(idInput)?.value || ''
		if (valor) {
			await buscarFilaEAnotar(valor)
		}
		armazenar({rotapje_proximoEncerrar: proxOuEnc})
	}

	async function buscarFilaEAnotar(valor){
		let armazenamento = await obterArmazenamento(['rotapje_fila', 'rotapje_filaPosicao'])
		let fila = armazenamento?.rotapje_fila || []
		let posicao = armazenamento.rotapje_filaPosicao || ''
		if (!fila.length || !posicao) return
		let filaPos = fila.find(d=> d.numProc == posicao)
		filaPos.anotacao = valor
		armazenar({rotapje_fila: fila})
	}
}