// Elementos do formulário
const formulario = document.querySelector("#meuFormulario");
const nome = document.querySelector("#txtNome");
const sobrenome = document.querySelector("#txtSobrenome");
const dataNascimento = document.querySelector("#txtData");
const senha = document.querySelector("#txtSenha");
const confirmarSenha = document.querySelector("#txtConfirmar");
const mensagem = document.querySelector("#mensagemFormulario");

// Exibe mensagens para o usuário
function exibirMensagem(texto, sucesso = false) {
    mensagem.textContent = texto;
    mensagem.style.color = sucesso ? "#166534" : "#B91C1C";
}

// Valida os campos personalizados
function validarFormulario() {

    if (nome.value.trim() === "") {
        exibirMensagem("Preencha seu nome.");
        nome.focus();
        return false;
    }

    if (sobrenome.value.trim() === "") {
        exibirMensagem("Preencha seu sobrenome.");
        sobrenome.focus();
        return false;
    }

    if (dataNascimento.value > dataNascimento.max) {
        exibirMensagem("Informe uma data de nascimento válida.");
        dataNascimento.focus();
        return false;
    }

    if (senha.value.length < 8) {
        exibirMensagem("A senha deve possuir pelo menos 8 caracteres.");
        senha.focus();
        return false;
    }

    if (senha.value !== confirmarSenha.value) {
        exibirMensagem("As senhas não coincidem.");
        confirmarSenha.focus();
        return false;
    }

    return true;
}

// Define a data máxima de nascimento
const hoje = new Date();

const ano = hoje.getFullYear();
const mes = String(hoje.getMonth() + 1).padStart(2, "0");
const dia = String(hoje.getDate()).padStart(2, "0");

dataNascimento.max = `${ano}-${mes}-${dia}`;

// Evento de envio do formulário
formulario.addEventListener("submit", function (event) {

    event.preventDefault();

    if (!validarFormulario()) {
        return;
    }

    formulario.reset();

    exibirMensagem(
        "Formulário validado com sucesso! Nenhum dado foi armazenado.",
        true
    );
});

// Remove mensagens antigas ao editar campos
formulario.addEventListener("input", function () {
    mensagem.textContent = "";
});

// Evento de limpeza do formulário
formulario.addEventListener("reset", function () {
    mensagem.textContent = "";
});