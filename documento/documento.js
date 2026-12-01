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
	NAVEGADOR.storage.onChanged.addListener(function ouvirDados(mudancas) {
		if (mudancas['rotapje_fecharJanelas']?.newValue === true) {
			NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
			window.close()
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
	// dupla garantia
	if (novo?.rotapje_janela == 'detalhe'){
		await new Promise.race([
			await aguardarElemento('pje-timeline'),
			await suspender(2000)
		])
		await aguardarElemento('pje-timeline')
		await suspender()
		if (!document.querySelector('.texto-tarefa-processo')){
			novo.rotapje_perfilTrocar = false
			window.name = JSON.stringify(novo)
			irParaAOJDesteProcesso()
		}
		await armazenar({rota_trocaPerfil: true})
	}

	let mFuncoes = {

	}
	let mapaParams = [
		{
			
		}
	]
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