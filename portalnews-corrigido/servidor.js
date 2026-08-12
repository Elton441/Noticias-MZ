
// ============================================================
// PORTALNEWS - SERVIDOR PRINCIPAL
// Notícias automáticas + RSS + imagens originais + login
// ============================================================

const express = require("express");
const cors = require("cors");
const Parser = require("rss-parser");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const cheerio = require("cheerio");

require("dotenv").config();

const app = express();

// ============================================================
// CONFIGURAÇÕES
// ============================================================

const PORTA = Number(process.env.PORT || 3000);

const parser = new Parser({
    timeout: 20000,
    headers: {
        "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151 Safari/537.36"
    },

    customFields: {
        item: [
            ["media:content", "mediaContent", { keepArray: true }],
            ["media:thumbnail", "mediaThumbnail", { keepArray: true }],
            ["content:encoded", "contentEncoded"]
        ]
    }
});

// ============================================================
// PASTAS
// ============================================================

const PASTA_PUBLIC = path.join(__dirname, "public");
const PASTA_DATA = path.join(__dirname, "data");
const PASTA_IMAGENS = path.join(PASTA_PUBLIC, "imagens");

const ARQUIVO_NOTICIAS = path.join(
    PASTA_DATA,
    "noticias.json"
);

// Criar pastas automaticamente
for (const pasta of [
    PASTA_PUBLIC,
    PASTA_DATA,
    PASTA_IMAGENS
]) {
    if (!fs.existsSync(pasta)) {
        fs.mkdirSync(pasta, {
            recursive: true
        });
    }
}

// Criar noticias.json
if (!fs.existsSync(ARQUIVO_NOTICIAS)) {
    fs.writeFileSync(
        ARQUIVO_NOTICIAS,
        "[]",
        "utf8"
    );
}

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json({
    limit: "10mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "10mb"
}));

// ============================================================
// SESSÃO
// ============================================================

app.use(
    session({
        secret:
            process.env.SESSION_SECRET ||
            "portalnews-secret-mude-isto",

        resave: false,

        saveUninitialized: false,

        cookie: {
            maxAge:
                1000 *
                60 *
                60 *
                4,

            httpOnly: true,

            sameSite: "lax",

            secure:
                process.env.NODE_ENV === "production"
        }
    })
);

// ============================================================
// ARQUIVOS PÚBLICOS
// ============================================================

app.use(
    express.static(PASTA_PUBLIC)
);

// ============================================================
// ADMINISTRADOR
// ============================================================

const ADMIN_USER =
    process.env.ADMIN_USER || "admin";

const ADMIN_PASSWORD =
    process.env.ADMIN_PASSWORD || "";

const ADMIN_PASSWORD_HASH =
    process.env.ADMIN_PASSWORD_HASH || "";

// ============================================================
// CATEGORIAS
// ============================================================

const CATEGORIAS = [
    "mocambique",
    "internacional",
    "desporto",
    "tecnologia",
    "entretenimento",
    "economia"
];

// ============================================================
// FONTES RSS
// ============================================================
//
// IMPORTANTE:
// Não coloque páginas normais como:
// https://stv.co.mz/
// dentro do rss-parser.
//
// Elas não são necessariamente feeds RSS.
//
// ============================================================

const FONTES = {

    mocambique: [

        {
            nome: "AllAfrica Moçambique",
            url:
                "https://allafrica.com/tools/headlines/rdf/mozambique/headlines.rdf"
        },

        {
            nome: "Club of Mozambique",
            url:
                "https://clubofmozambique.com/feed/"
        }

    ],

    internacional: [

        {
            nome: "Al Jazeera",
            url:
                "https://www.aljazeera.com/xml/rss/all.xml"
        },

        {
            nome: "BBC World",
            url:
                "https://feeds.bbci.co.uk/news/world/rss.xml"
        }

    ],

    desporto: [

        {
            nome: "BBC Sport",
            url:
                "https://feeds.bbci.co.uk/sport/rss.xml"
        }

    ],

    tecnologia: [

        {
            nome: "TechCrunch",
            url:
                "https://techcrunch.com/feed/"
        }

    ],

    entretenimento: [

        {
            nome: "BBC Entertainment",
            url:
                "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml"
        }

    ],

    economia: [

        {
            nome: "BBC Business",
            url:
                "https://feeds.bbci.co.uk/news/business/rss.xml"
        }

    ]

};

