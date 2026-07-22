import { exerciciosIniciais } from './dados/exercicios.js';

class AppTreino {
    constructor() {
        this.inicializarDados();
        this.container = document.getElementById('app-container');
        this.atrelarEventosNavegacao();
        this.renderizarHome();
    }

    inicializarDados() {
        if (!localStorage.getItem('exercicios')) {
            localStorage.setItem('exercicios', JSON.stringify(exerciciosIniciais));
        }
        if (!localStorage.getItem('historico')) {
            localStorage.setItem('historico', JSON.stringify({}));
        }
        if (!localStorage.getItem('configuracoes')) {
            localStorage.setItem('configuracoes', JSON.stringify({ treinosExecucoes: {} }));
        }
    }

    getDados() {
        return {
            exercicios: JSON.parse(localStorage.getItem('exercicios')),
            historico: JSON.parse(localStorage.getItem('historico')),
            configuracoes: JSON.parse(localStorage.getItem('configuracoes'))
        };
    }

    salvarDados(dados) {
        localStorage.setItem('exercicios', JSON.stringify(dados.exercicios));
        localStorage.setItem('historico', JSON.stringify(dados.historico));
        localStorage.setItem('configuracoes', JSON.stringify(dados.configuracoes));
    }

    atrelarEventosNavegacao() {
        document.getElementById('btn-home').addEventListener('click', () => {
            this.ativarNav('btn-home');
            this.renderizarHome();
        });
        document.getElementById('btn-stats').addEventListener('click', () => {
            this.ativarNav('btn-stats');
            this.renderizarEstatisticas();
        });
        document.getElementById('btn-backup').addEventListener('click', () => {
            this.ativarNav('btn-backup');
            this.renderizarBackup();
        });
    }

    ativarNav(id) {
        document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }

