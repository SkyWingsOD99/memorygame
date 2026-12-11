// Configuração da dificuldade: quantidade de linhas, colunas e pares
const dificuldades = {
    facil: {
        nome: "Fácil",
        linhas: 3,
        colunas: 4,
        pares: 6
    },
    medio: {
        nome: "Médio",
        linhas: 4,
        colunas: 4,
        pares: 8
    },
    dificil: {
        nome: "Difícil",
        linhas: 4,
        colunas: 6,
        pares: 12
    }
};

// Emojis que vão nas cartas
const simbolosDisponiveis = [
    "🐱", "🐶", "🦊", "🐸", "🐼", "🐵",
    "🦁", "🐰", "🐻", "🐯", "🐨", "🐮"
];

// Referências do HTML
const menuInicial = document.getElementById("menu-inicial");
const areaJogo = document.getElementById("area-jogo");
const telaVitoria = document.getElementById("tela-vitoria");
const seletorDificuldade = document.getElementById("dificuldade");
const tabuleiro = document.getElementById("tabuleiro");
const elementoTentativas = document.getElementById("tentativas");
const elementoPares = document.getElementById("pares");
const elementoTotalPares = document.getElementById("total-pares");
const elementoTempo = document.getElementById("tempo");
const elementoNivelAtual = document.getElementById("nivel-atual");
const elementoResumo = document.getElementById("resumo-partida");

// Referências aos botões
const botaoIniciar = document.getElementById("iniciar");
const botaoReiniciar = document.getElementById("reiniciar");
const botaoTrocarDificuldade = document.getElementById("trocar-dificuldade");
const botaoJogarNovamente = document.getElementById("jogar-novamente");
const botaoNovaDificuldade = document.getElementById("nova-dificuldade");

// Variáveis que controlam o estado da partida atual
let cartas = [];
let primeiraCarta = null;
let segundaCarta = null;
let bloqueado = false;
let tentativas = 0;
let paresEncontrados = 0;
let segundos = 0;
let intervalo = null;
let jogoIniciado = false;
let dificuldadeAtual = "medio";

function embaralhar(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
}

// Abre o menu de dificuldade e esconde as telas de jogo e vitória
function mostrarMenu() {
    clearInterval(intervalo);
    menuInicial.hidden = false;
    areaJogo.hidden = true;
    telaVitoria.hidden = true;
}

// Inicia uma partida usando a dificuldade escolhida no menu
function iniciarJogo() {
    dificuldadeAtual = seletorDificuldade.value;
    const configuracao = dificuldades[dificuldadeAtual];

    // Interrompe o cronômetro
    clearInterval(intervalo);

    // Reinicia os dados da partida
    primeiraCarta = null;
    segundaCarta = null;
    bloqueado = false;
    tentativas = 0;
    paresEncontrados = 0;
    segundos = 0;
    jogoIniciado = false;

    // Seleciona a quantidade de símbolos necessária para a dificuldade
    const simbolosDaPartida = simbolosDisponiveis.slice(0, configuracao.pares);

    // Duplica cada símbolo para criar os pares e embaralha as cartas
    cartas = embaralhar([...simbolosDaPartida, ...simbolosDaPartida]);

    // Atualiza o número de colunas do CSS pra formar a grade escolhida
    tabuleiro.style.setProperty("--colunas", configuracao.colunas);

    // Atualiza o nome do nível e o total de pares
    elementoNivelAtual.textContent =
        `Dificuldade: ${configuracao.nome} (${configuracao.linhas} x ${configuracao.colunas})`;
    elementoTotalPares.textContent = configuracao.pares;

    // Atualiza os indicadores para os valores iniciais
    atualizarInformacoes();

    // Limpa cartas antigas e cria um novo tabuleiro
    tabuleiro.innerHTML = "";

    cartas.forEach((simbolo, index) => {
        const carta = document.createElement("button");
        carta.type = "button";
        carta.classList.add("carta");
        carta.textContent = "?";
        carta.setAttribute("aria-label", `Carta ${index + 1}, fechada`);

        carta.dataset.simbolo = simbolo;
        carta.dataset.index = index;

        carta.addEventListener("click", () => revelarCarta(carta));

        tabuleiro.appendChild(carta);
    });

    // Mostra a área do jogo e esconde o menu e a tela de vitória
    menuInicial.hidden = true;
    telaVitoria.hidden = true;
    areaJogo.hidden = false;
}

