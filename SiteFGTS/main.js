"use strict";

// ==============================
// 01 — AMBIENTE DE EXECUÇÃO
// ==============================

const isBackendMode =
    window.location.origin === "http://127.0.0.1:3000";


// ==============================
// 02 — RESPOSTAS DEMONSTRATIVAS
// ==============================

const demoTips = {

    "quitar dívidas": [
        "Liste suas dívidas e seus respectivos custos.",
        "Compare as possibilidades de negociação.",
        "Organize um orçamento que considere suas despesas essenciais."
    ],

    "investir o dinheiro": [
        "Estude conceitos de risco, liquidez e rentabilidade.",
        "Conheça seus objetivos financeiros.",
        "Consulte fontes confiáveis de educação financeira."
    ],

    "realizar um sonho (viagem, carro, etc)": [
        "Defina o custo total do objetivo.",
        "Estabeleça um prazo realista.",
        "Organize uma meta mensal de economia."
    ],

    "uma emergência": [
        "Identifique suas despesas essenciais.",
        "Avalie suas necessidades imediatas.",
        "Organize suas prioridades financeiras."
    ],

    "apenas ter uma ideia": [
        "Registre suas receitas e despesas.",
        "Identifique seus principais objetivos.",
        "Crie um planejamento financeiro."
    ]

};


// ==============================
// 03 — ELEMENTOS DO HTML
// ==============================

const byId = id => document.getElementById(id);

const menuButton = byId("mobile-menu-button");
const menu = byId("mobile-menu");

const form = byId("simulation-form");
const amountInput = byId("amount");
const goalInput = byId("goal");

const submitButton = byId("gemini-button");
const buttonLabel = byId("button-label");

const result = byId("ai-result");
const resultTitle = byId("result-title");
const content = byId("ai-content");

const spinner = byId("loading-spinner");
const statusMessage = byId("status-message");

const idleLabel = isBackendMode
    ? "Gerar dicas com Gemini"
    : "Gerar planejamento demonstrativo";

let isLoading = false;


// ==============================
// 04 — CONFIGURAR O MODO ATUAL
// ==============================

if (isBackendMode) {

    byId("mode-label").textContent =
        "Modo IA — Gemini API";

    byId("privacy-notice").textContent =
        "Use valores fictícios. O saldo e o objetivo serão enviados à API Gemini.";

}

buttonLabel.textContent = idleLabel;


// ==============================
// 05 — MENU RESPONSIVO
// ==============================

function setMenu(open) {

    menu.classList.toggle("open", open);

    menuButton.setAttribute(
        "aria-expanded",
        String(open)
    );

    menuButton.setAttribute(
        "aria-label",
        open ? "Fechar menu" : "Abrir menu"
    );

    menuButton.textContent = open ? "×" : "☰";

}

menuButton.addEventListener("click", () => {

    setMenu(!menu.classList.contains("open"));

});

menu.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

        if (menu.classList.contains("open")) {

            setMenu(false);

            menuButton.focus({
                preventScroll: true
            });

        }

    });

});


// Fechar menu com a tecla Escape

document.addEventListener("keydown", event => {

    if (
        event.key === "Escape" &&
        menu.classList.contains("open")
    ) {

        setMenu(false);
        menuButton.focus();

    }

});


// Fechar menu ao retornar para desktop

window.matchMedia("(min-width: 768px)")
    .addEventListener("change", () => {

        setMenu(false);

    });


// ==============================
// 06 — MODO DEMONSTRAÇÃO
// ==============================

function generateDemo(amount, goal) {

    const formatted = new Intl.NumberFormat("pt-BR", {

        style: "currency",
        currency: "BRL"

    }).format(amount);

    const label =
        goalInput.selectedOptions[0].textContent;

    return [

        `Saldo informado: ${formatted}`,
        `Objetivo: ${label}`,

        "",
        "Sugestões educacionais:",
        "",

        ...demoTips[goal].map((tip, index) =>
            `${index + 1}. ${tip}`
        ),

        "",

        "Modo demonstração: resposta predefinida, não gerada por inteligência artificial."

    ].join("\n");

}


// ==============================
// 07 — INTEGRAÇÃO COM GEMINI
// ==============================

async function requestAI(amount, goal) {

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 35000);

    try {

        const response = await fetch("/api/gemini", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                amount,
                goal
            }),

            signal: controller.signal

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(

                typeof data?.error === "string"

                    ? data.error

                    : `Erro HTTP ${response.status}.`

            );

        }

        if (
            typeof data?.text !== "string" ||
            !data.text.trim()
        ) {

            throw new Error(
                "A IA retornou uma resposta inválida ou vazia."
            );

        }

        return data.text;

    } finally {

        clearTimeout(timeout);

    }

}


// ==============================
// 08 — CONTROLE DE CARREGAMENTO
// ==============================

function setLoading(loading) {

    isLoading = loading;

    submitButton.disabled = loading;

    buttonLabel.textContent = loading

        ? "Processando..."

        : idleLabel;

    spinner.hidden = !loading;
    content.hidden = loading;

    result.setAttribute(
        "aria-busy",
        String(loading)
    );

}


// ==============================
// 09 — EXIBIR RESULTADO
// ==============================

function showResult(title, message, error = false) {

    result.hidden = false;

    resultTitle.textContent = title;

    content.textContent = message;

    content.classList.toggle(
        "error",
        error
    );

    statusMessage.textContent =
        `${title}. ${message}`;

}


// ==============================
// 10 — ENVIO DO FORMULÁRIO
// ==============================

form.addEventListener("submit", async event => {

    event.preventDefault();

    if (isLoading || !form.reportValidity()) {
        return;
    }

    const amount = amountInput.valueAsNumber;
    const goal = goalInput.value;


    // Validar os dados

    if (

        !Number.isFinite(amount) ||

        amount < 0.01 ||

        amount > 1000000 ||

        amountInput.validity.stepMismatch ||

        !Object.hasOwn(demoTips, goal)

    ) {

        showResult(

            "Dados inválidos",

            "Informe um valor válido e selecione um objetivo.",

            true

        );

        return;

    }


    // Preparar a interface

    result.hidden = false;

    resultTitle.textContent =
        "Seu planejamento";

    content.textContent = "";

    content.classList.remove("error");

    statusMessage.textContent = "";

    setLoading(true);


    // Respeitar a preferência de movimento do usuário

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    result.scrollIntoView({

        behavior: reducedMotion ? "auto" : "smooth",

        block: "start"

    });


    // Processar a consulta

    try {

        if (isBackendMode) {

            const text = await requestAI(
                amount,
                goal
            );

            showResult(
                "Sugestões geradas pelo Gemini",
                text
            );

        } else {

            const text = generateDemo(
                amount,
                goal
            );

            showResult(
                "Planejamento demonstrativo (sem IA)",
                text
            );

        }

    } catch (error) {

        let message =
            error.message || "Ocorreu um erro inesperado.";

        if (error.name === "AbortError") {

            message =
                "A consulta demorou muito. Tente novamente.";

        } else if (error instanceof TypeError) {

            message =
                "Não foi possível conectar ao servidor.";

        } else if (error instanceof SyntaxError) {

            message =
                "O servidor retornou uma resposta inválida.";

        }

        showResult(

            "Não foi possível gerar o planejamento",

            message,

            true

        );

    } finally {

        setLoading(false);

    }

});