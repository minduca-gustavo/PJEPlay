// ============================================================
// assistente.js
// Bootstrap da janela assistente do Rota PJE.
//
// Responsabilidades:
//   1. Ler parâmetros da URL (execucao, tarefa)
//   2. Validar execucao contra o storage — fecha se não bater
//   3. Preencher cabeçalho fixo (tarefa, processo, posição)
//   4. Criar rodapé fixo com criaBotaoProximoEEncerrar
//   5. Expor 'rota_corpo' limpo para o roteiro da tarefa
//
// O que NÃO faz:
//   - Não monta conteúdo da área rolável (responsabilidade do roteiro)
//   - Não reage a mudanças de storage após a montagem inicial
//     (o assistente é recriado a cada processo)
// ============================================================





// ── Parâmetros da URL ─────────────────────────────────────────

function _ass_params() {
    const p = new URL(location.href).searchParams
    return {
        execucao: p.get('rotapje_execucao') || '',
        tarefa:   p.get('rotapje_tarefa')   || '',
    }
}


// ── Inicialização ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {

    const { execucao, tarefa } = _ass_params()

    // Valida execucao
    if (execucao) {
        const cfg = await obterArmazenamento(['rotapje_execucaoAtual'])
        const execucaoAtual = String(cfg?.rotapje_execucaoAtual || '')
        if (execucaoAtual && execucaoAtual !== execucao) {
            window.close()
            return
        }
    }
//
//    // Ouve fechamento por nova execução
//    NAVEGADOR.storage.onChanged.addListener(function ouvirExecucao(mudancas) {
//        if (mudancas['rotapje_execucaoAtual']?.newValue) {
//            const novoExecucao = String(mudancas['rotapje_execucaoAtual'].newValue)
//            const meuExecucao  = new URL(location.href).searchParams.get('rotapje_execucao')
//            if (novoExecucao !== meuExecucao) {
//                NAVEGADOR.storage.onChanged.removeListener(ouvirExecucao)
//                window.close()
//            }
//        }
//    })
//
    
    // Cria rodapé imediatamente
    const rodape = document.querySelector('.assistente-rodape')
    if (rodape) {
        rodape.innerHTML = ''
        rodape.id = 'rota-rodape'
        criaBotaoProximoEEncerrar({ id: 'rota-btn-nav', ancestral: 'rota-rodape' })
    }
    //await obterArmazenamento(['rotaGeometria']).then(async cfg => {
    //    if (!ROTA_LINUX || !cfg?.rotaGeometria) return
    //    const aba = await browser.tabs.getCurrent()   // sempre a aba desta página
    //    if (aba) browser.windows.update(aba.windowId, cfg.rotaGeometria)
    //})
    
    document.getElementById('btn-fechar-assistente')
        ?.addEventListener('click', () => window.close())

    // Mostra carregando enquanto aguarda dados prontos
    criarCarregando('rota_corpo')

    // Aguarda sinal de dados prontos ANTES de preencher o cabeçalho
    await new Promise(resolver => {
        NAVEGADOR.storage.onChanged.addListener(function ouvirDados(mudancas) {
            if (mudancas['rota_dadosProntos']?.newValue === true) {
                NAVEGADOR.storage.onChanged.removeListener(ouvirDados)
                resolver()
            }
        })
    })

    // Agora o fluxo já atualizou o cursor — cabeçalho correto
    await _ass_preencherCabecalho(tarefa)
})


// ── Preencher cabeçalho ───────────────────────────────────────

async function _ass_preencherCabecalho(idTarefa) {
    const elTarefa   = document.getElementById('assistente-tarefa')
    const elProcesso = document.getElementById('assistente-processo')
    const elPosicao  = document.getElementById('nav-posicao')

    if (elTarefa) elTarefa.textContent = _ass_nomeTarefa(idTarefa)

    const cfg = await obterArmazenamento(['rotaProcessoAtual', 'rotaPosicaoAtual', 'rotaTotalProcessos'])
    if (elProcesso) elProcesso.textContent = cfg?.rotaProcessoAtual  || '—'
    if (elPosicao)  elPosicao.textContent  = (cfg?.rotaPosicaoAtual || '—') + ' / ' + (cfg?.rotaTotalProcessos || '—')
}

// Fecha sozinho quando uma nova execução começar
NAVEGADOR.storage.onChanged.addListener(function ouvirExecucao(mudancas) {
    if (mudancas['rotapje_execucaoAtual']?.newValue) {
        const novoExecucao = String(mudancas['rotapje_execucaoAtual'].newValue)
        const meuExecucao  = new URL(location.href).searchParams.get('rotapje_execucao')
        if (novoExecucao !== meuExecucao) {
            NAVEGADOR.storage.onChanged.removeListener(ouvirExecucao)
            window.close()
        }
    }
})

NAVEGADOR.storage.onChanged.addListener(function ouvirFechar(mudancas) {
    if (mudancas['rotaAssistenteFechar']?.newValue === true) {
        NAVEGADOR.storage.onChanged.removeListener(ouvirFechar)
        armazenar({ rotaAssistenteFechar: false })
        window.close()
    }
})
// ── Limpar área rolável ───────────────────────────────────────
//
// Chamado pelo roteiro antes de remontar a interface.
// Remove tudo dentro de #rota_corpo, incluindo o carregando.

function ass_limparCorpo() {
    const corpo = document.getElementById('rota_corpo')
    if (corpo) corpo.innerHTML = ''
}