let transacoes = [];
let metaDiaria = 150.00;
let turnoAtivo = null;
let ultimoTurno = null;
let dadosMoto = { kmUltimaTroca: 0, intervaloOleo: 3000, historico: [] };
let nomePainel = 'Painel do Dudu 🚀';

let periodoAtual = 'dia';
let diaOffset = 0;
let semanaOffset = 0;
let filtroTipoAtivo = null;
let idEmEdicao = null;

function carregarDadosDaConta() {
    transacoes = JSON.parse(localStorage.getItem('transacoes_dudu')) || [];
    metaDiaria = parseFloat(localStorage.getItem('meta_dudu')) || 150.00;
    turnoAtivo = JSON.parse(localStorage.getItem('turno_ativo_dudu')) || null;
    ultimoTurno = JSON.parse(localStorage.getItem('ultimo_turno_obj_dudu')) || null;
    dadosMoto = JSON.parse(localStorage.getItem('moto_dudu')) || { kmUltimaTroca: 0, intervaloOleo: 3000, historico: [] };
    nomePainel = localStorage.getItem('nome_painel_dudu') || 'Painel do Dudu 🚀';
    document.getElementById('titulo-painel-usuario').innerText = nomePainel;
}

function editarNomePainel() {
    const novoNome = prompt('Digite o novo título para o topo do painel:', nomePainel);
    if (novoNome && novoNome.trim()) {
        nomePainel = novoNome.trim();
        localStorage.setItem('nome_painel_dudu', nomePainel);
        document.getElementById('titulo-painel-usuario').innerText = nomePainel;
    }
}

function trocarAbaPrincipal(aba) {
    document.getElementById('secao-financeiro').style.display = (aba === 'financeiro') ? 'block' : 'none';
    document.getElementById('secao-moto').style.display = (aba === 'moto') ? 'block' : 'none';
    document.getElementById('tab-btn-financeiro').classList.toggle('ativa', aba === 'financeiro');
    document.getElementById('tab-btn-moto').classList.toggle('ativa', aba === 'moto');
    if (aba === 'moto') atualizarPainelMoto();
}

function obterDataOffsetISO(diasOffset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + diasOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function definirAtalhoData(diasOffset) {
    document.getElementById('data-lancamento').value = obterDataOffsetISO(diasOffset);
}

function isoParaBR(isoStr) {
    if (!isoStr) return new Date().toLocaleDateString('pt-BR');
    const p = isoStr.split('-');
    return `${p.at(2)}/${p.at(1)}/${p.at(0)}`;
}

function brParaISO(brStr) {
    if (!brStr) return obterDataOffsetISO(0);
    const p = brStr.split('/');
    return `${p.at(2)}-${p.at(1)}-${p.at(0)}`;
}

function parseDataBR(dataStr) {
    const p = dataStr.split('/');
    return new Date(Number(p.at(2)), Number(p.at(1)) - 1, Number(p.at(0)));
}

function obterDataDiaAlvo(offset) {
    const h = new Date();
    return new Date(h.getFullYear(), h.getMonth(), h.getDate() + offset);
}

function obterLimitesSemana(offset) {
    const hoje = new Date();
    const diaSemana = hoje.getDay() === 0 ? 6 : hoje.getDay() - 1;
    const seg = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - diaSemana + (offset * 7));
    const dom = new Date(seg.getFullYear(), seg.getMonth(), seg.getDate() + 6);
    return { seg, dom };
}

function navegarPeriodo(direcao) {
    if (periodoAtual === 'dia') diaOffset += direcao;
    if (periodoAtual === 'semana') semanaOffset += direcao;
    atualizarPainel();
}

function calcularPreviewLitro() {
    const cat = document.getElementById('tipo-app').value;
    const box = document.getElementById('preview-preco-litro');
    if (cat !== 'Gasolina') { box.style.display = 'none'; return; }
    const val = parseFloat(document.getElementById('valor').value) || 0;
    const lit = parseFloat(document.getElementById('litros').value) || 0;
    if (val > 0 && lit > 0) {
        const precoLitro = (val / lit).toFixed(3).replace('.', ',');
        box.innerText = `⛽ Valor por litro: R$ ${precoLitro} / L`;
        box.style.display = 'block';
    } else {
        box.style.display = 'none';
    }
}

function verificarCampoLitros() {
    const cat = document.getElementById('tipo-app').value;
    document.getElementById('grupo-valor').style.display = (cat === 'Hodômetro') ? 'none' : 'block';
    document.getElementById('grupo-km').style.display = (cat === 'Gasolina') ? 'none' : 'block';
    document.getElementById('grupo-litros').style.display = (cat === 'Gasolina') ? 'block' : 'none';
    document.getElementById('grupo-hodo-abast').style.display = (cat === 'Gasolina') ? 'block' : 'none';
    calcularPreviewLitro();
}

function carregarTema() {
    const temaSalvo = localStorage.getItem('tema_dudu') || 'escuro';
    const btnTema = document.getElementById('btn-alternar-tema');
    if (temaSalvo === 'claro') {
        document.body.classList.add('tema-claro');
        btnTema.innerText = '🌙 Tema Escuro';
    } else {
        document.body.classList.remove('tema-claro');
        btnTema.innerText = '☀️ Tema Claro';
    }
}

function alternarTema() {
    const isClaro = document.body.classList.toggle('tema-claro');
    localStorage.setItem('tema_dudu', isClaro ? 'claro' : 'escuro');
    document.getElementById('btn-alternar-tema').innerText = isClaro ? '🌙 Tema Escuro' : '☀️ Tema Claro';
}

