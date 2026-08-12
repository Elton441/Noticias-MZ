
document.addEventListener(
    "DOMContentLoaded",
    () => {

        const formLogin =
            document.getElementById(
                "formLogin"
            );

        const mensagem =
            document.getElementById(
                "mensagemLogin"
            );

        const btnEntrar =
            document.getElementById(
                "btnEntrar"
            );


        // ==========================================
        // VERIFICAR SE OS ELEMENTOS EXISTEM
        // ==========================================

        if (!formLogin) {

            console.error(
                "Formulário #formLogin não encontrado."
            );

            return;
        }


        // ==========================================
        // LOGIN
        // ==========================================

        formLogin.addEventListener(
            "submit",
            async (event) => {

                event.preventDefault();


                const usuario =
                    document
                        .getElementById(
                            "usuario"
                        )
                        .value
                        .trim();


                const senha =
                    document
                        .getElementById(
                            "senha"
                        )
                        .value;


                // ==================================
                // VALIDAR CAMPOS
                // ==================================

                if (
                    !usuario ||
                    !senha
                ) {

                    mensagem.textContent =
                        "❌ Preencha usuário e senha.";

                    return;
                }


                // ==================================
                // ALTERAR BOTÃO
                // ==================================

                btnEntrar.disabled =
                    true;

                btnEntrar.textContent =
                    "Entrando...";

                mensagem.textContent =
                    "";


                try {

                    // ==============================
                    // ENVIAR LOGIN PARA O SERVIDOR
                    // ==============================

                    const resposta =
                        await fetch(
                            "/api/login",
                            {

                                method:
                                    "POST",

                                credentials:
                                    "include",

                                headers: {

                                    "Content-Type":
                                        "application/json"

                                },

                                body:
                                    JSON.stringify({

                                        usuario:
                                            usuario,

                                        senha:
                                            senha

                                    })

                            }
                        );


                    // ==============================
                    // LER RESPOSTA
                    // ==============================

                    const dados =
                        await resposta.json();


                    console.log(
                        "Resposta do servidor:",
                        dados
                    );


                    // ==============================
                    // LOGIN INCORRETO
                    // ==============================

                    if (
                        !resposta.ok ||
                        !dados.sucesso
                    ) {

                        throw new Error(

                            dados.erro ||
                            "Usuário ou senha incorretos."

                        );
                    }


                    // ==============================
                    // LOGIN CORRETO
                    // ==============================

                    mensagem.textContent =
                        "✅ Login realizado com sucesso!";


                    // ==============================
                    // IR PARA ADMIN
                    // ==============================

                    setTimeout(
                        () => {

                            window.location.href =
                                "/admin.html";

                        },
                        500
                    );


                } catch (erro) {

                    console.error(
                        "Erro no login:",
                        erro
                    );


                    mensagem.textContent =
                        "❌ " +
                        erro.message;


                    // ==============================
                    // RESTAURAR BOTÃO
                    // ==============================

                    btnEntrar.disabled =
                        false;

                    btnEntrar.textContent =
                        "🔐 Entrar";

                }

            }
        );

    }
);

