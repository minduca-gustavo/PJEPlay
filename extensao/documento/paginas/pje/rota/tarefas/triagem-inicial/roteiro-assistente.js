// agora quem controla as ações do executar todos é o observadorAcoes com o nome da açao.
// TESTAR LINK


// ============================================================
// tarefas/triagem-inicial/roteiro-assistente.js
// Roteiro da janela assistente para a Triagem Inicial.
//
// Roda no contexto do assistente.html.
// Filtra pelo parâmetro rotapje_tarefa da URL.
//
// Por ora: aguarda os dados chegarem via storage e remove
// o carregando. A interface será montada aqui futuramente.
// ============================================================



async function triagem_assistente_iniciar() {
    let tarefaNome = 'triagem_inicial'
    //return    
    // ── Filtra pelo parâmetro da URL ──────────────────────────
    const tarefa = new URL(location.href).searchParams.get('rotapje_tarefaAtiva')
    if (tarefa !== 'triagem_inicial') return
    
    // ── Remove o carregando - não está mais em uso.
    removerCarregando()
    let dados = await obterArmazenamento(['rota_dadosTriagemInicial', 'rotapje_execucaoAtual'])
    let execucaoAtual = dados?.rotapje_execucaoAtual
    removerArmazenamento('rota_dadosTriagemInicial')
    let dadosTriagem = dados?.rota_dadosTriagemInicial
    if (dadosTriagem == 'Processo não está na CON1'){
        criaTitulo({
            id: 'tituloErro',
            ancestral: 'rota_corpo',
            texto: dadosTriagem + '. Este assistente funciona apenas para processos na CON1.'
        })
        return
    }
    let timeline = dadosTriagem?.timeline || []
    let idProc = dadosTriagem?.processo?.id
    let numProc = dadosTriagem?.processo?.numero
    let orgaoJulgador = dadosTriagem?.processo?.orgaoJulgador?.id
    let juizSimetriaPeloGig = dadosTriagem?.juizSimetriaPeloGig
    let requisicaoSalas = await requisicoesAssistente({requisicao: 'comum', complemento: '/salasaudiencias?idOrgaoJulgador=' + orgaoJulgador})
    let salas = requisicaoSalas.sucesso ? requisicaoSalas?.dados : []
    let salaIdentificada = juizSimetriaPeloGig ? salas.find(s=> normalizar(s.nome).includes(normalizar(juizSimetriaPeloGig))) : null
    console.log('%c[Rota PJE]%c dadosTriagem' + JSON.stringify(dadosTriagem), LOG.info, 'color:inherit', dadosTriagem)
    // ── Bloco: inicial ────────────────────────────────────────
    let bloco = 'inicial'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Triagem Inicial', ancestral: idg(tarefaNome, bloco) })
    criaTextoQueAbrePassandoOMouse({
        id: idg(tarefaNome, bloco, 'instrucao_longa'),
        texto: `Passe o mouse para ver a instrução completa da tarefa.
Clique para fixar/desafixar.`,
        textoBox: `Como utilizar este assistente:
	- Anote no campo abaixo o que precisar. Esta anotação é local, e será perdida ao fechar a janela.
	- O assistente traz informações que podem ser confrontadas com o processo lado a lado. Passe o mouse e clique no box para fixar as informações e fazer a confrontação.
Confronte a petição inicial com os dados da autuação no sistema:
	- As partes estão devidamente cadastradas? Há partes mencionadas na petição inicial que não constam da autuação ou vice-versa?
	- Todas as partes estão com CPF/CNPJ corretos?
	- Os endereços das partes na autuação conferem com os endereços da petição inicial? Todos têm CEP cadastrado?
	- O valor da causa na autuação confere com o valor que consta da petição inicial?
	- Verifique se o Rito está correto, principalmente em casos em que há Órgãos Públicos cadastrados. 
	- Alguma das reclamadas está em zona rural ou área não atendida pelos Correios? Qual?
Para fazer essa conferência de maneira mais rápida, utilize este assistente assim:
Passe o mouse para abrir os dados da autuação, e CLIQUE no box. Isso fixará os dados. Com a petição inicial ao lado, faça a conferência.
Na petição inicial, verifique:
	- Há pedidos ilíquidos?
	- Há pedidos no rol final sem a respectiva fundamentação (causa de pedir)?
	- Há causa de pedir na fundamentação sem o respectivo pedido no rol final?
	- Há pedidos ilíquidos (sem valor estimado)?
    - Há pedido de perícia?
Verificação dos documentos:
	- O reclamante juntou seus documentos pessoais?
	- Há procuração/substabelecimento?
Após a conferência de todos os itens, utilize os botões para tomar as providências necessárias quanto à retificação da autuação ou minuta de despacho para determinar a retificação pelo reclamante.
Caso esteja tudo certo, utilize o bloco de designação de audiência para designar a audiência, despachar ou certificar, intimar as partes, se o caso, e colocar o GIG de acompanhamento.`,
        ancestral: idg(tarefaNome, bloco)
    })
    criaInputAnotacao({ id: idg(tarefaNome, bloco, 'anotacao'), placeholder: 'Utilize este campo para suas anotações. As informações não serão salvas e não aparecerão em lugar algum.', ancestral: idg(tarefaNome, bloco) })

    // ── Bloco: autuacao ───────────────────────────────────────
    bloco = 'autuacao'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Autuação/Petição Inicial/Documentos', ancestral: idg(tarefaNome, bloco) })
    criaTextoQueAbrePassandoOMouse({
        id: idg(tarefaNome, bloco, 'dados_das_partes'),
        texto: `Passe o mouse para ver os dados das partes.
Clique para fixar/desafixar.`,
        textoBox: `Dados das partes:
${formatarPartes(dadosTriagem?.partes)}`,
        ancestral: idg(tarefaNome, bloco)
    })
    criaTexto({
        id: idg(tarefaNome, bloco, 'instrucao_curta'),
        texto: `Verifique os dados da autuação, se estão corretos e correspondem à petição inicial.
    Tenha atenção aos seguintes pontos:
        - Documentos das partes;
        - Endereços (CEP, zona rural ou área não atendida pelos Correios);
        - Valor da causa;
        - Rito (atenção especial a casos com Órgãos Públicos);
        - Pedidos (líquidos/ilíquidos);`,
        ancestral: idg(tarefaNome, bloco)
    })
    criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'retificar_partes'),
        texto: 'Retificar autuação: partes',
        ancestral: idg(tarefaNome, bloco),
        acao: () => enviar('retificaAutuacao', 'abrirAba', {idProc, numProc, parametro: 'partes'})
    })
    criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'retificar_rito'),
        texto: 'Retificar autuação: rito',
        ancestral: idg(tarefaNome, bloco),
        acao: () => enviar('retificaAutuacao', 'abrirAba', {idProc, numProc, parametro: 'Dados Iniciais'})
    })
    criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'retificar_assuntos'),
        texto: 'Retificar autuação: assuntos',
        ancestral: idg(tarefaNome, bloco),
        acao: () => enviar('retificaAutuacao', 'abrirAba', {idProc, numProc, parametro: 'Assuntos'})
    })
    criaBotaoAzul({
        id: idg(tarefaNome, bloco, 'retificar_cem_por_cento'),
        texto: 'Alternar Juízo 100% digital',
        ancestral: idg(tarefaNome, bloco),
        acao: () => enviar('retificaAutuacao', 'alternar100', {idProc, numProc, parametro: 'alternar'})
    })
    criaBotaoLaranja({
        id: idg(tarefaNome, bloco, 'despacho_emenda_retificacao'), 
        texto: 'Despacho: retificar autuação/emendar a inicial', 
        ancestral: idg(tarefaNome, bloco), 
        acao: async () => {
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            enviar('tarefa', 'movimentar', {idProc, numProc, parametro: {
                destino: 'Despacho', opcoes: ''
            }})
        }
    })

    // ── Bloco: designa-audiencia ──────────────────────────────
    bloco = 'designa_audiencia'

    criaDiv({ id: idg(tarefaNome, bloco), ancestral: 'rota_corpo' })
    criaTitulo({ id: idg(tarefaNome, bloco, 'titulo'), texto: 'Designação de audiência', ancestral: idg(tarefaNome, bloco) })
    console.log('%c[Rota PJE]%c Juiz: ' + dadosTriagem?.juizSimetriaPeloGig, LOG.teste, 'color:inherit')
    console.log('%c[Rota PJE]%c dados: ' + JSON.stringify(dadosTriagem?.sala), LOG.teste, 'color:inherit')
    console.log('%c[Rota PJE]%c dados: ' + JSON.stringify(dadosTriagem?.horariosVagos), LOG.teste, 'color:inherit')

    criaTexto({
        id: idg(tarefaNome, bloco, 'texto'),
        texto: dadosTriagem?.juizSimetriaPeloGig
            ? `A extensão identificou a sala a seguir. Altere no menu abaixo, se necessário.`
            : 'Não foi identificada sala. Escolha a sala adequada no menu abaixo.',
        ancestral: idg(tarefaNome, bloco)
    })
    console.log('%c[Rota PJE]%c dadosTriagem?.salas: ' + JSON.stringify(dadosTriagem?.salas), LOG.rosa, 'color:inherit')
    let opcoesSalas = [
        { valor: null, texto: 'Selecione a sala.' },
        ...(salas ?? []).map(sala => ({
            valor: sala.id,
            texto: sala.nome,
        })),
    ]

    let salaIdentificadaId =
        juizSimetriaPeloGig &&
        opcoesSalas.some(o => o.valor === salaIdentificada?.id)
            ? salaIdentificada?.id
            : null

    criaMenuSuspenso({
        id:        idg(tarefaNome, bloco, 'menu_suspenso_juizes'),
        opcoes:    opcoesSalas,
        valorInicial: juizSimetriaPeloGig
            ? salaIdentificada?.id   // id, não .nome
            : undefined,
        placeholder: 'Escolha a sala adequada.',
        ancestral: idg(tarefaNome, bloco),
    })
    // ATENÇÃO: assume que criaMenuSuspenso cria (ou expõe) um <select> com esse id.
    // Se o componente devolver outra coisa (wrapper, elemento custom, etc.), ajustar aqui.
    let selectSala = document.getElementById(idg(tarefaNome, bloco, 'menu_suspenso_juizes'))

    criaSubTitulo({
        id: idg(tarefaNome, bloco, 'subtitulo_link_da_audiencia'),
        texto: 'Link da audiência',
        ancestral: idg(tarefaNome, bloco)
    })
    criaBotaoComInputAzul({
        id: idg(tarefaNome, bloco, 'salvar_link_da_audiencia'),
        idInput: idg(tarefaNome, bloco, 'input_link_da_audiencia'),
        texto: 'Salvar link',
        textoEmCima: 'Digite abaixo o link da audiência para preenchimento automático no momento da designação e despacho. O link agora é salvo relacionado ao JUIZ, portanto, vários links podem ser salvos, basta alterar o juiz no menu acima.',
        ancestral: idg(tarefaNome, bloco),
        acao: () => salvaLinkDaAudiencia(idg(tarefaNome, bloco, 'salvar_link_da_audiencia'))
    })
    //let linkSalvo = await obterArmazenamento(['rotapje_triagem_inicial_linkDaAudiencia'])
    //let salaAtual = normalizar(document.getElementById('rotapje_triagem_inicial_designa_audiencia_menu_suspenso_juizes-texto').textContent)
    //let link = linkSalvo?.rotapje_triagem_inicial_linkDaAudiencia?.[salaAtual] || ''
    //let inputLinkAudiencia = document.getElementById(idg(tarefaNome, bloco, 'input_link_da_audiencia'))
    //if (inputLinkAudiencia) {
    //    inputLinkAudiencia.placeholder = 'digite aqui o link do zoom'
    //    if (link) {
    //        inputLinkAudiencia.value = link
    //        inputLinkAudiencia.placeholder = ''
    //    }
    //}
    
    criaSubTitulo({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'subtitulo'),
        texto: 'Ações conjuntas',
        ancestral: idg(tarefaNome, bloco)
    })
    
    criaDivExecucao({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas'),
        idColuna: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        idBotaoExecutar: idg(tarefaNome, bloco, 'acoes_conjuntas', 'executar'), 
        acaoBotaoExecutar: () => /*alert('Em desenvolvimento'), */triagemDesignarAudienciaAcoesConjuntas('designa_audiencia'),
        ancestral: idg(tarefaNome, bloco)
    })
    

    criaTextoQueAbrePassandoOMouse({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'instrucao'),
        texto: 'Como usar este bloco? Passe o mouse. Clique para fixar/desafixar.',
        textoBox: 'Se você deseja fazer apenas uma das ações, clique no botão azul ou laranja correspondente. Você pode, também, selecionar os checkbox que deseja, e as ações serão executadas uma após a outra ao clicar no botão laranja Executar ao lado.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna')
    })

    await criaBotaoLaranjaComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'cancelar'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'cancelar', 'checkbox'),
        texto: 'Cancela audiência designada.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        acao: async () => {
            await armazenar({observadorAcoes: null})
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            enviar('detalhe', 'cancelarAudiencia', {confirmar: true, observadorAcoes: 'cancelarAudiencia'})
            await observador('cancelarAudiencia')
        },
        salvar: true
    })

    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'cancelar', 'checkbox'), 'cancelarAudiencia')
    

    // Container vazio: preenchido/atualizado por renderizarHorariosVagos() com os botões de horário + linha manual.
    criaDiv({ id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'lista_horarios'), ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna') })
    
    
    await criaBotaoLaranjaComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho', 'checkbox'),
        texto: 'Despachar designando.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        acao: async () => {
            await armazenar({observadorAcoes: null})
            let temAudiencia = await verificaSeTemAudienciaMarcada(idProc)
            if (!temAudiencia){
                erroNaTelaDetalhes('Não há audiências marcadas.', 4)
                return
            }
            let modelo = definirModeloEscolhido() || await modeloPorTipoDeAudiencia('despacho', temAudiencia?.tipo?.descricao) 
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            console.log('%c[Rota PJE]%c modelo' + JSON.stringify(modelo), LOG.aviso, 'color:inherit')
            enviar('tarefa', 'despachar', {idProc, numProc, parametro: {
                destino: 'Despacho', 
                opcoes: {
                    'Elaborar despacho':{modelo, descricao: 'Despacho - Designação de audiência'}
                },
                observadorAcoes: 'despachar',
                assinar: true,
                fechar: true
            }})
            await observador('despachar')
            //comandar(['triagem_inicial_despachar'], [{tipo: 'triagem_inicial_despachar_designacao', modelo}])
        },
        grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_despacho_ou_certidao'),
        salvar: true
    })

    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho', 'checkbox'), 'despachar')
    await criaBotaoLaranjaComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho', 'redesigna'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho', 'redesigna', 'checkbox'),
        texto: 'Despachar REDESIGNAÇÃO - MODELO SIMPLES DE REDESIGNAÇÃO.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        acao: async () => {
            await armazenar({observadorAcoes: null})
            let temAudiencia = await verificaSeTemAudienciaMarcada(idProc)
            if (!temAudiencia){
                erroNaTelaDetalhes('Não há audiências marcadas.', 4)
                return
            }
            enviar('tarefa', 'despachar', {idProc, numProc, parametro: {
                destino: 'Despacho', 
                opcoes: {
                    'Elaborar despacho':{modelo: 'SCBAU_TI_REDESIGNA', descricao: 'Despacho - Redesignação de audiência'}
                },
                observadorAcoes: 'despachar',
                assinar: true,
                fechar: true
            }})
            //comandar(['triagem_inicial_despachar'], [{tipo: 'triagem_inicial_despachar_redesignacao', modelo}])
        },
        grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_despacho_ou_certidao'),
        salvar: true
    })
    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'despacho', 'redesigna', 'checkbox'), 'despachar')
    await criaBotaoLaranjaComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'certidao'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'certidao', 'checkbox'),
        texto: 'Certificar a designação, intimar e encaminhar para aguardando audiência.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'), 
        acao: async () => {
            let temAudiencia = await verificaSeTemAudienciaMarcada(idProc)
            if (!temAudiencia){
                erroNaTelaDetalhes('Não há audiências marcadas.', 4)
                return
            }
            let modeloIntimacao = definirModeloEscolhido() || await modeloPorTipoDeAudiencia('intimacao', temAudiencia?.tipo?.descricao) 
            let certidao = await defineCertidao('designacao')
            console.log('%c[Rota PJE]%c certidao' + JSON.stringify(certidao), LOG.info, 'color:inherit')
            await armazenar({observadorAcoes: null})
            enviar('anexar_documentos', 'certificar', {idProc, assinar: true, observadorAcoes: 'certificar', ...certidao})
            await observador('certificar')
            await armazenar({observadorAcoes: null})
            enviar('comunicacoes_e_expedientes', 'intimar', {idProc, tipoExpediente: 'Notificação inicial', descricao: 'Notificação - designação de audiência', modelo: modeloIntimacao, garantirPolos: 'partes', assinar: true, observadorAcoes: 'intimar'})
            await observador('intimar')
            await armazenar({observadorAcoes: null})
            enviar('tarefa', 'movimentar', {idProc, parametro:{
                destino: 'Aguardando audiência', 
                opcoes: '',
                observadorAcoes: 'movimentar',
                fechar: true
            }})
            await observador('movimentar')
            //alert('Observador chegou')
            //comandar(['triagem_inicial_certidao'], [{tipo: 'triagem_inicial_certificar_designacao', modelo, idProc}])
        },
        grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_despacho_ou_certidao'),
        salvar: true
    })
    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'certidao', 'checkbox'), 'movimentar')
    await criaBotaoLaranjaComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'certificar_link_e_intimar'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'certificar_link_e_intimar', 'checkbox'),
        texto: 'Certificar novo link e intimar.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        acao: async () => {
            let certidao = await defineCertidao('novoLink')
            if (!certidao) {
                return
            }
            await armazenar({observadorAcoes: null})
            let inputLink = document.getElementById(idg(tarefaNome, bloco, 'input_link_da_audiencia'))
            let link = inputLink?.value
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            enviar('anexar_documentos', 'certificar', {idProc, assinar: true, observadorAcoes: 'certificar', ...certidao})
            await observador('certificar')
            //comandar(['triagem_inicial_certidao'], [{tipo: 'triagem_inicial_certificar_novo_link_e_intimar', link: link, idProc}])
        },
        grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_despacho_ou_certidao'),
        salvar: true
    })
    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'certificar_link_e_intimar', 'checkbox'), 'certificar')
    
    await criaBotaoAzulComCheckBox({
        id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'gig'),
        idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'gig', 'checkbox'),
        texto: 'Colocar GIG de acompanhamento.',
        ancestral: idg(tarefaNome, bloco, 'acoes_conjuntas', 'coluna'),
        acao: async () => {
            await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
            // ({tipoAtividade = '', dataPrazo = null, dias = null, responsavel = '', observacao = '', salvar = false, corridosOuUteis = 'diasUteis', destaque = false, hoje = false, clicarEmNovaAtividade = true, dataInicio = '', soma = false})
            let armazenamento = await obterArmazenamento('rotapje_usuario')
            let {rotapje_usuario} = armazenamento || ''
            let gig = {
                tipoAtividade: 'Audiência',
                dias: 10,
                responsavel: rotapje_usuario?.nome,
                observacao: 'Triagem Inicial - em ' + new Date().toLocaleDateString(),
                salvar: true,
                observadorAcoes: 'gig'
            }
            enviar('detalhe', 'inserirGig', gig)//comandar(['triagem_inicial_detalhes'], [{tipo: 'triagem_inicial_gig_acompanhamento'}])
        },
        salvar: true
    })
    setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'gig', 'checkbox'), 'gig')
    
    
    //let checkBoxGig = document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'gig', 'checkbox'))
    //if (checkBoxGig) checkBoxGig.click()

    // ── Renderização (e re-renderização) dos horários vagos ───
    //
    // Preenche o container criado como stub vazio mais acima:
    //   acoes_conjuntas/lista_horarios — aviso (se não houver horário),
    //   botões de horário e a linha "designar manualmente", todos dentro
    //   de 'coluna', pois a opção manual também precisa participar do
    //   "Executar" (grupo_designacao).
    // Pode ser chamada de novo (troca de sala) sem duplicar nada, pois sempre limpa antes de recriar.
    

    await renderizarHorariosVagos(salaIdentificada?.id)

    // ── Troca de sala: pede novos horários e re-renderiza só a lista acima ──
    selectSala?.addEventListener('change', async () => {
        // criaMenuSuspenso não é um <select> nativo — é uma div sem noção de "disabled".
        // pointer-events: none bloqueia clique no "botão" e na lista (ambos filhos do container),
        // evitando que o usuário troque de sala de novo antes da resposta da 1ª troca voltar.
        selectSala.style.pointerEvents = 'none'
        selectSala.style.opacity = '0.6'
        document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'lista_horarios'))?.style.setProperty('opacity', '0.5')
        
        await renderizarModelos(selectSala.value)
        await renderizarHorariosVagos(selectSala.value)
        if (selectSala) {
            selectSala.style.pointerEvents = ''
            selectSala.style.opacity = '1'
        }
        document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'lista_horarios'))?.style.setProperty('opacity', '1')

        //comandar(['triagem_inicial_atualiza_horarios_vagos'], [{ salaId: selectSala.value, salas: dadosTriagem?.salas }])
    })

    //NAVEGADOR.storage.onChanged.addListener(async (mudancas) => {
    //    if (!mudancas['atualizaHorariosVagos']) return
    //    let dadosAtualizados = await obterArmazenamento(['atualizaHorariosVagos'])
    //    //removerArmazenamento('atualizaHorariosVagos')
    //    await renderizarHorariosVagos(dadosAtualizados)
    //    if (selectSala) {
    //        selectSala.style.pointerEvents = ''
    //        selectSala.style.opacity = '1'
    //    }
    //    document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'lista_horarios'))?.style.setProperty('opacity', '1')
    //})
    let loteChave = 'loteTramitar'
    let loteArmazenamento = await obterArmazenamento(loteChave) || false
    let loteTramitar = loteArmazenamento[loteChave] || false


    let armazenamentoUsuario = await obterArmazenamento('rotapje_usuario') || {}
    let usuario = armazenamentoUsuario?.rotapje_usuario || ''
    console.log('%c[Rota PJE]%c usuario: ' + JSON.stringify(usuario), LOG.info, 'color:inherit')
    if (normalizar(usuario?.nome).includes('gustavo mariano coutinho de souza')) {
        let botaoLote = criaBotaoAzul({
            id: idg(tarefaNome, 'tramitaEmLote', 'botao'),
            ancestral: 'rota_corpo',
            texto: 'Tramitar em lote',
            acao: async () => {
                loteTramitar = await alternaTramitacaoEmLote(loteTramitar)
            }
        })
        botaoLote.style.background = '#c1121f'
        botaoLote.style.width = '100%'
        _ui_hoverBotao(botaoLote, '#c1121f', '#780000')
        criaTooltip({
            id: idg(tarefaNome, 'tramitaEmLote', 'tip'),
            texto: 'Tramita em lote executando as ações que estão selecionadas no botão "Executar todas"',
            elemento: botaoLote
        })
    }
    
    let idUsuario = idg(tarefaNome, 'usuario')
    
    criaTexto({
        id: idUsuario + '_instrucao',
        ancestral: 'rota_corpo',
        texto: 'Insira abaixo os modelos de despacho e SALVE para posterior uso.\nO modelo selecionado será utilizado no despacho de designação ou na intimação.'
    })
    let inputsUsuario = []
    
    criaDiv({
        id: idUsuario + '_div',
        ancestral: 'rota_corpo'
    })
    
    await renderizarModelos()

    await clicarNaPeticaoInicialEAnexos(timeline)
    
    
    if (loteTramitar) {
        document.getElementById(idg(tarefaNome, 'tramitaEmLote', 'botao')).textContent = 'Parar Tramitação em Lote'
        document.getElementById(idg(tarefaNome, 'tramitaEmLote', 'tip') + '-tip').textContent = 'Cancelará a tramitação em lote, mas o processo atual irá até o fim.'
        document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'executar')).click()
        
        
    }
    
    



    console.log('%c[Rota PJE]%c blocos criados', LOG.teste, 'color:inherit')
    
    async function triagemDesignarAudienciaAcoesConjuntas() {

        let bloco = document.getElementById('rotapje_triagem_inicial_designa_audiencia_acoes_conjuntas_coluna')
        let divsComBotao = [...bloco.querySelectorAll('div')].filter(d=> d.querySelector('button'))
        let divsComCheckMarcado = divsComBotao.filter(d=> d.querySelector('div').dataset.marcado == 1)
        for (let div of divsComCheckMarcado){
            let observadorCheck = div.querySelector('div').dataset.observador || null
            console.log('%c[Rota PJE]%c observador' + JSON.stringify(observadorCheck), 'background:#ffb730;color:black', 'color:inherit')
            //continue
            if (!observadorCheck) continue
            div.querySelector('button').click()
            await observador(observadorCheck)
            await suspender()
        }
        if (loteTramitar) {
            let texto = document.querySelector('#nav-posicao.assistente-posicao').textContent
            let numeros = texto.split('/').map(d => Number(d.trim()))
            if (numeros[0] == numeros[1]) {
                document.getElementById('rotapje_triagem_inicial_tramitaEmLote_botao').click()
                return
            }
            document.getElementById('proximo').click()
            return
        }
    }

    async function alternaTramitacaoEmLote(loteTF) {
        loteTF = !loteTF
        let id = idg('triagem_inicial', 'tramitaEmLote')
        let botao = document.getElementById(id + '_botao')
        let tip = document.getElementById(id + '_tip-tip')
        await armazenar({loteTramitar: loteTF})
        if (loteTF){
            botao.textContent = 'Parar Tramitação em Lote'
            tip.textContent = 'Cancelará a tramitação em lote, mas o processo atual irá até o fim.'
            document.getElementById(idg('triagem_inicial', 'designa_audiencia', 'acoes_conjuntas', 'executar')).click()
        } else {
            botao.textContent = 'Tramitar em lote'
            tip.textContent = 'Tramita em lote executando as ações que estão selecionadas no botão "Executar todas"'
        }
        return loteTF
    }

    async function clicarNaPeticaoInicialEAnexos(timeline) {
        let peticaoInicial = timeline.find(d=> normalizar(d.titulo).includes('peticao inicial'))
        if (!peticaoInicial) return
        peticaoInicial.observadorAcoes = 'clicarPeticaoInicial'
        await armazenar({observadorAcoes: null})
        enviar('detalhe', 'clicarEmDocumento', peticaoInicial)
        await observador('clicarPeticaoInicial')
        if (!peticaoInicial.anexos) return
        await armazenar({observadorAcoes: null})
        peticaoInicial.soAnexo = true
        enviar('detalhe', 'clicarEmDocumento', peticaoInicial)
        await observador('clicarPeticaoInicial')
    }

    async function defineCertidao(opcao) {
        let texto = ''
        if (opcao == 'novoLink'){
            let busca = await requisicoesAssistente({requisicao: 'processo', id: idProc, complemento: '/audiencias?status=M'})
            if (!busca.sucesso) {erroNaTelaDetalhes('Ocorreu um erro. Verifique se está conectado ao PJE.'); return}
            if (!busca?.dados?.length) {erroNaTelaDetalhes('Não há audiências marcadas'); return}
            let sala = busca?.dados?.[0]?.salaFisica?.nome || ''
            console.log('%c[Rota PJE]%c sala' + JSON.stringify(sala), 'background:#ffb730;color:black', 'color:inherit')
            let armazenamento = await obterArmazenamento(['rotapje_triagem_inicial_linkDaAudiencia'])    
            console.log('%c[Rota PJE]%c armazenamento' + JSON.stringify(armazenamento), 'background:#ffb730;color:black', 'color:inherit')
            let link = armazenamento?.rotapje_triagem_inicial_linkDaAudiencia?.[normalizar(sala)] || null
            if (!link) {erroNaTelaDetalhes('Não há link para certificar. Verifique se foi salvo.', 4); return}
            texto = '<p>Certifico o link da audiência, conforme segue:</p><p>' + link + '</p>'
        }
        if (opcao == 'designacao'){
            return {modelo: 'SCBAU_TI_CERT', descricao: 'Certidão de designação de audiência'}
        }
        if (opcao == 'novoLink'){
            return {descricao: 'Certidão - novo link da audiência designada', texto}
        }
    }

    function definirModeloEscolhido(){
        let divUsuario = document.getElementById('rotapje_triagem_inicial_usuario_div')
        let marcado = [...divUsuario.querySelectorAll('div')].find(d => d.querySelector('div')?.dataset.marcado == 1) || null
        let modelo = marcado ? marcado.querySelector('input').value || null : null
        return modelo
    }

    async function modeloPorTipoDeAudiencia(opcao = 'despacho', tipo) {
        let tiposAudienciaDespacho = {
                'Inicial por videoconferência': 'SCBAU_TI_INI_ORD',
                'Inicial por videoconferência (rito sumaríssimo)': 'SCBAU_TI_INI_SUM',
                'Una por videoconferência (rito sumaríssimo)': 'SCBAU_TI_INI_UNA',
            }
        let tiposAudienciaIntimacao = {
            'Inicial por videoconferência': 'SCBAU_TI_NOT_INI',
            'Inicial por videoconferência (rito sumaríssimo)': 'SCBAU_TI_NOT_INI',
            'Una por videoconferência (rito sumaríssimo)': 'SCBAU_TI_NOT_UNA',
        }
        if (opcao == 'despacho'){
            let modelo = tiposAudienciaDespacho?.[tipo] || 'SCBAU_TI_INI_ORD'
            return modelo
        }
        if (opcao == 'intimacao'){
            let modelo = tiposAudienciaIntimacao?.[tipo] || 'SCBAU_TI_INI_ORD'
            return modelo
        }

        //
    }

    async function salvaLinkDaAudiencia(idBotao) {
        let armazenamento = await obterArmazenamento('rotapje_triagem_inicial_linkDaAudiencia') || {}
        let links = armazenamento?.rotapje_triagem_inicial_linkDaAudiencia || {} 
        let inputLinkAudiencia = document.getElementById(idg(tarefaNome, 'designa_audiencia', 'input_link_da_audiencia'))
        let linkSalvar = inputLinkAudiencia.value
        let sala = normalizar(document.getElementById('rotapje_triagem_inicial_designa_audiencia_menu_suspenso_juizes-texto').textContent)
        links[sala] = linkSalvar
        if (linkSalvar){
            await armazenar({ rotapje_triagem_inicial_linkDaAudiencia: links })
            let botao = document.getElementById(idBotao)
            botao.textContent = 'Link Salvo ☑️'
            trocarCorDoBotao(botao, 'verde')
            await suspender(2000)
            botao.textContent = 'Salvar link'
            trocarCorDoBotao(botao, 'azul')
        } else {
            await armazenar({ rotapje_triagem_inicial_linkDaAudiencia: links })
            let botao = document.getElementById(idBotao)
            botao.textContent = 'Link Removido ❌'
            trocarCorDoBotao(botao, 'vermelho')
            await suspender(2000)
            botao.textContent = 'Salvar link'
            trocarCorDoBotao(botao, 'azul')
        }
    }

    function setarObservadorNoCheck(idCheck, observador){
        document.getElementById(idCheck).dataset.observador = observador
    }

    async function renderizarHorariosVagos(idSala) {
        console.log('%c[Rota PJE]%c idSala' + JSON.stringify(idSala), LOG.info, 'color:inherit')
        let sala = salas.find(s => s?.id == idSala) || null
        let horariosVagos = []
        if(sala) {
            let requisicaoHorarios = await requisicoesAssistente({requisicao: 'comum', complemento: '/pautasaudiencias/horariosvagos?idSalaFisica=' + idSala})
            if (requisicaoHorarios.sucesso) horariosVagos = requisicaoHorarios?.dados
        }
        let idLista = idg(tarefaNome, bloco, 'acoes_conjuntas', 'lista_horarios')
        let containerLista = document.getElementById(idLista)
        containerLista.innerHTML = ''
        if (!horariosVagos?.length) {
            criaTexto({
                id: idg(tarefaNome, bloco, 'sem_horario'),
                texto: sala ? `Não foram encontrados horários vagos para esta sala. Utilize a opção abaixo para designar manualmente a audiência.` : `Não há sala selecionada.`,
                ancestral: idLista
            })
        }
        let checkBoxPreMarcadoTipoAudiencia = false
        let i = 0
        if (horariosVagos?.length) {
            let horarioInicialPreMarcar = ''
            for (i; i < horariosVagos.length; i++) {
                let horario = horariosVagos[i]
                let horarioInicial = new Date(horario.horarioInicial)
                let horarioInicialBotao = `${horario.descricaoTipoAudiencia} - ${horarioInicial.toLocaleDateString('pt-BR')} às ${horarioInicial.getHours()}h${String(horarioInicial.getMinutes()).padStart(2, '0')}`
                let processo = numProc
                horario.processo = processo
                horario.nomeDaSala = sala?.nome
                let linha = await criaBotaoAzulComCheckBox({
                    id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i),
                    idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i, 'checkbox'),
                    texto: horarioInicialBotao,
                    ancestral: idLista,
                    acao: async () => {
                        console.log('%c[Rota PJE]%c 387' + JSON.stringify(387), 'background:#ffb730;color:black', 'color:inherit', horario)
                        await armazenar({observadorAcoes: null})
                        await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
                        enviar('pautaAudiencias', 'designarAudienciaAutomaticamente', horario)
                        await observador('designarAudienciaAutomaticamente')
                        //comandar(['triagem_inicial_designa_audiencia'], [{horario}])
                    },
                    grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_designacao'),
                    salvar: true
                })
                setarObservadorNoCheck(idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i, 'checkbox'), 'designarAudienciaAutomaticamente')
                linha.dataset.horario = JSON.stringify(horario)
                if (document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i, 'checkbox'))?.dataset.marcado == 1) {
                    console.log('%c[Rota PJE]%c 333 aqui: ' + JSON.stringify(333), LOG.info, 'color:inherit')
                    checkBoxPreMarcadoTipoAudiencia = true
                }
                if (horario.descricaoTipoAudiencia.includes('Inicial')) horarioInicialPreMarcar = i
            }
            //if (!checkBoxPreMarcadoTipoAudiencia){
            //    console.log('%c[Rota PJE]%c 336 aqui: ' + JSON.stringify(336), LOG.info, 'color:inherit')
            //    let checkBox = document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + horarioInicialPreMarcar, 'checkbox'))
            //    if (checkBox) checkBox.click()
            //}
            
        }

        // Opção "manual" sempre presente, sempre como linha com checkbox do
        // grupo_designacao — assim ela sempre participa do "Executar",
        // exista ou não horário vago disponível pra sala escolhida.
        let linhaManual = await criaBotaoAzulComCheckBox({
            id: idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i),
            idCheckbox: idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i, 'checkbox'),
            texto: 'Designar audiência manualmente em outra sala/horário',
            ancestral: idLista,
            acao: async () => {
                await removerArmazenamento('rota_acoes_conjuntas_triagem_inicial_em_andamento')
                enviar('pautaAudiencias', 'designarAudienciaManual', {processo: numProc, nomeDaSala: sala?.nome})
            },
            grupo: idg(tarefaNome, bloco, 'acoes_conjuntas', 'grupo_designacao'),
            salvar: true
        })
        linhaManual.dataset.horario = JSON.stringify({tipo: 'manual', processo: numProc, sala: sala?.nome, link: document.getElementById(idg(tarefaNome, bloco, 'input_link_da_audiencia')).value})

        // Sem horário vago, a manual é a única opção — pré-marca ela.
        //if (!horariosVagos?.length && !checkBoxPreMarcadoTipoAudiencia) {
        //    let checkBoxManual = document.getElementById(idg(tarefaNome, bloco, 'acoes_conjuntas', 'horario' + i, 'checkbox'))
        //    if (checkBoxManual) checkBoxManual.click()
        //}
    }

    async function renderizarModelos() {
        let linkSalvo = await obterArmazenamento(['rotapje_triagem_inicial_linkDaAudiencia'])
        let salaAtual = normalizar(document.getElementById('rotapje_triagem_inicial_designa_audiencia_menu_suspenso_juizes-texto').textContent)
        let link = linkSalvo?.rotapje_triagem_inicial_linkDaAudiencia?.[salaAtual] || ''
        let inputLinkAudiencia = document.getElementById(idg(tarefaNome, bloco, 'input_link_da_audiencia'))
        if (inputLinkAudiencia) {
            inputLinkAudiencia.placeholder = 'digite aqui o link do zoom'
            inputLinkAudiencia.value = ''
            if (link) {
                inputLinkAudiencia.value = link
                inputLinkAudiencia.placeholder = ''
            }
        }
        document.getElementById(idUsuario + '_div').replaceChildren()
        let idInputs = []
        let modelosArmazenados = await obterArmazenamento(idUsuario) || {}
        let modelos = modelosArmazenados[idUsuario] || []
        let juizInput = normalizar(document.getElementById('rotapje_triagem_inicial_designa_audiencia_menu_suspenso_juizes-texto').textContent)
        let modelo = modelos.find(d=> d.juiz == juizInput) || {}
        let modelosSalvos = modelo?.modelosSalvos || []
        let idChecks = []
        for (let i = 0; i < modelosSalvos.length + 1; i++){
            let div = criaDiv({
                id: idUsuario + '_div_' + JSON.stringify(i),
                ancestral: idUsuario + '_div',
                rowColumn: 'row'
            })
            div.style.margin = '4px'
            await criaCheckBox({
                id: idUsuario + '_checkBox_' + JSON.stringify(i),
                ancestral: idUsuario + '_div_' + JSON.stringify(i),
                salvar: true
            })
            idChecks.push(idUsuario + '_checkBox_' + JSON.stringify(i))
            let idInput = idUsuario + '_input_' + JSON.stringify(i)
            let inputUsuario = criaInput({
                id: idInput,
                ancestral: idUsuario + '_div_' + JSON.stringify(i),
                placeholder: 'Insira o título do seu modelo aqui e clique em 💾 para salvar.'
            })
            inputUsuario.container.style.width = '100%'
            inputUsuario.value = modelosSalvos[i] || ''
            idInputs.push(idInput)
            let botaoSalvar = criaBotaoAzul({
                id: idUsuario + '_salvar_' + JSON.stringify(i),
                ancestral: idUsuario + '_div_' + JSON.stringify(i),
                texto: '💾',
                acao: async () => {
                    let conteudo = idInputs.map(d => document.getElementById(d).value.trim()).filter(v => v != '') || []
                    let indice = modelos.findIndex(d => d.juiz == juizInput)
                    if (indice == -1) {
                        let juiz = normalizar(document.getElementById('rotapje_triagem_inicial_designa_audiencia_menu_suspenso_juizes-texto').textContent)
                        modelos.push({ juiz, modelosSalvos: conteudo })
                    } else {
                        modelos[indice] = { ...modelos[indice], modelosSalvos: conteudo } // substitui
                    }
                    await armazenar({[idUsuario]: modelos})
                    renderizarModelos()
                }
            })
            botaoSalvar.style.marginBottom = 'inherit'
            botaoSalvar.style.padding = '0px 10px'
        }
        for (let id of idChecks){
            document.getElementById(id).addEventListener('click', () => alternaCheckBox(id, ...idChecks))
        }
        
    }

    async function verificaSeTemAudienciaMarcada(id) {
        let busca = await requisicoesAssistente({requisicao: 'processo', id, complemento: '/audiencias?status=M'})
        if(!busca.sucesso) return null
        return busca?.dados[0]
    }
    
}

