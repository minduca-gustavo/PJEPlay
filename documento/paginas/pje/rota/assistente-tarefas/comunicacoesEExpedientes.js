async function intimarAcoes(acao, parametros){
    console.log('%c[Rota PJE]%c acao' + JSON.stringify(acao), LOG.info, 'color:inherit')
    console.log('%c[Rota PJE]%c parametros' + JSON.stringify(parametros), LOG.info, 'color:inherit')
    if (acao == 'intimar'){
        intimar(parametros)
    }
}

async function intimar({tipoExpediente = 'Intimação', tipoPrazo = null, valorPrazo = 5, tipoDocumento = null, descricao = null, modelo = null, texto = null, assinar = false, observadorAcoes = null, clicarEmPolo = [], garantirPolos = false, fechar = false}) {
    console.log('%c[Rota PJE]%c tipoPrazo' + JSON.stringify(tipoPrazo), LOG.info, 'color:inherit')
    
    let elementos = ['mat-select', 'mat-radio-group', '.pec-item-botoes-ato-agrupado']
    
    elementos.map(async (d) => await aguardarElemento(d))

    console.log('%c[Rota PJE]%c 16' + JSON.stringify(16), LOG.info, 'color:inherit')
    
    await suspender()
    
    preencherCampoComEscolhaDeOpcao('.mat-select-trigger', tipoExpediente)

    await aguardarElemento('.mat-radio-checked')

    await suspender()
    console.log('%c[Rota PJE]%c tipoPrazo' + JSON.stringify(tipoPrazo), LOG.info, 'color:inherit')
    if (tipoPrazo){
        let botao = [...selecionar('mat-radio-button', '', true)].find(d=> normalizar(d.textContent).includes(normalizar(tipoPrazo))).querySelector('input')
        clicar(botao)
        while(![...[...selecionar('mat-radio-button', '', true)].find(d=> normalizar(d.textContent).includes(normalizar(tipoPrazo))).classList].includes('mat-radio-checked')){
            await suspender()
        }
        await suspender()
    }

    if (valorPrazo){
        preencher('input[aria-label*="Prazo"]', valorPrazo)
        await suspender()
    }

    clicar('button[mattooltip^="Confeccionar ato"]')

    elementos = [
        'input[data-placeholder="Tipo de Documento"]',
        'input[data-placeholder="Descrição"]',
        'input[data-placeholder="Buscar modelos"]',
        '.area-conteudo[contenteditable]',
    ]

    elementos.map(async (d) => await aguardarElemento(d))

    await suspender()

    if (tipoDocumento){
        preencher('input[data-placeholder="Tipo de Documento"]', tipoDocumento)
        await suspender()
    }

    if(descricao){
        preencher('input[data-placeholder="Descrição"]', descricao)
        await suspender()
    }

    garanteFocoCampoCorretoEditor()

    await suspender()

    if(modelo){
        await digitarNoInput('input[data-placeholder="Buscar modelos"]', modelo)
        await suspender()
        await selecionarOpcaoDeModelo(modelo)
        await aguardarElemento('pje-dialogo-visualizar-modelo button[aria-label^="Inserir modelo"]')
        await suspender()
        clicar('pje-dialogo-visualizar-modelo button[aria-label^="Inserir modelo"]')
        await pje_aguardarMensagem('Modelo de documento inserido')
        await suspender()
    }

    if (texto){
        inserirTextoNoEditor('intimacao', texto)
        await suspender()
    }

    garantePontoAssinatura()

    await suspender()

    clicar('button[aria-label^="Finalizar minuta"]')

    await pje_aguardarMensagem('Ato elaborado com sucesso')

    await suspender()

    if (garantirPolos){
        let interceptados = interceptador_lerPartes() || null

        console.log('%c[Rota PJE]%c interceptados' + JSON.stringify(interceptados), LOG.info, 'color:inherit')

        //.pec-nome-parte-tabela-destinatarios

        if (interceptados){
            let cliques = []
            let conferencia = []
            for (let [chave, valor] of Object.entries(interceptados)){
                if(garantirPolos == 'partes' && chave == 'TERCEIROS') continue
                if(garantirPolos == 'passivo' && chave != 'PASSIVO') continue
                if(garantirPolos == 'ativo' && chave != 'ATIVO') continue
                for (let parte of valor){
                    conferencia.push({polo: chave, nome: parte?.nome})
                }
            }
            for (let parte of conferencia){
                let elementos = [...selecionar('.pec-nome-parte-tabela-destinatarios', '', true)]
                if (!elementos.some(d => normalizar(d.textContent).includes(normalizar(parte.nome).trim()))){
                    if (!cliques.some(d => d.includes(parte.polo))) cliques.push(parte.polo)
                }
            }
            for (let clique of cliques){
                let elementos = [...document.querySelectorAll('.pec-nome-parte-tabela-destinatarios')].length
                clicarNoBotaoQueContemOTermo(clique)
                await suspender()
                await aguardarElemento('mat-dialog-container')
                while([...document.querySelectorAll('.pec-nome-parte-tabela-destinatarios')].length == elementos){
                    await suspender()
                }
            }
            console.log('%c[Rota PJE]%c 114' + JSON.stringify(114), LOG.info, 'color:inherit', cliques)
        }
        await suspender()
    }

    if (clicarEmPolo.length){
        for (let clique of clicarEmPolo){
            let elementos = [...document.querySelectorAll('.pec-nome-parte-tabela-destinatarios')].length
            clicarNoBotaoQueContemOTermo(clique)
            await suspender()
            while([...document.querySelectorAll('.pec-nome-parte-tabela-destinatarios')].length == elementos){
                await suspender()
            }
        }
    }  

    await suspender()

    if (modelo || texto){
        clicar('button[mattooltip^="Salva os expedientes"]')
        await pje_aguardarMensagem('Salvo com sucesso')
        await suspender()
        if (assinar){
            clicar('button[aria-label^="Assinar ato"]')
            if (location.origin.includes('web-hm')){
                await aguardarElemento('mat-dialog-container')
            } else {
                await pje_aguardarMensagem('Expediente(s) assinado(s)')
            }
            if (observadorAcoes){
                await armazenar({observadorAcoes})
                await suspender()
                fecharEstaAba()
            }
        }
    }

    if (fechar) fecharEstaAba()

    // tipoExpediente = 'Intimação', tipoPrazo = null, valorPrazo = 5, 
    // tipoDocumento = null, descricao = null, modelo = null, texto = null, 
    // assinar = false, observadorAcoes = null, clicarEmPolo = [], 
    // garantirPolos = false

    console.log('%c[Rota PJE]%c 34' + JSON.stringify(34), LOG.info, 'color:inherit')

    await suspender()

    alert('passou')

    function clicarNoBotaoQueContemOTermo(termo){
        let botoes = [...document.querySelectorAll('.pec-polos-partes-processo button')]
        clicar(botoes.find(b=> normalizar(b.name).includes(normalizar(termo))))
    }

}