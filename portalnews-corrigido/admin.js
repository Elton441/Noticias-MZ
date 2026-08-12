
// =====================================================
// PAINEL ADMINISTRATIVO
// =====================================================


async function verificarLogin() {

    const resposta =
        await fetch(
            "/api/admin/verificar"
        );


    const dados =
        await resposta.json();


    if (!dados.autenticado) {

        window.location.href =
            "login.html";

        return false;

    }


    return true;

}


// =====================================================
// CARREGAR NOTÍCIAS
// =====================================================

async function carregarNoticiasAdmin() {

    const autenticado =
        await verificarLogin();


    if (!autenticado) {
        return;
    }


    const resposta =
        await fetch(
            "/api/admin/noticias"
        );


    const dados =
        await resposta.json();


    const lista =
        document.getElementById(
            "listaAdmin"
        );


    lista.innerHTML = "";


    if (
        !dados.noticias.length
    ) {

        lista.innerHTML =
            "<p>Nenhuma notícia publicada.</p>";

        return;

    }


    dados.noticias.forEach(
        noticia => {

            const div =
                document.createElement(
                    "div"
                );


            div.className =
                "admin-noticia";


            div.innerHTML = `

                <h3>

                    ${escapar(
                        noticia.titulo
                    )}

                </h3>


                <p>

                    Categoria:
                    ${escapar(
                        noticia.categoria
                    )}

                </p>


                <button
                    onclick="apagarNoticia('${noticia.id}')"
                >

                    🗑 Apagar

                </button>

            `;


            lista.appendChild(
                div
            );

        }
    );

}


// =====================================================
// PUBLICAR
// =====================================================

const form =
    document.getElementById(
        "formNoticia"
    );


form.addEventListener(
    "submit",
    async event => {

        event.preventDefault();


        const mensagem =
            document.getElementById(
                "mensagemAdmin"
            );


        const dados = {

            titulo:
                document.getElementById(
                    "titulo"
                ).value,

            categoria:
                document.getElementById(
                    "categoria"
                ).value,

            autor:
                document.getElementById(
                    "autor"
                ).value,

            descricao:
                document.getElementById(
                    "descricao"
                ).value,

            conteudo:
                document.getElementById(
                    "conteudo"
                ).value,

            imagem:
                document.getElementById(
                    "imagem"
                ).value

        };


        try {

            const resposta =
                await fetch(
                    "/api/admin/noticias",
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json"

                        },

                        body:
                            JSON.stringify(
                                dados
                            )

                    }
                );


            const resultado =
                await resposta.json();


            if (
                !resultado.sucesso
            ) {

                throw new Error(
                    resultado.erro
                );

            }


            mensagem.textContent =
                "✅ Notícia publicada com sucesso!";


            form.reset();


            document.getElementById(
                "autor"
            ).value =
                "Redação PortalNews";


            carregarNoticiasAdmin();


        } catch (erro) {

            mensagem.textContent =
                "❌ " +
                erro.message;

        }

    }
);


// =====================================================
// APAGAR
// =====================================================

async function apagarNoticia(
    id
) {

    if (
        !confirm(
            "Tem certeza que deseja apagar esta notícia?"
        )
    ) {

        return;

    }


    const resposta =
        await fetch(
            `/api/admin/noticias/${id}`,
            {

                method: "DELETE"

            }
        );


    const dados =
        await resposta.json();


    if (
        dados.sucesso
    ) {

        carregarNoticiasAdmin();

    } else {

        alert(
            dados.erro
        );

    }

}


// =====================================================
// SAIR
// =====================================================

async function sair() {

    await fetch(
        "/api/logout",
        {
            method: "POST"
        }
    );


    window.location.href =
        "login.html";

}


// =====================================================
// ESCAPAR
// =====================================================

function escapar(
    texto
) {

    return String(
        texto || ""
    )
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
// INICIAR
// =====================================================

carregarNoticiasAdmin();