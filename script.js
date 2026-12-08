// Site de adoção – Adote um Amigo

const API = "https://dog.ceo/api";
const QUANTIDADE = 6;

const NOMES = [
    "Thor", "Mel", "Bidu", "Luna", "Paçoca", "Nina", "Bob", "Amora",
    "Fred", "Pipoca", "Max", "Maya", "Toby", "Jade", "Zeca", "Frida"
];
const PORTES = ["pequeno", "médio", "grande"];

const $ = (seletor) => document.querySelector(seletor);

function verificarHTML() {
    const obrigatorios = [
        "#filtro-raca", "#botao-buscar", "#status", "#lista-caes",
        "#modelo-cartao", "#formulario", "#cao-escolhido",
        "#nome-adotante", "#confirmacao"
    ];
    const doCartao = [
        ".cartao", ".cartao-foto", ".cartao-nome", ".cartao-raca",
        ".cartao-idade", ".cartao-porte", ".botao-adotar"
    ];

    for (const seletor of obrigatorios) {
        if (!$(seletor)) {
            console.warn(`Elemento ${seletor} não encontrado no HTML.`);
        }
    }

    const modelo = $("#modelo-cartao");
    if (!modelo) return;

    if (!modelo.content) {
        console.warn("#modelo-cartao precisa ser uma tag <template>.");
        return;
    }

    for (const seletor of doCartao) {
        if (!modelo.content.querySelector(seletor)) {
            console.warn(`Elemento ${seletor} não encontrado dentro do <template>.`);
        }
    }
}

// JS 1: consulta a API, aplica limite de 8 segundos e verifica a resposta.
async function consultar(caminho) {
    const controlador = new AbortController();
    const tempoLimite = setTimeout(() => controlador.abort(), 8000);

    try {
        const resposta = await fetch(API + caminho, {
            signal: controlador.signal
        });

        if (!resposta.ok) {
            throw new Error(`Erro na consulta: ${resposta.status}`);
        }

        const dados = await resposta.json();

        if (dados.status !== "success") {
            throw new Error("A API não conseguiu concluir a consulta.");
        }

        return dados.message;
    } catch (erro) {
        if (erro.name === "AbortError") {
            throw new Error("A consulta demorou demais. Tente novamente.");
        }
        if (!navigator.onLine) {
            throw new Error("Sem conexão com a internet. Verifique sua rede e tente novamente.");
        }
        throw erro;
    } finally {
        clearTimeout(tempoLimite);
    }
}

// JS 2: transforma o trecho da URL em um nome de raça.
function nomeDaRaca(url) {
    const caminho = new URL(url).pathname;
    const trecho = caminho.split("/breeds/")[1]?.split("/")[0];

    if (!trecho) return "Raça não identificada";

    const partes = trecho.split("-");
    const raca = partes.shift();

    if (partes.length > 0) {
        return `${raca} (${partes.join(" ")})`;
    }

    return raca;
}

// JS 3: preenche o seletor com as raças disponíveis na API.
async function preencherRacas() {
    const filtro = $("#filtro-raca");
    if (!filtro) return;

    try {
        const racas = await consultar("/breeds/list/all");
        filtro.replaceChildren(new Option("Todas as raças", ""));

        for (const [raca, variacoes] of Object.entries(racas).sort()) {
            filtro.add(new Option(raca, raca));

            for (const variacao of variacoes) {
                filtro.add(new Option(
                    `${raca} (${variacao})`,
                    `${raca}/${variacao}`
                ));
            }
        }
    } catch (erro) {
        $("#status").textContent = `Não foi possível carregar as raças: ${erro.message}`;
    }
}

// JS 4: cria um cartão usando uma cópia do template.
function criarCartao(url, nome) {
    const copia = $("#modelo-cartao").content.cloneNode(true);
    const cartao = copia.querySelector(".cartao");
    const foto = copia.querySelector(".cartao-foto");
    const raca = nomeDaRaca(url);
    const idade = Math.floor(Math.random() * 10) + 1;
    const porte = PORTES[Math.floor(Math.random() * PORTES.length)];

    copia.querySelector(".cartao-nome").textContent = nome;
    copia.querySelector(".cartao-raca").textContent = `Raça: ${raca}`;
    copia.querySelector(".cartao-idade").textContent = `Idade: ${idade} ${idade === 1 ? "ano" : "anos"}`;
    copia.querySelector(".cartao-porte").textContent = `Porte: ${porte}`;

    foto.src = url;
    foto.alt = `Foto de um cão da raça ${raca}`;
    foto.onerror = () => {
        foto.removeAttribute("src");
        foto.alt = `Foto indisponível: cão da raça ${raca}`;
    };

    cartao.querySelector(".botao-adotar").addEventListener("click", () => {
        $("#cao-escolhido").value = `${nome} - ${raca}`;
        $("#confirmacao").textContent = "";
        $("#adocao").scrollIntoView({ behavior: "smooth" });
    });

    return copia;
}

// JS 5: busca os cães e coloca os cartões na página.
async function buscarCaes() {
    const botao = $("#botao-buscar");
    const status = $("#status");
    const lista = $("#lista-caes");
    if (!botao || !status || !lista) return;

    botao.disabled = true;
    status.textContent = "Procurando cães...";
    lista.replaceChildren();

    try {
        const racaSelecionada = $("#filtro-raca").value;
        const caminho = racaSelecionada
            ? `/breed/${racaSelecionada}/images/random/${QUANTIDADE}`
            : `/breeds/image/random/${QUANTIDADE}`;

        const imagens = await consultar(caminho);
        const nomesDisponiveis = [...NOMES];

        for (const url of imagens) {
            const indice = Math.floor(Math.random() * nomesDisponiveis.length);
            const nome = nomesDisponiveis.splice(indice, 1)[0];
            lista.append(criarCartao(url, nome));
        }

        status.textContent = `${imagens.length} cães encontrados.`;
    } catch (erro) {
        status.textContent = `Não foi possível carregar os cães: ${erro.message}`;
    } finally {
        botao.disabled = false;
    }
}

// JS 6: mostra a confirmação sem enviar os dados ou recarregar a página.
function enviarPedido(evento) {
    evento.preventDefault();

    const cao = $("#cao-escolhido").value.trim();
    const nome = $("#nome-adotante").value.trim();
    const confirmacao = $("#confirmacao");

    if (!cao) {
        confirmacao.textContent = "Escolha um cão antes de enviar o pedido.";
        return;
    }

    confirmacao.textContent = `Obrigado, ${nome}! Seu pedido de interesse em adotar ${cao} foi registrado nesta demonstração.`;
    evento.target.reset();
}

$("#formulario")?.addEventListener("submit", enviarPedido);
$("#botao-buscar")?.addEventListener("click", buscarCaes);

verificarHTML();
preencherRacas();
buscarCaes();