    renderizarHome() {
        this.container.innerHTML = `
            <div class="card">
                <h2>🏋 Meu Treino</h2>
                <div class="btn-grid">
                    <button class="btn-treino" data-treino="A">A</button>
                    <button class="btn-treino" data-treino="B">B</button>
                    <button class="btn-treino" data-treino="C">C</button>
                    <button class="btn-treino" data-treino="D">D</button>
                </div>
            </div>
        `;

        this.container.querySelectorAll('.btn-treino').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.renderizarTelaTreino(e.target.dataset.treino);
            });
        });
    }

    renderizarTelaTreino(letraTreino) {
        const dados = this.getDados();
        const exerciciosTreino = dados.exercicios
            .filter(ex => ex.treino === letraTreino && ex.ativo)
            .sort((a, b) => a.ordem - b.ordem);

        let html = `<h2>Treino ${letraTreino}</h2>`;

        if (exerciciosTreino.length === 0) {
            html += `<p class="card">Nenhum exercício cadastrado ou ativo para este treino.</p>`;
        } else {
            exerciciosTreino.forEach(ex => {
                const historicoEx = dados.historico[ex.id] || [];
                const ultimaCarga = historicoEx.length > 0 ? historicoEx[historicoEx.length - 1].carga + 'kg' : 'Nenhuma';
                const melhorCarga = historicoEx.reduce((max, h) => h.carga > max ? h.carga : max, 0);
                
                const listaHistoricoHTML = historicoEx.slice(-3).reverse().map(h => 
                    `<div>${h.data} - ${h.carga}kg</div>`
                ).join('');

                html += `
                     <div class="card exercicio-card" data-id="${ex.id}">
                    <img src="${ex.imagem}" alt="${ex.nome}"> <!-- Esta linha define a tag img -->
                        <h3>${ex.nome}</h3>
                        <p>${ex.musculo} | ${ex.equipamento}</p>
                        <p>${ex.series} séries | ${ex.repeticoes} repetições</p>
                        
                        <div class="historico-lista">
                            <small>Histórico Recente:</small>
                            ${listaHistoricoHTML || '<div>Sem registros</div>'}
                            <small><strong>Melhor Carga:</strong> ${melhorCarga ? melhorCarga + 'kg' : 'N/A'}</small>
                        </div>

                        <p style="margin-top: 10px;">Última carga: <strong>${ultimaCarga}</strong></p>
                        
                        <label>Carga hoje (kg):</label>
                        <input type="number" step="0.5" class="input-carga" placeholder="Ex: 55">
                        
                        <button class="primary btn-salvar-ex" data-id="${ex.id}">Salvar</button>
                    </div>
                `;
            });
        }

        const configTreino = dados.configuracoes.treinosExecucoes?.[letraTreino] || { count: 0, ultimo: 'Nunca' };
        html += `
            <div class="card">
                <p>Treino ${letraTreino} executado: <strong>${configTreino.count} vezes</strong></p>
                <p>Último treino: <strong>${configTreino.ultimo}</strong></p>
                <button class="success" id="btn-finalizar-treino" data-treino="${letraTreino}">✓ Finalizar treino</button>
            </div>
            <button class="primary" style="background:#444; color:#fff;" id="btn-voltar">Voltar</button>
        `;

        this.container.innerHTML = html;

        this.container.querySelectorAll('.btn-salvar-ex').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                const card = e.target.closest('.card');
                const input = card.querySelector('.input-carga');
                const carga = parseFloat(input.value);

                if (!isNaN(carga)) {
                    this.salvarProgressoExercicio(id, carga);
                    input.value = '';
                    this.renderizarTelaTreino(letraTreino);
                } else {
                    alert('Insira um valor de carga válido.');
                }
            });
        });

        const btnFinalizar = document.getElementById('btn-finalizar-treino');
        if (btnFinalizar) {
            btnFinalizar.addEventListener('click', (e) => {
                this.finalizarTreino(e.target.dataset.treino);
            });
        }

        document.getElementById('btn-voltar').addEventListener('click', () => {
            this.renderizarHome();
        });
    }

    salvarProgressoExercicio(id, carga) {
        const dados = this.getDados();
        if (!dados.historico[id]) dados.historico[id] = [];
        
        const dataHoje = new Date().toLocaleDateString('pt-BR');
        dados.historico[id].push({ data: dataHoje, carga: carga });
        
        this.salvarDados(dados);
    }

    finalizarTreino(letraTreino) {
        const dados = this.getDados();
        if (!dados.configuracoes.treinosExecucoes) dados.configuracoes.treinosExecucoes = {};
        
        const atual = dados.configuracoes.treinosExecucoes[letraTreino] || { count: 0 };
        const dataHoje = new Date().toLocaleDateString('pt-BR');
        
        dados.configuracoes.treinosExecucoes[letraTreino] = {
            count: atual.count + 1,
            ultimo: dataHoje
        };

        this.salvarDados(dados);
        alert(`Treino ${letraTreino} finalizado com sucesso!`);
        this.renderizarTelaTreino(letraTreino);
    }

    renderizarEstatisticas() {
        const dados = this.getDados();
        let totalPesoGeral = 0;
        let exercicioMaisTreinado = { nome: 'N/A', total: 0 };

        for (let id in dados.historico) {
            const hist = dados.historico[id];
            const exInfo = dados.exercicios.find(e => e.id === id);
            const nomeEx = exInfo ? exInfo.nome : id;

            if (hist.length > exercicioMaisTreinado.total) {
                exercicioMaisTreinado = { nome: nomeEx, total: hist.length };
            }

            hist.forEach(h => {
                totalPesoGeral += (h.carga * (exInfo?.series || 4) * 10); // Estimativa simples baseada nas séries
            });
        }

        this.container.innerHTML = `
            <div class="card">
                <h2>📈 Estatísticas</h2>
                <p style="margin-top: 1rem;">Volume total estimado levantado:</p>
                <h3 style="color: var(--accent-color);">${totalPesoGeral.toLocaleString('pt-BR')} kg</h3>
                
                <p style="margin-top: 1.5rem;">Exercício mais treinado:</p>
                <h3>${exercicioMaisTreinado.nome} (${exercicioMaisTreinado.total} registros)</h3>
            </div>
        `;
    }

    renderizarBackup() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Backup de Dados</h2>
                <p style="margin-top: 1rem;">Exportar seus dados atuais:</p>
                <button class="primary" id="btn-exportar" style="margin-top: 0.5rem;">Baixar backup.json</button>
                
                <p style="margin-top: 2rem;">Importar arquivo de backup:</p>
                <input type="file" id="input-importar" accept=".json" style="margin-top: 0.5rem;">

                <p style="margin-top: 2rem; color: var(--danger-color, #cf6679);">Zona de Perigo:</p>
                <button id="btn-resetar" style="background-color: var(--danger-color, #cf6679); color: #121212; border: none; width: 100%; padding: 0.8rem; font-weight: bold; border-radius: 8px; cursor: pointer; margin-top: 0.5rem;">Resetar para Padrão (Exercícios Iniciais)</button>
            </div>
        `;

        // Evento de Exportar
        document.getElementById('btn-exportar').addEventListener('click', () => {
            const dados = this.getDados();
            const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'backup.json';
            a.click();
            URL.revokeObjectURL(url);
        });

        // Evento de Importar
        document.getElementById('input-importar').addEventListener('change', (e) => {
            const arquivo = e.target.files[0];
            if (!arquivo) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const dadosImportados = JSON.parse(event.target.result);
                    if (dadosImportados.exercicios && dadosImportados.historico) {
                        localStorage.setItem('exercicios', JSON.stringify(dadosImportados.exercicios));
                        localStorage.setItem('historico', JSON.stringify(dadosImportados.historico));
                        if (dadosImportados.configuracoes) {
                            localStorage.setItem('configuracoes', JSON.stringify(dadosImportados.configuracoes));
                        }
                        alert('Backup restaurado com sucesso!');
                        this.renderizarHome();
                    } else {
                        alert('Arquivo de backup inválido.');
                    }
                } catch (err) {
                    alert('Erro ao processar o arquivo JSON.');
                }
            };
            reader.readAsText(arquivo);
        });

        // Evento de Resetar
        document.getElementById('btn-resetar').addEventListener('click', () => {
            if (confirm('Tem certeza que deseja resetar os exercícios para o padrão inicial? Seus históricos anteriores vinculados a IDs antigos podem ser afetados.')) {
                // Remove apenas os exercícios e configurações básicas, ou limpa tudo se preferir
                localStorage.removeItem('exercicios');
                
                // Recarrega os exercícios iniciais do arquivo importado
                this.inicializarDados();
                alert('Aplicativo resetado com sucesso para os exercícios iniciais!');
                this.renderizarHome();
            }
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new AppTreino();
});