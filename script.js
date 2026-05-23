"use strict";
const API_URL = 'http://localhost:3000/api';

// Executa ao carregar a página
window.onload = () => {
    const token = localStorage.getItem('token_clinica');
    if (!token) {
        alert("Acesso negado! Por favor, faça login primeiro.");
        window.location.href = 'login.html';
    }
};

function logout() {
    localStorage.removeItem('token_clinica');
    window.location.href = 'login.html';
}

// 🛠️ FUNÇÃO ATUALIZAR TABELA AJUSTADA PARA A ROTA ETAPA5
async function atualizarTabela() {
    const tabelaBody = document.getElementById('tabela-pacientes');
    if (!tabelaBody) return;

    try {
        const token = localStorage.getItem('token_clinica');
        
        // Mudamos para /etapa5, que é a rota real do seu server.ts que lista os pacientes
        const response = await fetch(`${API_URL}/etapa5`, { 
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();
            
            // Como o seu server.ts retorna { pacientes: [...] }, pegamos a lista de dentro de data.pacientes
            const pacientes = data.pacientes || []; 
            
            tabelaBody.innerHTML = ''; 

            if (pacientes.length === 0) {
                tabelaBody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding: 15px; color: var(--text-muted);">Nenhum paciente cadastrado.</td></tr>`;
                return;
            }

            pacientes.forEach((p) => {
                const row = document.createElement('tr');
                
                // Mapeamento correto das colunas que vêm da tabela do SQLite
                const idPaciente = p.id || '-';
                const nomePaciente = p.nome || 'Sem nome';
                const sintomaPaciente = p.sintoma || p.descricao_sintoma || 'Disponível nos relatórios';

                row.innerHTML = `
                    <td style="font-weight: bold; color: var(--primary); padding: 12px 10px;">${idPaciente}</td>
                    <td style="padding: 12px 10px;">${nomePaciente}</td>
                    <td style="padding: 12px 10px;"><span style="background: #e0f2fe; color: #0369a1; padding: 4px 8px; border-radius: 4px; font-size: 0.85rem;">${sintomaPaciente}</span></td>
                `;
                tabelaBody.appendChild(row);
            });
        }
    } catch (error) {
        console.error("Erro ao carregar tabela de IDs:", error);
    }
}

// GET genérico para as etapas
async function fetchData(endpoint) {
    const box = document.getElementById('resultado');
    if (!box)
        return;
    box.innerHTML = "Carregando...";
    try {
        const response = await fetch(`${API_URL}/${endpoint}`);
        const data = await response.json();
        if (endpoint === 'etapa10') {
            box.innerHTML = `🏆 Sintoma mais frequente: ${data.descricao}\n📊 Frequência: ${data.frequencia}`;
        }
        else {
            box.innerHTML = JSON.stringify(data, null, 2);
        }
    }
    catch (error) {
        box.innerHTML = "Erro ao conectar com a API.";
    }
}

// 🛠️ FUNÇÃO REGISTRAR ATENDIMENTO CORRIGIDA (Adicionado o Token de Autenticação)
async function registrarAtendimento() {
    const nomeInput = document.getElementById('nome');
    const sintomaInput = document.getElementById('sintoma');
    const box = document.getElementById('resultado');
    if (!nomeInput || !sintomaInput || !box)
        return;
    const nome = nomeInput.value;
    const sintoma = sintomaInput.value;
    if (!nome || !sintoma) {
        box.innerHTML = "Preencha nome e sintoma!";
        return;
    }
    try {
        const token = localStorage.getItem('token_clinica'); // Pega o token salvo no login

        const response = await fetch(`${API_URL}/atendimento`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // 💻 Enviando o token para liberar o salvamento
            },
            body: JSON.stringify({ nome, sintoma })
        });
        const data = await response.json();
        if (data.error) {
            box.innerHTML = `❌ Erro: ${data.error}`;
        }
        else {
            box.innerHTML = `✅ ${data.message}\nPaciente: ${data.paciente}\nSintoma: ${data.sintoma}`;
            
            nomeInput.value = '';
            sintomaInput.value = '';
            
            atualizarTabela();
        }
    }
    catch (error) {
        box.innerHTML = "Erro ao salvar atendimento.";
    }
}

// PUT Atualizar (Corrigido para atualizar a tabela na hora)
async function atualizarPaciente() {
    const idInput = document.getElementById('manage-id');
    const nomeInput = document.getElementById('manage-nome');
    const box = document.getElementById('resultado');
    if (!idInput || !nomeInput || !box)
        return;
    const id = idInput.value;
    const nome = nomeInput.value;
    if (!id || !nome) {
        box.innerHTML = "⚠️ Preencha o ID do Paciente e o Novo Nome!";
        return;
    }
    box.innerHTML = "Atualizando...";
    try {
        const token = localStorage.getItem('token_clinica');
        const response = await fetch(`${API_URL}/pacientes/${id}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nome })
        });
        const data = await response.json();
        if (data.error) {
            box.innerHTML = `❌ Erro: ${data.error}`;
        }
        else {
            box.innerHTML = `✅ Sucesso!\n${JSON.stringify(data, null, 2)}`;
            alert(data.message);
            
            nomeInput.value = '';
            idInput.value = ''; // Limpa o ID também
            
            // 🔥 Recarrega a tabela na tela imediatamente
            atualizarTabela();
        }
    }
    catch (error) {
        box.innerHTML = "Erro ao atualizar paciente.";
    }
}

// DELETE Deletar (Corrigido para atualizar a tabela na hora)
async function deletarPaciente() {
    const idInput = document.getElementById('manage-id');
    const box = document.getElementById('resultado');
    if (!idInput || !box)
        return;
    const id = idInput.value;
    if (!id) {
        box.innerHTML = "⚠️ Insira o ID do Paciente para deletar!";
        return;
    }
    if (!confirm(`Tem certeza que deseja deletar o paciente com ID ${id}?`))
        return;
    box.innerHTML = "Deletando...";
    try {
        const token = localStorage.getItem('token_clinica');
        const response = await fetch(`${API_URL}/pacientes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (data.error) {
            box.innerHTML = `❌ Erro: ${data.error}`;
        }
        else {
            box.innerHTML = `🗑️ Removido!\n${JSON.stringify(data, null, 2)}`;
            alert(data.message);
            
            idInput.value = '';
            
            // 🔥 Recarrega a tabela na tela imediatamente
            atualizarTabela();
        }
    }
    catch (error) {
        box.innerHTML = "Erro ao deletar paciente.";
    }
}

// Mapeando os Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    atualizarTabela();

    document.getElementById('btn-logout')?.addEventListener('click', logout);
    document.getElementById('btn-registrar')?.addEventListener('click', registrarAtendimento);
    document.getElementById('btn-atualizar')?.addEventListener('click', atualizarPaciente);
    document.getElementById('btn-deletar')?.addEventListener('click', deletarPaciente);
    
    document.getElementById('btn-etapa6')?.addEventListener('click', () => fetchData('etapa6'));
    document.getElementById('btn-etapa7')?.addEventListener('click', () => fetchData('etapa7'));
    document.getElementById('btn-etapa8')?.addEventListener('click', () => fetchData('etapa8'));
    document.getElementById('btn-etapa9')?.addEventListener('click', () => fetchData('etapa9'));
    document.getElementById('desafio-btn')?.addEventListener('click', () => fetchData('etapa10'));
});