// ============================================================
// LER NOTÍCIAS LOCAIS
// ============================================================

function lerNoticiasLocais() {

    try {

        const dados =
            fs.readFileSync(
                ARQUIVO_NOTICIAS,
                "utf8"
            );

        const noticias =
            JSON.parse(dados);

        if (!Array.isArray(noticias)) {
            return [];
        }

        return noticias;

    } catch (erro) {

        console.error(
            "Erro ao ler noticias.json:",
            erro.message
        );

        return [];
    }
}

// ============================================================
// GUARDAR NOTÍCIAS
// ============================================================

function guardarNoticiasLocais(noticias) {

    try {

        fs.writeFileSync(
            ARQUIVO_NOTICIAS,
            JSON.stringify(
                noticias,
                null,
                2
            ),
            "utf8"
        );

        return true;

    } catch (erro) {

        console.error(
            "Erro ao guardar noticias:",
            erro.message
        );

        return false;
    }
}

// ============================================================
// LIMPAR HTML
// ============================================================

function limparHTML(texto) {

    if (!texto) {
        return "";
    }

    return String(texto)

        .replace(
            /<script[\s\S]*?<\/script>/gi,
            ""
        )

        .replace(
            /<style[\s\S]*?<\/style>/gi,
            ""
        )

        .replace(
            /<[^>]+>/g,
            " "
        )

        .replace(
            /&nbsp;/gi,
            " "
        )

        .replace(
            /&amp;/gi,
            "&"
        )

        .replace(
            /&quot;/gi,
            '"'
        )

        .replace(
            /&#39;/gi,
            "'"
        )

        .replace(
            /\s+/g,
            " "
        )

        .trim();
}

// ============================================================
// GERAR ID
// ============================================================

function gerarIdRSS(item) {

    const identificador =
        item.guid ||
        item.id ||
        item.link ||
        item.title ||
        Date.now();

    return (
        "rss-" +
        Buffer
            .from(
                String(identificador)
            )
            .toString("base64")
            .replace(
                /[^a-zA-Z0-9]/g,
                ""
            )
            .substring(0, 100)
    );
}

// ============================================================
// TRANSFORMAR URL EM ABSOLUTA
// ============================================================

function urlAbsoluta(url, base) {

    if (!url) {
        return "";
    }

    try {

        return new URL(
            url,
            base
        ).href;

    } catch {

        return url;
    }
}

// ============================================================
// EXTRAIR IMAGEM
// ============================================================

function obterImagem(item, urlFonte) {

    // --------------------------------------------------------
    // enclosure
    // --------------------------------------------------------

    if (
        item.enclosure &&
        item.enclosure.url
    ) {

        return urlAbsoluta(
            item.enclosure.url,
            urlFonte
        );
    }

    // --------------------------------------------------------
    // mediaContent
    // --------------------------------------------------------

    if (
        item.mediaContent
    ) {

        const lista =
            Array.isArray(
                item.mediaContent
            )
                ? item.mediaContent
                : [item.mediaContent];

        for (
            const media
            of lista
        ) {

            const url =
                media?.$?.url ||
                media?.url;

            if (url) {

                return urlAbsoluta(
                    url,
                    urlFonte
                );
            }
        }
    }

    // --------------------------------------------------------
    // mediaThumbnail
    // --------------------------------------------------------

    if (
        item.mediaThumbnail
    ) {

        const lista =
            Array.isArray(
                item.mediaThumbnail
            )
                ? item.mediaThumbnail
                : [item.mediaThumbnail];

        for (
            const media
            of lista
        ) {

            const url =
                media?.$?.url ||
                media?.url;

            if (url) {

                return urlAbsoluta(
                    url,
                    urlFonte
                );
            }
        }
    }

    // --------------------------------------------------------
    // image
    // --------------------------------------------------------

    if (item.image) {

        if (
            typeof item.image ===
            "string"
        ) {

            return urlAbsoluta(
                item.image,
                urlFonte
            );
        }

        if (item.image.url) {

            return urlAbsoluta(
                item.image.url,
                urlFonte
            );
        }

        if (
            item.image.$?.href
        ) {

            return urlAbsoluta(
                item.image.$.href,
                urlFonte
            );
        }
    }

    // --------------------------------------------------------
    // procurar no HTML
    // --------------------------------------------------------

    const html =
        item.contentEncoded ||
        item["content:encoded"] ||
        item.content ||
        item.description ||
        "";

    if (html) {

        const $ =
            cheerio.load(
                String(html)
            );

        let imagem =
            $("img")
                .first()
                .attr("src");

        if (!imagem) {

            imagem =
                $("img")
                    .first()
                    .attr("data-src");
        }

        if (!imagem) {

            imagem =
                $("img")
                    .first()
                    .attr("data-lazy-src");
        }

        if (imagem) {

            return urlAbsoluta(
                imagem,
                urlFonte
            );
        }
    }

    return "";
}

