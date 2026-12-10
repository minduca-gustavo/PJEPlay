async function pautaAudienciasAcoes(acao, parametros) {
    if (acao == 'designarAudiencia'){
        designarAudiencia(parametros?.parametros)
    }

    function designarAudiencia(horario){
        
        console.log('%c[Rota PJE]%c horario' + JSON.stringify(horario), LOG.info, 'color:inherit')
    }
}