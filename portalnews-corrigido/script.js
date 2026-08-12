
// =====================================================
// PORTALNEWS - SCRIPT
// =====================================================


// =====================================================
// DATA
// =====================================================

function mostrarData() {

    const elemento =
        document.getElementById(
            "dataAtual"
        );

    if (!elemento) {
        return;
    }


    const agora =
        new Date();


    elemento.textContent =
        agora.toLocaleDateString(
            "pt-PT",
            {
                day: "2-digit",
                month: "long",
                year: "numeric"
            }
        );

}


mostrarData();


// =====================================================
// MENU
// =====================================================

function abrirMenu() {

    const menu =
        document.getElementById(
            "menuLateral"
        );

    const fundo =
        document.getElementById(
            "fundoMenu"
        );


    menu.classList.add("aberto");

    fundo.classList.add("ativo");

}


function fecharMenu() {

    const menu =
        document.getElementById(
            "menuLateral"
        );

    const fundo =
        document.getElementById(
            "fundoMenu"
        );


    menu.classList.remove("aberto");

    fundo.classList.remove("ativo");

}


window.abrirMenu =
    abrirMenu;

window.fecharMenu =
    fecharMenu;


// =====================================================
// ELEMENTOS
// =====================================================

const listaNoticias =
    document.getElementById(
        "listaNoticias"
    );


const tituloNoticias =
    document.getElementById(
        "tituloNoticias"
    );


const campoPesquisa =
    document.getElementById(
        "campoPesquisa"
    );


const noticiaDestaque =
    document.getElementById(
        "noticiaDestaque"
    );


// =====================================================
// TÍTULO DA CATEGORIA
// =====================================================

function nomeCategoria(
    categoria
) {

    const nomes = {

        todas:
            "📰 Últimas Notícias",

        mocambique:
            "🇲🇿 Notícias de Moçambique",

        internacional:
            "🌍 Notícias Internacionais",

        desporto:
            "⚽ Notícias de Desporto",

        tecnologia:
            "💻 Notícias de Tecnologia",

        entretenimento:
            "🎬 Notícias de Entretenimento",

        economia:
            "💰 Notícias de Economia"

    };


    return (
        nomes[categoria] ||
        "📰 Notícias"
    );

}


// =====================================================
// CARREGAR NOTÍCIAS
// =====================================================

async function carregarNoticias(
    categoria = "todas"
) {

    if (!listaNoticias) {
        return;
    }


    listaNoticias.innerHTML = `

        <div class="carregando">

            📰 Buscando notícias...

        </div>

    `;


    try {

        const resposta =
            await fetch(
                `/api/noticias?categoria=${categoria}`
            );


        if (!resposta.ok) {

            throw new Error(
                `Erro HTTP ${resposta.status}`
            );

        }


        const dados =
            await resposta.json();


        if (!dados.sucesso) {

            throw new Error(
                dados.erro ||
                "Erro ao carregar notícias."
            );

        }


        if (tituloNoticias) {

            tituloNoticias.textContent =
                nomeCategoria(
                    categoria
                );

        }


        mostrarNoticias(
            dados.noticias
        );


        mostrarDestaque(
            dados.noticias
        );


    } catch (erro) {

        console.error(
            erro
        );


        listaNoticias.innerHTML = `

            <div class="erro">

                <h3>

                    ⚠️ Erro ao carregar notícias

                </h3>

                <p>

                    ${erro.message}

                </p>

                <button
                    onclick="carregarNoticias('${categoria}')"
                >

                    Tentar novamente

                </button>

            </div>

        `;

    }

}


// =====================================================
// MOSTRAR DESTAQUE
// =====================================================

function mostrarDestaque(
    noticias
) {

    if (
        !noticiaDestaque ||
        !noticias ||
        noticias.length === 0
    ) {

        return;
    }


    const noticia =
        noticias[0];


    const imagem =
        noticia.imagem ||
        "https://placehold.co/1000x500?text=PortalNews";


    noticiaDestaque.innerHTML = `

        <img
            src="${imagem}"
            alt="${escapar(
                noticia.titulo
            )}"
            onerror="
                this.src='https://placehold.co/1000x500?text=PortalNews'
            "
        >


        <div class="destaque-overlay">

            <span>

                ${escapar(
                    noticia.fonte ||
                    "PortalNews"
                )}

            </span>


            <h1>

                ${escapar(
                    noticia.titulo
                )}

            </h1>


            <p>

                ${escapar(
                    limitarTexto(
                        noticia.descricao,
                        220
                    )
                )}

            </p>


            <button
                onclick="abrirNoticia(${JSON.stringify(
                    noticia
                ).replace(/"/g, '&quot;')})"
            >

                Ler notícia

            </button>

        </div>

    `;

}


