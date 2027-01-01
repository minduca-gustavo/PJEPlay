// ============================================================
// rota-nucleo.js
// Substitui a antiga pasta rota/modulos/.
//
// REGRA DESTE ARQUIVO: só entra aqui o que a pasta modulos/ do
// SISE NÃO oferece. Tudo que existe lá é consumido direto:
//
//   suspender, clicar, focar, preencher, evento, digitar,
//   copiar_texto, pressionarTecla ......... modulos/automacao.js
//   selecionar, remover, estilizar, criar,
//   aguardarElemento, extrairTexto,
//   cookie_obter, criar_metaTag .......... modulos/dom.js
//   armazenar, obterArmazenamento,
//   extensao_raiz, abrirURL .............. modulos/navegador.js
//   relatar .............................. modulos/relatar.js
//   NAVEGADOR, EXTENSAO, LOCAL,
//   CONFIGURACAO, CONTEXTO, TELA ......... modulos/definicoes.js
//   normalização de texto, CNJ, truncar,
//   tabular, prefixar .................... modulos/texto.js
//   url_parametro_obter .................. modulos/url.js
//   criarChaveDeIdempotencia ............. modulos/apis.js
//
// A pasta modulos/ é atualizada por git e não deve ser tocada.
// ============================================================


// ── Log de tela do Rota ───────────────────────────────────────
// Independente do relatar(): é o log colorido de bancada, usado
// em centenas de pontos dos roteiros. Fica, mas silencia junto
// com o diagnóstico (ver rota_nucleo_definirModoDev()).

const LOG = {
	info:   'background:#0D47A1;color:white;padding:2px 4px;border-radius:3px',
	erro:   'background:#B71C1C;color:white;padding:2px 4px;border-radius:3px',
	aviso:  'background:#F57C00;color:white;padding:2px 4px;border-radius:3px',
	teste:  'background:#2E7D32;color:white;padding:2px 4px;border-radius:3px',
	rosa:   'background:#FF10D7;color:white;padding:2px 4px;border-radius:3px',
	mb:     'background:#ddf500;color:black;padding:2px 4px;border-radius:3px',
}

var MODO_DEV = false


/**
 * Traduz o antigo booleano `modoDev` do Rota para o diagnóstico
 * por tipo do SISE (CONFIGURACAO.diagnostico.*), que é o que o
 * relatar() de modulos/relatar.js consulta.
 *
 * Chamada por rota() depois de definicoesGlobais().
 */
/**
 * Define apenas MODO_DEV — o booleano que janelas.js usa para a
 * geometria da janela assistente.
 *
 * NÃO mexe em CONFIGURACAO.diagnostico. Quem manda no que o
 * relatar() imprime é exclusivamente o checklist "Log por módulo"
 * do popup, que grava CONFIGURACAO.diagnostico direto no storage.
 *
 * Amarrar os dois foi o bug: como modoDev fica `true` no storage,
 * esta função reescrevia todas as chaves de diagnostico como true
 * a cada carregamento de página, apagando silenciosamente o que o
 * usuário tinha desmarcado no checklist.
 */
function rota_nucleo_definirModoDev(ligado = false){
	MODO_DEV = ligado === true
}


// ── Padrões de janela do PJe ──────────────────────────────────
// Mantidos separados do EXPRESSAO.pje do SISE: as chaves do Rota
// são usadas por nome em dezenas de confereJanela(JANELA.x).

