function enviarMensagem(event) {

    event.preventDefault();

    const nome = document.getElementById('nome').value.trim();
    const mensagem = document.getElementById('mensagem').value.trim();
    const telefone = '5541999005683'
    const status = document.getElementById('status-form');

    status.textContent = '';

    // Validar o nome

    if (nome.length < 2 || nome.length > 80) {
        status.textContent = 'Informe um nome válido.';
        document.getElementById('nome').focus();
        return;
    }

    // Validar a mensagem

    if (mensagem.length < 5 || mensagem.length > 500) {
        status.textContent =
            'A mensagem deve conter entre 5 e 500 caracteres.';

        document.getElementById('mensagem').focus();
        return;
    }

    // Preparar a mensagem

    const texto = `Olá, me chamo ${nome}.\n\n${mensagem}`;

    const msgFormatada = encodeURIComponent(texto);

    const url = `https://wa.me/${telefone}?text=${msgFormatada}`;

    // Abrir o WhatsApp

    window.open(url, '_blank', 'noopener,noreferrer');

    status.textContent =
        'Finalize o envio no WhatsApp. Caso não abra, permita pop-ups e tente novamente.';
}

// Limpar o feedback quando o formulário for editado

document.getElementById('formulario')?.addEventListener('input', () => {
    document.getElementById('status-form').textContent = '';
});

const menu = document.querySelector('.menu');
const toggleBtn = document.querySelector('.menu-toggle');
const overlay = document.querySelector('.menu-overlay');

function controlarMenu(aberto) {

    menu.classList.toggle('aberto', aberto);

    overlay.classList.toggle('aberto', aberto);

    document.body.classList.toggle('menu-aberto', aberto);

    toggleBtn.setAttribute('aria-expanded', String(aberto));

    toggleBtn.setAttribute(
        'aria-label',
        aberto ? 'Fechar menu' : 'Abrir menu'
    );
}

function fecharMenu() {
    controlarMenu(false);
}

if (toggleBtn && menu && overlay) {

    toggleBtn.addEventListener('click', () => {

        const aberto = !menu.classList.contains('aberto');

        controlarMenu(aberto);
    });

    overlay.addEventListener('click', () => {
        fecharMenu();
        toggleBtn.focus();
    });

    document.querySelectorAll('.menu-link').forEach(link => {

        link.addEventListener('click', () => {

            if (menu.classList.contains('aberto')) {
                fecharMenu();
                toggleBtn.focus({ preventScroll: true });
            }
        });
    });

    // Fechar o menu com a tecla Escape

    document.addEventListener('keydown', event => {

        if (
            event.key === 'Escape' &&
            menu.classList.contains('aberto')
        ) {
            fecharMenu();
            toggleBtn.focus();
        }
    });

    // Restaurar o menu ao retornar para desktop

    window.matchMedia('(max-width: 768px)')
        .addEventListener('change', fecharMenu);
}

document.querySelectorAll('.link-projeto a.codigo').forEach(link => {
    link.addEventListener('click', e => {
        if (!link.getAttribute('href') || link.getAttribute('href') === '#') {
            e.preventDefault();

            let alerta = document.createElement('div');
            alerta.className = 'alerta-projeto';
            alerta.textContent = '🚧 Código não disponível no momento';

            document.body.appendChild(alerta);

            setTimeout(() => alerta.classList.add('mostrar'), 10);

            setTimeout(() => {
                alerta.classList.remove('mostrar');
                setTimeout(() => alerta.remove(), 400);
            }, 3000);
        }
    });
});

function mostrarAlerta(texto) {
    let alerta = document.createElement('div');
    alerta.className = 'alerta-projeto';
    alerta.textContent = texto;

    document.body.appendChild(alerta);

    setTimeout(() => alerta.classList.add('mostrar'), 10);

    setTimeout(() => {
        alerta.classList.remove('mostrar');
        setTimeout(() => alerta.remove(), 400);
    }, 3000);
}

const linkEmail = document.querySelector('.contato-link[href^="mailto:"]');

if (linkEmail) {
    linkEmail.addEventListener('click', e => {
        const email = linkEmail.getAttribute('href').replace('mailto:', '');

        if (navigator.clipboard) {
            navigator.clipboard.writeText(email)
                .then(() => mostrarAlerta('📋 E-mail copiado: ' + email))
                .catch(() => mostrarAlerta('✉️ ' + email));
        }
        // Não usamos preventDefault: se o usuário tiver um cliente de
        // e-mail configurado, o mailto ainda tenta abrir normalmente.
    });
}

const formulario = document.getElementById('formulario');
if (formulario) {
    formulario.addEventListener('submit', enviarMensagem);
}

// ==============================
// FILTROS DE PROJETOS
// ==============================

const botoesFiltro = document.querySelectorAll('.filtro-botao');
const cardsProjetos = document.querySelectorAll('.projetos-card');