// ============================================================
// NOME SEGURO PARA IMAGEM
// ============================================================

function nomeArquivoImagem(id, urlImagem) {

    let extensao = ".jpg";

    try {

        const pathname =
            new URL(
                urlImagem
            ).pathname;

        const encontrada =
            path.extname(
                pathname
            );

        if (
            encontrada &&
            encontrada.length <= 5
        ) {

            extensao =
                encontrada
                    .split("?")[0];
        }

    } catch {
        // usar jpg
    }

    if (
        ![
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
            ".gif"
        ].includes(
            extensao.toLowerCase()
        )
    ) {

        extensao = ".jpg";
    }

    return (
        id.replace(
            /[^a-zA-Z0-9_-]/g,
            ""
        ) +
        extensao
    );
}

// ============================================================
// DESCARREGAR IMAGEM ORIGINAL
// ============================================================

async function guardarImagemLocal(
    id,
    urlImagem
) {

    if (!urlImagem) {
        return "";
    }

    try {

        if (
            !urlImagem.startsWith(
                "http://"
            ) &&
            !urlImagem.startsWith(
                "https://"
            )
        ) {

            return urlImagem;
        }

        const nome =
            nomeArquivoImagem(
                id,
                urlImagem
            );

        const caminho =
            path.join(
                PASTA_IMAGENS,
                nome
            );

        // Se já existe, não descarregar novamente
        if (
            fs.existsSync(
                caminho
            )
        ) {

            return "/imagens/" + nome;
        }

        console.log(
            "Baixando imagem:",
            urlImagem
        );

        const resposta =
            await axios.get(
                urlImagem,
                {
                    responseType:
                        "arraybuffer",

                    timeout:
                        15000,

                    maxContentLength:
                        10 * 1024 * 1024,

                    headers: {
                        "User-Agent":
                            "Mozilla/5.0"
                    }
                }
            );

        const tipo =
            resposta.headers[
                "content-type"
            ] || "";

        if (
            !tipo.startsWith(
                "image/"
            )
        ) {

            return urlImagem;
        }

        fs.writeFileSync(
            caminho,
            resposta.data
        );

        return "/imagens/" + nome;

    } catch (erro) {

        console.log(
            "Não foi possível guardar imagem:",
            erro.message
        );

        // Se não conseguir descarregar,
        // mantemos a imagem original.
        return urlImagem;
    }
}

// ============================================================
// TRADUÇÃO
// ============================================================
//
// Configure no .env:
//
// TRANSLATE_URL=https://libretranslate.com/translate
// TRANSLATE_API_KEY=
//
// Se não configurar, a notícia continua no idioma original.
//
// ============================================================

async function traduzirTexto(
    texto,
    idiomaOrigem = "auto"
) {

    if (!texto) {
        return "";
    }

    const url =
        process.env.TRANSLATE_URL;

    if (!url) {
        return texto;
    }

    try {

        const dados = {
            q: texto.substring(
                0,
                5000
            ),

            source:
                idiomaOrigem,

            target:
                "pt",

            format:
                "text"
        };

        if (
            process.env.TRANSLATE_API_KEY
        ) {

            dados.api_key =
                process.env.TRANSLATE_API_KEY;
        }

        const resposta =
            await axios.post(
                url,
                dados,
                {
                    timeout: 20000,

                    headers: {
                        "Content-Type":
                            "application/json"
                    }
                }
            );

        return (
            resposta.data
                ?.translatedText ||
            texto
        );

    } catch (erro) {

        console.log(
            "Tradução indisponível:",
            erro.message
        );

        return texto;
    }
}

// ============================================================
// LER UMA FONTE RSS
// ============================================================