function mudarPeriodo(novoPeriodo, botaoElemento) {
    periodoAtual = novoPeriodo;
    if (novoPeriodo === 'dia') diaOffset = 0;
    if (novoPeriodo === 'semana') semanaOffset = 0;
    document.querySelectorAll('.btn-filtro').forEach(btn => btn.classList.remove('ativo'));
    botaoElemento.classList.add('ativo');
    document.getElementById('barra-navegacao').style.display = (novoPeriodo === 'dia' || novoPeriodo === 'semana') ? 'flex' : 'none';
    const nomes = { 'turno': 'Turno', 'dia': 'Dia', 'semana': 'Semana', 'mes': 'Este Mês', 'tudo': 'Total Geral' };
    document.getElementById('titulo-resumo').innerText = `Lucro Líquido (${nomes[novoPeriodo]})`;
    document.getElementById('titulo-historico').innerText = `Histórico (${nomes[novoPeriodo]})`;
    atualizarPainel();
}
function ordenarTransacoes() {
    transacoes.sort((a, b) => {
        const diffData = parseDataBR(b.data) - parseDataBR(a.data);
        return diffData !== 0 ? diffData : b.id - a.id;
    });
}

function filtrarTransacoesPorPeriodo() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const diaAlvo = obterDataDiaAlvo(diaOffset);
    const limites = obterLimitesSemana(semanaOffset);

    return transacoes.filter(t => {
        if (periodoAtual === 'tudo') return true;
        const dataItem = parseDataBR(t.data);
        if (isNaN(dataItem.getTime())) return false;
        dataItem.setHours(0, 0, 0, 0);

        if (periodoAtual === 'turno') {
            const refTurno = turnoAtivo || ultimoTurno;
            if (!refTurno) return false;
            const dtIni = parseDataBR(refTurno.dataInicio);
            dtIni.setHours(0, 0, 0, 0);
            const dtFim = refTurno.dataFim ? parseDataBR(refTurno.dataFim) : hoje;
            dtFim.setHours(0, 0, 0, 0);
            return dataItem >= dtIni && dataItem <= dtFim;
        }
        if (periodoAtual === 'dia') return dataItem.getTime() === diaAlvo.getTime();
        if (periodoAtual === 'semana') return dataItem >= limites.seg && dataItem <= limites.dom;
        if (periodoAtual === 'mes') return dataItem.getMonth() === hoje.getMonth() && dataItem.getFullYear() === hoje.getFullYear();
        return true;
    });
}

function selecionarFiltroTipo(appNome) {
    filtroTipoAtivo = (filtroTipoAtivo === appNome) ? null : appNome;
    atualizarPainel();
}

function limparFiltroTipo() {
    filtroTipoAtivo = null;
    atualizarPainel();
}

function calcularConsumoTanque(listaFiltrada) {
    const abastecimentos = transacoes
        .filter(t => t.app === 'Gasolina' && parseFloat(t.hodoAbast) > 0 && parseFloat(t.litros) > 0)
        .sort((a, b) => {
            const d = parseDataBR(a.data) - parseDataBR(b.data);
            return d !== 0 ? d : a.id - b.id;
        });

    if (abastecimentos.length >= 2) {
        let kmTotalTanques = 0, litrosTotalTanques = 0;
        for (let i = 1; i < abastecimentos.length; i++) {
            const atual = abastecimentos.at(i);
            const ant = abastecimentos.at(i - 1);
            const diffKm = parseFloat(atual.hodoAbast) - parseFloat(ant.hodoAbast);
            if (diffKm > 0) { kmTotalTanques += diffKm; litrosTotalTanques += parseFloat(atual.litros); }
        }
        if (kmTotalTanques > 0 && litrosTotalTanques > 0) return kmTotalTanques / litrosTotalTanques;
    }
    let kmP = 0, litP = 0;
    listaFiltrada.forEach(t => { kmP += parseFloat(t.km) || 0; litP += parseFloat(t.litros) || 0; });
    return (kmP > 0 && litP > 0) ? (kmP / litP) : 0;
}

function atualizarInterfaceTurno() {
    const statusDiv = document.getElementById('status-turno');
    const labelData = document.getElementById('label-data-turno');
    const labelHodo = document.getElementById('label-hodometro');
    const inputHodo = document.getElementById('input-hodometro');
    const btnTurno = document.getElementById('btn-acao-turno');

    if (turnoAtivo !== null) {
        document.getElementById('data-turno').value = '';
        statusDiv.innerText = `🟢 Turno aberto desde ${turnoAtivo.dataInicio} (KM Inicial: ${turnoAtivo.kmInicial})`;
        labelData.innerText = "Data Fechamento";
        labelHodo.innerText = "KM Final";
        inputHodo.placeholder = `Maior que ${turnoAtivo.kmInicial}`;
        btnTurno.innerText = "Encerrar Turno";
        btnTurno.className = "btn-turno-encerrar";
    } else {
        document.getElementById('data-turno').value = obterDataOffsetISO(0);
        statusDiv.innerText = "🏍️ Turno fechado. Informe a data e o KM inicial:";
        labelData.innerText = "Data Início";
        labelHodo.innerText = "KM Inicial";
        inputHodo.placeholder = "Ex: 45120";
        btnTurno.innerText = "Iniciar Turno";
        btnTurno.className = "btn-turno-iniciar";
    }
}