async function tramitaEmLote(clicarProximo = false) {
    console.log('%c[Rota PJE]%c 489' + JSON.stringify(489), LOG.aviso, 'color:inherit')
    if (clicarProximo){
        let texto = document.querySelector('#nav-posicao.assistente-posicao').textContent
        let numeros = texto.split('/').map(d => Number(d.trim()))
        if (numeros[0] == numeros[1]) return
        document.getElementById('rota-btn-nav-proximo').click()
        return
    }
    let loteChave = 'loteTramitar'
    let loteArmazenamento = await obterArmazenamento(loteChave) || false
    let loteTramitar = loteArmazenamento[loteChave] || false
    await armazenar({[loteChave]: !loteTramitar})
    if(!loteTramitar){
        document.getElementById(idg('triagem_inicial', 'tramitaEmLote', 'botao')).textContent = 'Parar Tramitação em Lote'
        document.getElementById(idg('triagem_inicial', 'tramitaEmLote', 'tip') + '-tip').textContent = 'Cancelará a tramitação em lote, mas o processo atual irá até o fim.'
        document.getElementById(idg('triagem_inicial', 'designa_audiencia', 'acoes_conjuntas', 'executar')).click()
        NAVEGADOR.storage.onChanged.addListener(function ouvirTramitarEmLote(mudancas) {
            if (mudancas['rotapje_tramitarEmLoteClicarProximo']?.newValue === true) {
                NAVEGADOR.storage.onChanged.removeListener(ouvirTramitarEmLote)
                armazenar({ rotapje_tramitarEmLoteClicarProximo: false })
                tramitaEmLote(true)
            }
        })
    } else {
        document.getElementById(idg('triagem_inicial', 'tramitaEmLote', 'botao')).textContent = 'Tramitar em lote'
        document.getElementById(idg('triagem_inicial', 'tramitaEmLote', 'tip') + '-tip').textContent = 'Tramita em lote executando as ações que estão selecionadas no botão "Executar todas"'
    }
}

rotaRegistrarAcoes({
    'tramitarEmLote_clicarProximo':        async (p) => await tramitaEmLote(p),
})

// Auto-executa ao carregar o script
//triagem_assistente_iniciar()