async function lerFonte(
    fonte,
    categoria
) {

    try {

        console.log(
            `Buscando: ${fonte.nome}`
        );

        const feed =
            await parser.parseURL(
                fonte.url
            );

        const noticias = [];

        for (
            const item
            of feed.items
        ) {

            const id =
                gerarIdRSS(item);

            const descricaoOriginal =
                limparHTML(
                    item.contentSnippet ||
                    item.contentEncoded ||
                    item["content:encoded"] ||
                    item.content ||
                    item.summary ||
                    item.description ||
                    ""
                );

            const tituloOriginal =
                limparHTML(
                    item.title ||
                    "Sem título"
                );

            const imagemOriginal =
                obterImagem(
                    item,
                    fonte.url
                );

            // Traduz apenas se houver configuração
            let titulo =
                await traduzirTexto(
                    tituloOriginal
                );

            let descricao =
                await traduzirTexto(
                    descricaoOriginal
                );

            // Guardar imagem localmente
            const imagemLocal =
                await guardarImagemLocal(
                    id,
                    imagemOriginal
                );

            noticias.push({

                id,

                titulo,

                tituloOriginal,

                descricao,

                descricaoOriginal,

                conteudo:
                    descricao,

                conteudoOriginal:
                    descricaoOriginal,

                link:
                    item.link ||
                    "",

                imagem:
                    imagemLocal,

                imagemOriginal,

                data:
                    item.isoDate ||
                    item.pubDate ||
                    new Date()
                        .toISOString(),

                fonte:
                    fonte.nome,

                categoria,

                externa:
                    true,

                guardada:
                    true
            });
        }

        console.log(
            `${fonte.nome}: ${noticias.length} notícias`
        );

        return noticias;

    } catch (erro) {

        console.error(
            `Erro na fonte ${fonte.nome}:`,
            erro.message
        );

        return [];
    }
}

// ============================================================
// GUARDAR RSS SEM DUPLICAR
// ============================================================

function guardarNoticiasRSS(
    novasNoticias
) {

    if (
        !Array.isArray(
            novasNoticias
        ) ||
        novasNoticias.length === 0
    ) {

        return lerNoticiasLocais();
    }

    let noticias =
        lerNoticiasLocais();

    const idsExistentes =
        new Set(
            noticias.map(
                noticia =>
                    noticia.id
            )
        );

    const linksExistentes =
        new Set(
            noticias
                .filter(
                    noticia =>
                        noticia.link
                )
                .map(
                    noticia =>
                        noticia.link
                )
        );

    for (
        const noticia
        of novasNoticias
    ) {

        const idExiste =
            idsExistentes.has(
                noticia.id
            );

        const linkExiste =
            noticia.link &&
            linksExistentes.has(
                noticia.link
            );

        if (
            !idExiste &&
            !linkExiste
        ) {

            noticias.push(
                noticia
            );

            idsExistentes.add(
                noticia.id
            );

            if (
                noticia.link
            ) {

                linksExistentes.add(
                    noticia.link
                );
            }
        }
    }

    noticias.sort(
        (a, b) => {

            const dataA =
                new Date(
                    a.data
                ).getTime() || 0;

            const dataB =
                new Date(
                    b.data
                ).getTime() || 0;

            return dataB - dataA;
        }
    );

    guardarNoticiasLocais(
        noticias
    );

    return noticias;
}

// ============================================================
// LOGIN
// ============================================================

app.post(
    "/api/login",
    async (req, res) => {

        try {

            const {
                usuario,
                senha
            } = req.body;

            if (
                !usuario ||
                !senha
            ) {

                return res.status(
                    400
                ).json({

                    sucesso: false,

                    erro:
                        "Preencha usuário e senha."

                });
            }

            if (
                usuario !==
                ADMIN_USER
            ) {

                return res.status(
                    401
                ).json({

                    sucesso: false,

                    erro:
                        "Usuário ou senha incorretos."

                });
            }

            let senhaValida =
                false;

            // ------------------------------------------------
            // Usar hash bcrypt se existir
            // ------------------------------------------------

            if (
                ADMIN_PASSWORD_HASH
            ) {

                senhaValida =
                    await bcrypt.compare(
                        senha,
                        ADMIN_PASSWORD_HASH
                    );

            }

            // ------------------------------------------------
            // Caso não exista hash,
            // usar ADMIN_PASSWORD
            // ------------------------------------------------

            else {

                senhaValida =
                    senha ===
                    ADMIN_PASSWORD;
            }

            if (
                !senhaValida
            ) {

                return res.status(
                    401
                ).json({

                    sucesso: false,

                    erro:
                        "Usuário ou senha incorretos."

                });
            }

            req.session.admin =
                true;

            req.session.usuario =
                usuario;

            return res.json({

                sucesso: true,

                mensagem:
                    "Login realizado com sucesso.",

                usuario

            });

        } catch (erro) {

            console.error(
                "Erro no login:",
                erro.message
            );

            return res.status(
                500
            ).json({

                sucesso: false,

                erro:
                    "Erro interno no login."

            });
        }
    }
);

