async function certificarAcoes(acao, parametros){
    if (acao == 'certificar'){
        certificar(parametros)
    }
}

async function certificar({texto = null, modelo = null, descricao = null, tipo = 'Certidão', assinar = false, observadorAcoes = null}) {
    await aguardarElemento('input[data-placeholder="Tipo de Documento"]')
    await aguardarElemento('input[data-placeholder="Descrição"]')
    await aguardarElemento('input[data-placeholder="Buscar modelos"]')
    await aguardarElemento('.area-conteudo[contenteditable]')
    
    await suspender()

    preencherCampoComEscolhaDeOpcao('input[data-placeholder="Tipo de Documento"]', tipo)

    await suspender()

    if (descricao) preencher('input[data-placeholder="Descrição"]', descricao)

    await suspender()

    if (modelo){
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
        inserirTextoNoEditor('.area-conteudo[contenteditable]', texto)

        await suspender()
    }

    if(texto || modelo){
        clicar('button[aria-label="Salvar"]')

        await suspender()

        await pje_aguardarMensagem('Minuta salva')
    }

    if (assinar){
        if(observadorAcoes) await armazenar({observadorAcoes})

        clicar('button[aria-label^="Assinar documento"]')

        if(location.origin.includes('web-hm')){
            await aguardarElemento('pje-resposta-assinatura')

            fecharEstaAba()
        }
    }
    
}