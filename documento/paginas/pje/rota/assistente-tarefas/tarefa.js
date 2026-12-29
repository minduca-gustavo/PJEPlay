async function tarefaAcoes(acao, parametros) {
    if (acao == 'despachar'){
        await despachar(parametros.parametro)
    }
    if (acao == 'devolverParaVaraDeOrigem'){
        await devolverParaVaraDeOrigem(parametros)
    }
    if (acao == 'movimentar'){
        let {destino, opcoes, observadorAcoes, fechar} = parametros.parametro
        await movimentar(destino, opcoes)
        if (observadorAcoes){
            await armazenar({observadorAcoes})
        }
        if (fechar){
            fecharEstaAba()
        }
    }
    if (acao == 'remeterSegundoGrau'){
        await remeterSegundoGrau(parametros.parametro)
    }

    async function despachar({destino, opcoes, observadorAcoes, assinar = false, fechar = false}) {
        await movimentar(destino, opcoes)
        await suspender()
        if (assinar) {
            while(document.querySelector('button[aria-label^="Enviar para assinatura"]').disabled){
                await suspender()
            }
            clicar('button[aria-label^="Enviar para assinatura"]')
            while(!normalizar(document.querySelector('.titulo-tarefa').textContent).includes('assinar')){
                await suspender()
            }
            await suspender()
        }
        if (observadorAcoes){
            await armazenar({observadorAcoes})
        }
        if (fechar){
            fecharEstaAba()
        }
    }
    
    async function devolverParaVaraDeOrigem(parametro) {
        await aguardarElemento('meta[id="rotapje-processo"]')
        let processo = interceptador_lerProcesso()
        if (processo?.orgaoJulgador?.descricao.includes('Vara do Trabalho')) {
            await armazenar({observadorAcoes: 'devolverParaVaraDeOrigem'})
            await rota_avisoObrigatorio('Fechando.', 2)
            fecharEstaAba()
        }
        await movimentar('Devolver processo para vara de origem')
    }

    async function remeterSegundoGrau(parametro) {
        let processados = parametro?.processados || []
        let observadorAcoes = parametro?.observadorAcoes || null
        if (!processados.length){
            rota_avisoObrigatorio('Não há recursos processados para remeter. Verifique', 4)
            return
        }
        await movimentar('Remeter ao 2o Grau')
        await aguardarElemento('pje-validacao-remessa .card-valido')
        
        await escolherTipoDeRecurso(processados[0].titulo)

        await suspender()

        await resolverPolos(processados)

        alert(JSON.stringify(parametro))

        async function escolherTipoDeRecurso(movimento){
            console.log('%c[Rota PJE]%c movimento' + JSON.stringify(movimento), 'background:#ffb730;color:black', 'color:inherit')
            let tipos = [
                {
                    tipo: 'Agravo de Instrumento em Agravo de Petição',
                    movimento: ''
                },
                {
                    tipo: 'Agravo de Instrumento em Recurso Ordinário',
                    movimento: ''
                },
                {
                    tipo: 'Agravo de Petição',
                    movimento: ''
                },
                {
                    tipo: 'Recurso Ordinário Trabalhista',
                    movimento: 'o(s) Recurso Ordinário de'
                },
                {
                    tipo: 'Remessa Necessária / Recurso Ordinário',
                    movimento: ''
                },
                {
                    tipo: 'Remessa Necessária Trabalhista',
                    movimento: ''
                }
            ]
            let tipo = tipos.find(d => !!d.movimento && movimento.includes(d.movimento)).tipo || 'Recurso Ordinário Trabalhista'
            console.log('%c[Rota PJE]%c tipo' + JSON.stringify(tipo), 'background:#ffb730;color:black', 'color:inherit')
            await aguardarElemento('mat-select[placeholder="Classe judicial"] .mat-select-trigger')
            await preencherCampoComEscolhaDeOpcao('mat-select[placeholder="Classe judicial"] .mat-select-trigger', tipo)
            await aguardarElemento('mat-select[placeholder="Selecione uma competência"]')
            await suspender()
            await preencherCampoComEscolhaDeOpcao('mat-select[placeholder="Selecione uma competência"]', 'TRT - Turmas')
            while(document.querySelector('mat-dialog')){
                await suspender()
            }
        }

        async function resolverPolos(processados) {
            await aguardarElemento('button[id="duplicarPolos"]')
            await suspender()
            let antes = contaPoloAtivo()
            clicar('button[id="duplicarPolos"]')
            while(contaPoloAtivo() == antes){
                await suspender()
            }
            while(contaPoloAtivo() > processados.length){
                let antes = contaPoloAtivo()
                let poloAtivo = document.querySelector('pje-polo[polo="Polo Ativo"]')
                let ativos = [...poloAtivo.querySelectorAll('.nome-parte')]
                let removerAtivo = ativos.find(d=> processados.some(p=> !normalizar(p.titulo).trim().includes(normalizar(d.textContent).trim())))
                if (removerAtivo){
                    let botoes = [...document.querySelectorAll('button')]
                    let botao = botoes.find(d=> normalizar(d.ariaLabel).includes(normalizar(removerAtivo.textContent.trim())))
                    clicar(botao)
                }
                while(contaPoloAtivo() == antes){
                    await suspender()
                }
                await suspender()
            }
            if (processados.length == 1){
                let antes = contaPoloAtivo(true)
                let poloPassivo = document.querySelector('pje-polo[polo="Polo Passivo"]')
                let passivos = [...poloPassivo.querySelectorAll('.nome-parte')]
                let removerPassivo = passivos.find(d=> processados.some(p=> normalizar(p.titulo).trim().includes(normalizar(d.textContent).trim())))
                console.log('%c[Rota PJE]%c removerPassivo' + JSON.stringify(removerPassivo), LOG.aviso, 'color:inherit')
                if (removerPassivo){
                    let botoes = [...document.querySelectorAll('pje-polo[polo="Polo Passivo"] button')]
                    let botao = botoes.find(d=> normalizar(d.ariaLabel).includes(normalizar(removerPassivo.textContent.trim())))
                    clicar(botao)
                }
                while(contaPoloAtivo(true) == antes){
                    await suspender()
                }
                await suspender()
            }

            function contaPoloAtivo(passivo = false){
                let poloAtivo = document.querySelector('pje-polo[polo="Polo Ativo"]')
                if (passivo) poloAtivo = document.querySelector('pje-polo[polo="Polo Passivo"]')
                let ativos = [...poloAtivo.querySelectorAll('.nome-parte')]
                return ativos.length
            }
        }
    }
}