// ============================================================
// VERIFICAR LOGIN
// ============================================================

app.get(
    "/api/admin/verificar",
    (req, res) => {

        res.json({

            autenticado:
                req.session.admin === true,

            usuario:
                req.session.usuario ||
                null

        });
    }
);

// ============================================================
// LOGOUT
// ============================================================

app.post(
    "/api/logout",
    (req, res) => {

        req.session.destroy(
            erro => {

                if (erro) {

                    return res.status(
                        500
                    ).json({

                        sucesso: false,

                        erro:
                            "Erro ao terminar sessão."

                    });
                }

                res.json({

                    sucesso: true,

                    mensagem:
                        "Sessão terminada."

                });
            }
        );
    }
);

// ============================================================
// MIDDLEWARE ADMIN
// ============================================================

function exigirAdmin(
    req,
    res,
    next
) {

    if (
        req.session.admin !== true
    ) {

        return res.status(
            401
        ).json({

            sucesso: false,

            erro:
                "Acesso reservado ao administrador."

        });
    }

    next();
}

// ============================================================
// API - CATEGORIAS
// ============================================================

app.get(
    "/api/categorias",
    (req, res) => {

        res.json({

            sucesso: true,

            categorias:
                CATEGORIAS.map(
                    categoria => ({
                        id: categoria,

                        nome:
                            categoria
                                .charAt(0)
                                .toUpperCase() +
                            categoria
                                .slice(1)
                                .replace(
                                    "_",
                                    " "
                                )
                    })
                )
        });
    }
);

// ============================================================
// API - NOTÍCIAS
// ============================================================

app.get(
    "/api/noticias",
    async (req, res) => {

        try {

            const categoria =
                String(
                    req.query.categoria ||
                    "todas"
                ).toLowerCase();

            // ------------------------------------------------
            // Verificar categoria
            // ------------------------------------------------

            if (
                categoria !== "todas" &&
                !CATEGORIAS.includes(
                    categoria
                )
            ) {

                return res.status(
                    400
                ).json({

                    sucesso: false,

                    erro:
                        "Categoria inválida.",

                    categorias:
                        CATEGORIAS

                });
            }

            let fontes = [];

            // ------------------------------------------------
            // Todas
            // ------------------------------------------------

            if (
                categoria === "todas"
            ) {

                for (
                    const categoriaNome
                    of CATEGORIAS
                ) {

                    for (
                        const fonte
                        of (
                            FONTES[
                                categoriaNome
                            ] || []
                        )
                    ) {

                        fontes.push({

                            fonte,

                            categoria:
                                categoriaNome

                        });
                    }
                }
            }

            // ------------------------------------------------
            // Uma categoria
            // ------------------------------------------------

            else {

                fontes =
                    (
                        FONTES[
                            categoria
                        ] || []
                    ).map(
                        fonte => ({

                            fonte,

                            categoria

                        })
                    );
            }

            // ------------------------------------------------
            // Buscar RSS simultaneamente
            // ------------------------------------------------

            const resultados =
                await Promise.all(
                    fontes.map(
                        item =>
                            lerFonte(
                                item.fonte,
                                item.categoria
                            )
                    )
                );

            const noticiasRSS =
                resultados.flat();

            // ------------------------------------------------
            // Guardar
            // ------------------------------------------------

            guardarNoticiasRSS(
                noticiasRSS
            );

            // ------------------------------------------------
            // Ler banco local
            // ------------------------------------------------

            let noticias =
                lerNoticiasLocais();

            // ------------------------------------------------
            // Filtrar categoria
            // ------------------------------------------------

            if (
                categoria !== "todas"
            ) {

                noticias =
                    noticias.filter(
                        noticia =>
                            noticia.categoria ===
                            categoria
                    );
            }

            // ------------------------------------------------
            // Ordenar
            // ------------------------------------------------

            noticias.sort(
                (a, b) => {

                    const dataA =
                        new Date(
                            a.data
                        ).getTime() || 0;

                    const dataB =
                        new Date(
                            b.data
                        ).getTime() || 0;

                    return dataB - dataA;
                }
            );

            // ------------------------------------------------
            // Limite
            // ------------------------------------------------

            const limite =
                Math.min(
                    Number(
                        req.query.limite ||
                        50
                    ),
                    200
                );

            noticias =
                noticias.slice(
                    0,
                    limite
                );

            // ------------------------------------------------
            // Resposta
            // ------------------------------------------------

            res.json({

                sucesso: true,

                total:
                    noticias.length,

                categoria,

                noticias

            });

        } catch (erro) {

            console.error(
                "Erro geral:",
                erro.message
            );

            res.status(
                500
            ).json({

                sucesso: false,

                erro:
                    "Erro ao carregar notícias."

            });
        }
    }
);