function gerenciarTurno() {
    const dataISO = document.getElementById('data-turno').value;
    const inputVal = parseFloat(document.getElementById('input-hodometro').value);
    if (!dataISO) { alert('Selecione a data do turno.'); return; }
    if (isNaN(inputVal) || inputVal < 0) { alert('Digite uma quilometragem válida.'); return; }

    if (turnoAtivo === null) {
        turnoAtivo = { id: String(Date.now()), kmInicial: inputVal, dataInicio: isoParaBR(dataISO), dataFim: null };
        localStorage.setItem('turno_ativo_dudu', JSON.stringify(turnoAtivo));
        document.getElementById('input-hodometro').value = '';
        atualizarInterfaceTurno();
        atualizarPainel();
    } else {
        if (inputVal <= turnoAtivo.kmInicial) { alert(`O KM final precisa ser maior que ${turnoAtivo.kmInicial}.`); return; }
        const kmRodados = parseFloat((inputVal - turnoAtivo.kmInicial).toFixed(1));
        const dataFimBR = isoParaBR(dataISO);
        const periodoTexto = (turnoAtivo.dataInicio === dataFimBR) ? turnoAtivo.dataInicio : `${turnoAtivo.dataInicio} a ${dataFimBR}`;
        
        transacoes.unshift({
            id: Date.now(), tipo: 'km_turno', app: 'Hodômetro', valor: 0, km: kmRodados, litros: 0,
            descricao: `Turno (${periodoTexto}: ${turnoAtivo.kmInicial} ➔ ${inputVal} km)`,
            data: dataFimBR, faixa: 'Geral'
        });
        ordenarTransacoes();
        localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));

        ultimoTurno = { ...turnoAtivo, dataFim: dataFimBR, kmFinal: inputVal };
        localStorage.setItem('ultimo_turno_obj_dudu', JSON.stringify(ultimoTurno));
        turnoAtivo = null;
        localStorage.removeItem('turno_ativo_dudu');
        document.getElementById('input-hodometro').value = '';
        atualizarInterfaceTurno();
        atualizarPainel();
        alert(`Turno encerrado! ${kmRodados} km registrados.`);
    }
}

function definirMeta() {
    const novaMeta = prompt("Qual a sua meta de ganho bruto para hoje (R$)?", metaDiaria);
    if (novaMeta !== null && !isNaN(parseFloat(novaMeta)) && parseFloat(novaMeta) > 0) {
        metaDiaria = parseFloat(novaMeta);
        localStorage.setItem('meta_dudu', metaDiaria);
        atualizarPainel();
    }
}

function alternarRelatorio() {
    const corpo = document.getElementById('corpo-relatorio');
    const btn = document.getElementById('btn-toggle-rel');
    const aberto = corpo.style.display === 'block';
    corpo.style.display = aberto ? 'none' : 'block';
    btn.innerText = aberto ? 'Gráficos' : 'Ocultar';
}

function renderizarRelatorio(lista, totalGanhos, totalGastos) {
    const grade = document.getElementById('grade-resumo-tipos');
    const div = document.getElementById('conteudo-relatorio');
    const ganhosPorApp = {}, gastosPorCat = {}, ganhosPorFaixa = {};

    lista.forEach(t => {
        if (t.tipo === 'ganho') {
            ganhosPorApp[t.app] = (ganhosPorApp[t.app] || 0) + t.valor;
            const fx = t.faixa || 'Geral';
            ganhosPorFaixa[fx] = (ganhosPorFaixa[fx] || 0) + t.valor;
        } else if (t.tipo === 'gasto') {
            gastosPorCat[t.app] = (gastosPorCat[t.app] || 0) + t.valor;
        }
    });

    const apps = Object.entries(ganhosPorApp).sort((a, b) => b.at(1) - a.at(1));
    const cats = Object.entries(gastosPorCat).sort((a, b) => b.at(1) - a.at(1));

    let gradeHtml = '';
    apps.forEach(([nome, val]) => {
        const sel = (filtroTipoAtivo === nome) ? 'selecionado' : '';
        gradeHtml += `<div class="box-cat ${sel}" onclick="selecionarFiltroTipo('${nome}')"><span>${nome}</span><strong class="ganho-txt">+${formatarMoeda(val)}</strong></div>`;
    });
    cats.forEach(([nome, val]) => {
        const sel = (filtroTipoAtivo === nome) ? 'selecionado' : '';
        gradeHtml += `<div class="box-cat ${sel}" onclick="selecionarFiltroTipo('${nome}')"><span>${nome}</span><strong class="gasto-txt">-${formatarMoeda(val)}</strong></div>`;
    });
    grade.innerHTML = gradeHtml || '<p style="font-size:12px; color:var(--text-muted); grid-column: 1 / -1;">Nenhum lançamento neste período.</p>';

    let html = '<div style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px; font-weight: bold;">GANHOS POR APLICATIVO</div>';
    if (apps.length === 0) html += '<p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">Sem ganhos.</p>';
    else apps.forEach(([nome, val]) => {
        const pct = totalGanhos > 0 ? ((val / totalGanhos) * 100).toFixed(0) : 0;
        html += `<div class="rel-linha"><div class="rel-topo"><span><strong>${nome}</strong></span><span><strong class="ganho-txt">${formatarMoeda(val)}</strong> (${pct}%)</span></div><div class="rel-barra-fundo"><div class="rel-barra-fill" style="width:${pct}%; background:var(--primary);"></div></div></div>`;
    });

    html += '<div style="font-size: 12px; color: var(--text-muted); margin: 14px 0 8px; font-weight: bold;">GANHOS POR PERÍODO DO DIA</div>';
    const faixas = Object.entries(ganhosPorFaixa).sort((a, b) => b.at(1) - a.at(1));
    if (faixas.length === 0) html += '<p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">Sem registros.</p>';
    else faixas.forEach(([nome, val]) => {
        const pct = totalGanhos > 0 ? ((val / totalGanhos) * 100).toFixed(0) : 0;
        html += `<div class="rel-linha"><div class="rel-topo"><span><strong>${nome}</strong></span><span><strong class="km-txt">${formatarMoeda(val)}</strong> (${pct}%)</span></div><div class="rel-barra-fundo"><div class="rel-barra-fill" style="width:${pct}%; background:var(--blue);"></div></div></div>`;
    });

    html += '<div style="font-size: 12px; color: var(--text-muted); margin: 14px 0 8px; font-weight: bold;">GASTOS POR CATEGORIA</div>';
    if (cats.length === 0) html += '<p style="font-size: 13px; color: var(--text-muted);">Sem gastos.</p>';
    else cats.forEach(([nome, val]) => {
        const pct = totalGastos > 0 ? ((val / totalGastos) * 100).toFixed(0) : 0;
        html += `<div class="rel-linha"><div class="rel-topo"><span><strong>${nome}</strong></span><span><strong class="gasto-txt">${formatarMoeda(val)}</strong> (${pct}%)</span></div><div class="rel-barra-fundo"><div class="rel-barra-fill" style="width:${pct}%; background:var(--danger);"></div></div></div>`;
    });
    div.innerHTML = html;
}

