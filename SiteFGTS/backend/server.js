import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";


// ==============================
// 01 — DIRETÓRIOS DO PROJETO
// ==============================

const backendDirectory = path.dirname(
    fileURLToPath(import.meta.url)
);

const frontendDirectory = path.resolve(
    backendDirectory,
    ".."
);


// ==============================
// 02 — VARIÁVEIS DE AMBIENTE
// ==============================

dotenv.config({

    path: path.join(
        backendDirectory,
        ".env"
    )

});


// ==============================
// 03 — CONFIGURAÇÕES DO SERVIDOR
// ==============================

const app = express();

const HOST = "127.0.0.1";
const PORT = 3000;

const allowedHost = `${HOST}:${PORT}`;
const allowedOrigin = `http://${allowedHost}`;

const GEMINI_API_KEY =
    process.env.GEMINI_API_KEY?.trim();

const GEMINI_MODEL =
    process.env.GEMINI_MODEL?.trim();


// ==============================
// 04 — OBJETIVOS PERMITIDOS
// ==============================

const validGoals = new Set([

    "quitar dívidas",

    "investir o dinheiro",

    "realizar um sonho (viagem, carro, etc)",

    "uma emergência",

    "apenas ter uma ideia"

]);

let requestTimes = [];


// ==============================
// 05 — SEGURANÇA
// ==============================

app.disable("x-powered-by");

app.use((req, res, next) => {

    res.setHeader(
        "X-Content-Type-Options",
        "nosniff"
    );

    res.setHeader(
        "X-Frame-Options",
        "DENY"
    );

    res.setHeader(
        "Referrer-Policy",
        "no-referrer"
    );

    res.setHeader(

        "Content-Security-Policy",

        "default-src 'self'; " +
        "base-uri 'none'; " +
        "frame-ancestors 'none'; " +
        "form-action 'self'"

    );

    const origin = req.get("origin");

    if (

        req.get("host") !== allowedHost ||

        (origin && origin !== allowedOrigin)

    ) {

        return res.status(403).json({

            error: "Acesso não autorizado."

        });

    }

    next();

});

app.use(express.json({

    limit: "4kb"

}));


// ==============================
// 06 — ROTAS PÚBLICAS
// ==============================

app.get(["/", "/front.html"], (req, res) => {

    res.sendFile(

        path.join(
            frontendDirectory,
            "front.html"
        )

    );

});

app.get("/main.css", (req, res) => {

    res.sendFile(

        path.join(
            frontendDirectory,
            "main.css"
        )

    );

});

app.get("/main.js", (req, res) => {

    res.sendFile(

        path.join(
            frontendDirectory,
            "main.js"
        )

    );

});


// ==============================
// 07 — VERIFICAÇÃO DO SERVIDOR
// ==============================

app.get("/api/health", (req, res) => {

    res.json({

        status: "online",

        service: "FGTS Facil API"

    });

});


// ==============================
// 08 — INTEGRAÇÃO COM GEMINI
// ==============================