// ============================================================
// API - NOTÍCIA INDIVIDUAL
// ============================================================

app.get(
    "/api/noticias/:id",
    (req, res) => {

        const noticias =
            lerNoticiasLocais();

        const noticia =
            noticias.find(
                item =>
                    String(
                        item.id
                    ) ===
                    String(
                        req.params.id
                    )
            );

        if (!noticia) {

            return res.status(
                404
            ).json({

                sucesso: false,

                erro:
                    "Notícia não encontrada."

            });
        }

        res.json({

            sucesso: true,

            noticia

        });
    }
);

// ============================================================
// ADMIN - CRIAR NOTÍCIA
// ============================================================

app.post(
    "/api/admin/noticias",
    exigirAdmin,
    (req, res) => {

        try {

            const {
                titulo,
                descricao,
                conteudo,
                imagem,
                categoria,
                autor
            } = req.body;

            if (
                !titulo ||
                !conteudo ||
                !categoria
            ) {

                return res.status(
                    400
                ).json({

                    sucesso: false,

                    erro:
                        "Título, conteúdo e categoria são obrigatórios."

                });
            }

            if (
                !CATEGORIAS.includes(
                    categoria
                )
            ) {

                return res.status(
                    400
                ).json({

                    sucesso: false,

                    erro:
                        "Categoria inválida."

                });
            }

            const noticias =
                lerNoticiasLocais();

            const noticia = {

                id:
                    "local-" +
                    Date.now(),

                titulo:
                    String(
                        titulo
                    ).trim(),

                descricao:
                    String(
                        descricao ||
                        ""
                    ).trim(),

                conteudo:
                    String(
                        conteudo
                    ).trim(),

                imagem:
                    String(
                        imagem ||
                        ""
                    ).trim(),

                imagemOriginal:
                    String(
                        imagem ||
                        ""
                    ).trim(),

                categoria,

                autor:
                    autor ||
                    "Redação PortalNews",

                data:
                    new Date()
                        .toISOString(),

                fonte:
                    "PortalNews",

                externa:
                    false,

                guardada:
                    true
            };

            noticias.unshift(
                noticia
            );

            guardarNoticiasLocais(
                noticias
            );

            res.json({

                sucesso: true,

                noticia

            });

        } catch (erro) {

            console.error(
                "Erro ao criar notícia:",
                erro.message
            );

            res.status(
                500
            ).json({

                sucesso: false,

                erro:
                    "Erro ao criar notícia."

            });
        }
    }
);

// ============================================================
// ADMIN - LISTAR
// ============================================================

app.get(
    "/api/admin/noticias",
    exigirAdmin,
    (req, res) => {

        res.json({

            sucesso: true,

            total:
                lerNoticiasLocais()
                    .length,

            noticias:
                lerNoticiasLocais()

        });
    }
);

// ============================================================
// ADMIN - APAGAR
// ============================================================

app.delete(
    "/api/admin/noticias/:id",
    exigirAdmin,
    (req, res) => {

        let noticias =
            lerNoticiasLocais();

        const quantidadeAntes =
            noticias.length;

        noticias =
            noticias.filter(
                noticia =>
                    String(
                        noticia.id
                    ) !==
                    String(
                        req.params.id
                    )
            );

        if (
            noticias.length ===
            quantidadeAntes
        ) {

            return res.status(
                404
            ).json({

                sucesso: false,

                erro:
                    "Notícia não encontrada."

            });
        }

        guardarNoticiasLocais(
            noticias
        );

        res.json({

            sucesso: true,

            mensagem:
                "Notícia apagada."

        });
    }
);