var JANELA = {
	meuPainel:              /\/pjekz\/gigs\/meu-painel/,
	gigsRelatorios:         /\/pjekz\/gigs\/relatorios\/atividades/,
	gigsAbrirGigs:			/\/pjekz\/gigs\/abrir-gigs/,
	painelGlobal:           /\/pjekz\/painel\/global/,
	painelGlobalTarefas:    /\/pjekz\/painel\/global\/\d*\/lista-processos/,
	analisarEAssinar:       /\/pjekz\/painel\/global\/2\/lista-processos/,
	painelGlobalTodos:      /\/pjekz\/painel\/global\/todos\/lista-processos/,
	detalhes:               /\/pjekz\/processo\/\d*\/detalhe/,
	tarefaAssinar:          /\/pjekz\/processo\/\d*\/tarefa\/\d*\/assinar/,
	tarefa:                 /\/pjekz\/processo\/\d*\/tarefa\/\d*\/*/,
	documentosConteudo:     /\/pjekz\/processo\/\d*\/detalhe\/documento\/\d*\/conteudo*/,
	analise:				/\/pjekz\/processo\/\d*\/tarefa\/553\/transicao/,
	triagem_inicial:		/\/pjekz\/processo\/\d*\/tarefa\/122\/transicao/,
	encaminharPostoAvancado:/\/pjekz\/processo\/\d*\/tarefa\/\d*\/posto-avancado\/encaminhar/,
	escaninho:              /\/pjekz\/escaninho/,
	sisbajudCadastrarMinuta:/sisbajud\.cnj\.jus\.br\/minuta\/\d+\/detalhar/,
	sisbajudOrdemJudicial:	/sisbajud\.cnj\.jus\.br\/ordem-judicial\/\d+\/detalhar/,
	retificar:              /\/pjekz\/processo\/\d*\/retificar/,
	certificar:             /\/pjekz\/processo\/\d*\/documento\/anexar/,
	minutar:				/\/pjekz\/processo\/\d*\/tarefa\/\d*\/minutar/,
	conclusao:				/\/pjekz\/processo\/\d*\/tarefa\/\d*\/conclusao/,
	pautaPericias:			/\/pjekz\/painel\/pauta-pericias/,
	pautaEletronica:		/pautaeletronica\/pautaAudiencia/,
	pec:                    /\/pjekz\/processo\/\d*\/comunicacoesprocessuais\/minutas/,
	pecTarefa:              /\/pjekz\/processo\/\d*\/tarefa\/\d*\/comunicacoesprocessuais\/minutas/,
	pericias:               /\/pjekz\/processo\/\d*\/pericias/,
	processoTarefa:         /\/pjekz\/processo\/\d*\/tarefa\/\d*\/*/,
	pautaAudiencias:        /\/pjekz\/pauta-audiencias/,
	atasAudiencias:         /\/pjekz\/atas-audiencias/,
	aud:                    /\/aud\/#\/audiencia/,
	quadro:                 /\/pjekz\/quadro-avisos/,
	gim:					/\/pjekz\/painel\/gim\/?$/i,
	gimAssinarTodos: 		/\/pjekz\/painel\/gim\/todos\/oj\/\d*\/lista-processos\?assinarTodos=true/
}

const ROTA_REGEX_CNJ = /\d{7}[-.]\d{2}[-.]\d{4}[-.]\d[-.]\d{2}[-.]\d{4}/g


// ── Armazenamento — só o que falta no SISE ────────────────────

async function removerArmazenamento(chave){
	await NAVEGADOR.storage.local.remove(chave)
}

function rota_normalizaHtml(valor) {
    if (!valor) return ''
    if (typeof valor === 'string') return valor
    if (Array.isArray(valor)) return valor.map(rota_normalizaHtml).filter(Boolean).join('')
    for (let chave of ['html', 'conteudo', 'texto', 'documento', 'teor', 'minuta', 'valor']){
        let v = valor?.[chave]
        if (typeof v === 'string' && v.trim() !== '') return v
    }
    return ''
}

async function execucaoAtualConferencia(){
	let wname = window.name
    let execArm = await obterArmazenamento('rotapje_execucaoAtual')
    let execAtual = execArm?.rotapje_execucaoAtual || ''
    return wname.includes(execAtual) ? execAtual : null
}

async function pje_aguardarMensagem(texto=''){
	let elemento = await aguardarElemento(
		'//snack-bar-container[.//span[contains(text(),"' + texto + '")]]',
		{xpath:true}
	)
	return elemento
}

async function aguardarCarregamento(limite = 15000) {
	return Promise.race([
		aguardarElemento(
			'//*[contains(@class,"sr-only") and @role="region" and contains(., "carregada")]',
			{ xpath: true, caracteres: true }
		).then(() => true),
		suspender(limite).then(() => false)
	])
}


// ── Espera com timeout ────────────────────────────────────────
//
// O aguardarElemento() do SISE não tem timeout e a assinatura do
// 2º parâmetro é um objeto de configuração. As automações do Rota
// dependem de desistir depois de N ms, então esta função embrulha
// a do módulo em vez de reimplementá-la.
//
//   rota_aguardarElemento('#id')          → espera indefinidamente
//   rota_aguardarElemento('#id', 12000)   → null depois de 12 s

async function rota_aguardarElemento(
	seletor       = '',
	timeout       = 0,
	configuracao  = {}
){
	if(!timeout || timeout <= 0)
		return await aguardarElemento(seletor, configuracao)

	let encerrado = false
	let temporizador = null

	let desistencia = new Promise(resolver => {
		temporizador = setTimeout(() => {
			encerrado = true
			relatar('Tempo esgotado aguardando elemento:', seletor, 'mutacao')
			resolver(null)
		}, timeout)
	})

	let busca = aguardarElemento(seletor, configuracao).then(elemento => {
		if(encerrado) return null
		clearTimeout(temporizador)
		return elemento
	})

	return await Promise.race([busca, desistencia])
}

function aguardarMetaAtualizar(rotulo, timeout = 8000){
    return new Promise(resolver => {
        const handler = evento => {
            if(evento.detail.rotulo !== rotulo) return
            document.removeEventListener('RotaMetaTagAtualizada', handler)
            clearTimeout(timer)
            resolver(interceptador_ler(rotulo))
        }
        document.addEventListener('RotaMetaTagAtualizada', handler)
        const timer = setTimeout(() => {
            document.removeEventListener('RotaMetaTagAtualizada', handler)
            resolver(null)
        }, timeout)
    })
}

function aguardarElementoMudar(elemento, atributo){
    const seletor = '#' + elemento.id
    const valorAnterior = elemento.getAttribute(atributo)
    return new Promise(resolver => {
        const obs = new MutationObserver(() => {
            const atual = document.querySelector(seletor)
            if(atual && (atual !== elemento || atual.getAttribute(atributo) !== valorAnterior)){
                obs.disconnect()
                resolver(atual.getAttribute(atributo))
            }
        })
        obs.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: [atributo] })
    })
}


// ── Preenchimento — variantes que o SISE não cobre ────────────
//
// preencher() do modulos/automacao.js resolve o caso comum
// (input controlado por React/Angular). Estas três tratam casos
// que ele não cobre: autocomplete com mat-option, digitação
// caractere a caractere com keydown/keyup, e CKEditor.

function _getValueDescriptor(el){
	const proto = (el instanceof HTMLTextAreaElement)
		? window.HTMLTextAreaElement.prototype
		: (el instanceof HTMLSelectElement)
			? window.HTMLSelectElement.prototype
			: window.HTMLInputElement.prototype
	return Object.getOwnPropertyDescriptor(proto, 'value')
}

function garanteFocoCampoCorretoEditor(){
	let elemento = [...document.querySelectorAll('.area-conteudo')].find(el => 
		el.querySelector('.placeholder-conteudo').textContent.includes('Conteúdo principal') ||
		el.querySelector('.placeholder-conteudo').textContent.includes('Fundamentação')
	)
	elemento.focus()
}

function garantePontoAssinatura(){
	let elemento = [...document.querySelectorAll('.area-conteudo')]?.find(el => 
		el.querySelector('.placeholder-conteudo')?.textContent.includes('Assinatura')
	)
	if (!elemento?.textContent){
		inserirTextoNoEditor('assinatura', '.')
	}
}

async function preencherCampoComEscolhaDeOpcao(elemento, valor){
	clicar(elemento)
	await aguardarElemento('mat-option')
	let escolha = [...document.querySelectorAll('mat-option')].find(d => normalizar(d.textContent).includes(normalizar(valor))) || null
	if (!escolha) return null
	await suspender(300)
	clicar(escolha)
	return escolha
}


function preencherComAutoComplete(campo, texto){
	if(typeof campo === 'string') campo = selecionar(campo)
	if(!campo) return
	focar(campo, false)
	const desc = _getValueDescriptor(campo)
	desc.set.call(campo, texto)
	campo.dispatchEvent(new Event('focus',  { bubbles: true }))
	campo.dispatchEvent(new Event('input',  { bubbles: true }))
	campo.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
	campo.dispatchEvent(new KeyboardEvent('keyup',   { bubbles: true }))
}


async function digitarNoInput(campo, texto){
	if(typeof campo === 'string') campo = selecionar(campo)
	if(!campo) return
	focar(campo, false)
	campo.value = ''
	for(let caractere of texto){
		campo.dispatchEvent(new KeyboardEvent('keydown', { key: caractere, bubbles: true }))
		const desc = _getValueDescriptor(campo)
		desc.set.call(campo, campo.value + caractere)
		campo.dispatchEvent(new Event('input', { bubbles: true }))
		campo.dispatchEvent(new KeyboardEvent('keyup', { key: caractere, bubbles: true }))
		await suspender(30)
	}
	esforcosPoupados({
		movimentos: 1,
		cliques:    0,
		teclas:     contarCaracteres(texto),
		segundos:   caracteresParaSegundos(texto)
	})
}


async function preencherCKEditorExecCommand(seletor, texto){
	const el = typeof seletor === 'string' ? selecionar(seletor) : seletor
	if(!el) return
	focar(el, false)
	await suspender(200)
	document.execCommand('insertText', false, texto)
}


// ── Texto — semânticas próprias do Rota ───────────────────────
//
// normalizar() NÃO é removerAcentuacao() do SISE: além de tirar
// acento, ela minuscula e usa NFD (cobre acentos fora da faixa
// latin-1 tratada lá). A busca em texto mal formatado depende
// desse contrato, por isso fica.

function normalizar(texto){
	return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}


function rgbParaHex(cor = ''){
	if(!cor) return '#000000'
	if(cor.startsWith('#')) return cor
	let m = cor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
	if(!m) return cor
	return '#' + [m[1],m[2],m[3]].map(n => parseInt(n).toString(16).padStart(2,'0')).join('')
}


function escurecerCor(hex = ''){
	let n = parseInt(hex.replace('#',''), 16)
	let r = Math.max(0,(n>>16)-40), g = Math.max(0,((n>>8)&0xff)-40), b = Math.max(0,(n&0xff)-40)
	return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('')
}

async function lerGit(arquivo) {
	let url = 'https://raw.githubusercontent.com/minduca-gustavo/rotaPJEd/main/' + arquivo
	let resultado = await fetch(url, { cache: 'no-store', referrerPolicy: 'no-referrer' })
	if (!resultado.ok) throw new Error(`HTTP ${resultado.status}`)
    let dados = await resultado.json()
	return dados
}

function preencherRota(campo = '', texto = '', eventos = ['input','change']){
  if(typeof campo === 'string') campo = selecionar(campo)
  if(!campo) return
  focar(campo)
  const desc = _getValueDescriptor(campo)
  if(desc && desc.set) desc.set.call(campo, texto)
  else campo.value = texto
  if(eventos) eventos.forEach(t => campo.dispatchEvent(new Event(t, { bubbles:true })))
}

function buscaEmTextoMalFormatado(textoABuscar, termo, antes = 0, depois = 0){
	let texto = normalizar(textoABuscar).toLowerCase()
	let mapa = []
	let espacos = []
	let limpo = ''
	for(let i = 0; i < texto.length; i++){
		let c = texto[i]
		if(/\s/.test(c)){
			espacos.push(i)
			continue
		}
		limpo += c
		mapa.push(i)
	}
	let busca = normalizar(termo).toLowerCase().replace(/\s+/g, '')
	let posicao = limpo.indexOf(busca)
	if(posicao === -1) return null
	let inicio = mapa[posicao]
	let fim = mapa[posicao + busca.length - 1] + 1
	let espacoInicio = espacos[espacos.findIndex(d => d > Math.max(0, inicio - antes)) - 1]
	let espacoFim = espacos[espacos.findIndex(d => d > Math.min(textoABuscar.length, fim + depois))]
	let resultado = textoABuscar.slice(espacoInicio, espacoFim)
	return { trechos: resultado, termo: termo, inicio: inicio, fim: fim }
}


// ── Nome humano das tarefas ───────────────────────────────────

const _ASS_NOMES_TAREFA = {
	'triagem_inicial':   'Triagem Inicial',
	'pos-triagem':       'Pós-Triagem',
	'balcao-virtual':    'Balcão Virtual',
	'audiencia':         'Audiência',
	'cumprimento':       'Cumprimento de Sentença',
	'execucao':          'Execução',
	'sentenca':          'Sentença',
	'instrucao':         'Instrução',
	'julgamento':        'Julgamento',
}

function _ass_nomeTarefa(id){
	if(!id) return '—'
	if(_ASS_NOMES_TAREFA[id]) return _ASS_NOMES_TAREFA[id]
	return id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}


// ── Usuário logado ────────────────────────────────────────────

let USUARIO = {
	nome: null,
	perfil: null
}


async function identificaUsuario(){
	let paginasConfereUSUARIO = [
		'.jus.br/pjekz/painel',
		'.jus.br/pjekz/pdpj',
		'.jus.br/pjekz/comunicacoesprocessuais',
		'.jus.br/pjekz/configuracao',
		'.jus.br/pjekz/escaninho',
		'.jus.br/pjekz/atas-audiencias',
		'.jus.br/pjekz/pauta-audiencias',
		'.jus.br/gigs/meu-painel',
		'.jus.br/gigs/relatorios',
		'.jus.br/exe-pje',
		'pjekz/quadro-avisos/'
	]
	if(!paginasConfereUSUARIO.some(p => LOCAL.includes(p))) return
	await aguardarElemento('.nome-usuario')
	await suspender()
	let el = selecionar('.nome-usuario')
	if(el?.textContent?.trim()) USUARIO.nome = el.textContent.trim()
	let papel = [...document.querySelectorAll('.papel-usuario')][1]?.textContent || ''
	if (papel) USUARIO.perfil = papel
	await armazenar({ rotapje_usuario: USUARIO })
	await armazenar({ rotapje_ultimaOrigem: location.origin})
}

// ── Avisos visuais ────────────────────────────────────────────

function rota_avisoTemporario(msg = '', tipo = 'info', ms = 3000){
	let c = document.getElementById('rotapje-avisos')
	if(!c){
		c = document.createElement('div')
		c.id = 'rotapje-avisos'
		Object.assign(c.style, {
			position:'fixed', top:'16px', left:'50%',
			transform:'translateX(-50%)',
			zIndex: String(ROTA_Z.aviso),
			display:'flex', flexDirection:'column', gap:'6px',
			maxWidth:'420px', width:'max-content',
			fontFamily:"'Segoe UI', system-ui, sans-serif",
			pointerEvents:'none',
		})
		document.body.appendChild(c)
	}
	let el = document.createElement('div')
	Object.assign(el.style, {
		background: tipo==='erro'?'#fdecea': tipo==='sucesso'?'#e8f5e9':'#ffffff',
		color:'#2c3e50',
		borderLeft: '4px solid ' + (tipo==='erro'?'#c62828':tipo==='sucesso'?'#2e7d32':'#ffa726'),
		borderRadius:'8px', padding:'10px 16px',
		fontSize:'13px', lineHeight:'1.4',
		boxShadow:'0 4px 16px rgba(0,0,0,0.08)',
		opacity:'1', transition:'opacity 0.35s', whiteSpace:'pre-wrap',
	})
	el.textContent = msg
	c.appendChild(el)
	setTimeout(() => { el.style.opacity='0'; setTimeout(()=>el.remove(), 380) }, ms)
}

// ── Conferência de janela / execução ──────────────────────────

function confereJanela(...janelas){
	return janelas.some(regex => regex.test(location.href))
}

function confereJanelaNome(nome){
	return window.name === nome
}

async function conferenciaCompletaJanela(tarefaEsperada, tipoJanela = JANELA.detalhes){
	const janela = confereJanela(tipoJanela)
	if(!janela) return null

	const execucao = window.name.split('-').pop()
	const cfg      = await obterArmazenamento(['rotapje_execucaoAtual'])
	const atual    = String(cfg?.rotapje_execucaoAtual || '')
	if(execucao !== atual) return null

	let tarefa = rota_buscarParametros('rotapje_tarefa')
	if(!tarefa){
		const salvo = await obterArmazenamento('rotapje_tarefa')
		tarefa = salvo?.rotapje_tarefa
	} else {
		await armazenar({ rotapje_tarefa: tarefa })
	}

	if(tarefa !== tarefaEsperada) return null

	return atual
}


// ── Comunicação entre janelas (comandar / obedecer) ───────────

function comandar(acoes, parametros){
	relatar('comandar: ' + acoes, parametros, 'execucao')
	armazenar({ rota_comando: { acoes, parametros } })
}

/**
 * 
 * @param {*} janela 
 * @param {*} acao 
 * @param {*} parametros tem que ter idProc, numProc, tipoDoc para abrir, se for caso de outra janela que não detalhe
 */

async function enviar(janela, acao, parametros){
	if (janela == 'detalhe'){
		await armazenar({rotapje_tarefaExecutar: {janela: 'detalhe', acao, parametros}})
	} else {
		let {idProc, numProc} = parametros
		let {altura, largura, horizontal, vertical} = calcularDimensoesDaJanela('esquerdaAssistida')
		let urlDefinida = await definirURLDoSlot(janela, {idProc, numProc})
		let armazenamento = await obterArmazenamento(['rotapje_execucaoAtual'])
		let execucaoAtual = armazenamento?.rotapje_execucaoAtual
		await armazenar({rotapje_tarefaExecutar: {janela, acao, parametros}})
		let complemento = '?rotapje_execucaoAtual=' + execucaoAtual + '&rotapje_tarefaExecutar=' + acao + '&rotapje_janela=' + janela + '&rotapje_novoAssistente=true'
		let url = urlDefinida + complemento
		abrirURL({url, largura, altura, horizontal, vertical})
	}
}

async function observador(chave) {
	let retorno = await new Promise(resolver => {
        NAVEGADOR.storage.onChanged.addListener(async function ouvirDados(mudancas) {
            if (mudancas['observadorAcoes']?.newValue == chave) {
                NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
                await removerArmazenamento('observadorAcoes')
				resolver()
            }
        })
    })
	return
}

function erroNaTelaDetalhes(mensagem, tempo = 4){
	enviar('detalhe', 'mensagemDeErro', {mensagem, tempo})
}

async function obedecer(mudancas){
	const comando = mudancas['rota_comando']?.newValue
	if(!comando) return
	armazenar({ rota_comando: null })
	const { acoes, parametros } = comando
	relatar('obedecer: ' + acoes[0], parametros, 'execucao')
	for(let i = 0; i < acoes.length; i++){
		const fn = rota_acoes[acoes[i]]
		if(fn) await fn(parametros?.[i])
		else relatar('Ação desconhecida: ' + acoes[i], '', 'erro')
	}
}

const rota_acoes = {
	'rota_proximo': async () => {
		let cfg = await obterArmazenamento(['rotapje_execucaoAtual'])
		let sessao = cfg?.rotapje_execucaoAtual
		if(sessao) rota_sinalizar(sessao, 'proximo')
	},
	'rota_encerrar': async () => {
		let cfg = await obterArmazenamento(['rotapje_execucaoAtual'])
		let sessao = cfg?.rotapje_execucaoAtual
		if(sessao) rota_sinalizar(sessao, 'encerrar')
	},

}

function rotaRegistrarAcoes(acoes){
	for(let chave of Object.keys(acoes)){
		if(rota_acoes[chave]) relatar('Ação registrada duas vezes: ' + chave, '', 'erro')
		rota_acoes[chave] = acoes[chave]
	}
}

function registrarListenerFechar(sessao){
	NAVEGADOR.storage.onChanged.addListener(function ouvirExecucao(mudancas){
		if(mudancas['rotapje_execucaoAtual']?.newValue){
			if(String(mudancas['rotapje_execucaoAtual'].newValue) !== sessao){
				NAVEGADOR.storage.onChanged.removeListener(ouvirExecucao)
				janela_fechar()
			}
		}
	})
	NAVEGADOR.storage.onChanged.addListener(function ouvirFechar(mudancas){
		if(mudancas['rotaAssistenteFechar']?.newValue === true){
			NAVEGADOR.storage.onChanged.removeListener(ouvirFechar)
			armazenar({ rotaAssistenteFechar: false })
			janela_fechar()
		}
	})
}


function idg(...partes){
	return ['rotapje', ...partes].filter(Boolean).join('_')
}

// ── Ouvinte geral (rota-nucleo.js) ────────────────────────────

const rota_reacoes = {
}   // nome do sinal → função

function rota_avisar(nome, dados){
	return armazenar({ rotapje_sinal: { nome: nome, dados: dados, t: Date.now() } })
}

NAVEGADOR.storage.onChanged.addListener(function rota_ouvinteGeral(mudancas){
	let sinal = mudancas['rotapje_sinal']?.newValue
	if(!sinal) return
	let fn = rota_reacoes[sinal.nome]
	if(!fn) return
	try { fn(sinal.dados) }
	catch(e){ console.log('[Rota PJE] erro na reação ' + sinal.nome, e) }
})

// ── Instrumentação de bancada ─────────────────────────────────

async function monitorarBody(duracaoMs = 5000, intervaloMs = 300, filtro = {}){
	const mudancas = []
	const marca = Date.now() % 100000

	const { incluir, excluir } = filtro

	const passarFiltro = el => {
		const d = {
			tag:       el.tagName,
			id:        el.id,
			name:      el.getAttribute('name'),
			ariaLabel: el.getAttribute('aria-label'),
			classes:   typeof el.className === 'string' ? el.className : (el.className?.baseVal ?? ''),
			texto:     el.textContent?.trim().slice(0, 80),
		}
		if(incluir)
			return Object.entries(incluir).some(([campo, valores]) =>
				valores.some(v => d[campo] && d[campo].includes(v)))
		if(excluir)
			return !Object.entries(excluir).some(([campo, valores]) =>
				valores.some(v => d[campo] && d[campo].includes(v)))
		return true
	}

	const descrever = el => ({
		tag:       el.tagName,
		id:        el.id || undefined,
		name:      el.getAttribute('name') || undefined,
		ariaLabel: el.getAttribute('aria-label') || undefined,
		classes:   el.className || undefined,
		texto:     el.textContent?.trim().slice(0, 80) || undefined,
	})

	const capturar = () =>
		new Map(
			[...document.body.querySelectorAll('*')]
				.filter(passarFiltro)
				.map(el => {
					const d = descrever(el)
					return [`${d.tag}|${d.id}|${d.name}|${d.ariaLabel}|${d.classes}`, d]
				})
		)

	let anterior = capturar()
	const inicio = Date.now()
	relatar(`monitorarBody#${marca} iniciando`, { duracaoMs, intervaloMs, elementos: anterior.size }, 'mutacao')

	const fim = Date.now() + duracaoMs

	while(Date.now() < fim){
		await suspender(intervaloMs)
		const atual = capturar()
		const apareceram = [...atual.entries()].filter(([k]) => !anterior.has(k)).map(([, d]) => d)
		const sumiram    = [...anterior.entries()].filter(([k]) => !atual.has(k)).map(([, d]) => d)
		if(apareceram.length || sumiram.length){
			const ts = `+${Date.now() - inicio}ms`
			relatar(`monitorarBody#${marca} ${ts}`, { apareceram, sumiram }, 'mutacao')
			mudancas.push({ ts, apareceram, sumiram })
		}
		anterior = atual
	}

	relatar(`monitorarBody#${marca} fim`, mudancas.length + ' evento(s)', 'mutacao')
	armazenar({ rota_mudancasNoBody: mudancas })
	return mudancas
}

function removeQuebras(texto) {
	return typeof texto === 'string' ? texto.replace(/[\s\u0085]+/g, ' ').trim() : texto
}

function garanteNaoArray(variavel){
	return [].concat(variavel ?? []).filter(Boolean).join(' / ')
}


// ── Chat JT (ia.jt.jus.br) ────────────────────────────────────
// As requisições rodam no segundo plano (mensagens `requisicao` e
// `chatJT` de segundo-plano.js), que reescreve Origin e Referer.
// Por isso estas funções funcionam em qualquer content script,
// inclusive na página do PJe, sem abrir a janela do chat.

const ROTA_IA_URL = 'https://ia.jt.jus.br/chat/conversation'

/**
 * Tools padrão da conversa. Sobrescreva por parâmetro quando
 * a conversa usar outro conjunto.
 */
const ROTA_IA_TOOLS_PADRAO = [
	'68dfe85f4e08d7bbdaf52bab',
	'000000000000000000000002',
	'000000000000000000000010',
]


/**
 * Cria uma conversa nova e devolve { idIA, aut }:
 *   idIA → conversationId
 *   aut  → id da mensagem raiz da conversa; vai como `id` no envio,
 *          dizendo a qual mensagem a pergunta responde.
 * Retorna null em erro (sem login no Chat JT cai aqui).
 */
async function rota_fetch_IACriaConversa(assistantId = '', modelo = 'modelo_rapido'){
	try{
		relatar('POST ' + ROTA_IA_URL, assistantId, 'requisicao')
		let body = assistantId ? JSON.stringify({
				model: modelo,
				assistantId: assistantId,
				metadata: { _isCorisco: false }
			}) : JSON.stringify({
				model: modelo,
				metadata: { _isCorisco: false }
			})
		let criada = await NAVEGADOR.runtime.sendMessage({
			requisicao: ROTA_IA_URL,
			configuracao: {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json', 'Accept': '*/*' },
				body
			}
		})
		if(!criada?.sucesso) throw new Error(criada?.erro || 'segundo plano não respondeu')
		let idIA = criada.dados?.conversationId || criada.dados?.id || null
		if(!idIA) throw new Error('resposta sem conversationId')
		relatar('Conversa criada: ' + idIA, criada.dados, 'resposta')

		let detalhes = await NAVEGADOR.runtime.sendMessage({
			requisicao: ROTA_IA_URL + '/' + idIA + '/__data.json',
			configuracao: { method: 'GET', credentials: 'include' }
		})
		if(!detalhes?.sucesso) throw new Error(detalhes?.erro || 'segundo plano não respondeu')
		let data = detalhes.dados?.nodes?.[1]?.data
		let aut = data?.[data?.find(d => d?.id)?.id]
		if(!aut) throw new Error('id da mensagem raiz não encontrado')
		return { idIA, aut }
	} catch(e){
		relatar('rota_fetch_IACriaConversa: ' + e.message, assistantId, 'erro')
		return null
	}
}

function confereSetor(...setor){
	return setor.some(s => normalizar(document.querySelector('.oj-cargo')?.textContent).includes(normalizar(s)))
}

function alternaCheckBox(idCheck, ...checks){
	for (let check of checks){
		let id = typeof check == 'string' ? check : check.id
		if (id.includes('caixa')) continue
		if (id != idCheck && document.getElementById(id).dataset.marcado == 1 && document.getElementById(idCheck).dataset.marcado == 1) clicar('#' + id)
	}
}

async function definirURLDaTarefa(id){
	let tarefa =  	await buscarTarefaMaisRecente(id)
	let idTarefa =  tarefa[0]?.idTarefa || ''
    let recurso =   tarefa[0]?.nomeRecurso || ''
    if (!recurso || !idTarefa){
        return null
    }
    let recursos = interceptador_lerRecursos() || await rota_fetch(location.origin + '/pje-seguranca/api/token/permissoes/recursos') || []
	let page =      recursos.find(r => r?.nome === recurso)
	if (!page?.caminhoRecurso){
        return null
    }
    let url =       location.origin + '/pjekz/processo/' + id + '/tarefa/' + idTarefa + page?.caminhoRecurso.split('{idTarefa}')[1]
	return url
}

/**
 * Envia um texto (e, opcionalmente, arquivos) para uma conversa e
 * devolve o texto completo da resposta. Retorna null em erro.
 *
 * arquivos: [{ nome, blob }] ou [{ nome, base64, mime }]
 * O base64 é calculado aqui porque Blob não atravessa o
 * runtime.sendMessage de forma confiável; string atravessa.
 */
async function rota_fetch_IAEnviaRequisicao(
	texto = '',
	conversationId = '',
	aut = '',
	arquivos = [],
	tools = ROTA_IA_TOOLS_PADRAO
){
	let url = ROTA_IA_URL + '/' + conversationId
	try{
		let partes = []
		for(let arq of arquivos){
			partes.push({
				base64: arq.base64 ?? await rota_blobParaBase64(arq.blob),
				mime:   arq.mime || arq.blob?.type || 'application/octet-stream',
				nome:   arq.nome || 'arquivo'
			})
		}
		relatar('POST ' + url, texto.slice(0, 200) + (partes.length ? ` [+${partes.length} arquivo(s)]` : ''), 'requisicao')
		let r = await NAVEGADOR.runtime.sendMessage({
			chatJT: url,
			configuracao: {
				dados: JSON.stringify({
					inputs: texto,
					id: aut,
					is_retry: false,
					is_continue: false,
					web_search: false,
					tools: tools
				}),
				partes: partes
			}
		})
		if(!r?.sucesso) throw new Error(r?.erro || 'segundo plano não respondeu')
		return rota_IALeResposta(r.dados)
	} catch(e){
		relatar('rota_fetch_IAEnviaRequisicao: ' + e.message, url, 'erro')
		return null
	}
}


/**
 * Envia um conteúdo vindo do PJe, escolhendo a forma de envio:
 *   string ................. vai como texto
 *   Blob text/* (ou HTML) .. extrai o texto e manda como texto
 *   Blob binário (PDF) ..... vai como arquivo anexo
 * A instrução, se houver, vai antes do texto (ou como a mensagem
 * que acompanha o anexo).
 */
async function rota_IAEnviaConteudo(conteudo, nome = 'documento', conversationId = '', aut = '', instrucao = ''){
	if(conteudo == null || conteudo === '') return null
	let comInstrucao = texto => instrucao ? instrucao + '\n\n' + texto : texto

	if(typeof conteudo === 'string')
		return rota_fetch_IAEnviaRequisicao(comInstrucao(conteudo), conversationId, aut)

	// duck typing: instanceof Blob pode falhar entre página e content script no Firefox
	if(typeof conteudo?.arrayBuffer !== 'function'){
		relatar('rota_IAEnviaConteudo: conteúdo não é string nem Blob', conteudo, 'erro')
		return null
	}

	let tipo = conteudo.type || ''
	if(tipo.startsWith('text/')){
		let bruto = await conteudo.text()
		let texto = tipo.includes('html')
			? new DOMParser().parseFromString(bruto, 'text/html').body.innerText
			: bruto
		return rota_fetch_IAEnviaRequisicao(comInstrucao(texto), conversationId, aut)
	}

	return rota_fetch_IAEnviaRequisicao(instrucao || 'Segue o documento.', conversationId, aut, [{ nome, blob: conteudo }])
}


/**
 * Atalho para o caso comum: conversa nova com o assistente + um envio.
 * Lança erro em vez de devolver null, para quem chama distinguir
 * 'falha ao criar conversa' (geralmente falta de login) de
 * 'sem resposta da IA'.
 */
async function rota_IAConsulta(assistente, texto, arquivos = [], ferramentas){
	let conversa = await rota_fetch_IACriaConversa(assistente)
	if(!conversa) return 'Falha ao criar a conversa. Verifique se você está logado ao ChatJT.'
	let resposta = await rota_fetch_IAEnviaRequisicao(texto, conversa.idIA, conversa.aut, arquivos, ferramentas)
	if(resposta == null) return 'Sem resposta da IA. Tente novamente.'
	return resposta
}


/**
 * A resposta do envio é um JSON por linha (stream). Devolve o
 * finalAnswer; se não vier, junta os tokens parciais.
 */
function rota_IALeResposta(texto = ''){
	let parciais = []
	for(let linha of String(texto).split('\n')){
		if(!linha.trim()) continue
		let evento
		try{ evento = JSON.parse(linha) } catch(e){ continue }
		if(evento.type === 'finalAnswer') return evento.text
		if(evento.type === 'stream') parciais.push(evento.token)
	}
	return parciais.join('') || null
}


/** Blob → base64 puro (sem o prefixo "data:...;base64,"). */
function rota_blobParaBase64(blob){
	return new Promise((resolver, rejeitar) => {
		let leitor = new FileReader()
		leitor.onload  = () => resolver(String(leitor.result).split(',')[1] || '')
		leitor.onerror = () => rejeitar(leitor.error)
		leitor.readAsDataURL(blob)
	})
}


/** Extrai o JSON da resposta da IA; se não houver, devolve o texto para conferência. */
function chatJTLimpaJSON(texto){
    if(texto && typeof texto === 'object') return { lido: true, resultado: texto }

    let s = String(texto ?? '').trim()
    if(!s) return { lido: false, resultado: 'sem resposta' }

    // remove cercas ```json ... ``` se houver
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()

    // 1) tenta o texto inteiro
    try{ return { lido: true, resultado: JSON.parse(s) } } catch(e){}

    // 2) recorta a partir do primeiro { ou [ (o que vier antes)
    const candidatos = [['{', '}'], ['[', ']']]
        .map(([a, f]) => ({ ini: s.indexOf(a), fim: s.lastIndexOf(f) }))
        .filter(c => c.ini !== -1 && c.fim > c.ini)
        .sort((x, y) => x.ini - y.ini)

    for(const { ini, fim } of candidatos){
        try{ return { lido: true, resultado: JSON.parse(s.slice(ini, fim + 1)) } } catch(e){}
    }

    return { lido: false, resultado: s }
}


/** Junta o que foi enviado com o que voltou da IA, pelo índice. */
function rota_juntaResultados(enviados, retornados = []){
	let semIndice = r => { let { indice, ...analises } = r ?? {}; return analises }
	retornados = retornados || []
	if(!Array.isArray(enviados)){
		return [{ dados: enviados, ...semIndice(retornados[0]) }]
	}
	return enviados.map((item, i) => ({
		...item,
		...semIndice(retornados.find(r => r.indice === i))
	}))
}

async function postTrocaDeOJ(perfil){
	let url = location.origin + '/pje-seguranca/api/token/perfis/trocar'
	let configuracoes = {id_perfil: perfil}
	let resultado = await postGeral(url, configuracoes)
}

async function postGeral(url, configuracoes){
	let resultado = await fetch(url, {
        method: 'POST',
        mode: 'cors',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/plain, */*',
            'X-XSRF-TOKEN': cookie_obter('Xsrf-Token') || cookie_obter('XSRF-TOKEN'),
        },
        body: JSON.stringify(configuracoes)
    })
	return resultado
}

async function inserirModelo(modelo){
	await aguardarElemento('.editor-container')
	await suspender(500)
	let editor = [...document.querySelectorAll('pje-editor .conteudo >div')].find(d=> d.innerText.includes('Fundamenta'))
	focar(editor.querySelector('[contenteditable]'))
	await aguardarElemento('.mat-tab-label')
	await suspender(500)
	let abas = [...document.querySelectorAll('.mat-tab-label')]
	let abaModelos = abas.find(a => normalizar(a.textContent).includes('modelos'))
	clicar(abaModelos)
	await aguardarElemento('#inputFiltro[data-placeholder^="Buscar modelos"]')
	await suspender(500)
	let inputModelos = document.querySelector('#inputFiltro[data-placeholder^="Buscar modelos"]')
	focar(inputModelos)
	console.log('%c[Rota PJE]%c modelo' + JSON.stringify(modelo), LOG.info, 'color:inherit')
	digitarNoInput(inputModelos, modelo)
	let opcaoModelo = await selecionarOpcaoDeModelo(modelo, 15)
	if (!opcaoModelo) {
		rota_avisoObrigatorio('Modelo "' + modelo + '" não encontrado.', 8)
		return
	}
	await suspender(500)
	let botaoInserir = await esperarEClicar('elaborarDespachoInserirModelo')
	return
}

//function getXsrfToken() {
//  const m = document.cookie.match(/(?:^|;\s*)Xsrf-Token=([^;]+)/i);
//  return m ? decodeURIComponent(m[1]) : null;
//}

async function criarAtividadeGigs(
	idProcesso, 
	opcoes = {
		tipoAtividade:{
			id: '',
			descricao: '',
			descricaoConsulta: ''
		},
		idUsuarioDestinatario: '',
		dataInicioPrazo: '',
		dataPrazo: '',
		observacao: '',
		destaque: false,
		tipoDiaPrazo: 'U',
		reabrir: false
	}
) {
	let url = location.origin + '/pje-gigs-api/api/atividade'
	let body= {
		idUsuarioDestinatario: opcoes.idUsuarioDestinatario,
		dataInicioPrazo: opcoes.dataInicioPrazo,
		dataPrazo: opcoes.dataPrazo,
		reabrir: opcoes.reabrir,
		tipoAtividade: opcoes.tipoAtividade,
		observacao: opcoes.observacao,
		destaque: opcoes.destaque,
		tipoDiaPrazo: opcoes.tipoDiaPrazo,
		idProcesso: String(idProcesso),
	}

	const resp = await postGeral(url, body)

	if (!resp.ok) {
		const texto = await resp.text().catch(() => "");
		throw new Error(`Falha ao criar atividade (${resp.status}): ${texto}`);
	}

	return resp.json().catch(() => null);
}

//async function criarAtividadeGigs(idProcesso, opcoes = {}) {
//	const {
//		tipoAtividade = {
//		id: 7189,
//		descricao: "acordo - liquidação",
//		descricaoConsulta: "ACORDO LIQUIDACAO",
//		},
//		observacao = null,
//		destaque = false,
//		tipoDiaPrazo = "U", // U = dias úteis
//		reabrir = false,
//	} = opcoes;
//
//	const token = getXsrfToken();
//	if (!token) throw new Error("Cookie Xsrf-Token não encontrado (sessão expirada?)");
//
//	const resp = await fetch(`${location.origin}/pje-gigs-api/api/atividade`, {
//		method: "POST",
//		credentials: "same-origin",
//		headers: {
//		"Accept": "application/json, text/plain, */*",
//		"Content-Type": "application/json",
//		"X-XSRF-TOKEN": token,
//		},
//		body: JSON.stringify({
//		reabrir,
//		tipoAtividade,
//		observacao,
//		destaque,
//		tipoDiaPrazo,
//		idProcesso: String(idProcesso),
//		}),
//	});
//
//	if (!resp.ok) {
//		const texto = await resp.text().catch(() => "");
//		throw new Error(`Falha ao criar atividade (${resp.status}): ${texto}`);
//	}
//
//	return resp.json().catch(() => null);
//}

function calcularDimensoesDaJanela(modo){
	let alturaTela = window.screen.height
	let larguraTela = window.screen.width
	let multiplicadorLargura = 0.48
	let multiplicadorAltura = 0.9
	let modos = [
		{
			nome: 'esquerda',
			dimensoes: {
				largura: Math.floor(larguraTela * multiplicadorLargura),
				altura: Math.floor(alturaTela * multiplicadorAltura),
				horizontal: 0,
				vertical: Math.floor((alturaTela - alturaTela * multiplicadorAltura) / 2)
			}
		},
		{
			nome: 'direita',
			dimensoes: {
				largura: Math.floor(larguraTela * multiplicadorLargura),
				altura: Math.floor(alturaTela * multiplicadorAltura),
				horizontal: Math.floor(larguraTela - larguraTela * multiplicadorLargura),
				vertical: Math.floor((alturaTela - alturaTela * multiplicadorAltura) / 2)
			}
		},
		{
			nome: 'telaCheia',
			dimensoes: {
				largura: Math.floor(larguraTela * 0.9),
				altura: Math.floor(alturaTela * 0.98),
				horizontal: Math.floor((larguraTela - larguraTela * 0.9) / 2),
				vertical: 0
			}
		},
		{
			nome: 'esquerdaAssistida',
			dimensoes: {
				largura: Math.floor(larguraTela * 0.8) - 5,
				altura: Math.floor(alturaTela),
				horizontal: 0,
				vertical: 0
			}
		},
		{
			nome: 'assistente',
			dimensoes: {
				largura: Math.floor(larguraTela * 0.2) - 5,
				altura: Math.floor(alturaTela),
				horizontal: (larguraTela - Math.floor(larguraTela * 0.2)) + 10,
				vertical: 0
			}
		},
	]
	return modos.find(d=> d.nome == modo).dimensoes
}

/**
 * 
 * @param {*} tipo 
 * @param {*} param1 ultimaOrigem (opcional), idProc, numProc, tipoDoc, selecao
 * @returns 
 */

async function definirURLDoSlot(tipo, {ultimaOrigem = null, idProc, numProc, tipoDoc, selecao}){
    if (!ultimaOrigem){
        let armazenamento = await obterArmazenamento('rotapje_ultimaOrigem')
        ultimaOrigem = armazenamento?.rotapje_ultimaOrigem ? armazenamento?.rotapje_ultimaOrigem : 'https://pje.trt15.jus.br'
    }
    console.log('%c[Rota PJE]%c ultimaOrigem' + JSON.stringify(ultimaOrigem), 'background:#ffb730;color:black', 'color:inherit')
    //console.log('%c[Rota PJE]%c idProc: ' + JSON.stringify(idProc), 'background:#ffb730; color:black', 'color:inherit')

    let urls = [
        {
            tipo: 'tarefa',
            montarUrl: ({id, idTarefa}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/tarefa/' + idTarefa,
        },
        {
            tipo: 'pericias',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/pericias',
        },
        {
            tipo: 'gigs',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/gigs/abrir-gigs/' + id,
        },
        {
            tipo: 'anexar_documentos',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/documento/anexar',
        },
        {
            tipo: 'audiencias_e_sessoes',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/audiencias-sessoes',
        },
        {
            tipo: 'bndt',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/bndt',
        },
        {
            tipo: 'calculo',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/detalhe/calculo',
        },
        {
            tipo: 'comunicacoes_e_expedientes',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/comunicacoesprocessuais/minutas',
        },
        {
            tipo: 'homologacaoAcordo',
            montarUrl: ({id, docId}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/documento/' + docId + '/conteudo',
        },
        {
            tipo: 'obrigacao_de_pagar',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/obrigacao-pagar/' + id,
        },
        {
            tipo: 'pagamento',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/pagamento/' + id,
        },
        {
            tipo: 'retificaAutuacao',
            montarUrl: ({id}) =>
                ultimaOrigem + '/pjekz/processo/' + id + '/retificar',
        },
        {
            tipo: 'sif',
            montarUrl: ({numProc}) =>
                ultimaOrigem + '/sif/consultar/' + numProc + '/saldo'
        },
        {
            tipo: 'siscondj',
            montarUrl: ({numProc}) =>
                'https://siscondj.trt15.jus.br/portaltrt15/pages/movimentacao/conta/new?numeroDoProcesso=' + numProc
        },
        {
            tipo: 'documento',
            montarUrl: ({id, docs}) => {
                if(!docs || !docs.length) return null
                return docs.map(d =>
                    ultimaOrigem + '/pjekz/processo/' + id + '/documento/' + d.id + '/conteudo'
                )
            },
        },
        {
            tipo: 'nao_apreciados',
            montarUrl: ({id, docs}) => {
                if(!docs || !docs.length) return null
                return docs.map(d =>
                    ultimaOrigem + '/pjekz/processo/' + id + '/documento/' + d.id + '/conteudo'
                )
            },
        },
        {
            tipo: 'pautaAudiencias',
            montarUrl: () => {
                return ultimaOrigem + '/pjekz/pauta-audiencias'
            },
        },
    ]
    let tipoSelecionado = urls.find(d=> d?.tipo == tipo)
    let complementoTarefa = null
    if (tipoSelecionado?.tipo == 'tarefa'){
        let tarefaMaisRecente = await requisicoesAssistente({requisicao: 'processo', id: idProc, complemento: '/tarefas?maisRecente=true'})
        if (!tarefaMaisRecente?.sucesso) return null
        let tarefa = Array.isArray(tarefaMaisRecente.dados) ? tarefaMaisRecente.dados[0] : tarefaMaisRecente.dados
        console.log('%c[Rota PJE]%c tarefa: ' + JSON.stringify(tarefa), 'background:#ffb730; color:black', 'color:inherit')
        let recursos = await requisicoesAssistente({requisicao: 'token', complemento: '/permissoes/recursos/' + tarefa.nomeRecurso})
        console.log('%c[Rota PJE]%c recursos: ' + JSON.stringify(recursos), 'background:#ffb730; color:black', 'color:inherit')
        if (!recursos?.sucesso) return null
        complementoTarefa = tarefa?.idTarefa + recursos?.dados.split('{idTarefa}')?.[1]
        return tipoSelecionado?.montarUrl({id: idProc, idTarefa: complementoTarefa})
    }
    if (tipoSelecionado?.tipo == 'homologacaoAcordo'){
        let busca = await requisicoesAssistente({requisicao: 'processo', id: idProc, complemento: '/acordos/?codigoAcordoJudicialTipo=A'})
        if (!busca.sucesso) return null
        let idAcordo = busca?.dados?.[0]?.idAcordoJudicial || null
        console.log('%c[Rota PJE]%c idAcordo' + JSON.stringify(idAcordo), 'background:#ffb730;color:black', 'color:inherit')
        if (!idAcordo) return null
        let buscaDocHom = await requisicoesAssistente({requisicao: 'processo', id: idProc, complemento: '/acordos/id/' + idAcordo + '/documentohomologatorio'})
        if (!buscaDocHom.sucesso) return null
        return tipoSelecionado?.montarUrl({id: idProc, docId: buscaDocHom?.dados?.id})
    }
    if (tipoSelecionado?.tipo == 'documento' || tipoSelecionado?.tipo == 'nao_apreciados'){
        ///timeline?somenteDocumentosAssinados=true&buscarMovimentos=false&buscarDocumentos=true
        let busca = await requisicoesAssistente({requisicao: 'processo', id: idProc, complemento: '/timeline?somenteDocumentosAssinados=true&buscarMovimentos=false&buscarDocumentos=true'})
        if (!busca.sucesso) return null
        let docs = []
        if (tipoSelecionado?.tipo == 'documento')       docs = busca?.dados.filter(d=> normalizar(d?.tipo).includes(normalizar(tipoDoc)) || normalizar(d?.titulo).includes(normalizar(tipoDoc)))
        if (tipoSelecionado?.tipo == 'nao_apreciados')  docs = busca?.dados.filter(d=> d?.documentoApreciavel)
        if (tipoSelecionado?.tipo == 'nao_apreciados')   return tipoSelecionado?.montarUrl({id: idProc, docs: docs})
        if (!docs.length) return null
		if (selecao == 'recente')   return tipoSelecionado?.montarUrl({id: idProc, docs: [docs[0]]})
        if (selecao == 'antigo')    return tipoSelecionado?.montarUrl({id: idProc, docs: [docs[docs.length-1]]})
        if (selecao == 'ultimos5')  return tipoSelecionado?.montarUrl({id: idProc, docs: docs.slice(0,5)})
    }
    return tipoSelecionado?.montarUrl({id: idProc, numProc})
}


async function requisicoesAssistente({requisicao, id, idDocumento, numProc, body = null, complemento = ''}){
    console.log('%c[Rota PJE]%c 753 requisicao' + JSON.stringify(requisicao), 'background:#ffb730;color:black', 'color:inherit')
    console.log('%c[Rota PJE]%c 753 id' + JSON.stringify(id), 'background:#ffb730;color:black', 'color:inherit')
    console.log('%c[Rota PJE]%c 753 idDocumento' + JSON.stringify(idDocumento), 'background:#ffb730;color:black', 'color:inherit')
    console.log('%c[Rota PJE]%c 753 numProc' + JSON.stringify(numProc), 'background:#ffb730;color:black', 'color:inherit')
    console.log('%c[Rota PJE]%c 753 body' + JSON.stringify(body), 'background:#ffb730;color:black', 'color:inherit')
    console.log('%c[Rota PJE]%c 753 complemento' + JSON.stringify(complemento), 'background:#ffb730;color:black', 'color:inherit')
    async function linkPje() {
        let urlArmazenada = await obterArmazenamento('rotapje_ultimaOrigem')
        let urlPje = urlArmazenada?.rotapje_ultimaOrigem || 'https://pje.trt15.jus.br/'
        let pje = {}
        pje.origin = urlPje
        pje.apis = {}
        pje.apis.comum =        pje.origin + '/pje-comum-api/api'
        pje.apis.gigs =         pje.origin + '/pje-gigs-api/api'
        pje.apis.consulta =     pje.origin + '/pje-consulta-api/api'
        pje.apis.seguranca =    pje.origin + '/pje-seguranca/api'
        pje.apis.token =        pje.apis.seguranca + '/token'
        pje.apis.perfis =       pje.apis.token + '/perfis'
        pje.apis.dadosBasicos = pje.apis.consulta + '/processos/dadosbasicos/'
        pje.apis.processo =     pje.apis.comum + '/processos/id/'
        return pje
    }
    let link = await linkPje()
    let tipos = [
        {
            tipo: 'comum',
            url: link.apis.comum
        },
        {
            tipo: 'dadosBasicos',
            url: link.apis.dadosBasicos + numProc
        },
        {
            tipo: 'processo',
            url: link.apis.processo + id
        },
        {
            tipo: 'perfis',
            url: link.apis.perfis
        },
        {
            tipo: 'token',
            url: link.apis.token
        },
    ]
    let tipo = tipos.find(d=> d.tipo == requisicao) || null
    if (!tipo) return null
    console.log('%c[Rota PJE]%c tipo?.url + complemento: ' + JSON.stringify(tipo?.url + complemento), 'background:#ffb730; color:black', 'color:inherit')
    //if (tipo?.tipo == 'perfisTrocar') return

    let configuracao = tipo?.body ? {
        method: tipo?.metodo ? tipo?.metodo : 'GET',
        mode: 'cors',
        credentials: 'include',
        headers: rota_cabecalhosApi(),
        body: JSON.stringify(tipo?.body)
    } : {
        method: tipo?.metodo ? tipo?.metodo : 'GET',
        mode: 'cors',
        credentials: 'include',
        headers: rota_cabecalhosApi()
    }
    
    let resposta = await NAVEGADOR.runtime.sendMessage({
        requisicao: tipo?.url + complemento,
        configuracao
    })
    return resposta
}