function atualizarPainel() {
    const fmtCurto = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (periodoAtual === 'dia') {
        const dAlvo = obterDataDiaAlvo(diaOffset);
        document.getElementById('texto-intervalo').innerText = diaOffset === 0 ? `Hoje (${fmtCurto(dAlvo)})` : (diaOffset === -1 ? `Ontem (${fmtCurto(dAlvo)})` : dAlvo.toLocaleDateString('pt-BR'));
    } else if (periodoAtual === 'semana') {
        const limites = obterLimitesSemana(semanaOffset);
        document.getElementById('texto-intervalo').innerText = `${fmtCurto(limites.seg)} a ${fmtCurto(limites.dom)}`;
    }

    const listaPeriodo = filtrarTransacoesPorPeriodo();
    let ganhosPeriodo = 0, gastosPeriodo = 0, kmPeriodo = 0, custoMotoPeriodo = 0;
    listaPeriodo.forEach(t => {
        kmPeriodo += parseFloat(t.km) || 0;
        if (t.tipo === 'ganho') ganhosPeriodo += t.valor;
        else if (t.tipo === 'gasto') {
            gastosPeriodo += t.valor;
            if (t.app === 'Gasolina' || t.app === 'Manutenção') custoMotoPeriodo += t.valor;
        }
    });

    const lucro = ganhosPeriodo - gastosPeriodo;
    const mediaKm = kmPeriodo > 0 ? (lucro / kmPeriodo) : 0;
    const custoKm = kmPeriodo > 0 ? (custoMotoPeriodo / kmPeriodo) : 0;
    const pctGastos = ganhosPeriodo > 0 ? ((gastosPeriodo / ganhosPeriodo) * 100) : 0;
    const kmPorLitro = calcularConsumoTanque(listaPeriodo);

    document.getElementById('total-ganhos').innerText = formatarMoeda(ganhosPeriodo);
    document.getElementById('total-gastos').innerText = formatarMoeda(gastosPeriodo);
    document.getElementById('media-km').innerText = formatarMoeda(mediaKm);
    document.getElementById('km-periodo').innerText = kmPeriodo.toFixed(1).replace('.', ',');
    document.getElementById('km-por-litro').innerText = `${kmPorLitro.toFixed(1).replace('.', ',')} km/L`;
    document.getElementById('custo-por-km').innerText = `${formatarMoeda(custoKm)} / km`;

    const elPct = document.getElementById('pct-gastos-ganhos');
    elPct.innerText = `${pctGastos.toFixed(1).replace('.', ',')}% dos ganhos`;
    elPct.style.color = pctGastos <= 25 ? 'var(--primary)' : (pctGastos <= 40 ? 'var(--orange)' : 'var(--danger)');

    const campoLucro = document.getElementById('total-lucro');
    campoLucro.innerText = formatarMoeda(lucro);
    campoLucro.style.color = lucro >= 0 ? 'var(--primary)' : 'var(--danger)';

    const dataMetaBR = (periodoAtual === 'dia')
        ? obterDataDiaAlvo(diaOffset).toLocaleDateString('pt-BR')
        : isoParaBR(document.getElementById('data-lancamento').value || obterDataOffsetISO(0));
    let ganhosDiaMeta = 0;
    transacoes.forEach(t => { if (t.tipo === 'ganho' && t.data === dataMetaBR) ganhosDiaMeta += t.valor; });
    document.getElementById('texto-meta').innerText = `${formatarMoeda(ganhosDiaMeta)} / ${formatarMoeda(metaDiaria)}`;
    document.getElementById('barra-meta').style.width = `${Math.min((ganhosDiaMeta / metaDiaria) * 100, 100)}%`;

    renderizarRelatorio(listaPeriodo, ganhosPeriodo, gastosPeriodo);

    const bannerFiltro = document.getElementById('banner-filtro-tipo');
    let listaHistorico = listaPeriodo;
    if (filtroTipoAtivo) {
        listaHistorico = listaPeriodo.filter(t => t.app === filtroTipoAtivo);
        bannerFiltro.style.display = 'flex';
        document.getElementById('nome-filtro-tipo').innerText = filtroTipoAtivo;
    } else {
        bannerFiltro.style.display = 'none';
    }
    renderizarLista(listaHistorico);
}

function obterMaiorKmMoto() {
    let maior = dadosMoto.kmUltimaTroca || 0;
    if (turnoAtivo && turnoAtivo.kmInicial > maior) maior = turnoAtivo.kmInicial;
    if (ultimoTurno && ultimoTurno.kmFinal > maior) maior = ultimoTurno.kmFinal;
    transacoes.forEach(t => { if (parseFloat(t.hodoAbast) > maior) maior = parseFloat(t.hodoAbast); });
    dadosMoto.historico.forEach(m => { if (parseFloat(m.km) > maior) maior = parseFloat(m.km); });
    return maior;
}

function verificarCampoOleoMoto() {
    const item = document.getElementById('moto-item').value;
    document.getElementById('grupo-moto-intervalo').style.display = (item === 'Troca de Óleo') ? 'block' : 'none';
}