// ============================================================
// ADMIN - EDITAR
// ============================================================

app.put(
    "/api/admin/noticias/:id",
    exigirAdmin,
    (req, res) => {

        const noticias =
            lerNoticiasLocais();

        const indice =
            noticias.findIndex(
                noticia =>
                    String(
                        noticia.id
                    ) ===
                    String(
                        req.params.id
                    )
            );

        if (
            indice === -1
        ) {

            return res.status(
                404
            ).json({

                sucesso: false,

                erro:
                    "Notícia não encontrada."

            });
        }

        const atual =
            noticias[indice];

        const {
            titulo,
            descricao,
            conteudo,
            imagem,
            categoria,
            autor
        } = req.body;

        if (
            categoria &&
            !CATEGORIAS.includes(
                categoria
            )
        ) {

            return res.status(
                400
            ).json({

                sucesso: false,

                erro:
                    "Categoria inválida."

            });
        }

        noticias[indice] = {

            ...atual,

            titulo:
                titulo !== undefined
                    ? String(titulo).trim()
                    : atual.titulo,

            descricao:
                descricao !== undefined
                    ? String(descricao).trim()
                    : atual.descricao,

            conteudo:
                conteudo !== undefined
                    ? String(conteudo).trim()
                    : atual.conteudo,

            imagem:
                imagem !== undefined
                    ? String(imagem).trim()
                    : atual.imagem,

            imagemOriginal:
                imagem !== undefined
                    ? String(imagem).trim()
                    : atual.imagemOriginal,

            categoria:
                categoria ||
                atual.categoria,

            autor:
                autor ||
                atual.autor,

            atualizadoEm:
                new Date()
                    .toISOString()
        };

        guardarNoticiasLocais(
            noticias
        );

        res.json({

            sucesso: true,

            noticia:
                noticias[indice]

        });
    }
);

// ============================================================
// API - ESTATÍSTICAS
// ============================================================

app.get(
    "/api/admin/estatisticas",
    exigirAdmin,
    (req, res) => {

        const noticias =
            lerNoticiasLocais();

        const estatisticas = {};

        for (
            const categoria
            of CATEGORIAS
        ) {

            estatisticas[
                categoria
            ] =
                noticias.filter(
                    noticia =>
                        noticia.categoria ===
                        categoria
                ).length;
        }

        res.json({

            sucesso: true,

            total:
                noticias.length,

            categorias:
                estatisticas

        });
    }
);

// ============================================================
// PÁGINA PRINCIPAL
// ============================================================

app.get(
    "/",
    (req, res) => {

        const index =
            path.join(
                PASTA_PUBLIC,
                "index.html"
            );

        if (
            fs.existsSync(index)
        ) {

            return res.sendFile(
                index
            );
        }

        res.send(
            `
            <h1>PortalNews</h1>
            <p>Servidor funcionando.</p>
            <p>
                <a href="/api/noticias">
                    Abrir API de notícias
                </a>
            </p>
            `
        );
    }
);

// ============================================================
// TRATAMENTO DE ERROS
// ============================================================

app.use(
    (err, req, res, next) => {

        console.error(
            "Erro:",
            err
        );

        res.status(
            500
        ).json({

            sucesso: false,

            erro:
                "Erro interno do servidor."

        });
    }
);

// ============================================================
// INICIAR SERVIDOR
// ============================================================

app.listen(
    PORTA,
    () => {

        console.log("");

        console.log(
            "================================================"
        );

        console.log(
            "              PORTALNEWS ONLINE"
        );

        console.log(
            "================================================"
        );

        console.log(
            `Site: http://localhost:${PORTA}`
        );

        console.log(
            `API:  http://localhost:${PORTA}/api/noticias`
        );

        console.log(
            `Categorias: http://localhost:${PORTA}/api/categorias`
        );

        console.log(
            `Admin: http://localhost:${PORTA}/api/admin/verificar`
        );

        console.log(
            "================================================"
        );

        console.log(
            "Categorias disponíveis:"
        );

        CATEGORIAS.forEach(
            categoria => {

                console.log(
                    ` - ${categoria}`
                );
            }
        );

        console.log(
            "================================================"
        );
    }
);