const contadorProjetos = document.getElementById('contador-projetos');

// Atualizar a quantidade de projetos

function atualizarContador(quantidade) {

    if (quantidade === 0) {
        contadorProjetos.textContent =
            'Nenhum projeto encontrado nesta categoria.';
        return;
    }

    contadorProjetos.textContent = quantidade === 1
        ? '1 projeto encontrado'
        : `${quantidade} projetos encontrados`;
}

// Filtrar os projetos

function filtrarProjetos(filtro) {

    let quantidade = 0;

    botoesFiltro.forEach(botao => {

        const ativo = botao.dataset.filtro === filtro;

        botao.classList.toggle('ativo', ativo);

        botao.setAttribute('aria-pressed', String(ativo));
    });

    cardsProjetos.forEach(card => {

        const categorias = card.dataset.categoria
            .trim()
            .split(/\s+/);

        const mostrar =
            filtro === 'todos' ||
            categorias.includes(filtro);

        card.hidden = !mostrar;

        if (mostrar) {

            card.classList.add('visivel');

            quantidade++;
        }
    });

    atualizarContador(quantidade);
}

// Eventos dos botões

botoesFiltro.forEach(botao => {

    botao.addEventListener('click', () => {

        filtrarProjetos(botao.dataset.filtro);
    });
});

// Contagem inicial

atualizarContador(cardsProjetos.length);

// ==============================
// ANIMAÇÕES DE ENTRADA
// ==============================

const elementosReveal = document.querySelectorAll('.reveal');

const movimentoReduzido = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
);

// Verificar se o navegador suporta a funcionalidade

if ('IntersectionObserver' in window && !movimentoReduzido.matches) {

    const observador = new IntersectionObserver(entradas => {

        entradas.forEach(entrada => {

            if (entrada.isIntersecting) {

                entrada.target.classList.add('visivel');
                entrada.target.classList.remove('pendente');

                observador.unobserve(entrada.target);
            }
        });

    }, {
        threshold: 0,
        rootMargin: '0px 0px 40px 0px'
    });

    elementosReveal.forEach(elemento => {

        if (!elemento.classList.contains('visivel')) {

            elemento.classList.add('pendente');

            observador.observe(elemento);
        }
    });

} else {

    elementosReveal.forEach(elemento => {

        elemento.classList.add('visivel');
    });
}

const botaoTopo = document.getElementById('botao-topo');

window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
        botaoTopo.classList.add('visivel');
    } else {
        botaoTopo.classList.remove('visivel');
    }
});

botaoTopo.addEventListener('click', () => {

    window.scrollTo({
        top: 0,
        behavior: movimentoReduzido.matches
            ? 'instant'
            : 'smooth'
    });
});

// Controlar a visibilidade do menu durante a rolagem

let ultimoScroll = Math.max(0, window.scrollY);

window.addEventListener('scroll', () => {

    const scrollAtual = Math.max(0, window.scrollY);

    if (window.innerWidth > 768) {
        toggleBtn.classList.remove('escondido');
        ultimoScroll = scrollAtual;
        return;
    }

    if (
        menu.classList.contains('aberto') ||
        scrollAtual <= 80
    ) {
        toggleBtn.classList.remove('escondido');
        ultimoScroll = scrollAtual;
        return;
    }

    if (Math.abs(scrollAtual - ultimoScroll) < 5) {
        return;
    }

    if (scrollAtual > ultimoScroll) {

        // Rolando para baixo
        toggleBtn.classList.add('escondido');

    } else {

        // Rolando para cima
        toggleBtn.classList.remove('escondido');

    }

    ultimoScroll = scrollAtual;

}, { passive: true });

// ========================================
// SCROLLSPY — ACTIVE NAVIGATION
// ========================================

const secoesNavegacao = document.querySelectorAll(
    'main > section[id]'
);

const linksNavegacao = document.querySelectorAll(
    '.menu-link[href^="#"]'
);

function atualizarScrollSpy() {

    const posicao = window.scrollY + 150;

    let secaoAtiva = secoesNavegacao[0]?.id;

    secoesNavegacao.forEach(secao => {

        if (posicao >= secao.offsetTop) {
            secaoAtiva = secao.id;
        }
    });

    // Identificar o final da página

    const finalPagina =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 5;

    if (finalPagina && secoesNavegacao.length) {
        secaoAtiva =
            secoesNavegacao[secoesNavegacao.length - 1].id;
    }

    // Atualizar os links

    linksNavegacao.forEach(link => {

        const ativo =
            link.getAttribute('href') === `#${secaoAtiva}`;

        link.classList.toggle('ativo', ativo);

        if (ativo) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

window.addEventListener('scroll', atualizarScrollSpy, {
    passive: true
});

window.addEventListener('resize', atualizarScrollSpy);

window.addEventListener('load', atualizarScrollSpy);

atualizarScrollSpy();