app.post("/api/gemini", async (req, res) => {

    res.setHeader(
        "Cache-Control",
        "no-store"
    );


    // Validar o formato da requisição

    if (!req.is("application/json")) {

        return res.status(415).json({

            error: "Formato de requisição inválido."

        });

    }


    // Receber os dados

    const { amount, goal } = req.body || {};


    // Validar o saldo

    if (

        typeof amount !== "number" ||

        !Number.isFinite(amount) ||

        amount < 0.01 ||

        amount > 1000000 ||

        Math.abs(
            amount * 100 - Math.round(amount * 100)
        ) > 0.000001

    ) {

        return res.status(400).json({

            error: "Valor informado inválido."

        });

    }


    // Validar o objetivo

    if (!validGoals.has(goal)) {

        return res.status(400).json({

            error: "Objetivo informado inválido."

        });

    }


    // Verificar as variáveis de ambiente

    if (!GEMINI_API_KEY || !GEMINI_MODEL) {

        return res.status(503).json({

            error: "Configure a chave e o modelo Gemini no arquivo .env."

        });

    }


    // ==============================
    // RATE LIMITING
    // ==============================

    const now = Date.now();

    requestTimes = requestTimes.filter(

        time => now - time < 60000

    );

    if (requestTimes.length >= 5) {

        const retryAfter = Math.max(

            1,

            Math.ceil(
                (60000 - (now - requestTimes[0])) / 1000
            )

        );

        res.setHeader(
            "Retry-After",
            String(retryAfter)
        );

        return res.status(429).json({

            error: "Limite de consultas atingido. Tente novamente em instantes."

        });

    }

    requestTimes.push(now);


    // ==============================
    // CONSTRUÇÃO DO PROMPT
    // ==============================

    const systemPrompt = `

        Você é um assistente de educação financeira.

        Responda em português do Brasil.

        Apresente três sugestões educacionais curtas,
        utilizando texto simples.

        Não recomende empréstimos, investimentos
        ou produtos financeiros específicos.

        Não invente taxas, regras ou valores
        de antecipação do FGTS.

        Não prometa retornos financeiros.

        Identifique o conteúdo como educacional.

    `;

    const userQuery = `

        Valor fictício: R$ ${amount}.

        Objetivo educacional: ${goal}.

        Apresente três sugestões gerais de planejamento.

    `;


    // ==============================
    // CONFIGURAÇÃO DA API
    // ==============================

    const apiUrl =

        "https://generativelanguage.googleapis.com" +

        `/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}` +

        ":generateContent";

    const payload = {

        systemInstruction: {

            parts: [{
                text: systemPrompt
            }]

        },

        contents: [{

            role: "user",

            parts: [{
                text: userQuery
            }]

        }],

        generationConfig: {

            maxOutputTokens: 1024

        }

    };


    // ==============================
    // REQUISIÇÃO AO GEMINI
    // ==============================

    try {

        const response = await fetch(apiUrl, {

            method: "POST",

            headers: {

                "Content-Type": "application/json",

                "x-goog-api-key": GEMINI_API_KEY

            },

            body: JSON.stringify(payload),

            signal: AbortSignal.timeout(25000)

        });


        // Limite da API

        if (response.status === 429) {

            return res.status(429).json({

                error: "Limite da API Gemini atingido."

            });

        }


        // Falha de comunicação

        if (!response.ok) {

            console.error(
                "Gemini HTTP:",
                response.status
            );

            return res.status(502).json({

                error: "Falha no Gemini. Verifique a chave e o modelo."

            });

        }


        // Processar a resposta

        const data = await response.json();

        const parts =

            data.candidates?.[0]?.content?.parts ?? [];

        const text = parts

            .filter(part => !part.thought)

            .map(part => part.text || "")

            .join("\n")

            .trim();


        // Validar o resultado

        if (!text) {

            return res.status(502).json({

                error: "A IA retornou uma resposta vazia."

            });

        }


        // Retornar somente o texto

        return res.json({

            text

        });

    } catch (error) {

        console.error(
            "Gemini:",
            error.name
        );

        const timeout =

            error.name === "TimeoutError" ||

            error.name === "AbortError";

        return res.status(timeout ? 504 : 502).json({

            error: timeout

                ? "A consulta excedeu o tempo limite."

                : "Falha na comunicação com o Gemini."

        });

    }

});


// ==============================
// 09 — ROTAS INEXISTENTES
// ==============================

app.use((req, res) => {

    res.status(404).json({

        error: "Recurso não encontrado."

    });

});


// ==============================
// 10 — TRATAMENTO GLOBAL DE ERROS
// ==============================

app.use((err, req, res, next) => {

    if (res.headersSent) {

        return next(err);

    }

    if (err.type === "entity.too.large") {

        return res.status(413).json({

            error: "Requisição muito grande."

        });

    }

    if (err.type === "entity.parse.failed") {

        return res.status(400).json({

            error: "JSON inválido."

        });

    }

    console.error(
        "Erro interno:",
        err.name
    );

    return res.status(500).json({

        error: "Erro interno do servidor."

    });

});


// ==============================
// 11 — INICIALIZAÇÃO
// ==============================

app.listen(PORT, HOST, () => {

    console.log(

        `Servidor rodando em http://${HOST}:${PORT}`

    );

    if (!GEMINI_API_KEY || !GEMINI_MODEL) {

        console.warn(

            "Gemini não configurado no .env local."

        );

    }

});