// =====================================================
// MOSTRAR NOTÍCIAS
// =====================================================

function mostrarNoticias(
    noticias
) {

    if (!listaNoticias) {
        return;
    }


    listaNoticias.innerHTML = "";


    if (
        !noticias ||
        noticias.length === 0
    ) {

        listaNoticias.innerHTML = `

            <div class="sem-noticias">

                <h3>

                    Nenhuma notícia encontrada.

                </h3>

                <p>

                    Tente outra categoria.

                </p>

            </div>

        `;

        return;
    }


    noticias.forEach(
        noticia => {

            const artigo =
                document.createElement(
                    "article"
                );


            artigo.className =
                "card-noticia";


            const imagem =
                noticia.imagem ||
                "https://placehold.co/600x350?text=PortalNews";


            artigo.innerHTML = `

                <img
                    src="${imagem}"
                    alt="${escapar(
                        noticia.titulo
                    )}"
                    onerror="
                        this.src='https://placehold.co/600x350?text=PortalNews'
                    "
                >


                <div class="card-conteudo">

                    <small>

                        ${escapar(
                            noticia.fonte ||
                            "PortalNews"
                        )}

                    </small>


                    <h3>

                        ${escapar(
                            noticia.titulo
                        )}

                    </h3>


                    <p>

                        ${escapar(
                            limitarTexto(
                                noticia.descricao,
                                250
                            )
                        )}

                    </p>


                    <div class="card-rodape">

                        <span>

                            ${formatarData(
                                noticia.data
                            )}

                        </span>


                        <button
                            class="ler"
                            onclick="abrirNoticia(
                                ${JSON.stringify(
                                    noticia
                                ).replace(
                                    /"/g,
                                    '&quot;'
                                )}
                            )"
                        >

                            Ler notícia →

                        </button>

                    </div>

                </div>

            `;


            listaNoticias.appendChild(
                artigo
            );

        }
    );

}


// =====================================================
// ABRIR NOTÍCIA
// =====================================================

function abrirNoticia(
    noticia
) {

    sessionStorage.setItem(
        "noticiaSelecionada",
        JSON.stringify(
            noticia
        )
    );


    window.location.href =
        "noticia.html";

}


window.abrirNoticia =
    abrirNoticia;


// =====================================================
// PESQUISA
// =====================================================

async function pesquisar() {

    const termo =
        campoPesquisa.value
            .trim()
            .toLowerCase();


    if (!termo) {

        carregarNoticias(
            "todas"
        );

        return;

    }


    try {

        const resposta =
            await fetch(
                "/api/noticias?categoria=todas"
            );


        const dados =
            await resposta.json();


        const resultados =
            dados.noticias.filter(
                noticia => {

                    const texto = `

                        ${noticia.titulo}

                        ${noticia.descricao}

                        ${noticia.conteudo}

                        ${noticia.fonte}

                    `.toLowerCase();


                    return texto.includes(
                        termo
                    );

                }
            );


        tituloNoticias.textContent =
            `🔎 Resultados para: ${termo}`;


        mostrarNoticias(
            resultados
        );


    } catch (erro) {

        console.error(
            erro
        );

    }

}


window.pesquisar =
    pesquisar;


// =====================================================
// ENTER
// =====================================================

if (campoPesquisa) {

    campoPesquisa.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter"
            ) {

                pesquisar();

            }

        }
    );

}


// =====================================================
// LIMITAR TEXTO
// =====================================================

function limitarTexto(
    texto,
    limite
) {

    if (!texto) {
        return "";
    }


    if (
        texto.length <= limite
    ) {

        return texto;

    }


    return (
        texto.substring(
            0,
            limite
        ) + "..."
    );

}


// =====================================================
// ESCAPAR HTML
// =====================================================

function escapar(
    texto
) {

    if (!texto) {
        return "";
    }


    return String(texto)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


// =====================================================
// DATA
// =====================================================

function formatarData(
    data
) {

    if (!data) {
        return "";
    }


    const d =
        new Date(data);


    if (
        isNaN(
            d.getTime()
        )
    ) {

        return "";

    }


    return d.toLocaleDateString(
        "pt-PT"
    );

}


// =====================================================
// INICIAR
// =====================================================

carregarNoticias(
    "todas"
);


// =====================================================
// ATUALIZAÇÃO
// =====================================================

setInterval(
    () => {

        carregarNoticias(
            "todas"
        );

    },
    10 * 60 * 1000
);