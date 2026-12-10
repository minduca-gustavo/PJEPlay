async function pautaAudienciasAcoes(acao, parametros) {
    if (acao == 'designarAudienciaAutomaticamente'){
        designarAudiencia(parametros, 'automatico')
    }
    if (acao == 'designarAudienciaManual'){
        designarAudiencia(parametros, 'manual')
    }

    async function designarAudiencia(parametros, modo){
        let horario = modo === 'automatico' ? parametros : null
        let armazenamento = await obterArmazenamento(['rotapje_triagem_inicial_linkDaAudiencia'])
        let sala = parametros?.nomeDaSala
        let link = armazenamento?.rotapje_triagem_inicial_linkDaAudiencia?.[normalizar(sala)]
        console.log('%c[Rota PJE]%c link' + JSON.stringify(link), LOG.info, 'color:inherit')
        let processo = parametros?.processo

        let quadro = selecionar('pje-quadro-horarios-vagos').textContent
        
        await selecionarSala(sala)
        
        while(selecionar('pje-quadro-horarios-vagos').textContent == quadro){
            await suspender()
        }
        
        await suspender()
        
        if (modo == 'manual'){
            aguardarParaPreencher(processo, link)
            return
        }

        let {descricaoTipoAudiencia, horarioInicial} = horario

        console.log('%c[Rota PJE]%c horario' + JSON.stringify(horario), LOG.info, 'color:inherit')

        await clicarNoPrimeiroDiaDisponivel()

        await suspender()

        await aguardarElemento('button[mattooltip="Designar Audiência"]')

        await suspender()

        clicar('button[mattooltip="Designar Audiência"]')

        await aguardarElemento('mat-dialog-container')

        preencher('input[data-placeholder="Número do Processo"]', processo)
        
        await suspender()

        preencherCampoComEscolhaDeOpcao('mat-select[placeholder="Tipo da audiência"]', descricaoTipoAudiencia)
        
        await suspender()

        preencher('input[data-placeholder="Data da Audiência"]', new Date(horarioInicial).toLocaleDateString())
        
        await suspender()
        
        preencher('input[data-placeholder="Link"]', link)

        await suspender()
        
        preencher('input[data-placeholder="Horário de Início"]', horarioInicial.split('T')[1].slice(0,5))

        await suspender()

        let botaoConfirmar = [...selecionar('.container-botoes button', '', true)].find(d=> d.textContent.includes('Confirmar'))

        clicar(botaoConfirmar)

        await suspender()

        while(!normalizar(document.querySelector('mat-dialog-container')?.textContent).includes('designacao confirmada')){
            await suspender()
        }

        await suspender()

        await armazenar({observadorAcoes: acao})

        fecharEstaAba()

        //alert('pronto')
    }

    async function clicarNoPrimeiroDiaDisponivel() {
        await aguardarElemento('.cal-day-cell')
        await suspender()
        let celula = [...selecionar('.cal-day-cell', '', true)].find(d => d.textContent && !normalizar(d.querySelector('[aria-label]').textContent).includes('nao util'))
        clicar(celula)
    }

    async function aguardarParaPreencher(processo, link) {
        await aguardarElemento('mat-dialog-container')
        await aguardarElemento('input[data-placeholder="Número do Processo"]')
        await aguardarElemento('input[data-placeholder="Link"]')
        await suspender(500)
        if (processo) preencher('input[data-placeholder="Número do Processo"]', processo)
        await suspender()
        if (link) preencher('input[data-placeholder="Link"]', link)
        return
    }

    async function selecionarSala(sala){
        await aguardarElemento('mat-select')
        await suspender()
        let seletor = selecionar('mat-select')
        if (normalizar(seletor.textContent).includes(normalizar(sala))) return
        await preencherCampoComEscolhaDeOpcao('mat-select', sala)
        await suspender()        
    }
}