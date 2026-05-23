"use strict";
async function autenticar() {
    const usuarioInput = document.getElementById('usuario');
    const senhaInput = document.getElementById('senha');
    const erroBox = document.getElementById('mensagem-erro');
    if (!usuarioInput || !senhaInput || !erroBox)
        return;
    const usuario = usuarioInput.value;
    const senha = senhaInput.value;
    erroBox.innerHTML = "";
    try {
        const response = await fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario, senha })
        });
        const data = await response.json();
        if (response.ok && data.auth) {
            // Salva o Token JWT retornado pelo back-end no navegador
            localStorage.setItem('token_clinica', data.token);
            window.location.href = 'index.html';
        }
        else {
            erroBox.innerHTML = data.error || "Falha no login.";
        }
    }
    catch (error) {
        erroBox.innerHTML = "Não foi possível conectar com o servidor.";
    }
}
// Vincula o clique do botão quando a página estiver carregada
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-acessar')?.addEventListener('click', autenticar);
});
