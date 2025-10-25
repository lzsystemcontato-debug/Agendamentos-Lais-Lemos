const SENHA_ADMIN = "Senha@123";
const INTERVALO_MINUTOS = 120;

const btnAgendar = document.getElementById('btn-agendar');
const listaHorarios = document.getElementById('lista-horarios');
const abrirAdmin = document.getElementById('abrirAdmin');
const modalAdmin = document.getElementById('modalAdmin');
const fecharModal = document.getElementById('fecharModal');
const btnLoginAdmin = document.getElementById('btnLoginAdmin');
const msgErro = document.getElementById('msgErro');
const mainCliente = document.getElementById('mainCliente');
const mainAdmin = document.getElementById('mainAdmin');
const tabelaBody = document.getElementById('tabelaAgendamentos');
const btnSairAdmin = document.getElementById('btnSairAdmin');

function horaParaMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
}

function atualizarLista() {
    const agendamentos = JSON.parse(localStorage.getItem('agendamentos')) || [];
    listaHorarios.innerHTML = agendamentos.length
        ? agendamentos.map(a =>
            `<li>${a.data} - ${a.horario} | ${a.nome} | ${a.servico} ${a.atendido ? "(Atendido)" : ""}</li>`
          ).join('')
        : '<li>Nenhum horário agendado.</li>';
}

function limparFormulario(id) {
    document.getElementById(id).reset();
}

function salvarAgendamento(a) {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];
    ag.push(a);
    localStorage.setItem('agendamentos', JSON.stringify(ag));
}

const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzW1KUy_UJCEk8ataiPBPDy23F6jTQ9o-f3zcIqTg35MLDrgwa1L8feglf0nenJ3DPsYw/exec"; // coloque aqui o link gerado no Apps Script

btnAgendar.addEventListener('click', async () => {
    const nomeCliente = document.getElementById('nome').value.trim();
    const telefoneCliente = document.getElementById('telefone').value.trim();
    const dataConsulta = document.getElementById('data').value;
    const horaConsulta = document.getElementById('hora').value;
    const servicoConsulta = document.getElementById('servico').value;

    if (!nomeCliente || !telefoneCliente || !dataConsulta || !horaConsulta || !servicoConsulta) {
        alert("Preencha todos os campos!");
        return;
    }

    const dados = {
        nome: nomeCliente,
        telefone: telefoneCliente,
        data: dataConsulta,
        horario: horaConsulta,
        servico: servicoConsulta
    };

    try {
        const resposta = await fetch(WEB_APP_URL, {
            method: "POST",
            body: JSON.stringify(dados),
            headers: { "Content-Type": "application/json" }
        });

        const texto = await resposta.text();
        alert("✅ Agendamento salvo com sucesso!");
        limparFormulario('form-agenda');
        atualizarLista();

    } catch (erro) {
        console.error("Erro ao enviar:", erro);
        alert("❌ Ocorreu um erro ao salvar o agendamento.");
    }
});
abrirAdmin.addEventListener('click', () => {
    modalAdmin.style.display = "block";
    msgErro.style.display = "none";
    document.getElementById('senhaAdmin').value = "";
});
fecharModal.addEventListener('click', () => modalAdmin.style.display = "none");
window.addEventListener('click', e => { if (e.target === modalAdmin) modalAdmin.style.display = "none"; });

btnLoginAdmin.addEventListener('click', () => {
    const senha = document.getElementById('senhaAdmin').value;
    if (senha === SENHA_ADMIN) {
        modalAdmin.style.display = "none";
        mainCliente.style.display = "none";
        mainAdmin.style.display = "block";
        atualizarTabelaAdmin();
        atualizarContagem();
        gerarGraficos();
    } else msgErro.style.display = "block";
});

btnSairAdmin.addEventListener('click', () => {
    mainAdmin.style.display = "none";
    mainCliente.style.display = "block";
});

function atualizarTabelaAdmin() {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];
    tabelaBody.innerHTML = '';
    ag.forEach((a, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${a.data}</td>
            <td>${a.horario}</td>
            <td>${a.nome}</td>
            <td>${a.servico}</td>
            <td>${a.telefone}</td>
            <td><input type="checkbox" ${a.atendido ? "checked" : ""} onchange="marcarAtendido(${i}, this.checked)"></td>
            <td class="acoes">
                <button class="btn-acao concluir" title="Marcar como atendido" onclick="marcarAtendido(${i}, ${!a.atendido})">${a.atendido ? "✅" : "☑️"}</button>
                <button class="btn-acao excluir" title="Excluir agendamento" onclick="excluirAgendamento(${i})">🗑️</button>
            </td>
        `;
        tabelaBody.appendChild(tr);
    });
}

function excluirAgendamento(i) {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];
    ag.splice(i, 1);
    localStorage.setItem('agendamentos', JSON.stringify(ag));
    atualizarTabelaAdmin();
    atualizarLista();
    atualizarContagem();
    gerarGraficos();
}

function marcarAtendido(i, status) {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];
    ag[i].atendido = status;
    localStorage.setItem('agendamentos', JSON.stringify(ag));
    atualizarTabelaAdmin();
    atualizarLista();
    atualizarContagem();
    gerarGraficos();
}

function atualizarContagem() {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];
    const c = {};
    ag.forEach(a => { if (!c[a.data]) c[a.data] = 0; if (a.atendido) c[a.data]++; });
    const lista = document.getElementById('listaContagem');
    lista.innerHTML = Object.keys(c).map(d => `<li>${d}: ${c[d]} atendimentos</li>`).join('');
}

function gerarGraficos() {
    const ag = JSON.parse(localStorage.getItem('agendamentos')) || [];

    const porDia = {};
    ag.forEach(a => { if (!porDia[a.data]) porDia[a.data] = 0; if (a.atendido) porDia[a.data]++; });

    const ctxDia = document.getElementById('graficoDia');
    if (ctxDia) new Chart(ctxDia.getContext('2d'), {
        type: 'bar',
        data: { labels: Object.keys(porDia), datasets: [{ data: Object.values(porDia), backgroundColor: '#29dbe2' }] },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    const porMes = {};
    ag.forEach(a => { const m = a.data.slice(0, 7); if (!porMes[m]) porMes[m] = 0; if (a.atendido) porMes[m]++; });
    const ctxMes = document.getElementById('graficoMes');
    if (ctxMes) new Chart(ctxMes.getContext('2d'), {
        type: 'line',
        data: { labels: Object.keys(porMes), datasets: [{ data: Object.values(porMes), borderColor: '#f70404', backgroundColor: 'rgba(247,4,4,0.2)', fill: true }] },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });
}

atualizarLista();