function configurarOleo() {
    const kmUlt = prompt("Qual o KM do painel na última troca de óleo?", dadosMoto.kmUltimaTroca || obterMaiorKmMoto());
    if (kmUlt === null || isNaN(parseFloat(kmUlt))) return;
    const interv = prompt("Trocar o óleo a cada quantos KM?", dadosMoto.intervaloOleo || 3000);
    if (interv === null || isNaN(parseFloat(interv)) || parseFloat(interv) <= 0) return;
    dadosMoto.kmUltimaTroca = parseFloat(kmUlt);
    dadosMoto.intervaloOleo = parseFloat(interv);
    localStorage.setItem('moto_dudu', JSON.stringify(dadosMoto));
    atualizarPainelMoto();
}

function registrarManutencaoMoto() {
    const dataISO = document.getElementById('moto-data').value;
    const item = document.getElementById('moto-item').value;
    const km = parseFloat(document.getElementById('moto-km').value) || 0;
    const novoIntervalo = parseFloat(document.getElementById('moto-intervalo').value) || 0;
    const valor = parseFloat(document.getElementById('moto-valor').value) || 0;
    const obs = document.getElementById('moto-obs').value;

    if (km <= 0) { alert('Informe o KM do painel da moto.'); return; }
    if (item === 'Troca de Óleo' && novoIntervalo <= 0) { alert('Informe a quilometragem para a próxima troca de óleo (Ex: 3000).'); return; }
    const dataBR = isoParaBR(dataISO);

    const textoIntervalo = (item === 'Troca de Óleo') ? ` [Próx: +${novoIntervalo} km]` : '';
    dadosMoto.historico.unshift({ id: Date.now(), data: dataBR, item, km, valor, obs: `${obs}${textoIntervalo}`.trim() });
    if (item === 'Troca de Óleo') {
        dadosMoto.kmUltimaTroca = km;
        dadosMoto.intervaloOleo = novoIntervalo;
    }
    localStorage.setItem('moto_dudu', JSON.stringify(dadosMoto));

    if (valor > 0) {
        transacoes.unshift({
            id: Date.now() + 1, tipo: 'gasto', app: 'Manutenção', valor, km: 0, litros: 0, hodoAbast: 0,
            descricao: `${item} (${km} km)${obs ? ' - ' + obs : ''}`, data: dataBR, faixa: 'Geral'
        });
        ordenarTransacoes();
        localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
    }

    document.getElementById('moto-km').value = '';
    document.getElementById('moto-valor').value = '';
    document.getElementById('moto-obs').value = '';
    atualizarPainelMoto();
    atualizarPainel();
    alert('Manutenção registrada com sucesso!');
}

let idEdicaoMoto = null;

function iniciarEdicaoMoto(id) {
    const m = dadosMoto.historico.find(item => item.id === id);
    if (!m) return;
    idEdicaoMoto = id;
    document.getElementById('moto-data').value = brParaISO(m.data);
    document.getElementById('moto-item').value = m.item;
    verificarCampoOleoMoto();
    document.getElementById('moto-km').value = m.km > 0 ? m.km : '';
    document.getElementById('moto-valor').value = m.valor > 0 ? m.valor : '';
    document.getElementById('moto-obs').value = m.obs || '';
    document.getElementById('banner-edicao-moto').style.display = 'block';
    document.getElementById('botoes-novo-moto').style.display = 'none';
    document.getElementById('botoes-edicao-moto').style.display = 'block';
    document.getElementById('secao-moto').scrollIntoView({ behavior: 'smooth' });
}

function salvarEdicaoMoto() {
    if (idEdicaoMoto === null) return;
    const index = dadosMoto.historico.findIndex(m => m.id === idEdicaoMoto);
    if (index === -1) return;

    const dataISO = document.getElementById('moto-data').value;
    const item = document.getElementById('moto-item').value;
    const km = parseFloat(document.getElementById('moto-km').value) || 0;
    const novoIntervalo = parseFloat(document.getElementById('moto-intervalo').value) || 0;
    const valor = parseFloat(document.getElementById('moto-valor').value) || 0;
    const obs = document.getElementById('moto-obs').value;

    if (km <= 0) { alert('Informe o KM do painel da moto.'); return; }
    if (item === 'Troca de Óleo' && novoIntervalo <= 0) { alert('Informe a quilometragem para a próxima troca de óleo.'); return; }

    const dataBR = isoParaBR(dataISO);
    dadosMoto.historico[index] = { id: idEdicaoMoto, data: dataBR, item, km, valor, obs };
    if (item === 'Troca de Óleo') {
        dadosMoto.kmUltimaTroca = km;
        dadosMoto.intervaloOleo = novoIntervalo;
    }
    localStorage.setItem('moto_dudu', JSON.stringify(dadosMoto));

    const idxFin = transacoes.findIndex(t => t.id === idEdicaoMoto || t.id === idEdicaoMoto + 1);
    if (idxFin !== -1 && valor > 0) {
        transacoes[idxFin].valor = valor;
        transacoes[idxFin].data = dataBR;
        transacoes[idxFin].descricao = `${item} (${km} km)${obs ? ' - ' + obs : ''}`;
        ordenarTransacoes();
        localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
    }

    cancelarEdicaoMoto();
    atualizarPainelMoto();
    atualizarPainel();
}

function cancelarEdicaoMoto() {
    idEdicaoMoto = null;
    document.getElementById('banner-edicao-moto').style.display = 'none';
    document.getElementById('botoes-novo-moto').style.display = 'block';
    document.getElementById('botoes-edicao-moto').style.display = 'none';
    document.getElementById('moto-km').value = '';
    document.getElementById('moto-valor').value = '';
    document.getElementById('moto-obs').value = '';
}

