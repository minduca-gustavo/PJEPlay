async function certificarAcoes(acao, parametros){
    if (acao == 'certificarAudiencia'){
        certificarAudiencia(parametros.tipo)
    }
    if (acao == 'certificar'){
        certificar(parametros)
    }
}

async function certificarAudiencia(opcao = 'designacao') {
    let tipos = [
        {
            tipo: 'designacao',
            modelo: 'SCBAU_TI_CERT',
            descricao: 'Certidão de designação de audiência'
        },
        {
            tipo: 'novoLinkEIntimar',
            texto: 'Certifico o link da audiência, conforme segue:\n',
            descricao: 'Certidão - novo link da audiência designada'
        }
    ]
    let tipo = tipos.find(d=> d.tipo == opcao) || tipos[0]
    let idURL = location.href.match(/pjekz\/processo\/(\d+)\/documento\/anexar/)
    let id = idURL[1]
    let link = opcao == 'novoLinkEIntimar' ? await definirLink(id) : null
    let texto = tipo?.texto || null
    let modelo = tipo?.modelo || null
    let descricao = tipo?.descricao
    certificar({tipo: 'Certidão', texto, modelo, descricao, observadorAcoes: 'certificarAudiencia', assinar: true})
    

    async function definirLink(id) {
        let audienciasMarcadas  = await buscarAudienciasMarcadas(id) || {}
        let sala                = audienciasMarcadas?.salaFisica?.nome || ''
        if(!sala) return ''
        let armazenamento       = await obterArmazenamento(['rotapje_triagem_inicial_linkDaAudiencia'])
        let link                = armazenamento?.rotapje_triagem_inicial_linkDaAudiencia?.[normalizar(sala)] || ''
        return link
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

    if (texto){
        inserirTextoNoEditor('.area-conteudo[contenteditable]', texto)

        await suspender()
    }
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