// Revela a carta clicada e registra a primeira ou a segunda seleção
function revelarCarta(carta) {
    // Não permite selecionar cartas durante o bloqueio, nem cartas que já foram reveladas ou combinadas
    if (
        bloqueado ||
        carta.classList.contains("revelada") ||
        carta.classList.contains("combinada")
    ) {
        return;
    }

    // O cronômetro começa somente no primeiro clique
    if (!jogoIniciado) {
        jogoIniciado = true;
        iniciarCronometro();
    }

    // Mostra o símbolo e marca a carta como revelada
    carta.textContent = carta.dataset.simbolo;
    carta.classList.add("revelada");
    carta.setAttribute(
        "aria-label",
        `Carta ${Number(carta.dataset.index) + 1}, ${carta.dataset.simbolo}`
    );

    // Se for a primeira carta escolhida, guarda sua referência e espera a segunda
    if (primeiraCarta === null) {
        primeiraCarta = carta;
        return;
    }

    // Guarda a segunda carta escolhida e contabiliza uma tentativa
    segundaCarta = carta;
    tentativas++;
    atualizarInformacoes();

    // Compara os símbolos das duas cartas
    verificarCombinacao();
}

// Compara as duas cartas e decide se mantém o par aberto ou o esconde
function verificarCombinacao() {
    // Verifica se os símbolos das duas cartas são iguais
    const combinou =
        primeiraCarta.dataset.simbolo === segundaCarta.dataset.simbolo;

    if (combinou) {
        primeiraCarta.classList.add("combinada");
        segundaCarta.classList.add("combinada");

        // Desativa os botões para impedir que sejam clicados novamente
        primeiraCarta.disabled = true;
        segundaCarta.disabled = true;

        paresEncontrados++;

        // Limpa as referências para a próxima jogada
        primeiraCarta = null;
        segundaCarta = null;

        atualizarInformacoes();

        // Verifica se todos os pares do nível atual foram encontrados
        if (paresEncontrados === dificuldades[dificuldadeAtual].pares) {
            finalizarJogo();
        }
    } else {
        // Bloqueia o tabuleiro enquanto as cartas incorretas ficam visíveis
        bloqueado = true;

        // Aguarda um segundo antes de esconder as duas cartas
        setTimeout(() => {
            primeiraCarta.textContent = "?";
            segundaCarta.textContent = "?";

            // Remove o estado visual de carta revelada
            primeiraCarta.classList.remove("revelada");
            segundaCarta.classList.remove("revelada");

            // Atualiza os textos acessíveis das cartas fechadas
            primeiraCarta.setAttribute(
                "aria-label",
                `Carta ${Number(primeiraCarta.dataset.index) + 1}, fechada`
            );
            segundaCarta.setAttribute(
                "aria-label",
                `Carta ${Number(segundaCarta.dataset.index) + 1}, fechada`
            );

            // Limpa as referências e libera o tabuleiro
            primeiraCarta = null;
            segundaCarta = null;
            bloqueado = false;
        }, 1000);
    }
}

// Inicia a contagem de tempo, atualizando o visor a cada segundo
function iniciarCronometro() {
    intervalo = setInterval(() => {
        segundos++;
        atualizarInformacoes();
    }, 1000);
}

// Atualiza os contadores e formata o tempo no padrão minutos:segundos
function atualizarInformacoes() {
    elementoTentativas.textContent = tentativas;
    elementoPares.textContent = paresEncontrados;

    // Converte o total de segundos em minutos completos e segundos restantes
    const minutos = Math.floor(segundos / 60);
    const restante = segundos % 60;

    // Acrescenta zero à esquerda quando o valor tiver apenas um dígito
    elementoTempo.textContent =
        String(minutos).padStart(2, "0") + ":" +
        String(restante).padStart(2, "0");
}

// Encerra a partida e oferece a opção de repetir ou trocar de dificuldade
function finalizarJogo() {
    // Para o cronômetro
    clearInterval(intervalo);

    // Monta um resumo com dificuldade, tentativas e tempo final
    const nomeNivel = dificuldades[dificuldadeAtual].nome;
    elementoResumo.textContent =
        `Nível: ${nomeNivel} | Tentativas: ${tentativas} | Tempo: ${elementoTempo.textContent}`;

    // Esconde o tabuleiro e mostra a tela de vitória
    areaJogo.hidden = true;
    telaVitoria.hidden = false;
}

// Botão do menu inicial: começa o jogo na dificuldade selecionada
botaoIniciar.addEventListener("click", iniciarJogo);

// Reinicia a partida mantendo a dificuldade atual selecionada
botaoReiniciar.addEventListener("click", iniciarJogo);

// Durante a partida, permite voltar ao menu para escolher outro nível
botaoTrocarDificuldade.addEventListener("click", mostrarMenu);

// Após vencer, inicia outra partida no mesmo nível
botaoJogarNovamente.addEventListener("click", iniciarJogo);

// Após vencer, volta ao menu para escolher uma dificuldade diferente
botaoNovaDificuldade.addEventListener("click", mostrarMenu);

// Exibe o menu inicial quando a página é carregada
mostrarMenu();