function deletarManutencaoMoto(id) {
    if (idEdicaoMoto === id) cancelarEdicaoMoto();
    if (confirm('Apagar este registro de oficina?')) {
        dadosMoto.historico = dadosMoto.historico.filter(m => m.id !== id);
        localStorage.setItem('moto_dudu', JSON.stringify(dadosMoto));
        atualizarPainelMoto();
    }
}

function atualizarPainelMoto() {
    document.getElementById('moto-data').value = obterDataOffsetISO(0);
    document.getElementById('moto-intervalo').value = dadosMoto.intervaloOleo || 3000;
    verificarCampoOleoMoto();
    const kmAtual = obterMaiorKmMoto();
    document.getElementById('moto-km-atual').innerText = kmAtual.toFixed(1).replace('.', ',');

    const barra = document.getElementById('barra-oleo');
    const restEl = document.getElementById('moto-oleo-restante');
    const infoEl = document.getElementById('info-oleo-detalhes');

    if (dadosMoto.kmUltimaTroca > 0 && dadosMoto.intervaloOleo > 0) {
        const rodados = Math.max(0, kmAtual - dadosMoto.kmUltimaTroca);
        const faltam = dadosMoto.intervaloOleo - rodados;
        const pct = Math.min((rodados / dadosMoto.intervaloOleo) * 100, 100);
        barra.style.width = `${pct}%`;
        barra.style.backgroundColor = faltam <= 100 ? 'var(--danger)' : (faltam <= 300 ? 'var(--orange)' : 'var(--primary)');
        infoEl.innerText = `Última troca: ${dadosMoto.kmUltimaTroca} km • Próxima: ${dadosMoto.kmUltimaTroca + dadosMoto.intervaloOleo} km`;
        restEl.innerText = faltam > 0 ? `Faltam ${faltam.toFixed(0)} km` : `Vencido há ${Math.abs(faltam).toFixed(0)} km!`;
        restEl.style.color = faltam <= 100 ? 'var(--danger)' : (faltam <= 300 ? 'var(--orange)' : 'var(--primary)');
    } else {
        barra.style.width = '0%';
        infoEl.innerText = 'Configure o KM da última troca e o intervalo para acompanhar.';
        restEl.innerText = '--';
    }

        const histDiv = document.getElementById('historico-moto');
    histDiv.innerHTML = '';
    if (dadosMoto.historico.length === 0) {
        histDiv.innerHTML = '<p style="text-align:center; color:var(--text-muted); font-size:13px;">Nenhuma manutenção registrada.</p>';
    } else {
        dadosMoto.historico.forEach((m, idx) => {
            const trocaPosterior = dadosMoto.historico
                .slice(0, idx)
                .reverse()
                .find(ant => ant.item === m.item && ant.km > m.km);
            const kmRef = trocaPosterior ? trocaPosterior.km : kmAtual;
            const kmRodadosPeca = Math.max(0, kmRef - m.km);
            const labelDurabilidade = trocaPosterior
                ? `Durou: ${kmRodadosPeca.toFixed(0)} km (substituída)`
                : `Rodou: ${kmRodadosPeca.toFixed(0)} km até agora`;
            const tagDurabilidade = m.km > 0 ? `<br><span class="badge-faixa" style="display:inline-block; margin-top:4px;">⏱️ ${labelDurabilidade}</span>` : '';

            histDiv.innerHTML += `<div class="item-transacao"><div><strong>${m.item}</strong> <span class="badge-km">${m.km} km</span><br><small style="color:var(--text-muted);">${m.data}${m.obs ? ' • ' + m.obs : ''}</small>${tagDurabilidade}</div><div style="text-align:right;"><strong class="gasto-txt">${formatarMoeda(m.valor)}</strong><br><button class="btn-editar-item" onclick="iniciarEdicaoMoto(${m.id})">Editar</button><button class="btn-deletar" onclick="deletarManutencaoMoto(${m.id})">Excluir</button></div></div>`;
        });
    }
}


function alternarFechamentoRapido() {
    const card = document.getElementById('card-fechamento-rapido');
    const aberto = card.style.display === 'block';
    card.style.display = aberto ? 'none' : 'block';
    if (!aberto) document.getElementById('rapido-data').value = document.getElementById('data-lancamento').value || obterDataOffsetISO(0);
}

function salvarFechamentoRapido() {
    const dataBR = isoParaBR(document.getElementById('rapido-data').value);
    const faixa = document.getElementById('rapido-faixa').value;
    const vIfood = parseFloat(document.getElementById('rapido-ifood').value) || 0;
    const vUber = parseFloat(document.getElementById('rapido-uber').value) || 0;
    const v99 = parseFloat(document.getElementById('rapido-99').value) || 0;
    const vGasto = parseFloat(document.getElementById('rapido-gasto').value) || 0;

    if (vIfood <= 0 && vUber <= 0 && v99 <= 0 && vGasto <= 0) { alert('Preencha pelo menos um valor.'); return; }
    const baseId = Date.now();
    if (vIfood > 0) transacoes.unshift({ id: baseId + 1, tipo: 'ganho', app: 'iFood', valor: vIfood, km: 0, litros: 0, hodoAbast: 0, descricao: `Fechamento iFood (${faixa})`, data: dataBR, faixa });
    if (vUber > 0) transacoes.unshift({ id: baseId + 2, tipo: 'ganho', app: 'Uber', valor: vUber, km: 0, litros: 0, hodoAbast: 0, descricao: `Fechamento Uber (${faixa})`, data: dataBR, faixa });
    if (v99 > 0) transacoes.unshift({ id: baseId + 3, tipo: 'ganho', app: '99', valor: v99, km: 0, litros: 0, hodoAbast: 0, descricao: `Fechamento 99 (${faixa})`, data: dataBR, faixa });
    if (vGasto > 0) transacoes.unshift({ id: baseId + 4, tipo: 'gasto', app: 'Outros', valor: vGasto, km: 0, litros: 0, hodoAbast: 0, descricao: `Gastos do dia (${faixa})`, data: dataBR, faixa });

    ordenarTransacoes();
    localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
    document.getElementById('rapido-ifood').value = '';
    document.getElementById('rapido-uber').value = '';
    document.getElementById('rapido-99').value = '';
    document.getElementById('rapido-gasto').value = '';
    document.getElementById('card-fechamento-rapido').style.display = 'none';
    atualizarPainel();
    alert('Fechamento rápido salvo com sucesso!');
}

