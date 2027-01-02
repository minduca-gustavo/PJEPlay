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
        let {custas, deposito, fianca} = parametro?.preparo
        let dataPreparo = parametro?.dataPreparo
        if (!processados.length){
            rota_avisoObrigatorio('Não há recursos processados para remeter. Verifique', 4)
            return
        }
        await movimentar('Remeter ao 2o Grau')
        await aguardarElemento('pje-validacao-remessa .card-valido')
        
        await escolherTipoDeRecurso(processados[0].titulo)

        await suspender()

        await resolverPolos(processados)

        await cadastrarCustasEDeposito(custas, deposito, fianca, dataPreparo)

        async function cadastrarCustasEDeposito(custas, deposito, fianca, dataPreparo) {
            console.log('%c[Rota PJE]%c custas' + JSON.stringify(custas), LOG.info, 'color:inherit')
            console.log('%c[Rota PJE]%c deposito' + JSON.stringify(deposito), LOG.info, 'color:inherit')
            console.log('%c[Rota PJE]%c fianca' + JSON.stringify(fianca), LOG.aviso, 'color:inherit')
            console.log('%c[Rota PJE]%c dataPreparo' + JSON.stringify(dataPreparo), LOG.aviso, 'color:inherit')
        }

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
            let tipo = tipos.find(d => !!d.movimento && movimento.includes(d.movimento))?.tipo || 'Recurso Ordinário Trabalhista'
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
            const ATIVO = 'pje-polo[polo="Polo Ativo"]'
            const PASSIVO = 'pje-polo[polo="Polo Passivo"]'
            await aguardarElemento('button[id="duplicarPolos"]')
            await suspender()

            let partes = [...nomesDoPolo(ATIVO), ...nomesDoPolo(PASSIVO)]
            let recorrentes = processados.map(p => parteNoTexto(p.titulo, partes))
            if (recorrentes.includes(null)) {
                rota_avisoObrigatorio('Não identifiquei o recorrente em um dos movimentos. Ajuste os polos manualmente.', 10)
                return
            }
            recorrentes = [...new Set(recorrentes)]

            let antes = nomesDoPolo(ATIVO).length
            clicar('button[id="duplicarPolos"]')
            while (nomesDoPolo(ATIVO).length == antes) await suspender()

            for (let nome of nomesDoPolo(ATIVO).filter(n => !recorrentes.includes(n))) {
                if (!await removerDoPolo(ATIVO, nome)) return
            }
            
            if (recorrentes.length == 1 && nomesDoPolo(PASSIVO).includes(recorrentes[0])) {
                await removerDoPolo(PASSIVO, recorrentes[0])
            }

            function limpar(texto) {
                return normalizar(texto).replace(/[^a-z0-9]+/g, ' ').trim()
            }
            function nomesDoPolo(polo) {
                return [...document.querySelectorAll(polo + ' .nome-parte')].map(d => limpar(d.textContent))
            }
            
            function parteNoTexto(texto, nomes) {
                let alvo = ' ' + limpar(texto) + ' '
                return nomes
                    .filter(n => n && alvo.includes(' ' + n + ' '))
                    .sort((a, b) => b.length - a.length)[0] || null
            }
            async function removerDoPolo(polo, nome) {
                let nomes = nomesDoPolo(polo)
                let botao = [...document.querySelectorAll(polo + ' button')]
                    .find(b => parteNoTexto(b.ariaLabel, nomes) == nome)
                if (botao) clicar(botao)
                for (let i = 0; botao && i < 15; i++) {
                    await suspender()
                    if (nomesDoPolo(polo).length < nomes.length) return true
                }
                rota_avisoObrigatorio('Não consegui remover uma parte do polo. Ajuste os polos manualmente.', 10)
                return false
            }
        }

    }
}