function limparCamposMantendoData() {
    document.getElementById('valor').value = '';
    document.getElementById('km').value = '';
    document.getElementById('litros').value = '';
    document.getElementById('hodo-abast').value = '';
    document.getElementById('descricao').value = '';
    verificarCampoLitros();
}

function adicionarTransacao(tipo) {
    const dataISO = document.getElementById('data-lancamento').value;
    const app = document.getElementById('tipo-app').value;
    const faixa = document.getElementById('faixa-horaria').value;
    const valor = parseFloat(document.getElementById('valor').value) || 0;
    const km = parseFloat(document.getElementById('km').value) || 0;
    const litros = parseFloat(document.getElementById('litros').value) || 0;
    const hodoAbast = parseFloat(document.getElementById('hodo-abast').value) || 0;
    const descricao = document.getElementById('descricao').value || app;

    if (app === 'Hodômetro') {
        if (km <= 0) { alert('Informe o KM rodado para registrar a rota.'); return; }
        transacoes.unshift({ id: Date.now(), tipo: 'km_turno', app: 'Hodômetro', valor: 0, km, litros: 0, hodoAbast: 0, descricao, data: isoParaBR(dataISO), faixa });
    } else {
        if (valor <= 0) { alert('Insira um valor válido.'); return; }
        transacoes.unshift({ id: Date.now(), tipo, app, valor, km, litros, hodoAbast, descricao, data: isoParaBR(dataISO), faixa });
    }
    ordenarTransacoes();
    localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
    limparCamposMantendoData();
    atualizarPainel();
}

function iniciarEdicao(id) {
    const item = transacoes.find(t => t.id === id);
    if (!item) return;
    idEmEdicao = id;
    document.getElementById('data-lancamento').value = brParaISO(item.data);
    document.getElementById('tipo-app').value = item.app;
    document.getElementById('faixa-horaria').value = item.faixa || 'Geral';
    verificarCampoLitros();
    document.getElementById('valor').value = item.valor > 0 ? item.valor : '';
    document.getElementById('km').value = item.km > 0 ? item.km : '';
    document.getElementById('litros').value = item.litros > 0 ? item.litros : '';
    document.getElementById('hodo-abast').value = item.hodoAbast > 0 ? item.hodoAbast : '';
    document.getElementById('descricao').value = item.descricao;
    document.getElementById('banner-edicao').style.display = 'block';
    document.getElementById('botoes-novo').style.display = 'none';
    document.getElementById('botoes-edicao').style.display = 'block';
    document.getElementById('card-formulario').scrollIntoView({ behavior: 'smooth' });
}

function salvarEdicao() {
    if (idEmEdicao === null) return;
    const index = transacoes.findIndex(t => t.id === idEmEdicao);
    if (index === -1) return;
    const dataISO = document.getElementById('data-lancamento').value;
    const app = document.getElementById('tipo-app').value;
    const faixa = document.getElementById('faixa-horaria').value;
    const valor = parseFloat(document.getElementById('valor').value) || 0;
    const km = parseFloat(document.getElementById('km').value) || 0;
    const litros = parseFloat(document.getElementById('litros').value) || 0;
    const hodoAbast = parseFloat(document.getElementById('hodo-abast').value) || 0;
    const descricao = document.getElementById('descricao').value || app;
    const original = transacoes.at(index);
    const novoTipo = (app === 'Hodômetro') ? 'km_turno' : (original.tipo === 'km_turno' ? 'ganho' : original.tipo);

    if (novoTipo !== 'km_turno' && valor <= 0) { alert('Insira um valor válido.'); return; }
    if (novoTipo === 'km_turno' && km <= 0) { alert('Insira uma quilometragem válida.'); return; }

    transacoes[index] = {
        id: idEmEdicao, tipo: novoTipo, app, valor: novoTipo === 'km_turno' ? 0 : valor,
        km, litros, hodoAbast, descricao, data: isoParaBR(dataISO), faixa
    };
    ordenarTransacoes();
    localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
    cancelarEdicao();
    atualizarPainel();
}

function cancelarEdicao() {
    idEmEdicao = null;
    document.getElementById('banner-edicao').style.display = 'none';
    document.getElementById('botoes-novo').style.display = 'block';
    document.getElementById('botoes-edicao').style.display = 'none';
    document.getElementById('tipo-app').value = 'iFood';
    limparCamposMantendoData();
}

function deletarTransacao(id) {
    if (idEmEdicao === id) cancelarEdicao();
    if(confirm('Deseja apagar este lançamento?')) {
        transacoes = transacoes.filter(t => t.id !== id);
        localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
        atualizarPainel();
    }
}

function renderizarLista(listaParaExibir) {
    const historicoDiv = document.getElementById('historico');
    historicoDiv.innerHTML = '';
    if (listaParaExibir.length === 0) {
        historicoDiv.innerHTML = '<p style="text-align:center; color: var(--text-muted); font-size:14px;">Nenhum registro neste período.</p>';
        return;
    }
    listaParaExibir.forEach(t => {
        const tagKm = t.km > 0 ? `<span class="badge-km">${t.km} km</span>` : '';
        const precoL = (t.app === 'Gasolina' && t.valor > 0 && t.litros > 0) ? ` (R$ ${(t.valor / t.litros).toFixed(3).replace('.', ',')}/L)` : '';
        const tagLitros = t.litros > 0 ? `<span class="badge-litros">${t.litros} L${precoL}</span>` : '';
        const tagHodo = t.hodoAbast > 0 ? `<span class="badge-km">Painel: ${t.hodoAbast}</span>` : '';
        const tagFaixa = (t.faixa && t.faixa !== 'Geral') ? `<span class="badge-faixa">${t.faixa}</span>` : '';
        const valorHtml = t.tipo === 'km_turno'
            ? `<span style="color: var(--blue); font-weight: bold;">Registro de Rota</span>`
            : `<span style="color: ${t.tipo === 'ganho' ? 'var(--primary)' : 'var(--danger)'}; font-weight: bold;">${t.tipo === 'ganho' ? '+' : '-'} ${formatarMoeda(t.valor)}</span>`;
        historicoDiv.innerHTML += `
            <div class="item-transacao">
                <div><strong>${t.descricao}</strong> ${tagKm} ${tagLitros} ${tagHodo} ${tagFaixa}<br><small style="color: var(--text-muted);">${t.data} • ${t.app}</small></div>
                <div style="text-align: right;">${valorHtml}<br><button class="btn-editar-item" onclick="iniciarEdicao(${t.id})">Editar</button><button class="btn-deletar" onclick="deletarTransacao(${t.id})">Excluir</button></div>
            </div>`;
    });
}

function exportarCSV() {
    if (transacoes.length === 0) { alert('Não há dados para exportar.'); return; }
    let csv = "Data;Periodo;Tipo;Aplicativo/Categoria;Descricao;Valor (R$);KM Rodado;Litros;HodometroAbast\n";
    transacoes.forEach(t => {
        csv += `${t.data};${t.faixa || 'Geral'};${t.tipo === 'km_turno' ? 'QUILOMETRAGEM' : t.tipo.toUpperCase()};${t.app};${t.descricao.replace(/;/g, ' ')};${t.valor.toFixed(2).replace('.', ',')};${(t.km || 0).toString().replace('.', ',')};${(t.litros || 0).toString().replace('.', ',')};${(t.hodoAbast || 0).toString().replace('.', ',')}\n`;
    });
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `controle_delivery_V10_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.csv`;
    link.click();
}

function exportarBackup() {
    const dados = { versao: 10, nomePainel, transacoes, metaDiaria, turnoAtivo, ultimoTurno, dadosMoto, tema: localStorage.getItem('tema_dudu') || 'escuro' };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `backup_delivery_V10_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.json`;
    link.click();
}

function importarBackup(event) {
    const arquivo = event.target.files.item(0);
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = function(e) {
        try {
            const dados = JSON.parse(e.target.result);
            if (!dados || !Array.isArray(dados.transacoes)) { alert('Arquivo inválido.'); return; }
            if (confirm(`Restaurar ${dados.transacoes.length} lançamentos? Isso substituirá os dados atuais.`)) {
                transacoes = dados.transacoes;
                ordenarTransacoes();
                localStorage.setItem('transacoes_dudu', JSON.stringify(transacoes));
                if (dados.metaDiaria) { metaDiaria = parseFloat(dados.metaDiaria); localStorage.setItem('meta_dudu', metaDiaria); }
                if (dados.nomePainel) { nomePainel = dados.nomePainel; localStorage.setItem('nome_painel_dudu', nomePainel); document.getElementById('titulo-painel-usuario').innerText = nomePainel; }
                turnoAtivo = dados.turnoAtivo || null;
                if (turnoAtivo) localStorage.setItem('turno_ativo_dudu', JSON.stringify(turnoAtivo));
                else localStorage.removeItem('turno_ativo_dudu');
                ultimoTurno = dados.ultimoTurno || null;
                if (ultimoTurno) localStorage.setItem('ultimo_turno_obj_dudu', JSON.stringify(ultimoTurno));

                if (dados.dadosMoto && Array.isArray(dados.dadosMoto.historico) && dados.dadosMoto.historico.length > 0) {
                    dadosMoto = dados.dadosMoto;
                } else {
                    const manutsAntigas = transacoes.filter(t => t.app === 'Manutenção');
                    dadosMoto.historico = manutsAntigas.map(m => {
                        const partes = m.descricao.split('(');
                        let kmExtraido = 0;
                        if (partes.length > 1) {
                            kmExtraido = parseFloat(partes.at(1)) || 0;
                        }
                        const isOleo = /óleo|oleo/i.test(m.descricao);
                        return { id: m.id, data: m.data, item: isOleo ? 'Troca de Óleo' : 'Manutenção', km: kmExtraido, valor: m.valor, obs: m.descricao };
                    });
                    const ultimaOleo = dadosMoto.historico.find(h => h.item === 'Troca de Óleo' && h.km > 0);
                    if (ultimaOleo) dadosMoto.kmUltimaTroca = ultimaOleo.km;
                }
                localStorage.setItem('moto_dudu', JSON.stringify(dadosMoto));

                if (dados.tema) localStorage.setItem('tema_dudu', dados.tema);
                carregarTema(); atualizarInterfaceTurno(); atualizarPainel(); atualizarPainelMoto();
                alert('Backup restaurado com sucesso!');
            }
        } catch (erro) { alert('Erro ao ler o arquivo.'); }
        event.target.value = '';
    };
    leitor.readAsText(arquivo);
}


function formatarMoeda(valor) { return `R$ ${valor.toFixed(2).replace('.', ',')}`; }

document.getElementById('data-lancamento').value = obterDataOffsetISO(0);
carregarDadosDaConta();
carregarTema();
atualizarInterfaceTurno();
atualizarPainel();
atualizarPainelMoto();
