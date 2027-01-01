let obraProgressoAtual = null;
let obraNotificacaoAtual = null;
let obrasCarregadas = [];
let carregamentoInicialConcluido = false;
let carregamentoObrasAtual = 0;
let controladorCarregamentoObras = null;
let imagemFundoPcSelecionada = null;
let imagemFundoCelularSelecionada = null;
let linksLeituraCriacao = [];
let linksLeituraEdicao = [];
let linksEscolhaAtual = [];
let obraConfiguracaoCardAtual = null;
let capaArquivoPreviewCard = "";
let formularioConfiguracaoCardInicial = null;
let sincronizacaoCardsPendente = null;
let migracaoCartoesLegadoFeita = false;

// Cards criados antes da personalização por card podem ter salvo configurações
// antigas (por exemplo, tipoFiltro ausente sem flag) ou nenhuma configuração.
// Esta migração garante que eles entrem no regime atual: herdar o perfil por
// padrão e usar a imagem da própria obra como fundo até que uma capa
// específica seja definida na engrenagem.
function migrarCartoesLegado() {
  if (migracaoCartoesLegadoFeita) {
    return;
  }

  const configuracoes = obterConfiguracoesCards();
  let alterado = false;

  for (const [id, salva] of Object.entries(configuracoes)) {
    if (!salva || typeof salva !== "object") {
      delete configuracoes[id];
      alterado = true;
      continue;
    }

    // Normaliza campos que podem faltar em configurações antigas.
    for (const [chave, valor] of Object.entries(configuracaoCardPadrao)) {
      if (!Object.prototype.hasOwnProperty.call(salva, chave)) {
        salva[chave] = valor;
        alterado = true;
      }
    }

    // Configurações antigas podiam salvar tipoFiltro como undefined/null;
    // isso significa "padrão do perfil", não um filtro válido.
    if (salva.tipoFiltro == null) {
      salva.tipoFiltro = "";
      alterado = true;
    }

    // Na primeira versão da personalização, a engrenagem salvava
    // "gradiente" com os valores default sem o usuário tocar em nada.
    // Isso fazia o card ser pintado e cobrir a capa da obra. Aqui voltamos
    // esses cards para o padrão do perfil.
    if (
      salva.tipoFiltro === "gradiente" &&
      (!salva.filtroCor || salva.filtroCor === "#000000") &&
      Number(salva.filtroOpacidade) === 45
    ) {
      salva.tipoFiltro = "";
      alterado = true;
    }

    // Capa remanescente vazia não deve bloquear o uso da imagem da obra.
    if (salva.capaPreferencia === "arquivo" && !salva.capaArquivo) {
      salva.capaPreferencia = "url";
      alterado = true;
    }

    // Versões antigas da engrenagem salvavam o default "#5091eb" como se
    // fosse personalização do card, travando-o numa cor que não é a do
    // perfil. Isso volta o card a herdar a cor do perfil.
    if (
      salva.corBotoes === "#5091eb" ||
      salva.corBotoesPersonalizada === true &&
        (!salva.corBotoes || salva.corBotoes === "#5091eb")
    ) {
      salva.corBotoes = "";
      salva.corBotoesPersonalizada = false;
      alterado = true;
    }
  }

  if (alterado) {
    localStorage.setItem(chaveConfiguracoesCards, JSON.stringify(configuracoes));
  }

  migracaoCartoesLegadoFeita = true;
}

const chaveConfiguracoesCards = "configuracoes-cards";
const filtrosFundoPredefinidos = {
  gradiente:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.18) 24%, rgba(0, 0, 0, 0.04) 48%, rgba(0, 0, 0, 0.2) 72%, rgba(0, 0, 0, 0.62) 100%)",
  nenhum: "transparent",
  escuro: "rgba(0, 0, 0, 0.72)",
  claro: "rgba(255, 255, 255, 0.42)",
  quente:
    "linear-gradient(180deg, rgba(255, 126, 62, 0.62), rgba(132, 32, 12, 0.7))",
  frio:
    "linear-gradient(180deg, rgba(54, 153, 255, 0.58), rgba(18, 30, 103, 0.72))",
  neon:
    "linear-gradient(135deg, rgba(255, 0, 153, 0.55), rgba(0, 229, 255, 0.55))",
  vinheta:
    "radial-gradient(circle, rgba(0, 0, 0, 0) 25%, rgba(0, 0, 0, 0.78) 100%)",
  sepia:
    "linear-gradient(135deg, rgba(87, 47, 17, 0.62), rgba(231, 183, 107, 0.46))",
  roxo:
    "linear-gradient(135deg, rgba(71, 23, 140, 0.66), rgba(181, 91, 255, 0.38))",
  rosa:
    "linear-gradient(135deg, rgba(156, 20, 86, 0.58), rgba(255, 153, 204, 0.48))",
  oceano:
    "linear-gradient(135deg, rgba(0, 58, 112, 0.7), rgba(47, 190, 205, 0.42))",
  verde:
    "linear-gradient(135deg, rgba(12, 76, 43, 0.68), rgba(117, 204, 93, 0.42))",
  dourado:
    "linear-gradient(135deg, rgba(115, 73, 10, 0.68), rgba(255, 203, 81, 0.45))",
  vintage:
    "linear-gradient(180deg, rgba(100, 65, 36, 0.46), rgba(224, 177, 123, 0.4))",
  cinema:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.72) 0%, transparent 32%, transparent 68%, rgba(0, 0, 0, 0.72) 100%)",
  aurora:
    "linear-gradient(135deg, rgba(0, 121, 104, 0.5), rgba(99, 39, 177, 0.54), rgba(33, 146, 205, 0.42))",
};
const configuracaoCardPadrao = {
  tipoFiltro: "",
  capaUrl: "",
  capaArquivo: "",
  capaPreferencia: "url",
  filtroCor: "#000000",
  filtroOpacidade: 45,
  desfoque: 2,
  saturacao: 125,
  brilho: 100,
  corBotoes: "",
  corBotoesPersonalizada: false,
  corTextoCard: "",
  corTextoCardPersonalizada: false,
  corTextoProgresso: "#ffffff",
  corTextoProgressoPersonalizada: false,
  corBarraProgresso: "#ffffff",
  corBarraProgressoPersonalizada: false,
  efeitosPersonalizados: false,
};

function obterConfiguracoesCards() {
  try {
    const configuracoes = JSON.parse(
      localStorage.getItem(chaveConfiguracoesCards) || "{}",
    );

    return configuracoes && typeof configuracoes === "object"
      ? configuracoes
      : {};
  } catch {
    return {};
  }
}

function obterConfiguracaoCard(id) {
  const configuracoes = obterConfiguracoesCards();
  const salva = configuracoes[String(id)] || {};
  const configuracao = {
    ...configuracaoCardPadrao,
    ...salva,
  };

  if (
    !Object.prototype.hasOwnProperty.call(salva, "corTextoCardPersonalizada")
  ) {
    configuracao.corTextoCardPersonalizada =
      configuracao.corTextoCard && configuracao.corTextoCard !== "#ffffff";
  }

  if (
    configuracao.tipoFiltro === "gradiente" &&
    configuracao.filtroCor === "#000000" &&
    Number(configuracao.filtroOpacidade) === 45 &&
    Number(configuracao.desfoque) === 2 &&
    Number(configuracao.saturacao) === 125 &&
    Number(configuracao.brilho) === 100
  ) {
    configuracao.tipoFiltro = "";
  }

  if (
    Number(configuracao.desfoque) === 2 &&
    Number(configuracao.saturacao) === 125 &&
    Number(configuracao.brilho) === 100
  ) {
    configuracao.efeitosPersonalizados = false;
  } else if (!Object.prototype.hasOwnProperty.call(salva, "efeitosPersonalizados")) {
    configuracao.efeitosPersonalizados = true;
  }

  if (configuracao.corTextoProgresso === "#ffffff") {
    configuracao.corTextoProgressoPersonalizada = false;
  } else if (
    !Object.prototype.hasOwnProperty.call(salva, "corTextoProgressoPersonalizada")
  ) {
    configuracao.corTextoProgressoPersonalizada = true;
  }

  if (configuracao.corBarraProgresso === "#ffffff") {
    configuracao.corBarraProgressoPersonalizada = false;
  } else if (
    !Object.prototype.hasOwnProperty.call(salva, "corBarraProgressoPersonalizada")
  ) {
    configuracao.corBarraProgressoPersonalizada = true;
  }

  if (!configuracao.corBotoes || configuracao.corBotoes === "#5091eb") {
    configuracao.corBotoesPersonalizada = false;
  } else if (
    !Object.prototype.hasOwnProperty.call(salva, "corBotoesPersonalizada")
  ) {
    configuracao.corBotoesPersonalizada = true;
  }

  return configuracao;
}

function obterComponentesCor(cor) {
  const valor = String(cor || "").trim();
  const hexadecimal = valor.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexadecimal) {
    const digitos = hexadecimal[1].length === 3
      ? hexadecimal[1].split("").map((digito) => digito + digito).join("")
      : hexadecimal[1];
    return [0, 2, 4].map((indice) =>
      parseInt(digitos.slice(indice, indice + 2), 16)
    );
  }

  const rgb = valor.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (rgb) {
    return rgb.slice(1).map((componente) =>
      Math.min(255, Number(componente))
    );
  }

  return null;
}

function obterLuminanciaCor(componentes) {
  const canais = componentes.map((componente) => {
    const valor = componente / 255;
    return valor <= 0.04045
      ? valor / 12.92
      : ((valor + 0.055) / 1.055) ** 2.4;
  });
  return canais[0] * 0.2126 + canais[1] * 0.7152 + canais[2] * 0.0722;
}

function obterCorComContraste(corTexto, corFundo, contrasteMinimo = 4.5) {
  const componentesTexto = obterComponentesCor(corTexto);
  const componentesFundo = obterComponentesCor(corFundo);
  if (!componentesFundo) {
    return componentesTexto ? corTexto : "#111111";
  }
  if (!componentesTexto) {
    return obterLuminanciaCor(componentesFundo) > 0.179
      ? "#111111"
      : "#ffffff";
  }

  const luminanciaTexto = obterLuminanciaCor(componentesTexto);
  const luminanciaFundo = obterLuminanciaCor(componentesFundo);
  const contraste =
    (Math.max(luminanciaTexto, luminanciaFundo) + 0.05) /
    (Math.min(luminanciaTexto, luminanciaFundo) + 0.05);
  if (contraste >= contrasteMinimo) {
    return corTexto;
  }

  const contrastePreto = (luminanciaFundo + 0.05) / 0.05;
  const contrasteBranco = 1.05 / (luminanciaFundo + 0.05);
  return contrastePreto >= contrasteBranco ? "#111111" : "#ffffff";
}

function aplicarConfiguracaoCard(card, configuracao) {
  const estilosPerfil = getComputedStyle(document.documentElement);
  const usarPadraoPerfil = !configuracao.tipoFiltro;

  if (usarPadraoPerfil) {
    card.style.removeProperty("--card-cor-texto");
    card.style.removeProperty("--card-cor-botoes");
    card.style.removeProperty("--card-cor-texto-progresso");
    card.style.removeProperty("--card-cor-barra-progresso");
    card.style.removeProperty("--card-filtro-fundo");
    card.style.removeProperty("--card-filtro-opacidade");
    card.style.removeProperty("--card-filtro-imagem");
    card.style.removeProperty("--card-desfoque");
    card.style.removeProperty("--card-saturacao");
    card.style.removeProperty("--card-brilho");
    card.dataset.cardFiltro = "padrao";
  }

  const filtros = {
    ...filtrosFundoPredefinidos,
    solido: configuracao.filtroCor,
    "preto-branco": "transparent",
    invertido: "transparent",
    contraste: "transparent",
  };
  const filtrosImagem = {
    sepia: "sepia(1)",
    "preto-branco": "grayscale(1)",
    invertido: "invert(1)",
    contraste: "contrast(1.5)",
    vintage: "sepia(0.35) saturate(0.8)",
  };

  const semFiltro = configuracao.tipoFiltro === "nenhum";

  if (semFiltro) {
    card.dataset.cardFiltro = "nenhum";
    card.style.setProperty("--card-filtro-fundo", "transparent");
    card.style.setProperty("--card-filtro-opacidade", "0");
    card.style.removeProperty("--card-filtro-imagem");
  } else if (configuracao.tipoFiltro && filtros[configuracao.tipoFiltro]) {
    card.dataset.cardFiltro = configuracao.tipoFiltro;
    card.style.setProperty(
      "--card-filtro-fundo",
      filtros[configuracao.tipoFiltro],
    );
    card.style.setProperty(
      "--card-filtro-opacidade",
      String(Number(configuracao.filtroOpacidade) / 100),
    );
    if (filtrosImagem[configuracao.tipoFiltro]) {
      card.style.setProperty(
        "--card-filtro-imagem",
        filtrosImagem[configuracao.tipoFiltro],
      );
    } else {
      card.style.removeProperty("--card-filtro-imagem");
    }
  } else {
    if (!usarPadraoPerfil) {
      delete card.dataset.cardFiltro;
      card.style.removeProperty("--card-filtro-fundo");
      card.style.removeProperty("--card-filtro-opacidade");
      card.style.removeProperty("--card-filtro-imagem");
    }
  }
  if (semFiltro) {
    card.style.setProperty("--card-desfoque", "0px");
    card.style.setProperty("--card-saturacao", "100%");
    card.style.setProperty("--card-brilho", "100%");
  } else if (configuracao.efeitosPersonalizados === true) {
    card.style.setProperty("--card-desfoque", `${Number(configuracao.desfoque)}px`);
    card.style.setProperty("--card-saturacao", `${Number(configuracao.saturacao)}%`);
    card.style.setProperty("--card-brilho", `${Number(configuracao.brilho)}%`);
  } else {
    card.style.removeProperty("--card-desfoque");
    card.style.removeProperty("--card-saturacao");
    card.style.removeProperty("--card-brilho");
  }
  if (configuracao.corTextoProgressoPersonalizada === true) {
    card.style.setProperty(
      "--card-cor-texto-progresso",
      configuracao.corTextoProgresso,
    );
  } else if (!usarPadraoPerfil) {
    card.style.removeProperty("--card-cor-texto-progresso");
  }
  if (!usarPadraoPerfil && configuracao.corTextoCardPersonalizada && configuracao.corTextoCard) {
    card.style.setProperty("--card-cor-texto", configuracao.corTextoCard);
  } else {
    card.style.removeProperty("--card-cor-texto");
  }
  if (configuracao.corBarraProgressoPersonalizada === true) {
    card.style.setProperty(
      "--card-cor-barra-progresso",
      configuracao.corBarraProgresso,
    );
  } else if (!usarPadraoPerfil) {
    card.style.removeProperty("--card-cor-barra-progresso");
  }

  if (!usarPadraoPerfil && configuracao.corBotoesPersonalizada === true && configuracao.corBotoes) {
    card.style.setProperty("--card-cor-botoes", configuracao.corBotoes);
  } else if (!usarPadraoPerfil) {
    card.style.removeProperty("--card-cor-botoes");
  }

  const corTextoCard = !usarPadraoPerfil &&
      configuracao.corTextoCardPersonalizada &&
      configuracao.corTextoCard
    ? configuracao.corTextoCard
    : estilosPerfil.getPropertyValue("--cor-titulos-configurada").trim() ||
      estilosPerfil.getPropertyValue("--cor-titulos-personalizada").trim();
  const corTextoProgresso =
    configuracao.corTextoProgressoPersonalizada === true
      ? configuracao.corTextoProgresso
      : estilosPerfil.getPropertyValue("--cor-textos-configurada").trim() ||
        estilosPerfil.getPropertyValue("--cor-textos-personalizada").trim();
  const corFundoBotoes =
    !usarPadraoPerfil &&
    configuracao.corBotoesPersonalizada === true &&
    configuracao.corBotoes
      ? configuracao.corBotoes
      : estilosPerfil.getPropertyValue("--cor-botoes-personalizada").trim();
  const corTextoBotoes =
    estilosPerfil.getPropertyValue("--cor-conteudo-botoes-configurada").trim() ||
    estilosPerfil.getPropertyValue("--cor-conteudo-botoes-personalizada").trim();

  card.style.setProperty(
    "--card-cor-texto-legivel",
    obterCorComContraste(corTextoCard, "#525252"),
  );
  card.style.setProperty(
    "--card-cor-texto-progresso-legivel",
    obterCorComContraste(corTextoProgresso, "#525252"),
  );
  card.style.setProperty(
    "--card-cor-conteudo-botoes-legivel",
    obterCorComContraste(corTextoBotoes, corFundoBotoes),
  );
}

function salvarConfiguracaoCard(id, configuracao) {
  const configuracoes = obterConfiguracoesCards();
  configuracoes[String(id)] = configuracao;
  localStorage.setItem(chaveConfiguracoesCards, JSON.stringify(configuracoes));
  sincronizarConfiguracoesCardsComServidor();
}

// A capa escolhida do dispositivo ficava presa ao localStorage e sumia nos
// outros PC/celular. Agora o conjunto inteiro de configurações de cards é
// sincronizado com o servidor por usuário, igual ao perfil visual.
async function sincronizarConfiguracoesCardsComServidor() {
  if (!localStorage.getItem("token")) {
    return;
  }

  if (sincronizacaoCardsPendente) {
    return sincronizacaoCardsPendente;
  }

  sincronizacaoCardsPendente = (async () => {
    try {
      while (true) {
        const configuracoes = obterConfiguracoesCards();
        const configuracoesEnviadas = JSON.stringify(configuracoes);
        const resposta = await fetch("/configuracoes-cards", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            configuracoes,
          }),
        });

        if (!resposta.ok) {
          const resultado = await resposta.json().catch(() => ({}));
          mostrarMensagem(
            resultado.erro ||
              "Não foi possível sincronizar as capas para outros dispositivos.",
            "erro",
          );
          return;
        }

        if (
          configuracoesEnviadas ===
          JSON.stringify(obterConfiguracoesCards())
        ) {
          return;
        }
      }
    } catch {
      // Offline: o localStorage continua como fonte local e tenta de novo depois.
    } finally {
      sincronizacaoCardsPendente = null;
    }
  })();

  return sincronizacaoCardsPendente;
}

async function carregarConfiguracoesCardsDoServidor() {
  if (!localStorage.getItem("token")) {
    return;
  }

  try {
    const resposta = await fetch("/configuracoes-cards", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!resposta.ok) {
      return;
    }

    const doServidor = await resposta.json().catch(() => ({}));

    if (!doServidor || typeof doServidor !== "object" || Array.isArray(doServidor)) {
      return;
    }

    const locais = obterConfiguracoesCards();
    // O servidor vence conflitos; configurações locais ausentes são migradas.
    const mesclado = { ...locais, ...doServidor };

    if (JSON.stringify(mesclado) !== JSON.stringify(locais)) {
      localStorage.setItem(
        chaveConfiguracoesCards,
        JSON.stringify(mesclado),
      );

      if (obterObrasFiltradas().length) {
        carregarObras(false);
      }
    }

    sincronizarConfiguracoesCardsComServidor();
  } catch {
    // Offline: mantém o que está no localStorage.
  }
}

function preencherConfiguracaoCard(configuracao) {
  document.getElementById("capa-url-card").value = configuracao.capaUrl;
  document.getElementById("capa-preferencia-card").value =
    configuracao.capaPreferencia;
  document.getElementById("capa-arquivo-card").value = "";
  document.getElementById("tipo-filtro-card").value =
    configuracao.tipoFiltro || "padrao";
  document.getElementById("cor-filtro-card").value = configuracao.filtroCor;
  document.getElementById("opacidade-filtro-card").value =
    configuracao.filtroOpacidade;
  document.getElementById("desfoque-card").value = configuracao.desfoque;
  document.getElementById("saturacao-card").value = configuracao.saturacao;
  document.getElementById("brilho-card").value = configuracao.brilho;
  document.getElementById("cor-botoes-card").value =
    configuracao.corBotoes ||
    getComputedStyle(document.documentElement)
      .getPropertyValue("--cor-botoes-personalizada")
      .trim() ||
    getComputedStyle(document.documentElement)
      .getPropertyValue("--secundary-color")
      .trim() ||
    "#5091eb";
  document.getElementById("cor-texto-card").value =
    configuracao.corTextoCard ||
    getComputedStyle(document.documentElement)
      .getPropertyValue("--cor-titulos-configurada")
      .trim() ||
    "#ffffff";
  document.getElementById("cor-texto-progresso-card").value =
    configuracao.corTextoProgresso ||
    getComputedStyle(document.documentElement)
      .getPropertyValue("--cor-textos-configurada")
      .trim() ||
    "#ffffff";
  document.getElementById("cor-barra-progresso-card").value =
    configuracao.corBarraProgresso ||
    getComputedStyle(document.documentElement)
      .getPropertyValue("--cor-conteudo-botoes-configurada")
      .trim() ||
    "#ffffff";
}

function abrirConfiguracaoCard(id) {
  const obra = obrasCarregadas.find(
    (item) => String(item.id) === String(id),
  );

  if (!obra) {
    mostrarMensagem("Não foi possível configurar este card.", "erro");
    return;
  }

  obraConfiguracaoCardAtual = obra;
  capaArquivoPreviewCard = "";
  document.getElementById("titulo-configuracao-card").textContent =
    `Personalizar: ${obterTituloExibicao(obra)}`;
  const configuracaoSalva = obterConfiguracaoCard(id);
  preencherConfiguracaoCard(configuracaoSalva);
  formularioConfiguracaoCardInicial = lerConfiguracaoCardDoFormulario();
  formularioConfiguracaoCardInicial.efeitosPersonalizados =
    configuracaoSalva.efeitosPersonalizados === true;
  formularioConfiguracaoCardInicial.corBotoesPersonalizada =
    configuracaoSalva.corBotoesPersonalizada === true;
  formularioConfiguracaoCardInicial.corTextoCardPersonalizada =
    configuracaoSalva.corTextoCardPersonalizada === true;
  formularioConfiguracaoCardInicial.corTextoProgressoPersonalizada =
    configuracaoSalva.corTextoProgressoPersonalizada === true;
  formularioConfiguracaoCardInicial.corBarraProgressoPersonalizada =
    configuracaoSalva.corBarraProgressoPersonalizada === true;
  document.getElementById("popup-configuracao-card").style.display = "flex";
}

function atualizarPreviewConfiguracaoCard() {
  if (!obraConfiguracaoCardAtual) {
    return;
  }

  const configuracao = lerConfiguracaoCardDoFormulario();
  configuracao.capaArquivo =
    capaArquivoPreviewCard ||
    obterConfiguracaoCard(obraConfiguracaoCardAtual.id).capaArquivo;
  const card = document.querySelector(
    `[data-card-id="${obraConfiguracaoCardAtual.id}"]`,
  );

  if (card) {
    aplicarConfiguracaoCard(card, configuracao);
    configurarImagemCard(card, obraConfiguracaoCardAtual, configuracao);
  }
}

function lerConfiguracaoCardDoFormulario() {
  const configuracao = {
    tipoFiltro:
      document.getElementById("tipo-filtro-card").value === "padrao"
        ? ""
        : document.getElementById("tipo-filtro-card").value,
    capaUrl: document.getElementById("capa-url-card").value.trim(),
    capaArquivo: "",
    capaPreferencia: document.getElementById("capa-preferencia-card").value,
    filtroCor: document.getElementById("cor-filtro-card").value,
    filtroOpacidade: Number(
      document.getElementById("opacidade-filtro-card").value,
    ),
    desfoque: Number(document.getElementById("desfoque-card").value),
    saturacao: Number(document.getElementById("saturacao-card").value),
    brilho: Number(document.getElementById("brilho-card").value),
    corBotoes: document.getElementById("cor-botoes-card").value,
    corTextoCard: document.getElementById("cor-texto-card").value,
    corTextoProgresso: document.getElementById("cor-texto-progresso-card").value,
    corBarraProgresso: document.getElementById("cor-barra-progresso-card").value,
  };

  const inicial = formularioConfiguracaoCardInicial || {};
  if (!formularioConfiguracaoCardInicial) {
    configuracao.efeitosPersonalizados = false;
    configuracao.corBotoesPersonalizada = false;
    configuracao.corTextoCardPersonalizada = false;
    configuracao.corTextoProgressoPersonalizada = false;
    configuracao.corBarraProgressoPersonalizada = false;
    return configuracao;
  }

  configuracao.efeitosPersonalizados =
    configuracao.desfoque !== inicial.desfoque ||
    configuracao.saturacao !== inicial.saturacao ||
    configuracao.brilho !== inicial.brilho;
  configuracao.corBotoesPersonalizada =
    configuracao.corBotoes !== inicial.corBotoes;
  configuracao.corTextoCardPersonalizada =
    configuracao.corTextoCard !== inicial.corTextoCard;
  configuracao.corTextoProgressoPersonalizada =
    configuracao.corTextoProgresso !== inicial.corTextoProgresso;
  configuracao.corBarraProgressoPersonalizada =
    configuracao.corBarraProgresso !== inicial.corBarraProgresso;

  return configuracao;
}

function base64ParaUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const dados = window.atob(base64);
  const array = new Uint8Array(dados.length);

  for (let i = 0; i < dados.length; i++) {
    array[i] = dados.charCodeAt(i);
  }

  return array;
}

async function inscreverPush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Push não é suportado neste navegador.");
  }

  const permissao = await Notification.requestPermission();

  if (permissao !== "granted") {
    throw new Error("Permissão para notificações não concedida.");
  }

  const registro = await navigator.serviceWorker.ready;

  let inscricao = await registro.pushManager.getSubscription();

  if (!inscricao) {
    const chavePublica = "BHu5tqRESey0Uv5_I0KCKH3PZ-5J8rgWx1AsdoKsPpQBoV_UGcrjsZoE0dTBg8LQZDaGoP5PIZROBM4dXzUTvS0";

    inscricao = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ParaUint8Array(chavePublica),
    });
  }

  const resposta = await fetch("/notificacoes/inscricao", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({
      inscricao: inscricao.toJSON(),
    }),
  });

  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(
      resultado.erro || "Não foi possível salvar a inscrição Push.",
    );
  }

  return inscricao;
}

async function sincronizarInscricaoPush() {
  if (
    !localStorage.getItem("token") ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  ) {
    return;
  }

  await inscreverPush();
}

let sincronizacaoPushEmAndamento = null;

function sincronizarInscricaoPushComControle() {
  if (!sincronizacaoPushEmAndamento) {
    sincronizacaoPushEmAndamento = sincronizarInscricaoPush().finally(() => {
      sincronizacaoPushEmAndamento = null;
    });
  }

  return sincronizacaoPushEmAndamento;
}

window.addEventListener("online", () => {
  sincronizarInscricaoPushComControle().catch(() => {});
});

window.addEventListener("focus", () => {
  sincronizarInscricaoPushComControle().catch(() => {});
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    sincronizarInscricaoPushComControle().catch(() => {});
  }
});

async function testarNotificacao() {
  const registro = await navigator.serviceWorker.ready;

  registro.active.postMessage({
    tipo: "teste-notificacao",
  });
}

async function abrirConfiguracaoNotificacao(id) {
  const obra = obrasCarregadas.find((item) => String(item.id) === String(id));

  if (!obra) {
    return;
  }

  obraNotificacaoAtual = obra;

  const resposta = await fetch(`/obras/${id}/notificacoes`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  const configuracoes = resposta.ok ? await resposta.json() : {};

  preencherConfiguracaoNotificacao("anime", configuracoes.anime);
  preencherConfiguracaoNotificacao("manga", configuracoes.manga);

  document.getElementById("titulo-notificacao-configuracao").textContent =
    obterTituloExibicao(obra);

  document.getElementById("configuracao-anime-notificacao").style.display =
    tipoTemAnime(obra.tipo) ? "block" : "none";

  document.getElementById("configuracao-manga-notificacao").style.display =
    tipoTemManga(obra.tipo) ? "block" : "none";

  document.getElementById("popup-configurar-notificacao").style.display =
    "flex";
}

function preencherConfiguracaoNotificacao(tipo, configuracao) {
  const ativar = document.getElementById(`ativar-notificacao-${tipo}`);

  const semanal = document.getElementById(`notificacao-${tipo}-semanal`);

  const mensal = document.getElementById(`notificacao-${tipo}-mensal`);

  const diaMes = document.getElementById(`dia-notificacao-${tipo}`);

  const hora = document.getElementById(`hora-notificacao-${tipo}`);

  ativar.checked = !!configuracao;

  semanal.checked = !!configuracao?.diasSemana?.length;

  mensal.checked =
    configuracao?.diaMes !== null && configuracao?.diaMes !== undefined;

  diaMes.value = configuracao?.diaMes || "";

  hora.value = configuracao?.hora || "";

  document
    .querySelectorAll(`#dias-semana-${tipo} input[type="checkbox"]`)
    .forEach((checkbox) => {
      checkbox.checked = (configuracao?.diasSemana || []).includes(
        Number(checkbox.value),
      );
    });

  atualizarFrequenciaNotificacao(tipo);
}

const boasVindas = document.getElementById("boas-vindas");

document.getElementById("botao-inicio").addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
});

function mostrarMensagem(texto, tipo) {
  const mensagem = document.getElementById("mensagem");

  clearTimeout(mostrarMensagem.temporizador);
  mensagem.textContent = texto;
  mensagem.className = tipo;
  mensagem.style.display = "block";

  mostrarMensagem.temporizador = setTimeout(() => {
    mensagem.style.display = "none";
  }, 3000);
}

if (boasVindas && sessionStorage.getItem("mostrarBoasVindas") === "true") {
  document.getElementById("nome-boas-vindas").textContent =
    localStorage.getItem("nomeUsuario") || "usuário";

  boasVindas.hidden = false;

  sessionStorage.removeItem("mostrarBoasVindas");

  setTimeout(() => {
    boasVindas.hidden = true;
  }, 1600);
}

const buscarObras = document.getElementById("buscar-obras");

const filtroTipo = document.getElementById("filtro-tipo");

const filtroStatus = document.getElementById("filtro-status");

const filtroProgresso = document.getElementById("filtro-progresso");

const filtroFavorito = document.getElementById("filtro-favorito");
const indiceBuscaObras = new WeakMap();

function normalizarTexto(valor) {
  return valor
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function obterTextoBuscaObra(obra) {
  let textoBusca = indiceBuscaObras.get(obra);
  if (textoBusca === undefined) {
    const titulosAlternativos = Array.isArray(obra.titulos_alternativos)
      ? obra.titulos_alternativos
      : lerConteudoObra(obra.titulos_alternativos);
    textoBusca = [obra.title, ...titulosAlternativos]
      .map((titulo) => normalizarTexto(String(titulo || "")))
      .join(" ");
    indiceBuscaObras.set(obra, textoBusca);
  }
  return textoBusca;
}

function escaparHtml(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[caractere]);
}

function urlExternaSegura(valor) {
  const texto = String(valor || "").trim();

  if (!texto) {
    return "";
  }

  try {
    const url = new URL(texto, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function tipoTemAnime(tipo) {
  return tipo === "anime" || tipo === "ambos";
}

function tipoTemManga(tipo) {
  return tipo === "manga" || tipo === "ambos";
}

function atualizarCamposDeTipo(tipo, camposAnime, camposManga) {
  camposAnime.style.display = tipoTemAnime(tipo) ? "block" : "none";
  camposManga.style.display = tipoTemManga(tipo) ? "block" : "none";
}

function obterItensDaObra(obra, tipo) {
  return tipo === "anime" ? obra.temporadas : obra.volumes;
}

function obterObrasFiltradas() {
  const termo = normalizarTexto(buscarObras.value.trim());

  return obrasCarregadas.filter((obra) => {
    const nomeCombina =
      !termo || obterTextoBuscaObra(obra).includes(termo);

    const tipoCombina =
      !filtroTipo.value ||
      obra.tipo === filtroTipo.value ||
      (filtroTipo.value === "anime" && tipoTemAnime(obra.tipo)) ||
      (filtroTipo.value === "manga" && tipoTemManga(obra.tipo));

    const statusCombina =
      !filtroStatus.value || obra.status === filtroStatus.value;

    const favoritoCombina =
      !filtroFavorito.value ||
      (filtroFavorito.value === "favoritos" && obra.favorito === 1);

    if (!nomeCombina || !tipoCombina || !statusCombina || !favoritoCombina) {
      return false;
    }

    if (!filtroProgresso.value) {
      return true;
    }

    const progresso = calcularProgresso(obra);
    return (
      (filtroProgresso.value === "nao-comecou" && progresso.vistos === 0) ||
      (filtroProgresso.value === "completo" &&
        progresso.total > 0 &&
        progresso.vistos === progresso.total) ||
      (filtroProgresso.value === "pendente" &&
        progresso.vistos < progresso.total)
    );
  });
}

function atualizarVisibilidadeObras() {
  const idsVisiveis = new Set(
    obterObrasFiltradas().map((obra) => String(obra.id)),
  );
  document
    .querySelectorAll("#lista-obras > [data-card-id]")
    .forEach((card) => {
      card.classList.toggle(
        "oculto-por-filtro",
        !idsVisiveis.has(card.dataset.cardId),
      );
    });
}

function lerConteudoObra(valor) {
  if (!valor) {
    return [];
  }

  if (Array.isArray(valor)) {
    return valor;
  }

  try {
    return JSON.parse(valor);
  } catch (erro) {
    return [];
  }
}

function atualizarPopupConfiguracaoNotificacao(obra) {
  const camposAnime = document.getElementById("configuracao-anime-notificacao");

  const camposManga = document.getElementById("configuracao-manga-notificacao");

  camposAnime.style.display = tipoTemAnime(obra.tipo) ? "block" : "none";

  camposManga.style.display = tipoTemManga(obra.tipo) ? "block" : "none";
}

function atualizarFrequenciaNotificacao(tipo) {
  const semanal = document.getElementById(`notificacao-${tipo}-semanal`);

  const mensal = document.getElementById(`notificacao-${tipo}-mensal`);

  const diasSemana = document.getElementById(`dias-semana-${tipo}`);

  const diaMes = document.getElementById(`dia-mes-${tipo}`);

  diasSemana.hidden = !semanal.checked;
  diaMes.hidden = !mensal.checked;
}

["anime", "manga"].forEach((tipo) => {
  document
    .getElementById(`notificacao-${tipo}-semanal`)
    .addEventListener("change", () => {
      atualizarFrequenciaNotificacao(tipo);
    });

  document
    .getElementById(`notificacao-${tipo}-mensal`)
    .addEventListener("change", () => {
      atualizarFrequenciaNotificacao(tipo);
    });
});

function obterConfiguracaoNotificacao(tipo) {
  const ativo = document.getElementById(`ativar-notificacao-${tipo}`).checked;

  const semanal = document.getElementById(
    `notificacao-${tipo}-semanal`,
  ).checked;

  const mensal = document.getElementById(`notificacao-${tipo}-mensal`).checked;

  const diasSemana = semanal
    ? [
        ...document.querySelectorAll(
          `#dias-semana-${tipo} input[type="checkbox"]:checked`,
        ),
      ].map((checkbox) => Number(checkbox.value))
    : [];

  const campoDiaMes = document.getElementById(`dia-notificacao-${tipo}`);

  const campoHora = document.getElementById(`hora-notificacao-${tipo}`);

  const diaMes = mensal && campoDiaMes.value ? Number(campoDiaMes.value) : null;

  const hora = campoHora.value || null;

  return {
    ativo,
    diasSemana,
    diaMes,
    hora,
  };
}

document
  .getElementById("salvar-configuracao-notificacao")
  .addEventListener("click", async () => {
    if (!obraNotificacaoAtual) {
      return;
    }

    const erro = document.getElementById("erro-configuracao-notificacao");

    erro.textContent = "";

    const configuracoes = {};

    if (tipoTemAnime(obraNotificacaoAtual.tipo)) {
      configuracoes.anime = obterConfiguracaoNotificacao("anime");
    }

    if (tipoTemManga(obraNotificacaoAtual.tipo)) {
      configuracoes.manga = obterConfiguracaoNotificacao("manga");
    }

    const tiposAtivos = Object.values(configuracoes).filter(
      (configuracao) => configuracao.ativo,
    );

    if (!tiposAtivos.length) {
      erro.textContent = "Ative pelo menos um tipo de notificação.";

      return;
    }

    if (!("Notification" in window)) {
      erro.textContent = "Este navegador não suporta notificações.";

      return;
    }

    if (Notification.permission !== "granted") {
      const permissao = await Notification.requestPermission();

      if (permissao !== "granted") {
        erro.textContent = "Permissão para notificações não concedida.";

        return;
      }
    }

    for (const [tipo, configuracao] of Object.entries(configuracoes)) {
      if (!configuracao.ativo) {
        continue;
      }

      if (!configuracao.diasSemana.length && configuracao.diaMes === null) {
        erro.textContent = `Configure a frequência de ${
          tipo === "anime" ? "Anime" : "Mangá"
        }.`;

        return;
      }

      if (!configuracao.hora) {
        erro.textContent = `Informe o horário de ${
          tipo === "anime" ? "Anime" : "Mangá"
        }.`;

        return;
      }
    }

    await inscreverPush();

    const resposta = await fetch(
      `/obras/${obraNotificacaoAtual.id}/notificacoes`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          configuracoes,
        }),
      },
    );

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      erro.textContent =
        resultado.erro || "Não foi possível salvar a configuração.";

      return;
    }

    document.getElementById("popup-configurar-notificacao").style.display =
      "none";

    obraNotificacaoAtual.notificacao_ativa = 1;
    await carregarObras(false);

    mostrarMensagem("Lembrete salvo!", "sucesso");
  });

document
  .getElementById("dia-notificacao-anime")
  .addEventListener("input", (evento) => {
    if (Number(evento.target.value) > 31) {
      evento.target.value = 31;
    }

    if (Number(evento.target.value) < 1) {
      evento.target.value = 1;
    }
  });

document
  .getElementById("dia-notificacao-manga")
  .addEventListener("input", (evento) => {
    if (Number(evento.target.value) > 31) {
      evento.target.value = 31;
    }

    if (Number(evento.target.value) < 1) {
      evento.target.value = 1;
    }
  });

function obterLinksLeitura(obra) {
  let links = lerConteudoObra(obra.link_leituras);

  if (!links.length && obra.link_leitura) {
    links = [
      {
        nome: "",
        url: String(obra.link_leitura).trim(),
      },
    ];
  }

  return links.filter((link) => link && link.url);
}

function renderizarListaLinks(links, lista, prefixo) {
  lista.innerHTML = links
    .map(
      (link, indice) => `
    <div class="item-link-leitura">
      <span>${link.nome || "Link de leitura"}</span>

      <button
        type="button"
        data-remover-link="${prefixo}"
        data-indice-link="${indice}"
        aria-label="Remover link"
      >
        ×
      </button>
    </div>
  `,
    )
    .join("");
}

function prepararProgresso(itens, quantidadeKey) {
  return itens.map((item) => {
    if (quantidadeKey === "capitulos") {
      return {
        ...item,
        vistos: Array.isArray(item.vistos)
          ? item.vistos.filter(
              (numero) => numero >= item.inicio && numero <= item.fim,
            )
          : [],
      };
    }

    return {
      ...item,
      vistos: Array.isArray(item.vistos)
        ? item.vistos.filter(
            (numero) =>
              numero >= obterInicioTemporada(item) &&
              numero < obterInicioTemporada(item) + item[quantidadeKey],
          )
        : [],
    };
  });
}

function obterNumerosVistosValidos(item, inicio, fim) {
  return new Set(
    (Array.isArray(item.vistos) ? item.vistos : [])
      .map(Number)
      .filter((numero) => numero >= inicio && numero <= fim),
  );
}

function obterFimComProgresso(item, inicio, fim) {
  const maiorVisto = Math.max(
    fim,
    ...(Array.isArray(item.vistos) ? item.vistos.map(Number) : []),
  );

  return Math.max(inicio - 1, maiorVisto);
}

function calcularProgressoPorTipo(itens, tipo) {
  if (tipo === "manga") {
    const fimDaObra = itens.reduce((maiorFim, item) => {
      const maiorVisto = Math.max(
        ...(Array.isArray(item.vistos) ? item.vistos.map(Number) : []),
        0,
      );

      return Math.max(maiorFim, Number(item.fim) || 0, maiorVisto);
    }, 0);

    const capitulosVistos = new Set();

    itens.forEach((item) => {
      obterNumerosVistosValidos(item, 1, fimDaObra).forEach((numero) => {
        capitulosVistos.add(numero);
      });
    });

    return {
      vistos: capitulosVistos.size,
      total: fimDaObra,
    };
  }

  let total = 0;
  let vistos = 0;

  itens.forEach((item) => {
    const inicio = obterInicioTemporada(item);

    let fim = inicio + Number(item.episodios || 0) - 1;

    fim = obterFimComProgresso(item, inicio, fim);

    total += Math.max(0, fim - inicio + 1);

    vistos += obterNumerosVistosValidos(item, inicio, fim).size;
  });

  return {
    vistos,
    total,
  };
}

function calcularProgresso(obra) {
  const progressoAnime = tipoTemAnime(obra.tipo)
    ? calcularProgressoPorTipo(lerConteudoObra(obra.temporadas), "anime")
    : {
        vistos: 0,
        total: 0,
      };

  const progressoManga = tipoTemManga(obra.tipo)
    ? calcularProgressoPorTipo(lerConteudoObra(obra.volumes), "manga")
    : {
        vistos: 0,
        total: 0,
      };

  return {
    vistos: progressoAnime.vistos + progressoManga.vistos,

    total: progressoAnime.total + progressoManga.total,
  };
}

function itemEstaCompleto(item, tipo) {
  const inicio = tipo === "manga" ? Number(item.inicio) : obterInicioTemporada(item);
  const fim =
    tipo === "manga"
      ? Number(item.fim)
      : inicio + Number(item.episodios || 0) - 1;

  if (!Number.isFinite(inicio) || !Number.isFinite(fim) || fim < inicio) {
    return false;
  }

  return obterNumerosVistosValidos(item, inicio, fim).size === fim - inicio + 1;
}

function renderizarProgressoTipo(obra, tipo, conteudoItens = "") {
  const itens =
    tipo === "anime"
      ? lerConteudoObra(obra.temporadas)
      : lerConteudoObra(obra.volumes);

  const progresso = calcularProgressoPorTipo(itens, tipo);

  const percentual = progresso.total
    ? (progresso.vistos / progresso.total) * 100
    : 0;

  return `
    <div class="progresso-tipo-card" data-progresso-tipo-card="${tipo}" hidden>

      <div class="progresso-texto">
        <span>
          ${progresso.vistos}/${progresso.total}
        </span>
      </div>

      <div class="barra-progresso">

        <div
          class="barra-progresso-preenchida"
          style="width: ${percentual}%"
        ></div>

      </div>

      ${conteudoItens}

    </div>
  `;
}

function ordenarItensPeloProgresso(obra, itens, tipo = obra.tipo) {
  return [...itens].sort((itemA, itemB) => {
    const numeroA =
      tipo === "manga" ? Number(itemA.numero ?? itemA.inicio) : Number(itemA.numero);
    const numeroB =
      tipo === "manga" ? Number(itemB.numero ?? itemB.inicio) : Number(itemB.numero);

    return (numeroA || 0) - (numeroB || 0);
  });
}

function obterInicioTemporada(temporada) {
  return Number(temporada.inicio) || 1;
}

function obterImagemPreferida(obra) {
  const imagens = {
    url: obra.imagem,
    arquivo: obra.imagem_arquivo,
  };

  const preferida = obra.imagem_preferencia || "url";
  return {
    principal: imagens[preferida] || imagens.url || imagens.arquivo || "",
    fallback:
      imagens[preferida] && imagens[preferida] === imagens.url
        ? imagens.arquivo || ""
        : imagens.url || "",
  };
}

function obterImagemParaCss(url) {
  const urlEscapada = String(url)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\A");

  return `url("${urlEscapada}")`;
}

function lerArquivoComoDataUrl(arquivo) {
  if (!arquivo) {
    return Promise.resolve("");
  }

  return new Promise((resolve, reject) => {
    const leitor = new FileReader();

    leitor.onload = () => resolve(leitor.result);

    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));

    leitor.readAsDataURL(arquivo);
  });
}

function validarImagem(url, arquivoDataUrl) {
  if (!url && !arquivoDataUrl) {
    mostrarMensagem(
      "Informe uma URL ou escolha uma imagem do dispositivo.",
      "erro",
    );

    return false;
  }

  return true;
}

function configurarImagemCard(
  card,
  obra,
  configuracao = obterConfiguracaoCard(obra.id),
) {
  const imagem = card.querySelector(".imagem-obra");

  const aviso = card.querySelector(".aviso-imagem-card");

  const imagensOriginais = obterImagemPreferida(obra);
  const capaUrl = urlExternaSegura(configuracao.capaUrl);
  const capaArquivo = String(configuracao.capaArquivo || "");
  const capaPreferida =
    configuracao.capaPreferencia === "arquivo" ? capaArquivo : capaUrl;
  const capaAlternativa =
    configuracao.capaPreferencia === "arquivo" ? capaUrl : capaArquivo;
  const capaPersonalizada = capaPreferida || capaAlternativa;
  const imagemFundo = capaPersonalizada || imagensOriginais.principal;
  const imagemExibida = imagensOriginais;

  const definirFundo = (url) => {
    const fundo = url ? obterImagemParaCss(url) : "none";

    card.style.setProperty("--imagem-obra", fundo);
    const camadaFundo = card.querySelector(".fundo-card");

    if (camadaFundo) {
      camadaFundo.style.backgroundImage = fundo;
    }
  };

  definirFundo(imagemFundo);

  if (!imagem || !imagemExibida.principal) {
    return;
  }

  const usarFallback = () => {
    if (imagemExibida.fallback && !imagem.dataset.fallbackTentado) {
      imagem.dataset.fallbackTentado = "true";

      imagem.src = imagemExibida.fallback;

      if (!capaPersonalizada) {
        definirFundo(imagemExibida.fallback);
      }

      return;
    }

    imagem.hidden = true;

    card.classList.add("imagem-indisponivel");

    aviso.textContent = "Não foi possível carregar a imagem.";

    aviso.hidden = false;
  };

  imagem.addEventListener("load", () => {
    imagem.hidden = false;

    card.classList.remove("imagem-indisponivel");

    aviso.hidden = true;

  });

  imagem.addEventListener("error", usarFallback);

  imagem.src = imagemExibida.principal;
}

let filaSalvamentoProgresso = Promise.resolve();
let botaoListaItensAberta = null;
let obrasPublicasAtual = [];

function fecharListaItens() {
  if (botaoListaItensAberta) {
    const card = botaoListaItensAberta.closest(".cards");

    card?.classList.remove("lista-itens-expandida");

    botaoListaItensAberta.dataset.temporadasExpandidas = "false";
    botaoListaItensAberta.dataset.volumesExpandidos = "false";
    if (!botaoListaItensAberta.hasAttribute("data-lista-combinada")) {
      botaoListaItensAberta.textContent = "Ler mais";
    }
    botaoListaItensAberta = null;
  }

  document.getElementById("popup-lista-itens").style.display = "none";
}

function abrirListaItens(botao, tipo) {
  const card = botao.closest(".cards");
  const seletor = tipo === "manga" ? ".lista-volumes-card" : ".lista-temporadas-card";
  const lista = card.querySelector(seletor);

  if (!lista) {
    return;
  }

  const itens = [...lista.children]
    .map((item) => {
      const copia = item.cloneNode(true);
      copia.hidden = false;
      copia.removeAttribute("data-volume-extra");
      copia.removeAttribute("data-temporada-extra");
      return copia.outerHTML;
    })
    .join("");

  document.getElementById("titulo-lista-itens").textContent =
    tipo === "manga" ? "Volumes" : "Temporadas";
  document.getElementById("conteudo-lista-itens").innerHTML = itens;
  document.getElementById("popup-lista-itens").style.display = "flex";

  botao.dataset[`${tipo === "manga" ? "volumes" : "temporadas"}Expandidas`] = "true";
  card.classList.add("lista-itens-expandida");
  botao.textContent = "Ler menos";
  botaoListaItensAberta = botao;
}

function abrirListaItensCombinada(botao) {
  if (botaoListaItensAberta && botaoListaItensAberta !== botao) {
    fecharListaItens();
  }

  const obra = obrasCarregadas.find(
    (item) => String(item.id) === String(botao.dataset.obraId),
  );

  if (!obra) {
    mostrarMensagem("Não foi possível carregar o progresso da obra.", "erro");
    return;
  }

  const grupos = [
    {
      tipo: "anime",
      titulo: "Temporadas",
      itens: ordenarItensPeloProgresso(
        obra,
        lerConteudoObra(obra.temporadas),
        "anime",
      ),
    },
    {
      tipo: "manga",
      titulo: "Volumes",
      itens: ordenarItensPeloProgresso(
        obra,
        lerConteudoObra(obra.volumes),
        "manga",
      ),
    },
  ]
    .map((grupo) => {
      if (!grupo.itens.length) {
        return "";
      }

      const itens = grupo.itens
        .map((item) =>
          grupo.tipo === "anime"
            ? `<p>Temporada ${item.numero} — episódios ${obterInicioTemporada(item)}–${
                obterInicioTemporada(item) + Number(item.episodios || 0) - 1
              }</p>`
            : `<p>Volume ${item.numero} — capítulos ${item.inicio}–${item.fim}</p>`,
        )
        .join("");

      return `
        <section class="lista-combinada-grupo">
          <h3>${grupo.tipo === "anime" ? "Anime" : "Mangá"}</h3>
          ${itens}
        </section>
      `;
    })
    .filter(Boolean)
    .join("");

  if (!grupos) {
    mostrarMensagem("Esta obra ainda não possui anime ou mangá cadastrado.", "aviso");
    return;
  }

  document.getElementById("titulo-lista-itens").textContent =
    "Anime e mangá";
  document.getElementById("conteudo-lista-itens").innerHTML = grupos;
  document.getElementById("popup-lista-itens").style.display = "flex";
  botaoListaItensAberta = botao;
}

function salvarProgresso() {
  filaSalvamentoProgresso = filaSalvamentoProgresso.then(async () => {
    const obra = obraProgressoAtual;

    const resposta = await fetch(`/obras/${obra.id}`, {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",

        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },

      body: JSON.stringify({
        temporadas: obra.temporadas,

        volumes: obra.volumes,
      }),
    });

    if (!resposta.ok) {
      const resultado = await resposta.json().catch(() => ({}));

      mostrarMensagem(
        resultado.erro || "Não foi possível salvar o progresso.",
        "erro",
      );

      return;
    }

    await carregarObras(false);

    mostrarMensagem("Progresso salvo com sucesso!", "sucesso");
  });

  return filaSalvamentoProgresso;
}

function renderizarProgresso() {
  const obra = obraProgressoAtual;

  const listaProgresso = document.getElementById("lista-progresso");

  const tipos = [
    ...(tipoTemAnime(obra.tipo)
      ? [
          {
            chave: "anime",
            itens: obra.temporadas,
          },
        ]
      : []),

    ...(tipoTemManga(obra.tipo)
      ? [
          {
            chave: "manga",
            itens: obra.volumes,
          },
        ]
      : []),
  ];

  const todosItens = tipos.every(({ chave, itens }) =>
    itens.every((item) => {
      const inicio =
        chave === "manga" ? Number(item.inicio) : obterInicioTemporada(item);

      const fim = obterFimComProgresso(
        item,
        inicio,
        chave === "manga"
          ? Number(item.fim)
          : inicio + Number(item.episodios) - 1,
      );

      return (
        obterNumerosVistosValidos(item, inicio, fim).size === fim - inicio + 1
      );
    }),
  );

  const botaoTodaObra = document.getElementById("marcar-toda-obra");

  botaoTodaObra.textContent = todosItens
    ? "Desmarcar toda a obra"
    : "Marcar toda a obra";

  listaProgresso.innerHTML = tipos
    .map(({ chave, itens }) => {
      const itemLabel = chave === "anime" ? "Episódio" : "Capítulo";

      const grupoLabel = chave === "anime" ? "Temporada" : "Volume";

      return itens
        .map((item, indice) => {
          const inicio =
            chave === "manga"
              ? Number(item.inicio)
              : obterInicioTemporada(item);

          const fim = obterFimComProgresso(
            item,
            inicio,
            chave === "manga"
              ? Number(item.fim)
              : inicio + Number(item.episodios || 0) - 1,
          );

          const totalItens = fim - inicio + 1;

          const vistosValidos = obterNumerosVistosValidos(item, inicio, fim);

          const todosMarcados = vistosValidos.size === totalItens;

          const itensHtml = Array.from(
            {
              length: totalItens,
            },
            (_, numero) => {
              const numeroItem = inicio + numero;

              const marcado = vistosValidos.has(numeroItem);

              return `
      <label class="item-progresso">

        <input
          type="checkbox"
          data-progresso-item="${indice}"
          data-progresso-tipo="${chave}"
          data-numero-item="${numeroItem}"
          ${marcado ? "checked" : ""}
        >

        ${itemLabel} ${numeroItem}

      </label>
    `;
            },
          ).join("");

          return `
        <section class="grupo-progresso">

          <div class="cabecalho-progresso">

            <h3>
              ${grupoLabel} ${item.numero}
            </h3>

            <button
              type="button"
              data-marcar-todos="${indice}"
              data-marcar-tipo="${chave}"
            >
              ${todosMarcados ? "Desmarcar todos" : "Marcar todos"}
            </button>

          </div>

          <div class="itens-progresso">
            ${itensHtml}
          </div>

        </section>
      `;
        })
        .join("");
    })
    .join("");
}

function abrirPopupProgresso(id) {
  const obraDaLista = obrasCarregadas.find(
    (obra) => String(obra.id) === String(id),
  );

  fetch(`/obras/${id}`)
    .then((resposta) => resposta.json())
    .then((obraRecebida) => {
      const obra =
        obraRecebida && obraRecebida.title ? obraRecebida : obraDaLista;

      if (!obra) {
        mostrarMensagem(
          "Não foi possível carregar o progresso desta obra.",
          "erro",
        );

        return;
      }

      obra.temporadas = prepararProgresso(
        lerConteudoObra(obra.temporadas),
        "episodios",
      );

      obra.volumes = prepararProgresso(
        lerConteudoObra(obra.volumes),
        "capitulos",
      );

      obraProgressoAtual = obra;

      document.getElementById("titulo-progresso").textContent =
        `Progresso: ${obterTituloExibicao(obra)}`;

      renderizarProgresso();

      document.getElementById("popup-progresso").style.display = "flex";
    });
}

function prepararAvanco(itens, tipo) {
  if (!itens.length) {
    if (tipo === "anime") {
      itens.push({
        numero: 1,
        inicio: 1,
        episodios: 1,
        vistos: [1],
      });
    } else {
      itens.push({
        numero: 1,
        inicio: 1,
        fim: 1,
        vistos: [1],
      });
    }

    return {
      proximo: 1,
      criouNovoItem: true,
    };
  }

  const ultimoItem = itens[itens.length - 1];

  if (!ultimoItem) {
    return null;
  }

  const vistos = new Set(
    Array.isArray(ultimoItem.vistos) ? ultimoItem.vistos.map(Number) : [],
  );

  const inicio =
    tipo === "anime"
      ? obterInicioTemporada(ultimoItem)
      : Number(ultimoItem.inicio);

  const limiteAtual =
    tipo === "anime"
      ? inicio + Number(ultimoItem.episodios || 0) - 1
      : Number(ultimoItem.fim);

  const proximo = Math.max(limiteAtual, ...vistos, inicio - 1) + 1;

  if (tipo === "anime") {
    ultimoItem.episodios = proximo - inicio + 1;
  } else {
    ultimoItem.fim = proximo;
  }

  vistos.add(proximo);

  ultimoItem.vistos = [...vistos].sort((a, b) => a - b);

  return {
    proximo,
    criouNovoItem: true,
  };
}

async function avancarProgresso(id, botao, tipoEscolhido) {
  let obra = obrasCarregadas.find((item) => String(item.id) === String(id));

  if (!obra) {
    return;
  }

  const tipos =
    tipoEscolhido === "ambos"
      ? ["anime", "manga"]
      : [tipoEscolhido || (tipoTemAnime(obra.tipo) ? "anime" : "manga")];

  const avancos = [];
  const dados = {};

  tipos.forEach((tipo) => {
    const chave = tipo === "anime" ? "temporadas" : "volumes";

    const itens = lerConteudoObra(obra[chave]);

    const avanco = prepararAvanco(itens, tipo);

    if (avanco) {
      dados[chave] = itens;

      avancos.push({
        tipo,
        ...avanco,
      });
    }
  });

  if (!avancos.length) {
    mostrarMensagem("Adicione uma temporada ou volume primeiro.", "aviso");

    return;
  }

  botao.disabled = true;

  try {
    const resposta = await fetch(`/obras/${id}`, {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",

        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },

      body: JSON.stringify(dados),
    });

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      mostrarMensagem(
        resultado.erro || "Não foi possível atualizar o progresso.",
        "erro",
      );

      return;
    }

    const obraLocal = obrasCarregadas.find(
      (item) => String(item.id) === String(id),
    );

    if (obraLocal) {
      Object.entries(dados).forEach(([chave, itens]) => {
        obraLocal[chave] = resultado[chave] || JSON.stringify(itens);
      });
    }

    await carregarObras(false, true, id);

    const resumo = avancos
      .map(
        ({ tipo, proximo, criouNovoItem }) =>
          `${tipo === "anime" ? "Episódio" : "Capítulo"} ${proximo}${
            criouNovoItem ? " criado" : ""
          }`,
      )
      .join(" e ");

    mostrarMensagem(`${resumo} marcado como visto.`, "sucesso");
  } catch (erro) {
    mostrarMensagem("Não foi possível atualizar o progresso.", "erro");
  } finally {
    botao.disabled = false;
  }
}

function obterTituloExibicao(obra) {
  if (!obra.titulo_exibicao || obra.titulo_exibicao === "principal") {
    return obra.title;
  }

  return obra.titulo_exibicao;
}

function mostrarSkeletonObras() {
  const lista = document.getElementById("lista-obras");

  lista.setAttribute("aria-busy", "true");
  lista.innerHTML = Array.from({ length: 6 }, () => `
    <article class="skeleton-card" aria-hidden="true">
      <div class="skeleton skeleton-botao"></div>
      <div class="skeleton skeleton-titulo"></div>
      <div class="skeleton skeleton-imagem"></div>
      <div class="skeleton skeleton-linha"></div>
      <div class="skeleton skeleton-linha skeleton-linha-curta"></div>
      <div class="skeleton skeleton-acoes"></div>
    </article>
  `).join("");
}

function carregarObras(
  atualizarDados = true,
  mostrarErros = true,
  obraIdParaRenderizar = null,
) {
  migrarCartoesLegado();
  const token = localStorage.getItem("token");

  if (!token) {
    window.NativeHotbar?.cancelNotification?.();
    window.location.href = "/login.html";

    return;
  }

  const numeroCarregamento = atualizarDados
    ? ++carregamentoObrasAtual
    : carregamentoObrasAtual;

  if (atualizarDados) {
    controladorCarregamentoObras?.abort();

    controladorCarregamentoObras = new AbortController();
    if (!carregamentoInicialConcluido) {
      mostrarSkeletonObras();
    }
  }

  const requisicao = atualizarDados
    ? fetch("/obras", {
        cache: "no-store",

        signal: controladorCarregamentoObras.signal,

        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    : Promise.resolve({
        ok: true,
        json: async () => obrasCarregadas,
      });

  return requisicao
    .then(async (resposta) => {
      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        const erro = new Error(
          resultado.erro || "Não foi possível carregar as obras.",
        );

        erro.status = resposta.status;

        throw erro;
      }

      if (!Array.isArray(resultado)) {
        throw new Error("Resposta inválida ao carregar as obras.");
      }

      return resultado;
    })
    .then((obras) => {
      if (numeroCarregamento !== carregamentoObrasAtual) {
        return;
      }

      obras.sort(
        (obraA, obraB) =>
          (Number(obraA.ordem) || Number.MAX_SAFE_INTEGER) -
            (Number(obraB.ordem) || Number.MAX_SAFE_INTEGER) ||
          Number(obraA.id) - Number(obraB.id),
      );

      const lista = document.getElementById("lista-obras");
      const somenteUmCard =
        !atualizarDados && obraIdParaRenderizar !== null;
      const dadosNaoMudaram =
        atualizarDados &&
        obrasCarregadas.length > 0 &&
        JSON.stringify(obras) === JSON.stringify(obrasCarregadas);

      obrasCarregadas = obras;
      carregamentoInicialConcluido = true;
      sincronizarObrasHotbar();
      processarAcaoHotbarPendente();

      if (dadosNaoMudaram) {
        lista.setAttribute("aria-busy", "false");
        return;
      }

      if (!somenteUmCard) {
        lista.innerHTML = "";
      }
      lista.setAttribute("aria-busy", "false");

      const obrasParaRenderizar = somenteUmCard
        ? obrasCarregadas.filter(
            (obra) => String(obra.id) === String(obraIdParaRenderizar),
          )
        : obrasCarregadas;
      obrasParaRenderizar.forEach((obra) => {
        obterTextoBuscaObra(obra);
        let conteudo = "";

        const progresso = calcularProgresso(obra);

        let progressoTemporadas = "";

        let progressoVolumes = "";

        const mostrarProgressosSeparados = obra.tipo === "ambos";

        const statusExibido = {
          completa: "Completa",

          hiato: "Em hiato",

          lancando: "Lançando",
        }[obra.status];

        if (tipoTemAnime(obra.tipo)) {
          const temporadas = ordenarItensPeloProgresso(
            obra,

            lerConteudoObra(obra.temporadas),

            "anime",
          );

          if (temporadas.length) {
            const listaTemporadas = `
              <div class="lista-temporadas-card">
                ${temporadas
                  .map(
                    (temporada, indice) => `
                    <p ${
                      indice < temporadas.length - 1
                        ? 'hidden data-temporada-extra="true"'
                        : ""
                    }>
                      Temporada ${temporada.numero} —
                      episódios ${obterInicioTemporada(temporada)}–${
                        obterInicioTemporada(temporada) +
                        Number(temporada.episodios || 0) -
                        1
                      }
                    </p>
                    `,
                  )
                  .join("")}
              </div>
            `;

            progressoTemporadas = renderizarProgressoTipo(
              obra,
              "anime",
              mostrarProgressosSeparados ? listaTemporadas : "",
            );

            conteudo = `
            <div class="cabecalho-tipo-card">
              <h3>
                <i class="fa-solid fa-list"></i>
                Temporadas
              </h3>

              ${
                mostrarProgressosSeparados
                  ? `<button
                      type="button"
                      class="botao-toggle-progresso"
                      data-progresso-expansivel="anime"
                      aria-expanded="false"
                    >
                      Mostrar progresso
                    </button>`
                  : ""
              }
            </div>

            ${mostrarProgressosSeparados ? progressoTemporadas : ""}

            ${mostrarProgressosSeparados ? "" : listaTemporadas}

            ${
              temporadas.length > 1
                ? `<button
                    type="button"
                    class="botao-mais-itens"
                    data-temporadas-expandidas="false"
                  >
                    Ler mais
                  </button>`
                : ""
            }
          `;
          }
        }

        if (tipoTemManga(obra.tipo)) {
          const volumes = ordenarItensPeloProgresso(
            obra,

            lerConteudoObra(obra.volumes),

            "manga",
          );

          if (volumes.length) {
            const listaVolumes = `
              <div class="lista-volumes-card">
                ${volumes
                  .map(
                    (volume, indice) => `
                    <p ${
                      indice < volumes.length - 1
                        ? 'hidden data-volume-extra="true"'
                        : ""
                    }>
                      Volume ${volume.numero} —
                      capítulos ${volume.inicio}–${volume.fim}
                    </p>
                    `,
                  )
                  .join("")}
              </div>
            `;

            progressoVolumes = renderizarProgressoTipo(
              obra,
              "manga",
              mostrarProgressosSeparados ? listaVolumes : "",
            );

            conteudo += `
            <div class="cabecalho-tipo-card">
              <h3>
                <i class="fa-solid fa-book"></i>
                Volumes
              </h3>

              ${
                mostrarProgressosSeparados
                  ? `<button
                      type="button"
                      class="botao-toggle-progresso"
                      data-progresso-expansivel="manga"
                      aria-expanded="false"
                    >
                      Mostrar progresso
                    </button>`
                  : ""
              }
            </div>

            ${mostrarProgressosSeparados ? progressoVolumes : ""}

            ${mostrarProgressosSeparados ? "" : listaVolumes}

            ${
              volumes.length > 1
                ? `<button
                    type="button"
                    class="botao-mais-itens"
                    data-volumes-expandidos="false"
                  >
                    Ler mais
                  </button>`
                : ""
            }
          `;
          }
        }

        const imagens = obterImagemPreferida(obra);

        const linksLeitura = obterLinksLeitura(obra);
        const conteudoCard = mostrarProgressosSeparados ? "" : conteudo;
        const progressoGeral = `
          <div class="progresso-card">
            <div class="progresso-texto">
              <span>Progresso ${progresso.vistos}/${progresso.total}</span>
            </div>
            <div class="barra-progresso">
              <div
                class="barra-progresso-preenchida"
                style="width: ${
                  progresso.total > 0
                    ? (progresso.vistos / progresso.total) * 100
                    : 0
                }%"
              ></div>
            </div>
          </div>`;

        const imagemSegura = urlExternaSegura(imagens.principal);
        const tituloExibicao = escaparHtml(obterTituloExibicao(obra));
        const imagem = imagemSegura
          ? `<img
                    class="imagem-obra"
                    src="${escaparHtml(imagemSegura)}"
                    referrerpolicy="no-referrer"
                    alt="${tituloExibicao}"
                  >`
          : "";

        const botaoLeitura =
          linksLeitura.length === 1
            ? `
              <a
                class="botao-ler"
                href="${escaparHtml(urlExternaSegura(linksLeitura[0].url))}"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i class="fa-solid fa-book-open"></i>
                Ler
              </a>
            `
            : linksLeitura.length > 1
              ? `
              <button
                type="button"
                class="botao-ler"
                data-escolher-link="${obra.id}"
              >
                <i class="fa-solid fa-book-open"></i>
                Ler
              </button>
            `
              : "";

        const htmlCard = `
          <div
            class="cards"
            data-card-id="${obra.id}"
          >
            <div class="fundo-card" aria-hidden="true"></div>

            <button
              type="button"
              class="botao-favorito"
              data-favorito-id="${obra.id}"
              aria-label="${
                obra.favorito
                  ? "Remover dos favoritos"
                  : "Adicionar aos favoritos"
              }"
              title="${
                obra.favorito
                  ? "Remover dos favoritos"
                  : "Adicionar aos favoritos"
              }"
            >
              <i
                class="${obra.favorito ? "fa-solid" : "fa-regular"} fa-heart"
              ></i>
            </button>

            <button
  type="button"
  class="botao-avancar"
  data-avancar-id="${obra.id}"
  data-tipo-obra="${obra.tipo}"
  aria-label="${
    obra.status === "completa" ? "Obra completa" : "Marcar próximo como visto"
  }"
  title="${
    obra.status === "completa" ? "Obra completa" : "Marcar próximo como visto"
  }"
  ${obra.status === "completa" ? "disabled" : ""}
>
  <strong>+1</strong>
</button>

            <div class="titulo-card">

              <h2
                data-copiar-titulo="${obra.id}"
                role="button"
                tabindex="0"
                title="Clique para copiar o título completo"
                aria-label="Copiar título completo"
              >
                ${tituloExibicao}
              </h2>

              <span
                class="status-card status-${obra.status}"
              >
                ${escaparHtml(statusExibido || "Sem status")}
              </span>

            </div>

            ${imagem}

            <div class="acoes-rapidas-card">
              <button
                type="button"
                class="botao-visto"
                data-visto-id="${obra.id}"
                title="Marcar como visto"
                aria-label="Marcar como visto"
              >
                <i class="fa-solid fa-check"></i>
              </button>

              <button
                type="button"
                class="botao-notificar"
                data-notificar-id="${obra.id}"
                title="Notificar"
                aria-label="Notificar"
              >
                <i class="${obra.notificacao_ativa ? "fa-solid" : "fa-regular"} fa-bell"></i>
              </button>
            </div>

            <p
              class="aviso-imagem-card"
              hidden
              role="status"
            ></p>

            <button
              type="button"
              class="botao-toggle-card"
              data-card-progresso-toggle
              aria-expanded="false"
            >
              Mostrar progresso
            </button>

            <div class="detalhes-card" hidden>

              ${progressoGeral}

              ${
                mostrarProgressosSeparados
                  ? `<button
                    type="button"
                    class="botao-lista-combinada"
                    data-lista-combinada
                    data-obra-id="${obra.id}"
                  >
                    <i class="fa-solid fa-list"></i>
                    Ver progresso anime e mangá
                  </button>`
                  : ""
              }
              ${conteudoCard}

            </div>

            <button
              type="button"
              class="botao-configuracao-card"
              data-configuracao-card="${obra.id}"
              aria-label="Personalizar card"
              title="Personalizar card"
            >
              <i class="fa-solid fa-gear"></i>
            </button>

            <div class="botoes-card">

              ${botaoLeitura}

              <button
                data-id="${obra.id}"
              >
                <i class="fa-solid fa-pen"></i>
                Editar
              </button>

              <button
                data-delete-id="${obra.id}"
              >
                <i class="fa-solid fa-trash"></i>
                Apagar
              </button>

              <button
                data-progress-id="${obra.id}"
              >
                <i class="fa-solid fa-chart-simple"></i>
                Progresso
              </button>

            </div>

          </div>
        `;

        const cardExistente = somenteUmCard
          ? lista.querySelector(`[data-card-id="${obra.id}"]`)
          : null;
        const progressoEstavaExpandido =
          cardExistente?.classList.contains("progresso-expandido") || false;
        if (cardExistente) {
          cardExistente.insertAdjacentHTML("beforebegin", htmlCard);
          cardExistente.remove();
        } else {
          lista.insertAdjacentHTML("beforeend", htmlCard);
        }

        const card = lista.querySelector(`[data-card-id="${obra.id}"]`);

        if (card) {
          aplicarConfiguracaoCard(card, obterConfiguracaoCard(obra.id));
          configurarImagemCard(card, obra);
          if (progressoEstavaExpandido) {
            const detalhes = card.querySelector(".detalhes-card");
            const botaoToggle = card.querySelector(
              "button[data-card-progresso-toggle]",
            );
            if (detalhes && botaoToggle) {
              detalhes.hidden = false;
              card.classList.add("progresso-expandido");
              botaoToggle.setAttribute("aria-expanded", "true");
              botaoToggle.textContent = "Ocultar progresso";
            }
          }
        }
      });
      atualizarVisibilidadeObras();
    })
    .catch((erro) => {
      if (erro.name === "AbortError") {
        return;
      }

      const lista = document.getElementById("lista-obras");
      lista.setAttribute("aria-busy", "false");

      if (erro.status === 401) {
        window.NativeHotbar?.cancelNotification?.();
        localStorage.removeItem("token");

        window.location.href = "/login.html";

        return;
      }

      if (mostrarErros) {
        mostrarMensagem(erro.message, "erro");
      }
    });
}

document
  .getElementById("fechar-configuracao-card")
  .addEventListener("click", () => {
    if (obraConfiguracaoCardAtual) {
      const card = document.querySelector(
        `[data-card-id="${obraConfiguracaoCardAtual.id}"]`,
      );

      if (card) {
        const configuracaoSalva = obterConfiguracaoCard(
          obraConfiguracaoCardAtual.id,
        );
        aplicarConfiguracaoCard(card, configuracaoSalva);
        configurarImagemCard(card, obraConfiguracaoCardAtual, configuracaoSalva);
      }
    }

    document.getElementById("popup-configuracao-card").style.display = "none";
    obraConfiguracaoCardAtual = null;
    capaArquivoPreviewCard = "";
  });

[
  "tipo-filtro-card",
  "capa-url-card",
  "capa-preferencia-card",
  "cor-filtro-card",
  "opacidade-filtro-card",
  "desfoque-card",
  "saturacao-card",
  "brilho-card",
  "cor-botoes-card",
  "cor-texto-card",
  "cor-texto-progresso-card",
  "cor-barra-progresso-card",
].forEach((id) => {
  const campo = document.getElementById(id);
  campo.addEventListener("input", atualizarPreviewConfiguracaoCard);
  campo.addEventListener("change", atualizarPreviewConfiguracaoCard);
});

document
  .getElementById("capa-arquivo-card")
  .addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];

    try {
      capaArquivoPreviewCard = arquivo
        ? await lerArquivoComoDataUrl(arquivo)
        : "";
      atualizarPreviewConfiguracaoCard();
    } catch (erro) {
      mostrarMensagem(erro.message, "erro");
    }
  });

document
  .getElementById("salvar-configuracao-card")
  .addEventListener("click", async () => {
    if (!obraConfiguracaoCardAtual) {
      return;
    }

    const configuracao = lerConfiguracaoCardDoFormulario();
    const arquivo = document.getElementById("capa-arquivo-card").files[0];
    const configAnterior = obterConfiguracaoCard(obraConfiguracaoCardAtual.id);

    try {
      if (arquivo) {
        configuracao.capaArquivo = await lerArquivoComoDataUrl(arquivo);
      } else if (configuracao.capaPreferencia === "arquivo") {
        configuracao.capaArquivo = configAnterior.capaArquivo;
      } else {
        configuracao.capaArquivo = "";
      }
    } catch (erro) {
      mostrarMensagem(erro.message, "erro");
      return;
    }

    if (configuracao.capaUrl && !urlExternaSegura(configuracao.capaUrl)) {
      mostrarMensagem("Informe uma URL válida para a capa.", "erro");
      return;
    }

    try {
      salvarConfiguracaoCard(obraConfiguracaoCardAtual.id, configuracao);
    } catch (erro) {
      mostrarMensagem(
        "Não foi possível salvar a capa. Escolha uma imagem menor.",
        "erro",
      );
      return;
    }

    const card = document.querySelector(
      `[data-card-id="${obraConfiguracaoCardAtual.id}"]`,
    );

    if (card) {
      aplicarConfiguracaoCard(card, configuracao);
      configurarImagemCard(card, obraConfiguracaoCardAtual, configuracao);
    }

    document.getElementById("popup-configuracao-card").style.display = "none";
    obraConfiguracaoCardAtual = null;
    mostrarMensagem("Personalização do card salva.", "sucesso");
  });

document
  .getElementById("restaurar-configuracao-card")
  .addEventListener("click", () => {
    if (!obraConfiguracaoCardAtual) {
      return;
    }

    const configuracao = { ...configuracaoCardPadrao };
    salvarConfiguracaoCard(obraConfiguracaoCardAtual.id, configuracao);
    preencherConfiguracaoCard(configuracao);
    formularioConfiguracaoCardInicial = lerConfiguracaoCardDoFormulario();

    const card = document.querySelector(
      `[data-card-id="${obraConfiguracaoCardAtual.id}"]`,
    );

    if (card) {
      aplicarConfiguracaoCard(card, configuracao);
    }
  });

let quadroBusca = null;

function limparEmailAutofillBusca() {
  if (
    document.activeElement === buscarObras ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buscarObras.value.trim())
  ) {
    return false;
  }

  buscarObras.value = "";
  return true;
}

function sincronizarObras() {
  if (
    document.visibilityState === "visible" &&
    document.activeElement !== buscarObras
  ) {
    carregarObras(true, false);
  }
}

window.addEventListener("pageshow", () => {
  if (quadroBusca !== null) {
    cancelAnimationFrame(quadroBusca);
    quadroBusca = null;
  }
  buscarObras.value = "";
  requestAnimationFrame(() => {
    if (limparEmailAutofillBusca()) {
      atualizarVisibilidadeObras();
    }
  });
  atualizarVisibilidadeObras();
  sincronizarObras();
});

document.addEventListener("visibilitychange", () => {
  sincronizarObras();
});

window.addEventListener("focus", sincronizarObras);

setInterval(() => {
  sincronizarObras();
}, 15000);

buscarObras.addEventListener("input", () => {
  limparEmailAutofillBusca();
  if (quadroBusca === null) {
    quadroBusca = requestAnimationFrame(() => {
      quadroBusca = null;
      atualizarVisibilidadeObras();
    });
  }
});

filtroTipo.addEventListener("change", () => {
  atualizarVisibilidadeObras();
});

filtroStatus.addEventListener("change", () => {
  atualizarVisibilidadeObras();
});

filtroProgresso.addEventListener("change", () => {
  atualizarVisibilidadeObras();
});

filtroFavorito.addEventListener("change", () => {
  atualizarVisibilidadeObras();
});

document.getElementById("abrir-filtros").addEventListener("click", () => {
  document.getElementById("popup-filtros").style.display = "flex";
});

document.getElementById("fechar-filtros").addEventListener("click", () => {
  document.getElementById("popup-filtros").style.display = "none";
});

document.getElementById("limpar-filtros").addEventListener("click", () => {
  buscarObras.value = "";

  filtroTipo.value = "";

  filtroStatus.value = "";

  filtroProgresso.value = "";

  filtroFavorito.value = "";

  atualizarVisibilidadeObras();
});

document
.querySelectorAll(
  "#popup-filtros,#popup-configurar-notificacao, #popup-organizar, #popup-hotbar, #popup-criar, #popup-editar, #popup-progresso, #popup-confirmar-exclusao, #popup-atualizacoes, #popup-perfil, #popup-amigos, #popup-biblioteca-amigo, #popup-lista-itens, #popup-configuracao-card, #popup-detalhe-obra-publica, #popup-escolha-avanco, #popup-escolha-link, #popup-lista-notificacoes, #popup-escolha-visto",
)
  .forEach((popup) => {
    popup.addEventListener("click", (evento) => {
      if (evento.target === popup) {
        if (popup.id === "popup-lista-itens") {
          fecharListaItens();
        } else if (popup.id === "popup-perfil") {
          cancelarEdicaoVisual();
          popup.style.display = "none";
        } else {
          popup.style.display = "none";
        }
      }
    });
  });

let titulosAlternativosEdicao = [];

let avancoPendente = null;

let pendenciasVistoPendente = [];

let botaoVistoPendente = null;

function obterPendenciasVisto(obra) {
  const pendencias = [];

  if (tipoTemAnime(obra.tipo)) {
    const temporadas = lerConteudoObra(obra.temporadas);

    temporadas.forEach((temporada, indice) => {
      const inicio = obterInicioTemporada(temporada);

      const fim = inicio + Number(temporada.episodios || 0) - 1;

      const vistos = obterNumerosVistosValidos(temporada, inicio, fim);

      const total = fim - inicio + 1;

      if (total <= 0 || vistos.size >= total) {
        return;
      }

      let proximo = null;

      for (let numero = inicio; numero <= fim; numero++) {
        if (!vistos.has(numero)) {
          proximo = numero;
          break;
        }
      }

      if (proximo !== null) {
        pendencias.push({
          tipo: "anime",
          indice,
          nome: `Temporada ${temporada.numero}`,
          proximo,
        });
      }
    });
  }

  if (tipoTemManga(obra.tipo)) {
    const volumes = lerConteudoObra(obra.volumes);

    volumes.forEach((volume, indice) => {
      const inicio = Number(volume.inicio);

      const fim = Number(volume.fim);

      const vistos = obterNumerosVistosValidos(volume, inicio, fim);

      const total = fim - inicio + 1;

      if (total <= 0 || vistos.size >= total) {
        return;
      }

      let proximo = null;

      for (let numero = inicio; numero <= fim; numero++) {
        if (!vistos.has(numero)) {
          proximo = numero;
          break;
        }
      }

      if (proximo !== null) {
        pendencias.push({
          tipo: "manga",
          indice,
          nome: `Volume ${volume.numero}`,
          proximo,
        });
      }
    });
  }

  return pendencias;
}

async function marcarProximoVisto(id, botao, tipo, indice) {
  const obra = obrasCarregadas.find((item) => String(item.id) === String(id));

  if (!obra) {
    return;
  }

  const chave = tipo === "anime" ? "temporadas" : "volumes";

  const itens = lerConteudoObra(obra[chave]).map((item) => ({ ...item }));

  const item = itens[indice];

  if (!item) {
    return;
  }

  const inicio =
    tipo === "anime" ? obterInicioTemporada(item) : Number(item.inicio);

  const fim =
    tipo === "anime"
      ? inicio + Number(item.episodios || 0) - 1
      : Number(item.fim);

  const vistos = obterNumerosVistosValidos(item, inicio, fim);

  let proximo = null;

  for (let numero = inicio; numero <= fim; numero++) {
    if (!vistos.has(numero)) {
      proximo = numero;
      break;
    }
  }

  if (proximo === null) {
    return;
  }

  vistos.add(proximo);

  item.vistos = [...vistos].sort((a, b) => a - b);

  botao.disabled = true;

  try {
    const resposta = await fetch(`/obras/${id}`, {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",

        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },

      body: JSON.stringify({
        [chave]: itens,
      }),
    });

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      mostrarMensagem(
        resultado.erro || "Não foi possível marcar como visto.",
        "erro",
      );

      return;
    }

    obra[chave] = resultado[chave] || itens;
    await carregarObras(false, true, id);

    mostrarMensagem(
      `${
        tipo === "anime" ? "Episódio" : "Capítulo"
      } ${proximo} marcado como visto.`,
      "sucesso",
    );

  } catch (erro) {
    mostrarMensagem("Não foi possível marcar como visto.", "erro");
  } finally {
    botao.disabled = false;
  }
}

async function copiarTituloObra(titulo) {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("A cópia para a área de transferência não é suportada.");
    }

    await navigator.clipboard.writeText(titulo);
    mostrarMensagem("Título copiado!", "sucesso");
  } catch (erro) {
    mostrarMensagem("Não foi possível copiar o título.", "erro");
  }
}

document.addEventListener("click", async (evento) => {
  const botaoConfiguracaoCard = evento.target.closest(
    "button[data-configuracao-card]",
  );

  if (botaoConfiguracaoCard) {
    abrirConfiguracaoCard(botaoConfiguracaoCard.dataset.configuracaoCard);
    return;
  }

  const botaoListaCombinada = evento.target.closest(
    "button[data-lista-combinada]",
  );

  if (botaoListaCombinada) {
    abrirListaItensCombinada(botaoListaCombinada);
    return;
  }

  const tituloCard = evento.target.closest("[data-copiar-titulo]");

  if (tituloCard) {
    const obra = obrasCarregadas.find(
      (item) => String(item.id) === String(tituloCard.dataset.copiarTitulo),
    );

    if (obra) {
      await copiarTituloObra(obterTituloExibicao(obra));
    }

    return;
  }

  const botaoToggleCard = evento.target.closest(
    "button[data-card-progresso-toggle]",
  );

  if (botaoToggleCard) {
    const card = botaoToggleCard.closest(".cards");
    const detalhes = card?.querySelector(".detalhes-card");
    const mostrar = Boolean(detalhes?.hidden);

    if (detalhes) {
      detalhes.hidden = !mostrar;
      card.classList.toggle("progresso-expandido", mostrar);
      botaoToggleCard.setAttribute("aria-expanded", String(mostrar));
      botaoToggleCard.textContent = mostrar
        ? "Ocultar progresso"
        : "Mostrar progresso";
    }

    return;
  }

  const botaoVisto = evento.target.closest("button[data-visto-id]");

  if (botaoVisto) {
    const id = botaoVisto.dataset.vistoId;

    const obra = obrasCarregadas.find((item) => String(item.id) === String(id));

    if (!obra) {
      return;
    }

    const pendencias = obterPendenciasVisto(obra);

    if (!pendencias.length) {
      mostrarMensagem("Não há episódios ou capítulos pendentes.", "aviso");

      return;
    }

    if (pendencias.length === 1) {
      const pendencia = pendencias[0];

      await marcarProximoVisto(
        id,
        botaoVisto,
        pendencia.tipo,
        pendencia.indice,
      );

      return;
    }

    pendenciasVistoPendente = pendencias;

    botaoVistoPendente = botaoVisto;

    const popup = document.getElementById("popup-escolha-visto");

    const opcoes = document.getElementById("opcoes-visto");

    opcoes.innerHTML = pendencias
      .map(
        (pendencia, indice) => `
              <button
                type="button"
                data-escolher-visto="${indice}"
              >
                ${pendencia.nome}
                —
                ${pendencia.tipo === "anime" ? "Episódio" : "Capítulo"}
                ${pendencia.proximo}
              </button>
            `,
      )
      .join("");

    popup.style.display = "flex";

    return;
  }

  const botaoEscolherVisto = evento.target.closest(
    "button[data-escolher-visto]",
  );

  if (botaoEscolherVisto && botaoVistoPendente) {
    const indice = Number(botaoEscolherVisto.dataset.escolherVisto);

    const pendencia = pendenciasVistoPendente[indice];

    const botao = botaoVistoPendente;

    pendenciasVistoPendente = [];

    botaoVistoPendente = null;

    document.getElementById("popup-escolha-visto").style.display = "none";

    if (!pendencia) {
      return;
    }

    await marcarProximoVisto(
      botao.dataset.vistoId,
      botao,
      pendencia.tipo,
      pendencia.indice,
    );

    return;
  }

  if (evento.target.matches("#fechar-escolha-visto")) {
    pendenciasVistoPendente = [];

    botaoVistoPendente = null;

    document.getElementById("popup-escolha-visto").style.display = "none";

    return;
  }

  const botaoAvancar = evento.target.closest("button[data-avancar-id]");

  if (botaoAvancar) {
    const obra = obrasCarregadas.find(
      (item) => String(item.id) === String(botaoAvancar.dataset.avancarId),
    );

    const tipoObra = botaoAvancar.dataset.tipoObra || obra?.tipo;

    if (obra?.status === "completa") {
      mostrarMensagem("Esta obra está completa.", "aviso");
      return;
    }

    if (tipoObra === "ambos") {
      avancoPendente = {
        id: botaoAvancar.dataset.avancarId,

        botao: botaoAvancar,
      };

      document.getElementById("popup-escolha-avanco").style.display = "flex";

      return;
    }

    await avancarProgresso(
      botaoAvancar.dataset.avancarId,
      botaoAvancar,
      tipoObra === "manga" ? "manga" : "anime",
    );

    return;
  }

  const botaoTipoAvanco = evento.target.closest("button[data-avancar-tipo]");

  if (botaoTipoAvanco && avancoPendente) {
    const { id, botao } = avancoPendente;

    const tipo = botaoTipoAvanco.dataset.avancarTipo;

    avancoPendente = null;

    document.getElementById("popup-escolha-avanco").style.display = "none";

    await avancarProgresso(id, botao, tipo);

    return;
  }

  if (evento.target.matches("#fechar-escolha-avanco")) {
    avancoPendente = null;

    document.getElementById("popup-escolha-avanco").style.display = "none";

    return;
  }

  const botaoLimpar = evento.target.closest("button[data-limpar-campo]");

  if (botaoLimpar) {
    const campo = document.getElementById(botaoLimpar.dataset.limparCampo);

    campo.value = "";

    campo.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );

    campo.focus();

    return;
  }

  const botaoRemoverLink = evento.target.closest("button[data-remover-link]");

  if (botaoRemoverLink) {
    const lista =
      botaoRemoverLink.dataset.removerLink === "criacao"
        ? linksLeituraCriacao
        : linksLeituraEdicao;

    lista.splice(Number(botaoRemoverLink.dataset.indiceLink), 1);

    renderizarListaLinks(
      lista,

      document.getElementById(
        botaoRemoverLink.dataset.removerLink === "criacao"
          ? "lista-links-leitura-obra"
          : "editar-lista-links-leitura",
      ),

      botaoRemoverLink.dataset.removerLink,
    );

    return;
  }

  const botaoEscolherLink = evento.target.closest("button[data-escolher-link]");

  if (botaoEscolherLink) {
    const obra = obrasCarregadas.find(
      (item) =>
        String(item.id) === String(botaoEscolherLink.dataset.escolherLink),
    );

    linksEscolhaAtual = obterLinksLeitura(obra || {});

    document.getElementById("opcoes-links-leitura").innerHTML =
      linksEscolhaAtual
        .map(
          (link, indice) =>
            `
              <button
                type="button"
                data-abrir-link="${indice}"
              >
                ${link.nome || "Link de leitura"}
              </button>
              `,
        )
        .join("");

    document.getElementById("popup-escolha-link").style.display = "flex";

    return;
  }

  if (evento.target.matches("button[data-abrir-link]")) {
    const link = linksEscolhaAtual[Number(evento.target.dataset.abrirLink)];

    if (link) {
      window.open(link.url, "_blank", "noopener,noreferrer");
    }

    document.getElementById("popup-escolha-link").style.display = "none";

    return;
  }

  if (evento.target.matches("#fechar-escolha-link")) {
    document.getElementById("popup-escolha-link").style.display = "none";

    return;
  }

  if (evento.target.matches("button.botao-remover-item")) {
    evento.target.closest(".temporada, .volume")?.remove();

    return;
  }

  if (evento.target.closest("#botao-atualizacoes")) {
    document.getElementById("popup-atualizacoes").style.display = "flex";

    return;
  }

  if (evento.target.matches("#fechar-atualizacoes")) {
    document.getElementById("popup-atualizacoes").style.display = "none";

    return;
  }

  const botaoEditar = evento.target.closest("button[data-id]");

  if (botaoEditar) {
    const id = botaoEditar.dataset.id;

    const obraDaLista = obrasCarregadas.find(
      (obra) => String(obra.id) === String(id),
    );

    fetch(`/obras/${id}`)
      .then((resposta) => resposta.json())
      .then((obraRecebida) => {
        const obra =
          obraRecebida && obraRecebida.title ? obraRecebida : obraDaLista;

        if (!obra) {
          mostrarMensagem(
            "Não foi possível carregar os dados desta obra.",
            "erro",
          );

          return;
        }

        titulosAlternativosEdicao = Array.isArray(obra.titulos_alternativos)
          ? [...obra.titulos_alternativos]
          : [];

        const popupEditar = document.getElementById("popup-editar");

        popupEditar.dataset.id = id;

        document.getElementById("editar-titulo").value = obra.title || "";

        document.getElementById("editar-tipo").value = obra.tipo || "";

        document.getElementById("editar-status").value = obra.status || "";

        renderizarTitulosAlternativosEdicao();

        document.getElementById("editar-titulo-exibicao").value =
          obra.titulo_exibicao || "principal";

        document.getElementById("editar-imagem").value = obra.imagem || "";

        document.getElementById("editar-preferencia-imagem").value =
          obra.imagem_preferencia || "url";

        document.getElementById("editar-link-leitura").value = "";

        linksLeituraEdicao = obterLinksLeitura(obra).map((link) => ({
          ...link,
        }));

        renderizarListaLinks(
          linksLeituraEdicao,

          document.getElementById("editar-lista-links-leitura"),

          "edicao",
        );

        popupEditar.dataset.imagemUrl = obra.imagem || "";

        popupEditar.dataset.imagemArquivo = obra.imagem_arquivo || "";

        document.getElementById("editar-arquivo-imagem").value = "";

        const editarCamposAnime = document.getElementById(
          "editar-campos-anime",
        );

        const editarCamposManga = document.getElementById(
          "editar-campos-manga",
        );

        const editarListaTemporadas = document.getElementById(
          "editar-lista-temporadas",
        );

        const editarListaVolumes = document.getElementById(
          "editar-lista-volumes",
        );

        const editarTipo = document.getElementById("editar-tipo");

        editarTipo.addEventListener("change", () => {
          atualizarCamposDeTipo(
            editarTipo.value,
            editarCamposAnime,
            editarCamposManga,
          );

          if (
            tipoTemAnime(editarTipo.value) &&
            !editarListaTemporadas.querySelector(".temporada")
          ) {
            editarListaTemporadas.innerHTML = `
                    <div class="temporada">
                      <button
                        type="button"
                        class="botao-remover-item"
                        aria-label="Remover temporada"
                      >
                        ×
                      </button>

                      <label>
                        Temporada
                        <input
                          type="number"
                          min="1"
                          value="1"
                        >
                      </label>

                      <label>
                        Episódios
                        <input
                          type="number"
                          min="0"
                        >
                      </label>

                      <label>
                        Começa no episódio
                        <input
                          type="number"
                          min="1"
                          value="1"
                        >
                      </label>
                    </div>
                  `;
          }

          if (
            tipoTemManga(editarTipo.value) &&
            !editarListaVolumes.querySelector(".volume")
          ) {
            editarListaVolumes.innerHTML = `
                    <div class="volume">
                      <button
                        type="button"
                        class="botao-remover-item"
                        aria-label="Remover volume"
                      >
                        ×
                      </button>

                      <label>
                        Volume
                        <input
                          type="number"
                          min="1"
                          value="1"
                        >
                      </label>

                      <label>
                        Começa no capítulo
                        <input
                          type="number"
                          min="1"
                          value="1"
                        >
                      </label>

                      <label>
                        Termina no capítulo
                        <input
                          type="number"
                          min="1"
                        >
                      </label>
                    </div>
                  `;
          }
        });

        editarListaTemporadas.innerHTML = "";

        editarListaVolumes.innerHTML = "";

        if (tipoTemAnime(obra.tipo)) {
          editarCamposAnime.style.display = "block";

          const temporadas = lerConteudoObra(obra.temporadas);

          temporadas.forEach((temporada) => {
            const linha = document.createElement("div");

            linha.classList.add("temporada");

            linha.dataset.vistos = JSON.stringify(temporada.vistos || []);

            linha.innerHTML = `
                    <button
                      type="button"
                      class="botao-remover-item"
                      aria-label="Remover temporada"
                    >
                      ×
                    </button>

                    <label>
                      Temporada
                      <input
                        type="number"
                        min="1"
                        value="${temporada.numero}"
                      >
                    </label>

                    <label>
                      Episódios
                      <input
                        type="number"
                        min="0"
                        value="${temporada.episodios}"
                      >
                    </label>

                    <label>
                      Começa no episódio
                      <input
                        type="number"
                        min="1"
                        value="${obterInicioTemporada(temporada)}"
                      >
                    </label>
                  `;

            editarListaTemporadas.appendChild(linha);
          });
        }

        if (tipoTemManga(obra.tipo)) {
          editarCamposManga.style.display = "block";

          const volumes = lerConteudoObra(obra.volumes);

          volumes.forEach((volume) => {
            const linha = document.createElement("div");

            linha.classList.add("volume");

            linha.dataset.vistos = JSON.stringify(volume.vistos || []);

            linha.innerHTML = `
                    <button
                      type="button"
                      class="botao-remover-item"
                      aria-label="Remover volume"
                    >
                      ×
                    </button>

                    <label>
                      Volume
                      <input
                        type="number"
                        min="1"
                        value="${volume.numero}"
                      >
                    </label>

                    <label>
                      Começa no capítulo
                      <input
                        type="number"
                        min="1"
                        value="${volume.inicio}"
                      >
                    </label>

                    <label>
                      Termina no capítulo
                      <input
                        type="number"
                        min="1"
                        value="${volume.fim}"
                      >
                    </label>
                  `;

            editarListaVolumes.appendChild(linha);
          });
        }

        const previewImagemEditar = document.getElementById(
          "preview-imagem-editar",
        );

        previewImagemEditar.src = obterImagemPreferida(obra).principal;

        previewImagemEditar.hidden = !obterImagemPreferida(obra).principal;

        document.getElementById("aviso-imagem-editar").hidden = true;

        popupEditar.style.display = "flex";
      });
  }

  const botaoExcluir = evento.target.closest("button[data-delete-id]");

  if (botaoExcluir) {
    const popupExclusao = document.getElementById("popup-confirmar-exclusao");

    const obra = obrasCarregadas.find(
      (item) => String(item.id) === String(botaoExcluir.dataset.deleteId),
    );

    popupExclusao.dataset.id = botaoExcluir.dataset.deleteId;

    const nomeObra = obra?.title?.trim() || "esta obra";
    document.getElementById("titulo-confirmar-exclusao").textContent =
      `Deseja excluir a obra "${nomeObra}"?`;
    document.getElementById("nome-obra-exclusao").textContent =
      "Esta ação não poderá ser desfeita.";

    popupExclusao.hidden = false;

    popupExclusao.style.display = "flex";
  }

  const botaoProgresso = evento.target.closest("button[data-progress-id]");

  if (botaoProgresso) {
    abrirPopupProgresso(botaoProgresso.dataset.progressId);
  }
});

document.addEventListener("keydown", (evento) => {
  if (
    (evento.key !== "Enter" && evento.key !== " ") ||
    !evento.target.closest("[data-copiar-titulo]")
  ) {
    return;
  }

  evento.preventDefault();

  const tituloCard = evento.target.closest("[data-copiar-titulo]");
  const obra = obrasCarregadas.find(
    (item) => String(item.id) === String(tituloCard.dataset.copiarTitulo),
  );

  if (obra) {
    copiarTituloObra(obterTituloExibicao(obra));
  }
});

function obterTextoDiasSemana(dias) {
  const nomes = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
  ];

  return dias
    .map((dia) => nomes[Number(dia)])
    .filter(Boolean)
    .join(", ");
}

async function abrirListaNotificacoes() {
  const lista = document.getElementById("lista-notificacoes");

  lista.innerHTML = "<p>Carregando...</p>";

  document.getElementById("popup-lista-notificacoes").style.display = "flex";

  try {
    const resposta = await fetch("/notificacoes", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    const resultado = await resposta.json().catch(() => []);

    if (!resposta.ok) {
      throw new Error(
        resultado.erro || "Não foi possível carregar as notificações.",
      );
    }

    if (!resultado.length) {
      lista.innerHTML = `
        <p>
          Nenhum lembrete configurado.
        </p>
      `;

      return;
    }

    lista.innerHTML = resultado
      .map((notificacao) => {
        const nomeObra =
          notificacao.tituloExibicao &&
          notificacao.tituloExibicao !== "principal"
            ? notificacao.tituloExibicao
            : notificacao.title;

        const tipo = notificacao.tipo === "anime" ? "Anime" : "Mangá";

        const partes = [];

        if (notificacao.diasSemana.length) {
          partes.push(
            `Semanalmente: ${obterTextoDiasSemana(notificacao.diasSemana)}`,
          );
        }

        if (notificacao.diaMes !== null) {
          partes.push(`Mensalmente: dia ${notificacao.diaMes}`);
        }

        if (notificacao.hora) {
          partes.push(`Horário: ${notificacao.hora}`);
        }

        return `
          <div class="item-notificacao">

            <h3>${nomeObra}</h3>

            <p>
              <strong>Tipo:</strong> ${tipo}
            </p>

            ${partes.map((parte) => `<p>${parte}</p>`).join("")}

            <button
              type="button"
              data-editar-notificacao="${notificacao.obraId}"
            >
              Configurar
            </button>

          </div>
        `;
      })
      .join("");
  } catch (erro) {
    lista.innerHTML = `
      <p>
        ${erro.message}
      </p>
    `;
  }
}

document
  .getElementById("botao-notificacao")
  .addEventListener("click", abrirListaNotificacoes);

document
  .getElementById("fechar-lista-notificacoes")
  .addEventListener("click", () => {
    document.getElementById("popup-lista-notificacoes").style.display = "none";
  });

document
  .getElementById("fechar-configurar-notificacao")
  .addEventListener("click", () => {
    document.getElementById("popup-configurar-notificacao").style.display =
      "none";

    obraNotificacaoAtual = null;
  });

document.addEventListener("click", async (evento) => {
  const botaoEditarNotificacao = evento.target.closest(
    "button[data-editar-notificacao]",
  );

  if (botaoEditarNotificacao) {
    const id = botaoEditarNotificacao.dataset.editarNotificacao;

    document.getElementById("popup-lista-notificacoes").style.display = "none";

    await abrirConfiguracaoNotificacao(id);

    return;
  }

  const botaoNotificar = evento.target.closest("button[data-notificar-id]");

  if (botaoNotificar) {
    const id = botaoNotificar.dataset.notificarId;

    const obra = obrasCarregadas.find((item) => String(item.id) === String(id));

    if (!obra) {
      return;
    }

    // Se já existe lembrete, clicar novamente desativa.
    if (obra.notificacao_ativa) {
      try {
        const resposta = await fetch(`/obras/${id}/notificacoes`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        const resultado = await resposta.json().catch(() => ({}));

        if (!resposta.ok) {
          mostrarMensagem(
            resultado.erro || "Não foi possível desativar o lembrete.",
            "erro",
          );

          return;
        }

        obra.notificacao_ativa = 0;
        await carregarObras(false);

        mostrarMensagem("Lembrete desativado.", "sucesso");
      } catch (erro) {
        mostrarMensagem("Não foi possível desativar o lembrete.", "erro");
      }

      return;
    }

    // Se não existe lembrete, abre a configuração.
    await abrirConfiguracaoNotificacao(id);

    return;
  }

  const botaoFavorito = evento.target.closest("button[data-favorito-id]");

  if (botaoFavorito) {
    const id = botaoFavorito.dataset.favoritoId;

    const obra = obrasCarregadas.find((item) => String(item.id) === String(id));

    if (!obra) {
      return;
    }

    const novoFavorito = obra.favorito ? 0 : 1;

    botaoFavorito.disabled = true;

    try {
      const resposta = await fetch(`/obras/${id}/favorito`, {
        method: "PATCH",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },

        body: JSON.stringify({
          favorito: novoFavorito,
        }),
      });

      if (!resposta.ok) {
        const resultado = await resposta.json().catch(() => ({}));

        mostrarMensagem(
          resultado.erro || "Não foi possível atualizar o favorito.",
          "erro",
        );

        return;
      }

      obra.favorito = novoFavorito;
      botaoFavorito.setAttribute(
        "aria-label",
        novoFavorito ? "Remover dos favoritos" : "Adicionar aos favoritos",
      );
      botaoFavorito.title = novoFavorito
        ? "Remover dos favoritos"
        : "Adicionar aos favoritos";
      botaoFavorito.querySelector("i")?.classList.toggle(
        "fa-solid",
        !!novoFavorito,
      );
      botaoFavorito.querySelector("i")?.classList.toggle(
        "fa-regular",
        !novoFavorito,
      );

      if (filtroFavorito.value === "favoritos" && !novoFavorito) {
        botaoFavorito.closest(".cards")?.remove();
      }

      mostrarMensagem(
        novoFavorito ? "Obra adicionada aos favoritos." : "Obra removida dos favoritos.",
        "sucesso",
      );
    } catch (erro) {
      mostrarMensagem("Não foi possível atualizar o favorito.", "erro");
    } finally {
      botaoFavorito.disabled = false;
    }

    return;
  }

  if (evento.target.matches("button[data-volumes-expandidos]")) {
    const botao = evento.target;

    if (botao.dataset.volumesExpandidos === "true") {
      fecharListaItens();
    } else {
      abrirListaItens(botao, "manga");
    }

    return;
  }

  if (evento.target.matches("button[data-progresso-expansivel]")) {
    const botao = evento.target;
    const tipo = botao.dataset.progressoExpansivel;
    const card = botao.closest(".cards");
    const progresso = card?.querySelector(
      `[data-progresso-tipo-card="${tipo}"]`,
    );
    const aberto = botao.getAttribute("aria-expanded") === "true";

    if (!progresso) {
      return;
    }

    progresso.hidden = aberto;
    botao.setAttribute("aria-expanded", String(!aberto));
    botao.textContent = aberto ? "Mostrar progresso" : "Ocultar progresso";
    card?.classList.toggle("progresso-expandido", !aberto);
    card?.classList.toggle("progresso-tipo-expandido", !aberto);

    return;
  }

  if (evento.target.matches("button[data-temporadas-expandidas]")) {
    const botao = evento.target;

    if (botao.dataset.temporadasExpandidas === "true") {
      fecharListaItens();
    } else {
      abrirListaItens(botao, "anime");
    }

    return;
  }

  if (evento.target.matches("button[data-marcar-todos]")) {
    const indice = Number(evento.target.dataset.marcarTodos);

    const tipo = evento.target.dataset.marcarTipo;

    const obra = obraProgressoAtual;

    const itens = obterItensDaObra(obra, tipo);

    const item = itens[indice];

    if (!item) {
      return;
    }

    const inicio = tipo === "manga" ? item.inicio : obterInicioTemporada(item);

    const fim =
      tipo === "manga"
        ? item.fim
        : obterInicioTemporada(item) + item.episodios - 1;

    const totalItens = fim - inicio + 1;

    const todosMarcados =
      obterNumerosVistosValidos(item, inicio, fim).size === totalItens;

    item.vistos = todosMarcados
      ? []
      : Array.from(
          {
            length: totalItens,
          },
          (_, numero) => inicio + numero,
        );

    renderizarProgresso();

    salvarProgresso();

    return;
  }

  if (evento.target.matches("#marcar-toda-obra")) {
    const obra = obraProgressoAtual;

    const tipos = [
      ...(tipoTemAnime(obra.tipo) ? ["anime"] : []),

      ...(tipoTemManga(obra.tipo) ? ["manga"] : []),
    ];

    const todosMarcados = tipos.every((tipo) =>
      obterItensDaObra(obra, tipo).every((item) => {
        const inicio =
          tipo === "manga" ? item.inicio : obterInicioTemporada(item);

        const fim = tipo === "manga" ? item.fim : inicio + item.episodios - 1;

        return (
          obterNumerosVistosValidos(item, inicio, fim).size === fim - inicio + 1
        );
      }),
    );

    tipos.forEach((tipo) =>
      obterItensDaObra(obra, tipo).forEach((item) => {
        const inicio =
          tipo === "manga" ? item.inicio : obterInicioTemporada(item);

        const fim = tipo === "manga" ? item.fim : inicio + item.episodios - 1;

        item.vistos = todosMarcados
          ? []
          : Array.from(
              {
                length: fim - inicio + 1,
              },
              (_, numero) => inicio + numero,
            );
      }),
    );

    renderizarProgresso();

    salvarProgresso();

    return;
  }

  if (evento.target.matches("button#fechar-popup-progresso")) {
    document.getElementById("popup-progresso").style.display = "none";

    return;
  }

  if (evento.target.matches("button.botao-remover-item")) {
    evento.target.closest(".temporada, .volume")?.remove();

    return;
  }

  if (evento.target.closest("#botao-atualizacoes")) {
    document.getElementById("popup-atualizacoes").style.display = "flex";

    return;
  }

  if (evento.target.matches("#fechar-atualizacoes")) {
    document.getElementById("popup-atualizacoes").style.display = "none";

    return;
  }

  const botaoEscolherLink = evento.target.closest("button[data-escolher-link]");

  if (botaoEscolherLink) {
    const obra = obrasCarregadas.find(
      (item) =>
        String(item.id) === String(botaoEscolherLink.dataset.escolherLink),
    );

    linksEscolhaAtual = obterLinksLeitura(obra || {});

    document.getElementById("opcoes-links-leitura").innerHTML =
      linksEscolhaAtual
        .map(
          (link, indice) =>
            `
              <button
                type="button"
                data-abrir-link="${indice}"
              >
                ${link.nome || "Link de leitura"}
              </button>
              `,
        )
        .join("");

    document.getElementById("popup-escolha-link").style.display = "flex";

    return;
  }

  if (evento.target.matches("button[data-abrir-link]")) {
    const link = linksEscolhaAtual[Number(evento.target.dataset.abrirLink)];

    if (link) {
      window.open(link.url, "_blank", "noopener,noreferrer");
    }

    document.getElementById("popup-escolha-link").style.display = "none";

    return;
  }

  if (evento.target.matches("#fechar-escolha-link")) {
    document.getElementById("popup-escolha-link").style.display = "none";

    return;
  }
});

document.addEventListener("change", async (evento) => {
  if (!evento.target.matches("input[data-progresso-item]")) {
    return;
  }

  const obra = obraProgressoAtual;

  const tipo = evento.target.dataset.progressoTipo;

  const itens = obterItensDaObra(obra, tipo);

  const indice = Number(evento.target.dataset.progressoItem);

  const numero = Number(evento.target.dataset.numeroItem);

  const vistos = new Set(itens[indice].vistos);

  if (evento.target.checked) {
    vistos.add(numero);
  } else {
    vistos.delete(numero);
  }

  itens[indice].vistos = [...vistos].sort((a, b) => a - b);

  renderizarProgresso();

  await salvarProgresso();
});

const tipoObra = document.getElementById("tipo-obra");

const camposAnime = document.getElementById("campos-anime");

const camposManga = document.getElementById("campos-manga");

const listaTemporadas = document.getElementById("lista-temporadas");

const listaVolumes = document.getElementById("lista-volumes");

const adicionarTemporada = document.getElementById("adicionar-temporada");

const adicionarVolume = document.getElementById("adicionar-volume");

tipoObra.addEventListener("change", () => {
  atualizarCamposDeTipo(tipoObra.value, camposAnime, camposManga);
});

document
  .querySelectorAll("[data-seletor-tipo] [data-tipo-atalho]")
  .forEach((botao) => {
    botao.addEventListener("click", () => {
      const seletor = document.getElementById(
        botao.parentElement.dataset.seletorTipo,
      );

      const tipo = botao.dataset.tipoAtalho;

      seletor.value = tipo;

      seletor.dispatchEvent(new Event("change"));
    });
  });

adicionarTemporada.addEventListener("click", () => {
  const temporadas = listaTemporadas.querySelectorAll(".temporada");

  if (!temporadas.length) {
    listaTemporadas.innerHTML = `
        <div class="temporada">
          <button
            type="button"
            class="botao-remover-item"
            aria-label="Remover temporada"
          >
            ×
          </button>

          <label>
            Temporada
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

          <label>
            Episódios
            <input
              type="number"
              min="1"
            >
          </label>

          <label>
            Começa no episódio
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>
        </div>
      `;

    return;
  }

  const ultimaTemporada = temporadas[temporadas.length - 1];

  const campos = ultimaTemporada.querySelectorAll("input");

  if (campos[0].value === "" || campos[1].value === "") {
    mostrarMensagem(
      "Preencha a temporada e a quantidade de episódios.",
      "erro",
    );

    return;
  }

  if (Number(campos[2].value) > Number(campos[1].value)) {
    mostrarMensagem(
      "O episódio inicial não pode ser maior que a quantidade de episódios.",
      "erro",
    );

    return;
  }

  const novaTemporada = document.createElement("div");

  novaTemporada.classList.add("temporada");

  const proximoNumero = Number(campos[0].value) + 1;

  const proximoInicio =
    (Number(campos[2].value) || 1) + Number(campos[1].value);

  novaTemporada.innerHTML = `
      <button
        type="button"
        class="botao-remover-item"
        aria-label="Remover temporada"
      >
        ×
      </button>

      <label>
        Temporada
        <input
          type="number"
          min="1"
          value="${proximoNumero}"
        >
      </label>

      <label>
        Episódios
        <input
          type="number"
          min="0"
        >
      </label>

      <label>
        Começa no episódio
        <input
          type="number"
          min="1"
          value="${proximoInicio}"
        >
      </label>
    `;

  listaTemporadas.appendChild(novaTemporada);
});

adicionarVolume.addEventListener("click", () => {
  const volumes = listaVolumes.querySelectorAll(".volume");

  if (!volumes.length) {
    listaVolumes.innerHTML = `
        <div class="volume">
          <button
            type="button"
            class="botao-remover-item"
            aria-label="Remover volume"
          >
            ×
          </button>

          <label>
            Volume
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

          <label>
            Começa no capítulo
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

          <label>
            Termina no capítulo
            <input
              type="number"
              min="1"
            >
          </label>
        </div>
      `;

    return;
  }

  const ultimoVolume = volumes[volumes.length - 1];

  const campos = ultimoVolume.querySelectorAll("input");

  const numero = campos[0].value;

  const inicio = campos[1].value;

  const fim = campos[2].value;

  if (!numero || !inicio || !fim) {
    mostrarMensagem("Preencha todos os campos do volume.", "erro");

    return;
  }

  if (Number(inicio) > Number(fim)) {
    mostrarMensagem(
      "O capítulo inicial não pode ser maior que o final.",
      "erro",
    );

    return;
  }

  const novoVolume = document.createElement("div");

  novoVolume.classList.add("volume");

  const proximoNumero = Number(numero) + 1;

  const proximoInicio = Number(fim) + 1;

  novoVolume.innerHTML = `
      <button
        type="button"
        class="botao-remover-item"
        aria-label="Remover volume"
      >
        ×
      </button>

      <label>
        Volume
        <input
          type="number"
          min="1"
          value="${proximoNumero}"
        >
      </label>

      <label>
        Começa no capítulo
        <input
          type="number"
          min="1"
          value="${proximoInicio}"
        >
      </label>

      <label>
        Termina no capítulo
        <input
          type="number"
          min="1"
        >
      </label>
    `;

  listaVolumes.appendChild(novoVolume);
});

const botaoCriar = document.getElementById("botao-criar");

const popupCriar = document.getElementById("popup-criar");

const fecharPopup = document.getElementById("fechar-popup");

botaoCriar.addEventListener("click", () => {
  modoFormularioCriacao = "criar";
  popupCriar.querySelector("h2").textContent = "Criar obra";
  formCriar.querySelector('button[type="submit"]').textContent = "Criar obra";
  popupCriar.style.display = "flex";
});

fecharPopup.addEventListener("click", () => {
  popupCriar.style.display = "none";
});

const formCriar = document.getElementById("form-criar");
let modoFormularioCriacao = "criar";

let titulosAlternativos = [];

const campoTituloAlternativo = document.getElementById("titulo-alternativo");

const botaoAdicionarTituloAlternativo = document.getElementById(
  "adicionar-titulo-alternativo",
);

const listaTitulosAlternativos = document.getElementById(
  "lista-titulos-alternativos",
);

const selectTituloExibicao = document.getElementById("titulo-exibicao");

botaoAdicionarTituloAlternativo.addEventListener("click", () => {
  const titulo = campoTituloAlternativo.value.trim();

  if (!titulo) {
    mostrarMensagem("Digite um título alternativo.", "aviso");

    return;
  }

  titulosAlternativos.push(titulo);

  campoTituloAlternativo.value = "";

  renderizarTitulosAlternativos();
});

function renderizarTitulosAlternativos() {
  const selecaoAtual = selectTituloExibicao.value || "principal";

  listaTitulosAlternativos.innerHTML = "";

  selectTituloExibicao.innerHTML = `
    <option value="principal">
      Título principal
    </option>
  `;

  titulosAlternativos.forEach((titulo, indice) => {
    const item = document.createElement("div");

    const texto = document.createElement("span");

    texto.textContent = titulo;

    const botaoRemover = document.createElement("button");

    botaoRemover.type = "button";

    botaoRemover.textContent = "×";

    botaoRemover.addEventListener("click", () => {
      titulosAlternativos.splice(indice, 1);

      renderizarTitulosAlternativos();
    });

    item.append(texto, botaoRemover);

    listaTitulosAlternativos.appendChild(item);

    const opcao = document.createElement("option");

    opcao.value = titulo;

    opcao.textContent = titulo;

    selectTituloExibicao.appendChild(opcao);
  });

  selectTituloExibicao.value = titulosAlternativos.includes(selecaoAtual)
    ? selecaoAtual
    : "principal";
}

function renderizarTitulosAlternativosEdicao() {
  const lista = document.getElementById("editar-lista-titulos-alternativos");

  const select = document.getElementById("editar-titulo-exibicao");

  const selecaoAtual = select.value || "principal";

  lista.innerHTML = "";

  select.innerHTML = `
    <option value="principal">
      Título principal
    </option>
  `;

  titulosAlternativosEdicao.forEach((titulo, indice) => {
    const item = document.createElement("div");

    const texto = document.createElement("span");

    texto.textContent = titulo;

    const botaoRemover = document.createElement("button");

    botaoRemover.type = "button";

    botaoRemover.textContent = "×";

    botaoRemover.addEventListener("click", () => {
      titulosAlternativosEdicao.splice(indice, 1);

      renderizarTitulosAlternativosEdicao();
    });

    item.append(texto, botaoRemover);

    lista.appendChild(item);

    const opcao = document.createElement("option");

    opcao.value = titulo;

    opcao.textContent = titulo;

    select.appendChild(opcao);
  });

  select.value = titulosAlternativosEdicao.includes(selecaoAtual)
    ? selecaoAtual
    : "principal";
}

document
  .getElementById("editar-adicionar-titulo-alternativo")
  .addEventListener("click", () => {
    const campo = document.getElementById("editar-titulo-alternativo");

    const titulo = campo.value.trim();

    if (!titulo) {
      mostrarMensagem("Digite um título alternativo.", "aviso");

      return;
    }

    if (titulosAlternativosEdicao.includes(titulo)) {
      mostrarMensagem("Esse título alternativo já foi adicionado.", "aviso");

      return;
    }

    titulosAlternativosEdicao.push(titulo);

    campo.value = "";

    renderizarTitulosAlternativosEdicao();
  });

document
  .getElementById("adicionar-link-leitura-obra")
  .addEventListener("click", () => {
    const nome = document.getElementById("nome-link-leitura-obra");

    const url = document.getElementById("link-leitura-obra");

    if (!url.value.trim() || !url.checkValidity()) {
      mostrarMensagem("Informe uma URL válida para o link de leitura.", "erro");

      url.focus();

      return;
    }

    linksLeituraCriacao.push({
      nome: nome.value.trim(),

      url: url.value.trim(),
    });

    nome.value = "";

    url.value = "";

    renderizarListaLinks(
      linksLeituraCriacao,

      document.getElementById("lista-links-leitura-obra"),

      "criacao",
    );
  });

formCriar.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const botaoCriar = evento.currentTarget.querySelector(
    'button[type="submit"]',
  );

  botaoCriar.disabled = true;

  const tituloObra = document.getElementById("titulo-obra");

  const statusObra = document.getElementById("status-obra");

  const imagemObra = document.getElementById("imagem-obra");

  const arquivoImagemObra = document.getElementById("arquivo-imagem-obra");

  const linkLeituraObra = document.getElementById("link-leitura-obra");

  if (linkLeituraObra.value.trim()) {
    if (!linkLeituraObra.checkValidity()) {
      mostrarMensagem("Informe uma URL válida para o link de leitura.", "erro");

      linkLeituraObra.focus();
      botaoCriar.disabled = false;

      return;
    }

    linksLeituraCriacao.push({
      nome: document.getElementById("nome-link-leitura-obra").value.trim(),

      url: linkLeituraObra.value.trim(),
    });

    document.getElementById("nome-link-leitura-obra").value = "";

    linkLeituraObra.value = "";
  }

  imagemObra.value = imagemObra.value.trim();

  if (imagemObra.value && !imagemObra.checkValidity()) {
    mostrarMensagem("Informe uma URL válida para a imagem.", "erro");

    imagemObra.focus();
    botaoCriar.disabled = false;

    return;
  }

  if (linkLeituraObra.value && !linkLeituraObra.checkValidity()) {
    mostrarMensagem("Informe um link válido para ler a obra.", "erro");

    linkLeituraObra.focus();
    botaoCriar.disabled = false;

    return;
  }

  let imagemArquivo = "";

  try {
    imagemArquivo = await lerArquivoComoDataUrl(arquivoImagemObra.files[0]);
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");

    botaoCriar.disabled = false;

    return;
  }

  const preferenciaImagem = document.getElementById(
    "preferencia-imagem-obra",
  ).value;

  if (tipoTemAnime(tipoObra.value)) {
    const temporadas = listaTemporadas.querySelectorAll(".temporada");

    if (!temporadas.length) {
      mostrarMensagem(
        "Adicione pelo menos uma temporada para o anime.",
        "erro",
      );

      botaoCriar.disabled = false;

      return;
    }

    const primeira = temporadas[0].querySelectorAll("input");

    const primeiraVazia = [...primeira].every((campo) => campo.value === "");

    const primeiraIncompleta = [...primeira].some(
      (campo) => campo.value === "",
    );

    if (!primeiraVazia && primeiraIncompleta) {
      mostrarMensagem("Preencha a primeira temporada.", "erro");

      botaoCriar.disabled = false;

      return;
    }

    if (
      !primeiraVazia &&
      Number(primeira[2].value) > Number(primeira[1].value)
    ) {
      mostrarMensagem(
        "O episódio inicial não pode ser maior que a quantidade de episódios.",
        "erro",
      );

      botaoCriar.disabled = false;

      return;
    }

    for (let i = 1; i < temporadas.length; i++) {
      const campos = temporadas[i].querySelectorAll("input");

      const numero = campos[0].value;

      const episodios = campos[1].value;

      const inicio = campos[2].value;

      if (numero !== "" || episodios !== "" || inicio !== "") {
        if (numero === "" || episodios === "" || inicio === "") {
          mostrarMensagem(
            "Preencha a temporada e a quantidade de episódios.",
            "erro",
          );

          botaoCriar.disabled = false;

          return;
        }

        if (Number(inicio) > Number(episodios)) {
          mostrarMensagem(
            "O episódio inicial não pode ser maior que a quantidade de episódios.",
            "erro",
          );

          botaoCriar.disabled = false;

          return;
        }
      }
    }
  }

  if (tipoTemManga(tipoObra.value)) {
    const volumes = listaVolumes.querySelectorAll(".volume");

    if (!volumes.length) {
      mostrarMensagem("Adicione pelo menos um volume para o mangá.", "erro");

      botaoCriar.disabled = false;

      return;
    }

    const primeiro = volumes[0].querySelectorAll("input");

    if (
      primeiro[0].value === "" ||
      primeiro[1].value === "" ||
      primeiro[2].value === ""
    ) {
      mostrarMensagem("Preencha o primeiro volume.", "erro");

      botaoCriar.disabled = false;

      return;
    }

    if (Number(primeiro[1].value) > Number(primeiro[2].value)) {
      mostrarMensagem(
        "O início do capítulo não pode ser maior que o fim.",
        "erro",
      );

      botaoCriar.disabled = false;

      return;
    }

    for (let i = 1; i < volumes.length; i++) {
      const campos = volumes[i].querySelectorAll("input");

      const numero = campos[0].value;

      const inicio = campos[1].value;

      const fim = campos[2].value;

      if (numero !== "" || inicio !== "" || fim !== "") {
        if (numero === "" || inicio === "" || fim === "") {
          mostrarMensagem(
            "Preencha o volume e o início e fim dos capítulos.",
            "erro",
          );

          botaoCriar.disabled = false;

          return;
        }

        if (Number(inicio) > Number(fim)) {
          mostrarMensagem(
            "O início do capítulo não pode ser maior que o fim.",
            "erro",
          );

          botaoCriar.disabled = false;

          return;
        }
      }
    }
  }

  const temporadas = [];

  if (tipoTemAnime(tipoObra.value)) {
    const linhasTemporadas = listaTemporadas.querySelectorAll(".temporada");

    for (let i = 0; i < linhasTemporadas.length; i++) {
      const campos = linhasTemporadas[i].querySelectorAll("input");

      const numero = campos[0].value;

      const episodios = campos[1].value;

      const inicio = campos[2].value;

      if (numero === "" && episodios === "" && inicio === "") {
        continue;
      }

      if (numero === "" || episodios === "" || inicio === "") {
        mostrarMensagem("Preencha todos os campos da temporada.", "erro");

        botaoCriar.disabled = false;

        return;
      }

      temporadas.push({
        numero: Number(numero),
        episodios: Number(episodios),
        inicio: Number(inicio),
        vistos: [],
      });
    }
  }

  const volumes = [];

  if (tipoTemManga(tipoObra.value)) {
    const linhas = listaVolumes.querySelectorAll(".volume");

    linhas.forEach((linha) => {
      const campos = linha.querySelectorAll("input");

      if (
        campos[0].value !== "" &&
        campos[1].value !== "" &&
        campos[2].value !== ""
      ) {
        volumes.push({
          numero: Number(campos[0].value),

          inicio: Number(campos[1].value),

          fim: Number(campos[2].value),

          vistos: [],
        });
      }
    });

    if (volumes.length === 0) {
      mostrarMensagem(
        "Envie pelo menos um volume completo antes de criar a obra.",
        "erro",
      );

      botaoCriar.disabled = false;

      return;
    }
  }

  try {
    const resposta = await fetch(
      modoFormularioCriacao === "sugerir" ? "/sugestoes-obras" : "/obras",
      {
      method: "POST",

      headers: {
        "Content-Type": "application/json",

        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },

      body: JSON.stringify({
        title: tituloObra.value,
        titulo: tituloObra.value,

        tipo: tipoObra.value,

        status: statusObra.value,

        imagem: imagemObra.value,

        imagem_arquivo: imagemArquivo || null,

        imagem_preferencia: preferenciaImagem,

        link_leitura:
          linksLeituraCriacao.length === 1 ? linksLeituraCriacao[0].url : null,

        link_leituras: linksLeituraCriacao,

        temporadas,

        volumes,

        titulos_alternativos: titulosAlternativos,

        titulo_exibicao: selectTituloExibicao.value,
      }),
    });

    if (!resposta.ok) {
      const resultado = await resposta.json().catch(() => ({}));

      throw new Error(resultado.erro || "Não foi possível criar a obra.");
    }

    mostrarMensagem(
      modoFormularioCriacao === "sugerir"
        ? "Sugestão enviada para análise!"
        : "Obra criada com sucesso!",
      "sucesso",
    );

    popupCriar.style.display = "none";
    modoFormularioCriacao = "criar";
    formCriar.querySelector('button[type="submit"]').textContent = "Criar obra";

    renderizarTitulosAlternativos();

    tituloObra.value = "";

    tipoObra.value = "";

    statusObra.value = "";

    imagemObra.value = "";

    arquivoImagemObra.value = "";

    document.getElementById("preferencia-imagem-obra").value = "url";

    linkLeituraObra.value = "";

    linksLeituraCriacao = [];

    renderizarListaLinks(
      linksLeituraCriacao,

      document.getElementById("lista-links-leitura-obra"),

      "criacao",
    );

    previewImagem.src = "";

    previewImagem.hidden = true;

    listaTemporadas.innerHTML = `
      <div class="temporada">

        <label>
          Temporada
          <input
            type="number"
            value="1"
            min="1"
          >
        </label>

        <label>
          Episódios
          <input
            type="number"
            min="0"
          >
        </label>

        <label>
          Começa no episódio
          <input
            type="number"
            min="1"
            value="1"
          >
        </label>

      </div>
    `;

    listaVolumes.innerHTML = `
      <div class="volume">

        <label>
          Volume
          <input
            type="number"
            value="1"
            min="1"
          >
        </label>

        <label>
          Começa no capítulo
          <input
            type="number"
            value="1"
            min="1"
          >
        </label>

        <label>
          Termina no capítulo
          <input
            type="number"
            min="1"
          >
        </label>

      </div>
    `;

    camposAnime.style.display = "none";

    camposManga.style.display = "none";

    try {
      await carregarObras();
    } catch (erro) {
      mostrarMensagem(
        "A obra foi criada, mas não foi possível atualizar a lista.",
        "aviso",
      );
    }
  } catch (erro) {
    mostrarMensagem(erro.message || "Não foi possível criar a obra.", "erro");
  } finally {
    botaoCriar.disabled = false;
  }
});

const imagemObra = document.getElementById("imagem-obra");

const previewImagem = document.getElementById("preview-imagem");

const imagemEdicao = document.getElementById("editar-imagem");

const preferenciaImagemEdicao = document.getElementById(
  "editar-preferencia-imagem",
);

imagemObra.addEventListener("input", () => {
  previewImagem.hidden = !imagemObra.value;

  previewImagem.src = imagemObra.value;
});

previewImagem.addEventListener("error", () => {
  previewImagem.hidden = true;
});

imagemEdicao.addEventListener("input", () => {
  if (imagemEdicao.value.trim()) {
    preferenciaImagemEdicao.value = "url";
  }
});

document
  .getElementById("arquivo-imagem-obra")
  .addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];

    if (!arquivo) {
      return;
    }

    previewImagem.src = await lerArquivoComoDataUrl(arquivo);

    previewImagem.hidden = false;
  });

document
  .getElementById("preview-imagem-editar")
  .addEventListener("error", (evento) => {
    evento.target.hidden = true;
  });

document
  .getElementById("editar-arquivo-imagem")
  .addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];

    if (!arquivo) {
      return;
    }

    const preview = document.getElementById("preview-imagem-editar");

    preview.src = await lerArquivoComoDataUrl(arquivo);

    preview.hidden = false;
  });

const formEditar = document.getElementById("form-editar");

const fecharPopupEditar = document.getElementById("fechar-popup-editar");

const editarListaTemporadas = document.getElementById(
  "editar-lista-temporadas",
);

const editarListaVolumes = document.getElementById("editar-lista-volumes");

const editarAdicionarTemporada = document.getElementById(
  "editar-adicionar-temporada",
);

const editarAdicionarVolume = document.getElementById(
  "editar-adicionar-volume",
);

fecharPopupEditar.addEventListener("click", () => {
  const popupEditar = document.getElementById("popup-editar");

  popupEditar.style.display = "none";
});

editarAdicionarTemporada.addEventListener("click", () => {
  const temporadas = editarListaTemporadas.querySelectorAll(".temporada");

  const ultimaTemporada = temporadas[temporadas.length - 1];

  if (!ultimaTemporada) {
    editarListaTemporadas.innerHTML = `
        <div class="temporada">

          <button
            type="button"
            class="botao-remover-item"
            aria-label="Remover temporada"
          >
            ×
          </button>

          <label>
            Temporada
            <input
              type="number"
              min="1"
            >
          </label>

          <label>
            Episódios
            <input
              type="number"
              min="0"
            >
          </label>

          <label>
            Começa no episódio
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

        </div>
      `;

    return;
  }

  const campos = ultimaTemporada.querySelectorAll("input");

  if (campos[0].value === "" || campos[1].value === "") {
    mostrarMensagem(
      "Preencha a temporada e a quantidade de episódios.",
      "erro",
    );

    return;
  }

  const novaTemporada = document.createElement("div");

  novaTemporada.classList.add("temporada");

  const proximoNumero = Number(campos[0].value) + 1;

  const proximoInicio =
    (Number(campos[2].value) || 1) + Number(campos[1].value);

  novaTemporada.innerHTML = `
      <button
        type="button"
        class="botao-remover-item"
        aria-label="Remover temporada"
      >
        ×
      </button>

      <label>
        Temporada
        <input
          type="number"
          min="1"
          value="${proximoNumero}"
        >
      </label>

      <label>
        Episódios
        <input
          type="number"
          min="0"
        >
      </label>

      <label>
        Começa no episódio
        <input
          type="number"
          min="1"
          value="${proximoInicio}"
        >
      </label>
    `;

  editarListaTemporadas.appendChild(novaTemporada);
});

editarAdicionarVolume.addEventListener("click", () => {
  const volumes = editarListaVolumes.querySelectorAll(".volume");

  const ultimoVolume = volumes[volumes.length - 1];

  if (!ultimoVolume) {
    editarListaVolumes.innerHTML = `
        <div class="volume">

          <button
            type="button"
            class="botao-remover-item"
            aria-label="Remover volume"
          >
            ×
          </button>

          <label>
            Volume
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

          <label>
            Começa no capítulo
            <input
              type="number"
              min="1"
              value="1"
            >
          </label>

          <label>
            Termina no capítulo
            <input
              type="number"
              min="1"
            >
          </label>

        </div>
      `;

    return;
  }

  const campos = ultimoVolume.querySelectorAll("input");

  if (
    campos[0].value === "" ||
    campos[1].value === "" ||
    campos[2].value === ""
  ) {
    mostrarMensagem(
      "Preencha o volume, o início e o fim dos capítulos.",
      "erro",
    );

    return;
  }

  if (Number(campos[1].value) > Number(campos[2].value)) {
    mostrarMensagem(
      "O início do capítulo não pode ser maior que o fim.",
      "erro",
    );

    return;
  }

  const novoVolume = document.createElement("div");

  novoVolume.classList.add("volume");

  const proximoNumero = Number(campos[0].value) + 1;

  const proximoInicio = Number(campos[2].value) + 1;

  novoVolume.innerHTML = `
      <button
        type="button"
        class="botao-remover-item"
        aria-label="Remover volume"
      >
        ×
      </button>

      <label>
        Volume
        <input
          type="number"
          min="1"
          value="${proximoNumero}"
        >
      </label>

      <label>
        Começa no capítulo
        <input
          type="number"
          min="1"
          value="${proximoInicio}"
        >
      </label>

      <label>
        Termina no capítulo
        <input
          type="number"
          min="1"
        >
      </label>
    `;

  editarListaVolumes.appendChild(novoVolume);
});

document
  .getElementById("editar-adicionar-link-leitura")
  .addEventListener("click", () => {
    const nome = document.getElementById("editar-nome-link-leitura");

    const url = document.getElementById("editar-link-leitura");

    if (!url.value.trim() || !url.checkValidity()) {
      mostrarMensagem("Informe uma URL válida para o link de leitura.", "erro");

      url.focus();

      return;
    }

    linksLeituraEdicao.push({
      nome: nome.value.trim(),

      url: url.value.trim(),
    });

    nome.value = "";

    url.value = "";

    renderizarListaLinks(
      linksLeituraEdicao,

      document.getElementById("editar-lista-links-leitura"),

      "edicao",
    );
  });

formEditar.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const popupEditar = document.getElementById("popup-editar");

  const id = popupEditar.dataset.id;

  const titulo = document.getElementById("editar-titulo");

  const tipo = document.getElementById("editar-tipo");

  const status = document.getElementById("editar-status");

  const imagem = document.getElementById("editar-imagem");

  const arquivoImagem = document.getElementById("editar-arquivo-imagem");

  const preferenciaImagem = document.getElementById(
    "editar-preferencia-imagem",
  );

  const linkLeitura = document.getElementById("editar-link-leitura");

  if (linkLeitura.value.trim()) {
    if (!linkLeitura.checkValidity()) {
      mostrarMensagem("Informe uma URL válida para o link de leitura.", "erro");

      linkLeitura.focus();

      return;
    }

    linksLeituraEdicao.push({
      nome: document.getElementById("editar-nome-link-leitura").value.trim(),

      url: linkLeitura.value.trim(),
    });

    document.getElementById("editar-nome-link-leitura").value = "";

    linkLeitura.value = "";
  }

  imagem.value = imagem.value.trim();

  if (imagem.value && !imagem.checkValidity()) {
    mostrarMensagem("Informe uma URL válida para a imagem.", "erro");

    imagem.focus();

    return;
  }

  let imagemArquivo = popupEditar.dataset.imagemArquivo || "";

  try {
    const novoArquivo = await lerArquivoComoDataUrl(arquivoImagem.files[0]);

    if (novoArquivo) {
      imagemArquivo = novoArquivo;
    }
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");

    return;
  }

  if (!imagem.value && !imagemArquivo) {
    imagem.value = popupEditar.dataset.imagemUrl || "";
  }

  const temporadas = [];

  const linhasTemporadas = editarListaTemporadas.querySelectorAll(".temporada");

  for (const linha of linhasTemporadas) {
    const campos = linha.querySelectorAll("input");

    const numero = campos[0].value;

    const episodios = campos[1].value;

    const inicio = campos[2].value;

    if (numero === "" && episodios === "" && inicio === "") {
      continue;
    }

    if (numero === "" || episodios === "" || inicio === "") {
      mostrarMensagem(
        "Preencha a temporada e a quantidade de episódios.",
        "erro",
      );

      return;
    }

    temporadas.push({
      numero: Number(numero),

      episodios: Number(episodios),

      inicio: Number(inicio),

      vistos: JSON.parse(linha.dataset.vistos || "[]"),
    });
  }

  const volumes = [];

  const linhasVolumes = editarListaVolumes.querySelectorAll(".volume");

  for (const linha of linhasVolumes) {
    const campos = linha.querySelectorAll("input");

    const numero = campos[0].value;

    const inicio = campos[1].value;

    const fim = campos[2].value;

    if (numero === "" && inicio === "" && fim === "") {
      continue;
    }

    if (numero === "" || inicio === "" || fim === "") {
      mostrarMensagem(
        "Preencha o volume e o início e fim dos capítulos.",
        "erro",
      );

      return;
    }

    if (Number(inicio) > Number(fim)) {
      mostrarMensagem(
        "O início do capítulo não pode ser maior que o fim.",
        "erro",
      );

      return;
    }

    volumes.push({
      numero: Number(numero),

      inicio: Number(inicio),

      fim: Number(fim),

      vistos: JSON.parse(linha.dataset.vistos || "[]"),
    });
  }

  fetch(`/obras/${id}`, {
    method: "PUT",

    headers: {
      "Content-Type": "application/json",

      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },

    body: JSON.stringify({
      title: titulo.value,

      tipo: tipo.value,

      status: status.value,

      imagem: imagem.value,

      imagem_arquivo: imagemArquivo || null,

      imagem_preferencia: preferenciaImagem.value,

      link_leitura:
        linksLeituraEdicao.length === 1 ? linksLeituraEdicao[0].url : null,

      link_leituras: linksLeituraEdicao,

      temporadas: tipoTemAnime(tipo.value) ? temporadas : null,

      volumes: tipoTemManga(tipo.value) ? volumes : null,

      titulos_alternativos: titulosAlternativosEdicao,

      titulo_exibicao: document.getElementById("editar-titulo-exibicao").value,
    }),
  }).then(async (resposta) => {
    if (!resposta.ok) {
      const resultado = await resposta.json().catch(() => ({}));

      mostrarMensagem(
        resultado.erro || "Não foi possível editar a obra.",
        "erro",
      );

      return;
    }

    await carregarObras();

    popupEditar.style.display = "none";

    mostrarMensagem("Obra editada com sucesso!", "sucesso");
  });
});

const botaoOrganizar = document.getElementById("botao-organizar");

botaoOrganizar.addEventListener("click", () => {
  const popupOrganizar = document.getElementById("popup-organizar");

  carregarListaOrganizar();

  popupOrganizar.style.display = "flex";
});

document
  .getElementById("fechar-popup-organizar")
  .addEventListener("click", () => {
    document.getElementById("popup-organizar").style.display = "none";
  });

function carregarListaOrganizar() {
  const lista = document.getElementById("lista-organizar");

  lista.innerHTML = "";

  obrasCarregadas.forEach((obra) => {
    const item = document.createElement("div");

    item.className = "item-organizar";

    item.dataset.id = obra.id;

    item.draggable = true;

    item.addEventListener("dragstart", () => {
      item.classList.add("arrastando");
    });

    item.addEventListener("dragend", () => {
      item.classList.remove("arrastando");

      atualizarBotoesOrganizar();
    });

    const titulo = escaparHtml(obterTituloExibicao(obra));

    const imagem = urlExternaSegura(obterImagemPreferida(obra).principal);

    item.innerHTML = `
        <span
          class="organizar-alca"
          aria-hidden="true"
        >
          ☷
        </span>

        <img
          src="${escaparHtml(imagem)}"
          referrerpolicy="no-referrer"
          alt=""
        >

        <span class="organizar-titulo">
          ${titulo}
        </span>

        <div class="organizar-acoes">

          <button
            type="button"
            data-mover="cima"
            aria-label="Subir ${titulo}"
            title="Subir"
          >
            ↑
          </button>

          <button
            type="button"
            data-mover="baixo"
            aria-label="Descer ${titulo}"
            title="Descer"
          >
            ↓
          </button>

        </div>
      `;

    item.querySelector('[data-mover="cima"]').addEventListener("click", () => {
      const itemAnterior = item.previousElementSibling;

      if (itemAnterior) {
        lista.insertBefore(item, itemAnterior);

        atualizarBotoesOrganizar();
      }
    });

    item.querySelector('[data-mover="baixo"]').addEventListener("click", () => {
      const itemSeguinte = item.nextElementSibling;

      if (itemSeguinte) {
        lista.insertBefore(itemSeguinte, item);

        atualizarBotoesOrganizar();
      }
    });

    lista.appendChild(item);
  });

  if (!lista.dataset.dragConfigurado) {
    lista.addEventListener("dragover", (evento) => {
      evento.preventDefault();

      const itemArrastado = lista.querySelector(".arrastando");

      if (!itemArrastado) {
        return;
      }

      const itens = [
        ...lista.querySelectorAll(".item-organizar:not(.arrastando)"),
      ];

      const itemDepois = itens.find((item) => {
        const caixa = item.getBoundingClientRect();

        return evento.clientY < caixa.top + caixa.height / 2;
      });

      if (itemDepois) {
        lista.insertBefore(itemArrastado, itemDepois);
      } else {
        lista.appendChild(itemArrastado);
      }

      atualizarBotoesOrganizar();
    });

    lista.dataset.dragConfigurado = "true";
  }

  atualizarBotoesOrganizar();
}

function atualizarBotoesOrganizar() {
  const itens = [
    ...document.querySelectorAll("#lista-organizar .item-organizar"),
  ];

  itens.forEach((item, indice) => {
    item.querySelector('[data-mover="cima"]').disabled = indice === 0;

    item.querySelector('[data-mover="baixo"]').disabled =
      indice === itens.length - 1;
  });
}

async function salvarOrdemObras() {
  const itens = document.querySelectorAll("#lista-organizar .item-organizar");

  const obras = Array.from(itens).map((item) => ({
    id: Number(item.dataset.id),
  }));

  const resposta = await fetch("/obras/ordem", {
    method: "PATCH",

    headers: {
      "Content-Type": "application/json",

      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },

    body: JSON.stringify({
      obras,
    }),
  });

  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    mostrarMensagem(
      resultado.erro || "Não foi possível salvar a ordem.",
      "erro",
    );

    return;
  }

  document.getElementById("popup-organizar").style.display = "none";

  await carregarObras();

  mostrarMensagem("Ordem salva!", "sucesso");
}

document
  .getElementById("salvar-ordem")
  .addEventListener("click", salvarOrdemObras);

function obterIdUsuarioHotbar() {
  const token = localStorage.getItem("token") || "";

  try {
    const parte = token.split(".")[1];
    const dados = JSON.parse(
      window.atob(parte.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return String(dados.id || "usuario");
  } catch {
    return encodeURIComponent(localStorage.getItem("nomeUsuario") || "usuario");
  }
}

const chaveHotbar = `hotbar-usuario-${obterIdUsuarioHotbar()}`;
let hotbarPendente = null;

function carregarConfiguracaoHotbar() {
  try {
    const salva = JSON.parse(localStorage.getItem(chaveHotbar) || "{}");
    const slots = Array.from({ length: 4 }, (_, indice) => {
      const ids = salva.slots?.[indice]?.obraIds;
      return {
        obraIds: Array.isArray(ids) ? [...new Set(ids.map(String))] : [],
      };
    });

    return {
      slots,
      slotAtivo: Math.min(3, Math.max(0, Number(salva.slotAtivo) || 0)),
      indicesAtuais: Array.from({ length: 4 }, (_, indice) =>
        Math.max(0, Number(salva.indicesAtuais?.[indice]) || 0),
      ),
      notificacaoAtiva: salva.notificacaoAtiva === true,
    };
  } catch {
    return {
      slots: Array.from({ length: 4 }, () => ({ obraIds: [] })),
      slotAtivo: 0,
      indicesAtuais: [0, 0, 0, 0],
      notificacaoAtiva: false,
    };
  }
}

let configuracaoHotbar = carregarConfiguracaoHotbar();

function salvarConfiguracaoHotbar() {
  localStorage.setItem(chaveHotbar, JSON.stringify(configuracaoHotbar));
}

function obrasDoSlotHotbar() {
  const ids = configuracaoHotbar.slots[configuracaoHotbar.slotAtivo].obraIds;
  return ids
    .map((id) =>
      obrasCarregadas.find((obra) => String(obra.id) === String(id)),
    )
    .filter(Boolean);
}

function imagemNotificacaoHotbar(obra) {
  const imagem = String(obterImagemPreferida(obra).principal || "");
  return /^https?:\/\//i.test(imagem) || /^data:image\//i.test(imagem)
    ? imagem
    : "";
}

function renderizarHotbar() {
  const lista = document.getElementById("lista-hotbar");
  const seletor = document.getElementById("adicionar-obra-hotbar");
  const slot = configuracaoHotbar.slots[configuracaoHotbar.slotAtivo];
  const obras = obrasDoSlotHotbar();
  const indiceAtual = Math.min(
    configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo],
    Math.max(0, obras.length - 1),
  );
  configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] = indiceAtual;

  document.querySelectorAll("[data-hotbar-slot]").forEach((botao) => {
    const ativo = Number(botao.dataset.hotbarSlot) === configuracaoHotbar.slotAtivo;
    botao.setAttribute("aria-selected", String(ativo));
    botao.classList.toggle("ativo", ativo);
  });

  const idsSelecionados = new Set(slot.obraIds.map(String));
  seletor.innerHTML = `<option value="">Escolha uma obra</option>${obrasCarregadas
    .filter((obra) => !idsSelecionados.has(String(obra.id)))
    .map(
      (obra) =>
        `<option value="${escaparHtml(obra.id)}">${escaparHtml(
          obterTituloExibicao(obra),
        )}</option>`,
    )
    .join("")}`;

  lista.innerHTML = obras
    .map((obra, indice) => {
      const titulo = escaparHtml(obterTituloExibicao(obra));
      const imagem = escaparHtml(imagemNotificacaoHotbar(obra));
      return `
        <div class="item-hotbar ${indice === indiceAtual ? "selecionado" : ""}" data-hotbar-id="${escaparHtml(obra.id)}">
          <button type="button" class="hotbar-selecionar" data-hotbar-selecionar="${escaparHtml(obra.id)}" aria-pressed="${indice === indiceAtual}">
            ${imagem ? `<img src="${imagem}" alt="" referrerpolicy="no-referrer">` : ""}
            <span>${titulo}</span>
          </button>
          <div class="hotbar-acoes">
            <button type="button" data-hotbar-mover="cima" aria-label="Subir ${titulo}" ${indice === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-hotbar-mover="baixo" aria-label="Descer ${titulo}" ${indice === obras.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-hotbar-remover="${escaparHtml(obra.id)}" aria-label="Remover ${titulo}">×</button>
          </div>
        </div>`;
    })
    .join("");

  document.getElementById("hotbar-obra-atual").textContent = obras.length
    ? obterTituloExibicao(obras[indiceAtual])
    : "Nenhuma obra selecionada";
  document.getElementById("hotbar-anterior").disabled = obras.length < 2;
  document.getElementById("hotbar-proxima").disabled = obras.length < 2;
  document.getElementById("ativar-notificacao-hotbar").checked =
    configuracaoHotbar.notificacaoAtiva;
}

function sincronizarObrasHotbar() {
  const idsDisponiveis = new Set(obrasCarregadas.map((obra) => String(obra.id)));
  let alterou = false;

  configuracaoHotbar.slots.forEach((slot) => {
    const idsValidos = slot.obraIds.filter((id) => idsDisponiveis.has(id));
    if (idsValidos.length !== slot.obraIds.length) {
      slot.obraIds = idsValidos;
      alterou = true;
    }
  });

  if (alterou) {
    salvarConfiguracaoHotbar();
  }
  renderizarHotbar();
  atualizarNotificacaoHotbar().catch((erro) => {
    console.error("Erro ao atualizar notificação da hotbar:", erro);
  });
}

async function obterTokenHotbar(obraIds) {
  const resposta = await fetch("/hotbar/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
    },
    body: JSON.stringify({ obraIds }),
  });
  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok || typeof resultado.token !== "string") {
    throw new Error(
      resultado.erro || "Não foi possível preparar a notificação da hotbar.",
    );
  }

  return resultado.token;
}

async function atualizarNotificacaoHotbar() {
  const obras = obrasDoSlotHotbar();
  const notificacaoAtiva =
    configuracaoHotbar.notificacaoAtiva && obras.length > 0;
  const nativa = window.NativeHotbar;

  if (!notificacaoAtiva) {
    nativa?.cancelNotification?.();
  }

  if (nativa?.showNotification) {
    if (!notificacaoAtiva) {
      return;
    }

    const indice = configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo];
    const obra = obras[indice];
    const progresso = calcularProgresso(obra);
    const imagem = imagemNotificacaoHotbar(obra);
    const imagemNativa =
      imagem.startsWith("data:") && imagem.length > 6 * 1024 * 1024
        ? ""
        : imagem;
    const hotbarToken = await obterTokenHotbar(
      obras.map((item) => String(item.id)),
    );
    nativa.showNotification(
      JSON.stringify({
        title: obterTituloExibicao(obra),
        body: `Progresso ${progresso.vistos}/${progresso.total}`,
        image: imagemNativa,
        obraId: obra.id,
        slot: configuracaoHotbar.slotAtivo,
        indice,
        total: obras.length,
        obraIds: obras.map((item) => String(item.id)),
        hotbarToken,
        authToken: hotbarToken,
        enabled: true,
      }),
    );
    return;
  }

  if (!("serviceWorker" in navigator) || !("Notification" in window)) {
    return;
  }

  const registro = await navigator.serviceWorker.ready;
  const notificacoes = await registro.getNotifications({
    tag: "biblioteca-hotbar",
  });

  if (!notificacaoAtiva || Notification.permission !== "granted") {
    notificacoes.forEach((notificacao) => notificacao.close());
    return;
  }

  const indice = configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo];
  const obra = obras[indice];
  const progresso = calcularProgresso(obra);
  const detalhes = [
    tipoTemAnime(obra.tipo) ? "Anime" : "",
    tipoTemManga(obra.tipo) ? "Mangá" : "",
  ]
    .filter(Boolean)
    .join(" e ");
  const imagem = imagemNotificacaoHotbar(obra);
  const acoes = [
    { action: "hotbar-plus-one", title: "+1" },
    { action: "hotbar-seen", title: "✓ Visto" },
    { action: "hotbar-previous", title: "← Anterior" },
    { action: "hotbar-next", title: "Próxima →" },
  ];
  const limiteAcoes = Number.isInteger(Notification.maxActions)
    ? Notification.maxActions
    : 2;

  await registro.showNotification(obterTituloExibicao(obra), {
    body: `Slot ${configuracaoHotbar.slotAtivo + 1} • ${indice + 1}/${obras.length} • Progresso ${progresso.vistos}/${progresso.total} • ${detalhes}`,
    icon: imagem || "/icone-192.png",
    badge: "/icone-192.png",
    image: imagem || undefined,
    tag: "biblioteca-hotbar",
    renotify: false,
    requireInteraction: true,
    actions: acoes.slice(0, limiteAcoes),
    data: {
      tipo: "hotbar",
      obraId: obra.id,
      slot: configuracaoHotbar.slotAtivo,
    },
  });
}

function navegarHotbar(direcao) {
  const obras = obrasDoSlotHotbar();
  if (!obras.length) {
    return;
  }

  const atual = configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo];
  configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] =
    (atual + direcao + obras.length) % obras.length;
  salvarConfiguracaoHotbar();
  renderizarHotbar();
  atualizarNotificacaoHotbar().catch((erro) => {
    mostrarMensagem(erro.message || "Não foi possível atualizar a notificação.", "erro");
  });
}

async function executarAcaoHotbar(acao, id, slot) {
  if (acao === "hotbar-next" || acao === "hotbar-previous") {
    navegarHotbarDaNotificacao(
      acao === "hotbar-next" ? 1 : -1,
      id,
      slot,
    );
    return;
  }

  const obra = obrasCarregadas.find((item) => String(item.id) === String(id));
  if (!obra) {
    return;
  }

  const botaoTemporario = document.createElement("button");
  if (acao === "hotbar-plus-one") {
    const tipo = tipoTemAnime(obra.tipo) ? "anime" : "manga";
    await avancarProgresso(id, botaoTemporario, tipo);
    return;
  }

  if (acao === "hotbar-seen") {
    const pendencia = obterPendenciasVisto(obra)[0];
    if (!pendencia) {
      mostrarMensagem("Não há episódios ou capítulos pendentes.", "aviso");
      return;
    }
    await marcarProximoVisto(id, botaoTemporario, pendencia.tipo, pendencia.indice);
  }
}

function navegarHotbarDaNotificacao(direcao, obraId, slotNotificacao) {
  const indiceSlot = Number(slotNotificacao);
  if (!Number.isInteger(indiceSlot) || indiceSlot < 0 || indiceSlot > 3) {
    return;
  }

  const slot = configuracaoHotbar.slots[indiceSlot];
  const indiceObra = slot.obraIds.indexOf(String(obraId));
  if (indiceObra < 0 || slot.obraIds.length < 2) {
    return;
  }

  configuracaoHotbar.slotAtivo = indiceSlot;
  configuracaoHotbar.indicesAtuais[indiceSlot] =
    (indiceObra + direcao + slot.obraIds.length) % slot.obraIds.length;
  salvarConfiguracaoHotbar();
  renderizarHotbar();
  atualizarNotificacaoHotbar().catch((erro) => {
    mostrarMensagem(
      erro.message || "Não foi possível atualizar a notificação.",
      "erro",
    );
  });
}

function processarAcaoHotbarPendente() {
  if (!hotbarPendente || !obrasCarregadas.length) {
    return;
  }

  const acao = hotbarPendente;
  hotbarPendente = null;
  executarAcaoHotbar(acao.action, acao.obraId, acao.slot).catch((erro) => {
    mostrarMensagem(erro.message || "Não foi possível executar a ação.", "erro");
  });
}

document.getElementById("botao-hotbar").addEventListener("click", () => {
  renderizarHotbar();
  document.getElementById("popup-hotbar").style.display = "flex";
});

document.getElementById("fechar-popup-hotbar").addEventListener("click", () => {
  document.getElementById("popup-hotbar").style.display = "none";
});

document.querySelectorAll("[data-hotbar-slot]").forEach((botao) => {
  botao.addEventListener("click", () => {
    configuracaoHotbar.slotAtivo = Number(botao.dataset.hotbarSlot);
    salvarConfiguracaoHotbar();
    renderizarHotbar();
    atualizarNotificacaoHotbar().catch((erro) => {
      mostrarMensagem(erro.message || "Não foi possível atualizar a notificação.", "erro");
    });
  });
});

document.getElementById("botao-adicionar-hotbar").addEventListener("click", () => {
  const seletor = document.getElementById("adicionar-obra-hotbar");
  if (!seletor.value) {
    return;
  }
  const slot = configuracaoHotbar.slots[configuracaoHotbar.slotAtivo];
  slot.obraIds.push(String(seletor.value));
  configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] = slot.obraIds.length - 1;
  salvarConfiguracaoHotbar();
  renderizarHotbar();
  atualizarNotificacaoHotbar().catch((erro) => {
    mostrarMensagem(erro.message || "Não foi possível atualizar a notificação.", "erro");
  });
});

document.getElementById("lista-hotbar").addEventListener("click", (evento) => {
  const selecionar = evento.target.closest("[data-hotbar-selecionar]");
  const remover = evento.target.closest("[data-hotbar-remover]");
  const mover = evento.target.closest("[data-hotbar-mover]");
  const slot = configuracaoHotbar.slots[configuracaoHotbar.slotAtivo];

  if (selecionar) {
    const obra = obrasDoSlotHotbar().find(
      (item) => String(item.id) === selecionar.dataset.hotbarSelecionar,
    );
    if (obra) {
      configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] =
        obrasDoSlotHotbar().indexOf(obra);
    }
  } else if (remover) {
    const indice = slot.obraIds.indexOf(String(remover.dataset.hotbarRemover));
    if (indice >= 0) {
      slot.obraIds.splice(indice, 1);
      if (configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] >= indice) {
        configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] = Math.max(
          0,
          configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] - 1,
        );
      }
    }
  } else if (mover) {
    const item = mover.closest("[data-hotbar-id]");
    const indice = slot.obraIds.indexOf(item.dataset.hotbarId);
    const destino = indice + (mover.dataset.hotbarMover === "cima" ? -1 : 1);
    if (destino >= 0 && destino < slot.obraIds.length) {
      [slot.obraIds[indice], slot.obraIds[destino]] = [
        slot.obraIds[destino],
        slot.obraIds[indice],
      ];
      if (configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] === indice) {
        configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] = destino;
      } else if (configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] === destino) {
        configuracaoHotbar.indicesAtuais[configuracaoHotbar.slotAtivo] = indice;
      }
    }
  } else {
    return;
  }

  salvarConfiguracaoHotbar();
  renderizarHotbar();
  atualizarNotificacaoHotbar().catch((erro) => {
    mostrarMensagem(erro.message || "Não foi possível atualizar a notificação.", "erro");
  });
});

document.getElementById("hotbar-anterior").addEventListener("click", () => {
  navegarHotbar(-1);
});

document.getElementById("hotbar-proxima").addEventListener("click", () => {
  navegarHotbar(1);
});

document
  .getElementById("ativar-notificacao-hotbar")
  .addEventListener("change", async (evento) => {
    const ativar = evento.target.checked;
    const usarNotificacaoNativa = Boolean(
      window.NativeHotbar?.showNotification,
    );

    if (ativar && obrasDoSlotHotbar().length === 0) {
      evento.target.checked = false;
      mostrarMensagem(
        "Adicione uma obra ao slot ativo antes de ativar a notificação.",
        "aviso",
      );
      return;
    }

    if (
      ativar &&
      !usarNotificacaoNativa &&
      (!("Notification" in window) || !("serviceWorker" in navigator))
    ) {
      evento.target.checked = false;
      mostrarMensagem("Este navegador não suporta notificações.", "erro");
      return;
    }

    if (
      ativar &&
      !usarNotificacaoNativa &&
      Notification.permission !== "granted"
    ) {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        evento.target.checked = false;
        mostrarMensagem("Permissão para notificações não concedida.", "erro");
        return;
      }
    }

    configuracaoHotbar.notificacaoAtiva = ativar;
    salvarConfiguracaoHotbar();
    try {
      await atualizarNotificacaoHotbar();
      mostrarMensagem(
        ativar ? "Notificação da hotbar ativada." : "Notificação da hotbar desativada.",
        "sucesso",
      );
    } catch (erro) {
      configuracaoHotbar.notificacaoAtiva = false;
      salvarConfiguracaoHotbar();
      evento.target.checked = false;
      mostrarMensagem(erro.message || "Não foi possível ativar a notificação.", "erro");
    }
  });

window.addEventListener("native-hotbar-permission-denied", () => {
  configuracaoHotbar.notificacaoAtiva = false;
  salvarConfiguracaoHotbar();
  document.getElementById("ativar-notificacao-hotbar").checked = false;
  window.NativeHotbar?.cancelNotification?.();
  mostrarMensagem(
    "Permita notificações para o app nas configurações do Android.",
    "erro",
  );
});

window.addEventListener("native-hotbar-error", () => {
  configuracaoHotbar.notificacaoAtiva = false;
  salvarConfiguracaoHotbar();
  document.getElementById("ativar-notificacao-hotbar").checked = false;
  mostrarMensagem(
    "O Android recusou a notificação. Confira a permissão e o canal Hotbar nas configurações do app.",
    "erro",
  );
});

function atualizarBotaoDownloadApk() {
  const botao = document.getElementById("botao-baixar-apk");
  const icone = botao?.querySelector("i");
  const nativeHotbar = window.NativeHotbar;
  if (
    !botao ||
    !icone ||
    typeof nativeHotbar?.getInstalledVersionCode !== "function"
  ) {
    return;
  }

  const restaurarDownload = () => {
    botao.href = "/biblioteca-obras.apk";
    botao.download = "biblioteca-obras.apk";
    botao.setAttribute("aria-label", "Baixar aplicativo");
    botao.title = "Baixar aplicativo";
    botao.removeAttribute("aria-disabled");
    botao.removeAttribute("role");
    botao.removeAttribute("tabindex");
    botao.dataset.apkVersionState = "download";
    icone.classList.replace("fa-check", "fa-download");
  };

  const marcarAtualizado = () => {
    botao.removeAttribute("href");
    botao.removeAttribute("download");
    botao.setAttribute("aria-label", "Aplicativo atualizado");
    botao.setAttribute("aria-disabled", "true");
    botao.title = "Aplicativo atualizado";
    botao.dataset.apkVersionState = "current";
    icone.classList.replace("fa-download", "fa-check");
  };

  botao.addEventListener("click", (evento) => {
    if (
      botao.dataset.apkVersionState === "checking" ||
      botao.dataset.apkVersionState === "current"
    ) {
      evento.preventDefault();
    }
  });
  botao.dataset.apkVersionState = "checking";

  let versaoInstalada;
  try {
    versaoInstalada = Number(nativeHotbar.getInstalledVersionCode());
  } catch (erro) {
    console.warn("Não foi possível ler a versão instalada do APK.", erro);
    restaurarDownload();
    return;
  }

  if (!Number.isSafeInteger(versaoInstalada) || versaoInstalada < 1) {
    restaurarDownload();
    return;
  }

  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 4000);
  fetch("/apk-version.json", {
    cache: "no-store",
    signal: controlador.signal,
  })
    .then((resposta) => {
      if (!resposta.ok) {
        throw new Error(
          "Não foi possível consultar a versão mais recente do APK.",
        );
      }
      return resposta.json();
    })
    .then((versaoPublicada) => {
      const versaoMaisRecente = Number(versaoPublicada.versionCode);
      if (!Number.isSafeInteger(versaoMaisRecente) || versaoMaisRecente < 1) {
        throw new Error("A versão publicada do APK está inválida.");
      }

      if (versaoInstalada >= versaoMaisRecente) {
        marcarAtualizado();
      } else {
        restaurarDownload();
      }
    })
    .catch((erro) => {
      console.warn("Não foi possível verificar se o APK está atualizado.", erro);
      restaurarDownload();
    })
    .finally(() => {
      clearTimeout(timeout);
    });
}

atualizarBotaoDownloadApk();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (evento) => {
    if (evento.data?.tipo === "acao-hotbar") {
      hotbarPendente = {
        action: evento.data.action,
        obraId: evento.data.obraId,
        slot: evento.data.slot,
      };
      processarAcaoHotbarPendente();
    }
  });
}

const parametrosHotbar = new URLSearchParams(window.location.search);
const hotbarSlotNotificacao = Number(parametrosHotbar.get("hotbar-slot"));
const hotbarObraNotificacao = parametrosHotbar.get("hotbar-obra");
if (
  Number.isInteger(hotbarSlotNotificacao) &&
  hotbarSlotNotificacao >= 0 &&
  hotbarSlotNotificacao < configuracaoHotbar.slots.length &&
  hotbarObraNotificacao
) {
  const indiceDaObra = configuracaoHotbar.slots[
    hotbarSlotNotificacao
  ].obraIds.indexOf(String(hotbarObraNotificacao));
  if (indiceDaObra >= 0) {
    configuracaoHotbar.slotAtivo = hotbarSlotNotificacao;
    configuracaoHotbar.indicesAtuais[hotbarSlotNotificacao] = indiceDaObra;
    salvarConfiguracaoHotbar();
  }
  parametrosHotbar.delete("hotbar-slot");
  parametrosHotbar.delete("hotbar-obra");
}

if (parametrosHotbar.has("hotbar-action") && parametrosHotbar.has("obra")) {
  hotbarPendente = {
    action: parametrosHotbar.get("hotbar-action"),
    obraId: parametrosHotbar.get("obra"),
    slot: parametrosHotbar.get("slot"),
  };
  parametrosHotbar.delete("hotbar-action");
  parametrosHotbar.delete("obra");
  parametrosHotbar.delete("slot");
  const buscaRestante = parametrosHotbar.toString();
  window.history.replaceState(
    {},
    "",
    `${window.location.pathname}${buscaRestante ? `?${buscaRestante}` : ""}`,
  );
}

document.getElementById("botao-sair").addEventListener("click", () => {
  const confirmouSaida = window.confirm("Tem certeza de que deseja sair?");

  if (!confirmouSaida) {
    return;
  }

  window.NativeHotbar?.cancelNotification?.();
  localStorage.removeItem("token");

  window.location.href = "/login.html";
});

const nomePerfil = localStorage.getItem("nomeUsuario") || "usuário";

document.getElementById("nome-perfil").textContent = nomePerfil;

document.getElementById("nome-perfil-popup").textContent = nomePerfil;

document.getElementById("mudar-nick").placeholder = nomePerfil;

document.querySelectorAll("[data-perfil-categoria]").forEach((botao) => {
  botao.addEventListener("click", () => {
    const categoria = botao.dataset.perfilCategoria;

    document.querySelectorAll("[data-perfil-categoria]").forEach((item) => {
      const ativo = item === botao;
      item.classList.toggle("ativa", ativo);
      item.setAttribute("aria-selected", String(ativo));
    });

    document.querySelectorAll("[data-perfil-conteudo]").forEach((conteudo) => {
      conteudo.hidden = conteudo.dataset.perfilConteudo !== categoria;
    });
  });
});

const configuracoesVisuaisPadrao = {
  fundoInicio: "#17448c",
  fundoIntermediaria: "#196cf3",
  fundoTransicao2: "#404cf7",
  fundoTransicao3: "#22147a",
  fundoFim: "#0a0253",
  fundoCelularInicio: "#17448c",
  fundoCelularIntermediaria: "#196cf3",
  fundoCelularTransicao2: "#404cf7",
  fundoCelularTransicao3: "#22147a",
  fundoCelularFim: "#0a0253",
  filtroFundoPc: "#000000",
  opacidadeFiltroFundoPc: 0,
  tipoFiltroFundoPc: "personalizado",
  filtroFundoCelular: "#000000",
  opacidadeFiltroFundoCelular: 0,
  tipoFiltroFundoCelular: "personalizado",
  estiloFundoPc: "diagonal",
  estiloFundoCelular: "diagonal",
  modoFundoPc: "cor",
  imagemFundoPc: "",
  modoFundoCelular: "cor",
  imagemFundoCelular: "",
  fonte: "Arial, sans-serif",
  botoes: "#5091eb",
  botoesTexto: "#ffffff",
  textos: "#ffffff",
  titulos: "#ffffff",
};
let configuracoesVisuaisAntesDaEdicao = null;
let configuracoesVisuaisAtuais = { ...configuracoesVisuaisPadrao };
let visualEmEdicao = false;

function lerPadroesVisuaisDoCss() {
  let estilosRaiz = null;

  for (const folha of document.styleSheets) {
    try {
      const regraRaiz = [...folha.cssRules].find(
        (regra) => regra.selectorText === ":root",
      );

      if (regraRaiz) {
        estilosRaiz = regraRaiz.style;
        break;
      }
    } catch (erro) {
      continue;
    }
  }

  if (!estilosRaiz) {
    return { ...configuracoesVisuaisPadrao };
  }

  const lerValor = (nome, fallback) =>
    estilosRaiz.getPropertyValue(nome).trim() || fallback;
  const fundo = lerValor(
    "--fundo-personalizado",
    `linear-gradient(135deg, ${configuracoesVisuaisPadrao.fundoInicio}, ${configuracoesVisuaisPadrao.fundoFim})`,
  );
  const coresDoFundo = fundo.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g) || [];

  return {
    fundoInicio: coresDoFundo[0] || configuracoesVisuaisPadrao.fundoInicio,
    fundoIntermediaria:
      coresDoFundo[1] || configuracoesVisuaisPadrao.fundoIntermediaria,
    fundoTransicao2:
      coresDoFundo[2] || configuracoesVisuaisPadrao.fundoTransicao2,
    fundoTransicao3:
      coresDoFundo[3] || configuracoesVisuaisPadrao.fundoTransicao3,
    fundoFim:
      coresDoFundo[coresDoFundo.length - 1] || configuracoesVisuaisPadrao.fundoFim,
    fundoCelularInicio: configuracoesVisuaisPadrao.fundoCelularInicio,
    fundoCelularIntermediaria: configuracoesVisuaisPadrao.fundoCelularIntermediaria,
    fundoCelularTransicao2: configuracoesVisuaisPadrao.fundoCelularTransicao2,
    fundoCelularTransicao3: configuracoesVisuaisPadrao.fundoCelularTransicao3,
    fundoCelularFim: configuracoesVisuaisPadrao.fundoCelularFim,
    tipoFiltroFundoPc: configuracoesVisuaisPadrao.tipoFiltroFundoPc,
    filtroFundoPc: configuracoesVisuaisPadrao.filtroFundoPc,
    opacidadeFiltroFundoPc:
      configuracoesVisuaisPadrao.opacidadeFiltroFundoPc,
    tipoFiltroFundoCelular:
      configuracoesVisuaisPadrao.tipoFiltroFundoCelular,
    filtroFundoCelular: configuracoesVisuaisPadrao.filtroFundoCelular,
    opacidadeFiltroFundoCelular:
      configuracoesVisuaisPadrao.opacidadeFiltroFundoCelular,
    estiloFundoPc: configuracoesVisuaisPadrao.estiloFundoPc,
    estiloFundoCelular: configuracoesVisuaisPadrao.estiloFundoCelular,
    modoFundoPc: configuracoesVisuaisPadrao.modoFundoPc,
    imagemFundoPc: configuracoesVisuaisPadrao.imagemFundoPc,
    modoFundoCelular: configuracoesVisuaisPadrao.modoFundoCelular,
    imagemFundoCelular: configuracoesVisuaisPadrao.imagemFundoCelular,
    fonte: lerValor("--fonte-textos-personalizada", configuracoesVisuaisPadrao.fonte),
    botoes: lerValor("--secundary-color", configuracoesVisuaisPadrao.botoes),
    botoesTexto: lerValor(
      "--cor-conteudo-botoes-configurada",
      configuracoesVisuaisPadrao.botoesTexto,
    ),
    textos: lerValor("--cor-textos-configurada", configuracoesVisuaisPadrao.textos),
    titulos: lerValor("--cor-titulos-configurada", configuracoesVisuaisPadrao.titulos),
  };
}

function obterConfiguracoesVisuais(configuracoes = {}) {
  const valores = {
    ...lerPadroesVisuaisDoCss(),
    ...configuracoes,
  };

  if (configuracoes.fundo && !configuracoes.fundoInicio) {
    valores.fundoInicio = configuracoes.fundo;
  }

  if (configuracoes.fundo && !configuracoes.fundoFim) {
    valores.fundoFim = configuracoes.fundo;
  }

  return valores;
}

function aplicarConfiguracoesVisuais(configuracoes = {}) {
  const valores = obterConfiguracoesVisuais(configuracoes);
  const raiz = document.documentElement;
  const criarCorFiltro = (cor, opacidade) => {
    const hexadecimal = /^#[\da-f]{6}$/i.test(cor) ? cor.slice(1) : "000000";
    const canais = hexadecimal.match(/.{2}/g).map((canal) => parseInt(canal, 16));
    const alpha = Math.min(80, Math.max(0, Number(opacidade) || 0)) / 100;

    return `rgba(${canais[0]}, ${canais[1]}, ${canais[2]}, ${alpha})`;
  };
  const obterFiltroFundo = (tipo, cor, opacidade) => {
    const filtro =
      filtrosFundoPredefinidos[tipo] ?? criarCorFiltro(cor, opacidade);

    if (filtro === "transparent") {
      return "none";
    }

    return /^rgba?\(/i.test(filtro)
      ? `linear-gradient(${filtro}, ${filtro})`
      : filtro;
  };
  const direcoesGradiente = {
    diagonal: "135deg",
    vertical: "180deg",
    horizontal: "90deg",
    "diagonal-inversa": "45deg",
  };
  const criarGradiente = (estilo, inicio, intermediaria, transicao2, transicao3, fim) =>
    estilo === "radial"
      ? `radial-gradient(circle, ${inicio}, ${intermediaria}, ${transicao2}, ${transicao3}, ${fim})`
      : `linear-gradient(${direcoesGradiente[estilo] || "135deg"}, ${inicio}, ${intermediaria}, ${transicao2}, ${transicao3}, ${fim})`;

  const fundoPc =
    valores.modoFundoPc === "imagem" && valores.imagemFundoPc
      ? `url("${valores.imagemFundoPc}") center / cover no-repeat fixed`
      : criarGradiente(
          valores.estiloFundoPc,
          valores.fundoInicio,
          valores.fundoIntermediaria,
          valores.fundoTransicao2,
          valores.fundoTransicao3,
          valores.fundoFim,
        );

  raiz.style.setProperty("--fundo-personalizado", fundoPc);
  raiz.style.setProperty(
    "--cor-fundo-intermediaria-pc",
    valores.fundoIntermediaria,
  );
  const fundoCelular =
    valores.modoFundoCelular === "imagem" && valores.imagemFundoCelular
      ? `url("${valores.imagemFundoCelular}") center top / cover no-repeat fixed`
      : criarGradiente(
          valores.estiloFundoCelular,
          valores.fundoCelularInicio,
          valores.fundoCelularIntermediaria,
          valores.fundoCelularTransicao2,
          valores.fundoCelularTransicao3,
          valores.fundoCelularFim,
        );

  raiz.style.setProperty(
    "--fundo-personalizado-mobile",
    fundoCelular,
  );
  raiz.style.setProperty(
    "--cor-fundo-intermediaria-celular",
    valores.fundoCelularIntermediaria,
  );
  raiz.style.setProperty(
    "--filtro-fundo-pc",
    obterFiltroFundo(
      valores.tipoFiltroFundoPc,
      valores.filtroFundoPc,
      valores.opacidadeFiltroFundoPc,
    ),
  );
  raiz.style.setProperty(
    "--filtro-fundo-celular",
    obterFiltroFundo(
      valores.tipoFiltroFundoCelular,
      valores.filtroFundoCelular,
      valores.opacidadeFiltroFundoCelular,
    ),
  );
  raiz.style.setProperty("--fonte-textos-personalizada", valores.fonte);
  raiz.style.setProperty("--cor-botoes-personalizada", valores.botoes);
  raiz.style.setProperty("--cor-conteudo-botoes-configurada", valores.botoesTexto);
  raiz.style.setProperty("--cor-textos-configurada", valores.textos);
  raiz.style.setProperty("--cor-titulos-configurada", valores.titulos);
  const fundoTexto = window.matchMedia("(max-width: 600px)").matches
    ? valores.fundoCelularIntermediaria
    : valores.fundoIntermediaria;
  raiz.style.setProperty(
    "--cor-conteudo-botoes-personalizada",
    obterCorComContraste(valores.botoesTexto, valores.botoes),
  );
  raiz.style.setProperty(
    "--cor-textos-personalizada",
    obterCorComContraste(valores.textos, fundoTexto),
  );
  raiz.style.setProperty(
    "--cor-titulos-personalizada",
    obterCorComContraste(valores.titulos, fundoTexto),
  );
  raiz.style.setProperty(
    "--cor-texto-cabecalho-legivel",
    obterCorComContraste(valores.textos, "#f1d9f8"),
  );
  raiz.style.setProperty(
    "--cor-titulo-cabecalho-legivel",
    obterCorComContraste(valores.titulos, "#f1d9f8"),
  );
  raiz.style.setProperty(
    "--cor-link-personalizada-legivel",
    obterCorComContraste(valores.botoes, fundoTexto),
  );
}

aplicarConfiguracoesVisuais(configuracoesVisuaisAtuais);
window.addEventListener("resize", () => {
  aplicarConfiguracoesVisuais(
    visualEmEdicao
      ? lerConfiguracoesVisuaisDoFormulario()
      : configuracoesVisuaisAtuais,
  );
});

function lerConfiguracoesVisuaisDoFormulario() {
  return {
    tipoFiltroFundoPc: document.getElementById("tipo-filtro-fundo-pc").value,
    filtroFundoPc: document.getElementById("cor-filtro-fundo-pc").value,
    opacidadeFiltroFundoPc: Number(
      document.getElementById("intensidade-filtro-fundo-pc").value,
    ),
    tipoFiltroFundoCelular: document.getElementById(
      "tipo-filtro-fundo-celular",
    ).value,
    filtroFundoCelular: document.getElementById("cor-filtro-fundo-celular").value,
    opacidadeFiltroFundoCelular: Number(
      document.getElementById("intensidade-filtro-fundo-celular").value,
    ),
    fundoInicio: document.getElementById("cor-fundo-inicio").value,
    fundoIntermediaria: document.getElementById("cor-fundo-intermediaria").value,
    fundoTransicao2: document.getElementById("cor-fundo-transicao-2").value,
    fundoTransicao3: document.getElementById("cor-fundo-transicao-3").value,
    fundoFim: document.getElementById("cor-fundo-fim").value,
    fundoCelularInicio: document.getElementById("cor-fundo-celular-inicio").value,
    fundoCelularIntermediaria: document.getElementById("cor-fundo-celular-intermediaria").value,
    fundoCelularTransicao2: document.getElementById("cor-fundo-celular-transicao-2").value,
    fundoCelularTransicao3: document.getElementById("cor-fundo-celular-transicao-3").value,
    fundoCelularFim: document.getElementById("cor-fundo-celular-fim").value,
    estiloFundoPc: document.getElementById("estilo-fundo-pc").value,
    estiloFundoCelular: document.getElementById("estilo-fundo-celular").value,
    modoFundoPc: document.getElementById("modo-fundo-pc").value,
    imagemFundoPc: imagemFundoPcSelecionada || "",
    modoFundoCelular: document.getElementById("modo-fundo-celular").value,
    imagemFundoCelular: imagemFundoCelularSelecionada || "",
    fonte: document.getElementById("fonte-textos").value,
    botoes: document.getElementById("cor-botoes").value,
    botoesTexto: document.getElementById("cor-conteudo-botoes").value,
    textos: document.getElementById("cor-textos").value,
    titulos: document.getElementById("cor-titulos").value,
  };
}

function atualizarPreVisualizacaoVisual() {
  if (visualEmEdicao) {
    aplicarConfiguracoesVisuais(lerConfiguracoesVisuaisDoFormulario());
  }
}

function cancelarEdicaoVisual() {
  if (!visualEmEdicao) {
    return;
  }

  const configuracoes = configuracoesVisuaisAntesDaEdicao ||
    configuracoesVisuaisAtuais;

  aplicarConfiguracoesVisuais(configuracoes);
  preencherConfiguracoesVisuais(configuracoes);
  document.getElementById("imagem-fundo-pc").value = "";
  document.getElementById("imagem-fundo-celular").value = "";
  visualEmEdicao = false;
}

function preencherConfiguracoesVisuais(configuracoes = {}) {
  const valores = obterConfiguracoesVisuais(configuracoes);

  document.getElementById("cor-filtro-fundo-pc").value = valores.filtroFundoPc;
  document.getElementById("tipo-filtro-fundo-pc").value =
    valores.tipoFiltroFundoPc || "personalizado";
  document.getElementById("intensidade-filtro-fundo-pc").value =
    valores.opacidadeFiltroFundoPc;
  document.getElementById("cor-filtro-fundo-celular").value =
    valores.filtroFundoCelular;
  document.getElementById("tipo-filtro-fundo-celular").value =
    valores.tipoFiltroFundoCelular || "personalizado";
  document.getElementById("intensidade-filtro-fundo-celular").value =
    valores.opacidadeFiltroFundoCelular;
  document.getElementById("cor-fundo-inicio").value = valores.fundoInicio;
  document.getElementById("cor-fundo-intermediaria").value =
    valores.fundoIntermediaria;
  document.getElementById("cor-fundo-transicao-2").value =
    valores.fundoTransicao2;
  document.getElementById("cor-fundo-transicao-3").value =
    valores.fundoTransicao3;
  document.getElementById("cor-fundo-fim").value = valores.fundoFim;
  document.getElementById("estilo-fundo-pc").value = valores.estiloFundoPc;
  document.getElementById("modo-fundo-pc").value = valores.modoFundoPc;
  document.getElementById("modo-fundo-celular").value = valores.modoFundoCelular;
  document.getElementById("cor-fundo-celular-inicio").value =
    valores.fundoCelularInicio;
  document.getElementById("cor-fundo-celular-intermediaria").value =
    valores.fundoCelularIntermediaria;
  document.getElementById("cor-fundo-celular-transicao-2").value =
    valores.fundoCelularTransicao2;
  document.getElementById("cor-fundo-celular-transicao-3").value =
    valores.fundoCelularTransicao3;
  document.getElementById("cor-fundo-celular-fim").value =
    valores.fundoCelularFim;
  document.getElementById("estilo-fundo-celular").value =
    valores.estiloFundoCelular;
  imagemFundoPcSelecionada = valores.imagemFundoPc || null;
  imagemFundoCelularSelecionada = valores.imagemFundoCelular || null;
  document.getElementById("imagem-fundo-status").textContent =
    imagemFundoPcSelecionada ? "Imagem importada." : "Nenhuma imagem importada.";
  document.getElementById("imagem-fundo-celular-status").textContent =
    imagemFundoCelularSelecionada
      ? "Imagem importada."
      : "Nenhuma imagem importada.";
  document.getElementById("fonte-textos").value = valores.fonte;
  document.getElementById("cor-botoes").value = valores.botoes;
  document.getElementById("cor-conteudo-botoes").value = valores.botoesTexto;
  document.getElementById("cor-textos").value = valores.textos;
  document.getElementById("cor-titulos").value = valores.titulos;
}

let fotoPerfilSelecionada;
let bibliotecaPublicaSelecionada = false;
let perfilFoiCarregado = false;

function atualizarPreviewFotoPerfil(foto) {
  const preview = document.getElementById("foto-perfil-preview");
  const vazio = document.getElementById("foto-perfil-vazia");
  const cabecalho = document.getElementById("foto-perfil-cabecalho");
  const iconeCabecalho = document.getElementById("icone-perfil-cabecalho");

  if (foto) {
    preview.src = foto;
    preview.hidden = false;
    vazio.hidden = true;
    cabecalho.src = foto;
    cabecalho.hidden = false;
    iconeCabecalho.hidden = true;
    return;
  }

  preview.hidden = true;
  vazio.hidden = false;
  cabecalho.hidden = true;
  iconeCabecalho.hidden = false;
}

function lerFotoPerfil(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();

    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = reject;
    leitor.readAsDataURL(arquivo);
  });
}

document.getElementById("imagem-fundo-pc").addEventListener("change", async (evento) => {
  const arquivo = evento.target.files[0];
  const status = document.getElementById("imagem-fundo-status");

  if (!arquivo) {
    return;
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    imagemFundoPcSelecionada = null;
    status.textContent = "A imagem deve ter no máximo 5 MB.";
    evento.target.value = "";
    return;
  }

  try {
    imagemFundoPcSelecionada = await lerFotoPerfil(arquivo);
    status.textContent = "Imagem importada. Salve as alterações para aplicar.";
    atualizarPreVisualizacaoVisual();
  } catch (erro) {
    imagemFundoPcSelecionada = null;
    status.textContent = "Não foi possível importar a imagem.";
  }
});

document
  .getElementById("imagem-fundo-celular")
  .addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];
    const status = document.getElementById("imagem-fundo-celular-status");

    if (!arquivo) {
      return;
    }

    if (arquivo.size > 5 * 1024 * 1024) {
      imagemFundoCelularSelecionada = null;
      status.textContent = "A imagem deve ter no máximo 5 MB.";
      evento.target.value = "";
      return;
    }

    try {
      imagemFundoCelularSelecionada = await lerFotoPerfil(arquivo);
      status.textContent = "Imagem importada. Salve as alterações para aplicar.";
      atualizarPreVisualizacaoVisual();
    } catch (erro) {
      imagemFundoCelularSelecionada = null;
      status.textContent = "Não foi possível importar a imagem.";
    }
  });

function mensagemAmigo(texto, tipo = "") {
  const elemento = document.getElementById("mensagem-amigo");

  elemento.textContent = texto;
  elemento.dataset.tipo = tipo;
}

function atualizarPrivacidade(bibliotecaPublica) {
  bibliotecaPublicaSelecionada = bibliotecaPublica;

  document
    .getElementById("privacidade-publica")
    .setAttribute("aria-pressed", String(bibliotecaPublica));
  document
    .getElementById("privacidade-privada")
    .setAttribute("aria-pressed", String(!bibliotecaPublica));
}

async function salvarPrivacidadeAutomaticamente(bibliotecaPublicaAnterior) {
  const botoes = document.querySelectorAll("[data-privacidade]");

  botoes.forEach((botao) => {
    botao.disabled = true;
  });

  try {
    const resposta = await fetch("/perfil", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        bibliotecaPublica: bibliotecaPublicaSelecionada,
      }),
    });

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      atualizarPrivacidade(bibliotecaPublicaAnterior);
      mensagemAmigo(resultado.erro || "Não foi possível alterar a privacidade.", "erro");
      return;
    }

    mensagemAmigo(
      bibliotecaPublicaSelecionada
        ? "Biblioteca agora pública para seus amigos."
        : "Biblioteca agora privada.",
      "sucesso",
    );
  } catch (erro) {
    atualizarPrivacidade(bibliotecaPublicaAnterior);
    mensagemAmigo("Não foi possível alterar a privacidade.", "erro");
  } finally {
    botoes.forEach((botao) => {
      botao.disabled = false;
    });
  }
}

function formatarAvatarAmigo(amizade) {
  return amizade.fotoPerfil
    ? `<img class="avatar-amigo" src="${amizade.fotoPerfil}" alt="" />`
    : '<span class="avatar-amigo avatar-amigo-vazio"><i class="fa-solid fa-user"></i></span>';
}

function renderizarAmizades(amizades) {
  const solicitacoes = document.getElementById("lista-solicitacoes-amizade");
  const amigos = document.getElementById("lista-amigos");
  const recebidas = amizades.filter(
    (amizade) => amizade.direcao === "recebida" && amizade.status === "pendente",
  );
  const aceitas = amizades.filter((amizade) => amizade.status === "aceita");

  solicitacoes.innerHTML = recebidas.length
    ? recebidas
        .map(
          (amizade) => `
            <div class="item-amizade">
              <div class="identidade-amigo">
                ${formatarAvatarAmigo(amizade)}
                <span>${amizade.nome} (#${amizade.identificadorPublico})</span>
              </div>
              <div class="item-amizade-acoes">
                <button type="button" data-aceitar-amizade="${amizade.id}">Aceitar</button>
                <button type="button" data-recusar-amizade="${amizade.id}">Recusar</button>
              </div>
            </div>
          `,
        )
        .join("")
    : '<p class="lista-vazia">Nenhuma solicitação pendente.</p>';

  amigos.innerHTML = aceitas.length
    ? aceitas
        .map(
          (amizade) => `
            <div class="item-amizade">
              <div class="identidade-amigo">
                ${formatarAvatarAmigo(amizade)}
                <span>${amizade.nome} (#${amizade.identificadorPublico})</span>
              </div>
              <div class="item-amizade-acoes">
                <button type="button" data-ver-biblioteca="${amizade.identificadorPublico}" ${amizade.bibliotecaPublica ? "" : "disabled"}>
                  ${amizade.bibliotecaPublica ? "Ver biblioteca" : "Biblioteca privada"}
                </button>
                <button type="button" data-remover-amizade="${amizade.id}">Remover</button>
              </div>
            </div>
          `,
        )
        .join("")
    : '<p class="lista-vazia">Você ainda não adicionou amigos.</p>';
}

async function carregarAmizades() {
  const resposta = await fetch("/amizades", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  if (resposta.ok) {
    renderizarAmizades(await resposta.json());
  }
}

async function abrirBibliotecaAmigo(identificador) {
  const resposta = await fetch(`/usuarios/${identificador}/biblioteca`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });
  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    mensagemAmigo(resultado.erro || "Não foi possível abrir a biblioteca.", "erro");
    return;
  }

  document.getElementById("titulo-biblioteca-amigo").textContent =
    `Biblioteca de ${resultado.nome}`;
  obrasPublicasAtual = resultado.obras;
  const lista = document.getElementById("lista-biblioteca-amigo");

  lista.innerHTML = resultado.obras.length
    ? resultado.obras
        .map(
          (obra) => {
            const imagem = urlExternaSegura(obterImagemPreferida(obra).principal);

            return `
            <article class="obra-publica" data-publica-obra="${obrasPublicasAtual.indexOf(obra)}" tabindex="0" role="button">
              <div class="obra-publica-imagem">
                ${imagem ? `<img src="${escaparHtml(imagem)}" alt="" loading="lazy" />` : '<i class="fa-solid fa-book"></i>'}
              </div>
              <div>
                <strong>${escaparHtml(obra.title)}</strong>
                <span>${escaparHtml(obra.tipo || "Obra")} · ${escaparHtml(obra.status || "Sem status")}</span>
              </div>
          </article>
          `;
          },
        )
        .join("")
    : '<p class="lista-vazia">Esta biblioteca ainda não possui obras.</p>';

  document.getElementById("popup-biblioteca-amigo").style.display = "flex";
}

function abrirDetalheObraPublica(obra) {
  const progresso = calcularProgresso(obra);
  const imagem = obterImagemPreferida(obra).principal;
  const temporadas = lerConteudoObra(obra.temporadas);
  const volumes = lerConteudoObra(obra.volumes);
  const anime = temporadas.length
    ? `
      <section class="obra-publica-grupo">
        <h3><i class="fa-solid fa-list"></i> Anime</h3>
        <ul class="obra-publica-detalhe-lista">
          ${temporadas
            .map(
              (temporada) =>
                `<li>Temporada ${temporada.numero}: ${temporada.episodios || 0} episódios</li>`,
            )
            .join("")}
        </ul>
      </section>
    `
    : "";
  const manga = volumes.length
    ? `
      <section class="obra-publica-grupo">
        <h3><i class="fa-solid fa-book"></i> Mangá</h3>
        <ul class="obra-publica-detalhe-lista">
          ${volumes
            .map(
              (volume) =>
                `<li>Volume ${volume.numero}: capítulos ${volume.inicio}-${volume.fim}</li>`,
            )
            .join("")}
        </ul>
      </section>
    `
    : "";

  document.getElementById("conteudo-detalhe-obra-publica").innerHTML = `
    <article class="obra-publica-detalhe">
      <h2>${escaparHtml(obra.title)}</h2>
      ${imagem ? `<img class="obra-publica-detalhe-imagem" src="${escaparHtml(imagem)}" alt="" />` : ""}
      <span class="status-card status-${escaparHtml(obra.status || "indefinido")}">${escaparHtml(obra.status || "Sem status")}</span>
      <div class="progresso-texto">Progresso ${progresso.vistos}/${progresso.total}</div>
      <div class="barra-progresso">
        <div class="barra-progresso-preenchida" style="width: ${progresso.total ? (progresso.vistos / progresso.total) * 100 : 0}%"></div>
      </div>
      ${anime}
      ${manga}
    </article>
  `;

  document.getElementById("popup-detalhe-obra-publica").style.display = "flex";
}

async function carregarPerfil() {
  if (perfilFoiCarregado) {
    await carregarAmizades();
    return;
  }

  const resposta = await fetch("/perfil", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  if (!resposta.ok) {
    return;
  }

  const perfil = await resposta.json();
  const configuracoes = perfil.configuracoesVisuais || {};

  document.getElementById("nome-perfil").textContent = perfil.nome;
  document.getElementById("nome-perfil-popup").textContent = perfil.nome;
  document.getElementById("mudar-nick").value = perfil.nome;
  document.getElementById("mudar-email").value = perfil.email;
  document.getElementById("identificador-publico").textContent =
    perfil.identificadorPublico;
  atualizarPrivacidade(perfil.bibliotecaPublica);
  fotoPerfilSelecionada = perfil.fotoPerfil || null;
  atualizarPreviewFotoPerfil(fotoPerfilSelecionada);
  preencherConfiguracoesVisuais(configuracoes);
  configuracoesVisuaisAtuais = obterConfiguracoesVisuais(configuracoes);
  aplicarConfiguracoesVisuais(configuracoes);
  const categoriaSugestoes = document.getElementById("categoria-sugestoes-obras");
  categoriaSugestoes.hidden = !perfil.ehAdmin;
  document.getElementById("secao-sugestoes-obras").hidden = !perfil.ehAdmin;
  if (perfil.ehAdmin) {
    await carregarSugestoesObras();
  }
  perfilFoiCarregado = true;
  await carregarAmizades();
}

async function carregarSugestoesObras() {
  const lista = document.getElementById("lista-sugestoes-obras");
  const resposta = await fetch("/sugestoes-obras", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });
  if (!resposta.ok) {
    const resultado = await resposta.json().catch(() => ({}));
    lista.textContent =
      resultado.erro || "Não foi possível carregar as sugestões.";
    return;
  }
  const sugestoes = await resposta.json();
  lista.innerHTML = "";
  if (!sugestoes.length) {
    lista.textContent = "Nenhuma sugestão recebida.";
    return;
  }
  sugestoes.forEach((sugestao) => {
    const item = document.createElement("article");
    item.className = "sugestao-obra";
    const titulo = document.createElement("strong");
    titulo.textContent = sugestao.dados.titulo;
    const dados = document.createElement("p");
    dados.textContent = `Enviada por ${sugestao.usuarioNome} · ${sugestao.dados.tipo} · ${sugestao.status}`;
    item.append(titulo, dados);
    if (sugestao.mensagemAdmin) {
      const mensagem = document.createElement("p");
      mensagem.textContent = `Motivo: ${sugestao.mensagemAdmin}`;
      item.appendChild(mensagem);
    }
    if (sugestao.status === "pendente") {
      const aceitar = document.createElement("button");
      aceitar.type = "button";
      aceitar.textContent = "Aceitar";
      aceitar.dataset.aceitarSugestao = sugestao.id;
      const recusar = document.createElement("button");
      recusar.type = "button";
      recusar.textContent = "Recusar";
      recusar.dataset.recusarSugestao = sugestao.id;
      item.append(aceitar, recusar);
    }
    lista.appendChild(item);
  });
}

document.addEventListener("click", async (evento) => {
  const aceitar = evento.target.closest("[data-aceitar-sugestao]");
  const recusar = evento.target.closest("[data-recusar-sugestao]");
  const botao = aceitar || recusar;
  if (!botao) return;
  const mensagem = recusar ? window.prompt("Explique o erro da sugestão:") : "";
  if (recusar && !mensagem?.trim()) return;
  botao.disabled = true;
  const resposta = await fetch(`/sugestoes-obras/${botao.dataset[aceitar ? "aceitarSugestao" : "recusarSugestao"]}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({ status: aceitar ? "aceita" : "recusada", mensagem }),
  });
  if (resposta.ok) {
    await carregarSugestoesObras();
    mostrarMensagem(aceitar ? "Obra aprovada no catálogo." : "Sugestão recusada.", "sucesso");
  } else {
    const resultado = await resposta.json().catch(() => ({}));
    mostrarMensagem(resultado.erro || "Não foi possível avaliar a sugestão.", "erro");
    botao.disabled = false;
  }
});

document.getElementById("botao-perfil").addEventListener("click", async () => {
  configuracoesVisuaisAntesDaEdicao = structuredClone(configuracoesVisuaisAtuais);
  visualEmEdicao = true;
  document.getElementById("popup-perfil").style.display = "flex";

  try {
    await carregarPerfil();
  } catch (erro) {
    mostrarMensagem("Não foi possível carregar o perfil.", "erro");
  }
});

document.getElementById("botao-amigos").addEventListener("click", async () => {
  document.getElementById("popup-amigos").style.display = "flex";

  try {
    await carregarPerfil();
  } catch (erro) {
    mensagemAmigo("Não foi possível carregar seus amigos.", "erro");
  }
});

document.getElementById("fechar-perfil").addEventListener("click", () => {
  cancelarEdicaoVisual();
  document.getElementById("popup-perfil").style.display = "none";
});

[
  "tipo-filtro-fundo-pc",
  "cor-filtro-fundo-pc",
  "intensidade-filtro-fundo-pc",
  "tipo-filtro-fundo-celular",
  "cor-filtro-fundo-celular",
  "intensidade-filtro-fundo-celular",
  "cor-fundo-inicio",
  "cor-fundo-intermediaria",
  "cor-fundo-transicao-2",
  "cor-fundo-transicao-3",
  "cor-fundo-fim",
  "cor-fundo-celular-inicio",
  "cor-fundo-celular-intermediaria",
  "cor-fundo-celular-transicao-2",
  "cor-fundo-celular-transicao-3",
  "cor-fundo-celular-fim",
  "estilo-fundo-pc",
  "estilo-fundo-celular",
  "modo-fundo-pc",
  "modo-fundo-celular",
  "fonte-textos",
  "cor-botoes",
  "cor-conteudo-botoes",
  "cor-textos",
  "cor-titulos",
].forEach((id) => {
  document.getElementById(id).addEventListener("input", atualizarPreVisualizacaoVisual);
  document.getElementById(id).addEventListener("change", atualizarPreVisualizacaoVisual);
});

document.getElementById("fechar-amigos").addEventListener("click", () => {
  document.getElementById("popup-amigos").style.display = "none";
});

document.querySelectorAll("[data-privacidade]").forEach((botao) => {
  botao.addEventListener("click", async () => {
    const privacidadeAnterior = bibliotecaPublicaSelecionada;

    atualizarPrivacidade(botao.dataset.privacidade === "publica");
    await salvarPrivacidadeAutomaticamente(privacidadeAnterior);
  });
});

document
  .getElementById("foto-perfil-input")
  .addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];

    if (!arquivo) {
      return;
    }

    if (arquivo.size > 1.5 * 1024 * 1024) {
      document.getElementById("erro-perfil").textContent =
        "Escolha uma foto de até 1,5 MB.";
      evento.target.value = "";
      return;
    }

    fotoPerfilSelecionada = await lerFotoPerfil(arquivo);
    atualizarPreviewFotoPerfil(fotoPerfilSelecionada);
  });

document.getElementById("adicionar-amigo").addEventListener("click", async () => {
  const campo = document.getElementById("id-amigo");
  const identificadorPublico = campo.value.trim();

  mensagemAmigo("");

  try {
    const resposta = await fetch("/amizades", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ identificadorPublico }),
    });
    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      mensagemAmigo(resultado.erro || "Não foi possível enviar a solicitação.", "erro");
      return;
    }

    campo.value = "";
    mensagemAmigo(`Solicitação enviada para ${resultado.nome}.`, "sucesso");
    await carregarAmizades();
  } catch (erro) {
    mensagemAmigo("Não foi possível enviar a solicitação.", "erro");
  }
});

document.getElementById("fechar-biblioteca-amigo").addEventListener("click", () => {
  document.getElementById("popup-biblioteca-amigo").style.display = "none";
});

document
  .getElementById("fechar-detalhe-obra-publica")
  .addEventListener("click", () => {
    document.getElementById("popup-detalhe-obra-publica").style.display = "none";
  });

document.getElementById("fechar-lista-itens").addEventListener("click", () => {
  fecharListaItens();
});

document.addEventListener("click", async (evento) => {
  const aceitar = evento.target.closest("[data-aceitar-amizade]");
  const recusar = evento.target.closest("[data-recusar-amizade]");
  const remover = evento.target.closest("[data-remover-amizade]");
  const verBiblioteca = evento.target.closest("[data-ver-biblioteca]");
  const obraPublica = evento.target.closest("[data-publica-obra]");

  if (obraPublica) {
    abrirDetalheObraPublica(
      obrasPublicasAtual[Number(obraPublica.dataset.publicaObra)],
    );
    return;
  }

  if (verBiblioteca) {
    await abrirBibliotecaAmigo(verBiblioteca.dataset.verBiblioteca);
    return;
  }

  const acao = aceitar || recusar;

  if (acao) {
    const status = aceitar ? "aceita" : "recusada";
    const resposta = await fetch(`/amizades/${acao.dataset[aceitar ? "aceitarAmizade" : "recusarAmizade"]}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ status }),
    });

    if (resposta.ok) {
      await carregarAmizades();
    }

    return;
  }

  if (remover) {
    const resposta = await fetch(`/amizades/${remover.dataset.removerAmizade}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (resposta.ok) {
      await carregarAmizades();
    }
  }
});

document.getElementById("restaurar-visuais").addEventListener("click", () => {
  const padroesVisuais = lerPadroesVisuaisDoCss();

  preencherConfiguracoesVisuais(padroesVisuais);
  aplicarConfiguracoesVisuais(padroesVisuais);
  mostrarMensagem("Visuais restaurados. Clique em Salvar alterações para manter.", "sucesso");
});

document.getElementById("remover-filtros-fundo").addEventListener("click", () => {
  document.getElementById("tipo-filtro-fundo-pc").value = "nenhum";
  document.getElementById("intensidade-filtro-fundo-pc").value = "0";
  document.getElementById("tipo-filtro-fundo-celular").value = "nenhum";
  document.getElementById("intensidade-filtro-fundo-celular").value = "0";
  atualizarPreVisualizacaoVisual();
});

document.getElementById("salvar-perfil").addEventListener("click", async () => {
  const erro = document.getElementById("erro-perfil");
  const novaSenha = document.getElementById("nova-senha").value;
  const senhaAtual = document.getElementById("senha-atual").value;
  const confirmarNovaSenha = document.getElementById(
    "confirmar-nova-senha",
  ).value;

  erro.textContent = "";

  if (novaSenha !== confirmarNovaSenha) {
    erro.textContent = "As novas senhas não conferem.";
    return;
  }

  const configuracoesVisuais = lerConfiguracoesVisuaisDoFormulario();
  const botao = document.getElementById("salvar-perfil");

  botao.disabled = true;

  try {
    const resposta = await fetch("/perfil", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        nome: document.getElementById("mudar-nick").value,
        email: document.getElementById("mudar-email").value,
        senhaAtual,
        novaSenha,
        bibliotecaPublica: bibliotecaPublicaSelecionada,
        fotoPerfil: fotoPerfilSelecionada,
        configuracoesVisuais,
      }),
    });
    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      erro.textContent = resultado.erro || "Não foi possível salvar o perfil.";
      return;
    }

    localStorage.setItem("nomeUsuario", resultado.nome);
    document.getElementById("nome-perfil").textContent = resultado.nome;
    document.getElementById("nome-perfil-popup").textContent = resultado.nome;
    document.getElementById("identificador-publico").textContent =
      resultado.identificadorPublico;
    fotoPerfilSelecionada = resultado.fotoPerfil || null;
    atualizarPreviewFotoPerfil(fotoPerfilSelecionada);
    document.getElementById("senha-atual").value = "";
    document.getElementById("nova-senha").value = "";
    document.getElementById("confirmar-nova-senha").value = "";
    aplicarConfiguracoesVisuais(resultado.configuracoesVisuais);
    configuracoesVisuaisAtuais = obterConfiguracoesVisuais(
      resultado.configuracoesVisuais,
    );
    configuracoesVisuaisAntesDaEdicao = structuredClone(configuracoesVisuaisAtuais);
    visualEmEdicao = false;
    document.getElementById("popup-perfil").style.display = "none";
    await carregarObras(false);
    mostrarMensagem("Perfil salvo com sucesso!", "sucesso");
  } catch (erroRequisicao) {
    erro.textContent = "Não foi possível salvar o perfil.";
  } finally {
    botao.disabled = false;
  }
});

carregarPerfil().catch(() => {});
carregarConfiguracoesCardsDoServidor();
sincronizarInscricaoPushComControle().catch(() => {});

const popupExclusao = document.getElementById("popup-confirmar-exclusao");

document.getElementById("cancelar-exclusao").addEventListener("click", () => {
  popupExclusao.hidden = true;

  popupExclusao.style.display = "none";
});

document
  .getElementById("confirmar-exclusao")
  .addEventListener("click", async () => {
    const id = popupExclusao.dataset.id;

    const resposta = await fetch(`/obras/${id}`, {
      method: "DELETE",

      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!resposta.ok) {
      mostrarMensagem("Não foi possível excluir a obra.", "erro");

      return;
    }

    popupExclusao.hidden = true;

    popupExclusao.style.display = "none";

    await carregarObras();

    mostrarMensagem("Obra excluída com sucesso!", "sucesso");
  });

function criarTemporadasCatalogo(episodios) {
  return episodios.map((quantidade, indice) => ({
    numero: indice + 1,
    episodios: quantidade,
    inicio: 1,
    vistos: [],
  }));
}

function criarVolumesCatalogo(quantidade, capitulos) {
  const volumes = [];
  const porVolume = Math.floor(capitulos / quantidade);
  let inicio = 1;

  for (let indice = 0; indice < quantidade; indice++) {
    const fim = indice === quantidade - 1
      ? capitulos
      : inicio + porVolume - 1;

    volumes.push({
      numero: indice + 1,
      inicio,
      fim,
      vistos: [],
    });

    inicio = fim + 1;
  }

  return volumes;
}

const catalogoObras = [
  {
    titulo: "Naruto Clássico",
    titulosAlternativos: ["Naruto"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/13/17405.jpg",
    temporadas: criarTemporadasCatalogo([57, 43, 41, 42, 37]),
    volumes: criarVolumesCatalogo(27, 244),
  },
  {
    titulo: "One Piece",
    titulosAlternativos: ["ワンピース"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/6/73245.jpg",
    temporadas: criarTemporadasCatalogo([61, 16, 14, 38, 30, 52, 45, 59, 61, 50]),
    volumes: criarVolumesCatalogo(111, 1122),
  },
  {
    titulo: "Dragon Ball Z",
    titulosAlternativos: ["DBZ"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1277/142022.jpg",
    temporadas: criarTemporadasCatalogo([39, 35, 33, 32, 26, 29, 38, 32, 27]),
    volumes: criarVolumesCatalogo(26, 325),
  },
  {
    titulo: "Attack on Titan",
    titulosAlternativos: ["Shingeki no Kyojin"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/10/47347.jpg",
    temporadas: criarTemporadasCatalogo([25, 12, 22, 30]),
    volumes: criarVolumesCatalogo(34, 139),
  },
  {
    titulo: "Demon Slayer",
    titulosAlternativos: ["Kimetsu no Yaiba"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1286/99889.jpg",
    temporadas: criarTemporadasCatalogo([26, 7, 11, 11]),
    volumes: criarVolumesCatalogo(23, 205),
  },
  {
    titulo: "My Hero Academia",
    titulosAlternativos: ["Boku no Hero Academia"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/10/78745.jpg",
    temporadas: criarTemporadasCatalogo([13, 25, 25, 25, 25, 25, 25]),
    volumes: criarVolumesCatalogo(42, 430),
  },
  {
    titulo: "Jujutsu Kaisen",
    titulosAlternativos: ["Sorcery Fight"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1171/109222.jpg",
    temporadas: criarTemporadasCatalogo([24, 23]),
    volumes: criarVolumesCatalogo(30, 271),
  },
  {
    titulo: "Fullmetal Alchemist: Brotherhood",
    titulosAlternativos: ["FMAB", "Hagane no Renkinjutsushi"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1223/96541.jpg",
    temporadas: criarTemporadasCatalogo([64]),
    volumes: criarVolumesCatalogo(27, 108),
  },
  {
    titulo: "Death Note",
    titulosAlternativos: ["Desu Noto"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/9/9453.jpg",
    temporadas: criarTemporadasCatalogo([37]),
    volumes: criarVolumesCatalogo(12, 108),
  },
  {
    titulo: "Hunter x Hunter",
    titulosAlternativos: ["HUNTER×HUNTER"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1337/99013.jpg",
    temporadas: criarTemporadasCatalogo([148]),
    volumes: criarVolumesCatalogo(37, 400),
  },
  {
    titulo: "Bleach",
    titulosAlternativos: ["Burīchi"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/3/40451.jpg",
    temporadas: criarTemporadasCatalogo([366]),
    volumes: criarVolumesCatalogo(74, 686),
  },
  {
    titulo: "Tokyo Ghoul",
    titulosAlternativos: ["Toukyou Kushu"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1498/134018.jpg",
    temporadas: criarTemporadasCatalogo([12, 12, 12, 12]),
    volumes: criarVolumesCatalogo(14, 143),
  },
  {
    titulo: "One Punch Man",
    titulosAlternativos: ["OPM"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/12/76049.jpg",
    temporadas: criarTemporadasCatalogo([12, 12]),
    volumes: criarVolumesCatalogo(32, 250),
  },
  {
    titulo: "Sword Art Online",
    titulosAlternativos: ["SAO"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/11/39717.jpg",
    temporadas: criarTemporadasCatalogo([25, 24, 24, 25]),
    volumes: criarVolumesCatalogo(27, 120),
  },
  {
    titulo: "JoJo's Bizarre Adventure",
    titulosAlternativos: ["JoJo no Kimyou na Bouken"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/3/40409.jpg",
    temporadas: criarTemporadasCatalogo([26, 48, 39, 39, 38, 38]),
    volumes: criarVolumesCatalogo(137, 950),
  },
  {
    titulo: "Sailor Moon",
    titulosAlternativos: ["Bishoujo Senshi Sailor Moon"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/11/67107.jpg",
    temporadas: criarTemporadasCatalogo([46, 43, 38, 39, 34]),
    volumes: criarVolumesCatalogo(18, 52),
  },
  {
    titulo: "Yu Yu Hakusho",
    titulosAlternativos: ["Yuu☆Yuu☆Hakusho"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1228/111372.jpg",
    temporadas: criarTemporadasCatalogo([112]),
    volumes: criarVolumesCatalogo(19, 175),
  },
  {
    titulo: "Neon Genesis Evangelion",
    titulosAlternativos: ["Evangelion", "NGE"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1314/108941.jpg",
    temporadas: criarTemporadasCatalogo([26]),
    volumes: criarVolumesCatalogo(14, 96),
  },
  {
    titulo: "Fairy Tail",
    titulosAlternativos: ["Fearī Teiru"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/5/18179.jpg",
    temporadas: criarTemporadasCatalogo([175, 102, 51]),
    volumes: criarVolumesCatalogo(63, 545),
  },
  {
    titulo: "Diários de uma Apotecária",
    titulosAlternativos: ["Kusuriya no Hitorigoto", "The Apothecary Diaries"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1706/138033.jpg",
    temporadas: criarTemporadasCatalogo([24, 24]),
    volumes: criarVolumesCatalogo(14, 78),
  },
  {
    titulo: "Black Clover",
    titulosAlternativos: ["Burakku Kurōbā"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1239/104931.jpg",
    temporadas: criarTemporadasCatalogo([51, 19, 20, 19]),
    volumes: criarVolumesCatalogo(36, 380),
  },
  {
    titulo: "Spy x Family",
    titulosAlternativos: ["Spy Family", "Spica"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1908/126494.jpg",
    temporadas: criarTemporadasCatalogo([12, 12, 13]),
    volumes: criarVolumesCatalogo(15, 105),
  },
  {
    titulo: "Chainsaw Man",
    titulosAlternativos: ["C SM", "Denji"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1792/138022.jpg",
    temporadas: criarTemporadasCatalogo([12]),
    volumes: criarVolumesCatalogo(19, 195),
  },
  {
    titulo: "Dr. Stone",
    titulosAlternativos: ["Doctor Stone"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1171/109222.jpg",
    temporadas: criarTemporadasCatalogo([24, 11, 22]),
    volumes: criarVolumesCatalogo(26, 232),
  },
  {
    titulo: "Mob Psycho 100",
    titulosAlternativos: ["Mobu Psycho 100"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/11/133195.jpg",
    temporadas: criarTemporadasCatalogo([12, 13, 12]),
    volumes: criarVolumesCatalogo(16, 116),
  },
  {
    titulo: "Vinland Saga",
    titulosAlternativos: ["Vinrando Saga"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1357/109602.jpg",
    temporadas: criarTemporadasCatalogo([24, 24]),
    volumes: criarVolumesCatalogo(28, 216),
  },
  {
    titulo: "Fire Force",
    titulosAlternativos: ["Enen no Shouboutai"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1089/106884.jpg",
    temporadas: criarTemporadasCatalogo([24, 24, 12]),
    volumes: criarVolumesCatalogo(34, 340),
  },
  {
    titulo: "Re:Zero",
    titulosAlternativos: ["Re:Zero kara Hajimeru Isekai Seikatsu", "Starting Life in Another World"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1171/109222.jpg",
    temporadas: criarTemporadasCatalogo([25, 12, 16]),
    volumes: criarVolumesCatalogo(12, 60),
  },
  {
    titulo: "The Promised Neverland",
    titulosAlternativos: ["Yakusoku no Neverland", "Neverland"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1357/108941.jpg",
    temporadas: criarTemporadasCatalogo([12, 11]),
    volumes: criarVolumesCatalogo(20, 181),
  },
  {
    titulo: "Naruto Shippuden",
    titulosAlternativos: ["Naruto: Shippuuden", "Naruto Shipuden"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1660/109645.jpg",
    temporadas: criarTemporadasCatalogo([32, 35, 39, 46, 44, 22, 37, 53, 24, 47, 55]),
    volumes: criarVolumesCatalogo(72, 700),
  },
  {
    titulo: "Kaguya-sama: Love is War",
    titulosAlternativos: ["Kaguya-sama wa Kokurasetai", "Kaguya"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1451/114840.jpg",
    temporadas: criarTemporadasCatalogo([12, 12, 13]),
    volumes: criarVolumesCatalogo(28, 278),
  },
  {
    titulo: "Steins;Gate",
    titulosAlternativos: ["Steins Gate"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/758/92515.jpg",
    temporadas: criarTemporadasCatalogo([24]),
    volumes: criarVolumesCatalogo(3, 30),
  },
  {
    titulo: "Code Geass",
    titulosAlternativos: ["Code Geass: Hangyaku no Lelouch", "Lelouch of the Rebellion"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/5/8067.jpg",
    temporadas: criarTemporadasCatalogo([25, 25]),
    volumes: criarVolumesCatalogo(8, 60),
  },
  {
    titulo: "Frieren: Beyond Journey's End",
    titulosAlternativos: ["Sousou no Frieren", "Frieren"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1015/138006.jpg",
    temporadas: criarTemporadasCatalogo([28]),
    volumes: criarVolumesCatalogo(14, 140),
  },
  {
    titulo: "Solo Leveling",
    titulosAlternativos: ["Ore dake Level Up na Ken"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1801/142390.jpg",
    temporadas: criarTemporadasCatalogo([12, 13]),
    volumes: criarVolumesCatalogo(14, 202),
  },
  {
    titulo: "The Beginning After the End",
    titulosAlternativos: ["TBATE"],
    tipo: "manga",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/manga/2/258006.jpg",
    temporadas: [],
    volumes: criarVolumesCatalogo(12, 220),
  },
  {
    titulo: "Blue Lock",
    titulosAlternativos: ["Burū Rokku"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1647/138731.jpg",
    temporadas: criarTemporadasCatalogo([24, 14]),
    volumes: criarVolumesCatalogo(30, 275),
  },
  {
    titulo: "Haikyuu!!",
    titulosAlternativos: ["Haikyu!!"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/7/76014.jpg",
    temporadas: criarTemporadasCatalogo([25, 25, 10, 25]),
    volumes: criarVolumesCatalogo(45, 402),
  },
  {
    titulo: "Tokyo Revengers",
    titulosAlternativos: ["Tokyo卍Revengers"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1703/132855.jpg",
    temporadas: criarTemporadasCatalogo([24, 13, 13]),
    volumes: criarVolumesCatalogo(30, 278),
  },
  {
    titulo: "The Seven Deadly Sins",
    titulosAlternativos: ["Nanatsu no Taizai"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/8/65409.jpg",
    temporadas: criarTemporadasCatalogo([24, 24, 24, 24, 24]),
    volumes: criarVolumesCatalogo(41, 342),
  },
  {
    titulo: "Black Butler",
    titulosAlternativos: ["Kuroshitsuji"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/9/75137.jpg",
    temporadas: criarTemporadasCatalogo([24, 12, 10, 11]),
    volumes: criarVolumesCatalogo(34, 210),
  },
  {
    titulo: "Fairy Tail: 100 Years Quest",
    titulosAlternativos: ["Fairy Tail 100 Years Quest"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1175/143167.jpg",
    temporadas: criarTemporadasCatalogo([25]),
    volumes: criarVolumesCatalogo(20, 190),
  },
  {
    titulo: "Mushoku Tensei",
    titulosAlternativos: ["Mushoku Tensei: Isekai Ittara Honki Dasu"],
    tipo: "ambos",
    status: "lancando",
    imagem: "https://cdn.myanimelist.net/images/anime/1020/117168.jpg",
    temporadas: criarTemporadasCatalogo([11, 12, 12, 12]),
    volumes: criarVolumesCatalogo(20, 120),
  },
  {
    titulo: "Delicious in Dungeon",
    titulosAlternativos: ["Dungeon Meshi"],
    tipo: "ambos",
    status: "completa",
    imagem: "https://cdn.myanimelist.net/images/anime/1711/141065.jpg",
    temporadas: criarTemporadasCatalogo([24]),
    volumes: criarVolumesCatalogo(14, 97),
  },
];

const popupObterObra = document.getElementById("popup-obter-obra");
const telaPesquisaCatalogo = document.getElementById("tela-pesquisa-catalogo");
const telaDetalheCatalogo = document.getElementById("tela-detalhe-catalogo");
const buscaCatalogoObras = document.getElementById("buscar-catalogo-obras");
const resultadosCatalogoObras = document.getElementById("resultados-catalogo-obras");
const previsaoCatalogoObra = document.getElementById("previsao-catalogo-obra");
const escolhaProgressoCatalogo = document.getElementById("escolha-progresso-catalogo");
const erroCatalogoObras = document.getElementById("erro-catalogo-obras");
const cancelarDetalheCatalogo = document.getElementById("cancelar-detalhe-catalogo");
let obraCatalogoSelecionada = null;

function obterImagemCatalogoFallback(titulo) {
  const texto = String(titulo || "Obra").replace(/[<>&'"]/g, (caractere) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  }[caractere]));
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320">
      <rect width="240" height="320" fill="#dce7ea"/>
      <rect x="18" y="18" width="204" height="284" rx="12" fill="#ffffff" fill-opacity=".72"/>
      <text x="120" y="145" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="bold" fill="#344356">${texto}</text>
      <text x="120" y="178" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="#69717b">Imagem indisponível</text>
    </svg>
  `)}`;
}

function configurarImagemCatalogo(imagem, titulo, url) {
  const fallback = obterImagemCatalogoFallback(titulo);

  imagem.src = fallback;
  imagem.referrerPolicy = "no-referrer";

  const teste = new Image();
  teste.referrerPolicy = "no-referrer";
  teste.onload = () => {
    imagem.src = url;
  };
  teste.onerror = () => {
    imagem.src = fallback;
  };
  teste.src = url;
}

function resumoCatalogo(obra) {
  const episodios = obra.temporadas.reduce(
    (total, temporada) => total + temporada.episodios,
    0,
  );
  const capitulos = obra.volumes.reduce(
    (total, volume) => total + volume.fim - volume.inicio + 1,
    0,
  );

  return `${obra.temporadas.length} temporadas · ${episodios} episódios · ${obra.volumes.length} volumes · ${capitulos} capítulos`;
}

function renderizarResultadosCatalogo() {
  const termo = normalizarTexto(buscaCatalogoObras.value.trim());
  const resultados = catalogoObras.filter((obra) =>
    [obra.titulo, ...obra.titulosAlternativos].some((titulo) =>
      normalizarTexto(titulo).includes(termo),
    ),
  );

  resultadosCatalogoObras.innerHTML = resultados.length
    ? ""
    : "<p>Nenhuma obra encontrada no catálogo.</p>";

  resultados.forEach((obra) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "resultado-catalogo-obra";
    botao.innerHTML = `
      <img src="${obra.imagem}" referrerpolicy="no-referrer" alt="">
      <span><strong>${obra.titulo}</strong><small>${resumoCatalogo(obra)}</small></span>
    `;
    const imagem = botao.querySelector("img");
    configurarImagemCatalogo(imagem, obra.titulo, obra.imagem);
    botao.addEventListener("click", () => selecionarObraCatalogo(obra));
    resultadosCatalogoObras.appendChild(botao);
  });
}

function selecionarObraCatalogo(obra) {
  obraCatalogoSelecionada = obra;
  telaPesquisaCatalogo.hidden = true;
  telaDetalheCatalogo.hidden = false;
  erroCatalogoObras.textContent = "";
  previsaoCatalogoObra.innerHTML = `
    <img src="${obra.imagem}" referrerpolicy="no-referrer" alt="Capa de ${obra.titulo}">
    <div>
      <h3>${obra.titulo}</h3>
      <p>${resumoCatalogo(obra)}</p>
      <p>Escolha abaixo o que já foi acompanhado para criar o card com o progresso certo.</p>
    </div>
  `;
  const imagem = previsaoCatalogoObra.querySelector("img");
  configurarImagemCatalogo(imagem, obra.titulo, obra.imagem);
}

function preencherProgressoCatalogo(obra, escolha) {
  const copiarTemporadas = structuredClone(obra.temporadas);
  const copiarVolumes = structuredClone(obra.volumes);
  const marcarAnime = escolha === "toda" || escolha === "anime";
  const marcarManga = escolha === "toda" || escolha === "manga";

  copiarTemporadas.forEach((temporada) => {
    if (marcarAnime) {
      temporada.vistos = Array.from(
        { length: temporada.episodios },
        (_, indice) => temporada.inicio + indice,
      );
    }
  });

  copiarVolumes.forEach((volume) => {
    if (marcarManga) {
      volume.vistos = Array.from(
        { length: volume.fim - volume.inicio + 1 },
        (_, indice) => volume.inicio + indice,
      );
    }
  });

  return { temporadas: copiarTemporadas, volumes: copiarVolumes };
}

document.getElementById("botao-obter-obra").addEventListener("click", () => {
  popupObterObra.style.display = "flex";
  buscaCatalogoObras.value = "";
  obraCatalogoSelecionada = null;
  telaPesquisaCatalogo.hidden = false;
  telaDetalheCatalogo.hidden = true;
  erroCatalogoObras.textContent = "";
  renderizarResultadosCatalogo();
  fetch("/catalogo-obras", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
    .then((resposta) => (resposta.ok ? resposta.json() : []))
    .then((obras) => {
      if (Array.isArray(obras)) {
        obras.forEach((obra) => {
          if (!catalogoObras.some((existente) => existente.titulo === obra.titulo)) {
            catalogoObras.push({
              titulo: obra.titulo,
              titulosAlternativos: obra.titulosAlternativos || [],
              tipo: obra.tipo,
              status: obra.status,
              imagem: obra.imagem || obra.imagemArquivo || "",
              imagemArquivo: obra.imagemArquivo || null,
              imagemPreferencia: obra.imagemPreferencia || "url",
              linkLeitura: obra.linkLeitura || null,
              linksLeitura: obra.linksLeitura || [],
              temporadas: obra.temporadas || [],
              capitulos: obra.capitulos || null,
              volumes: obra.volumes || [],
            });
          }
        });
        renderizarResultadosCatalogo();
      }
    })
    .catch(() => {
      erroCatalogoObras.textContent = "Não foi possível carregar as sugestões aprovadas.";
    });
  buscaCatalogoObras.focus();
});

document.getElementById("sugerir-obra").addEventListener("click", () => {
  popupObterObra.style.display = "none";
  modoFormularioCriacao = "sugerir";
  popupCriar.querySelector("h2").textContent = "Sugerir obra";
  formCriar.querySelector('button[type="submit"]').textContent = "Enviar sugestão";
  popupCriar.style.display = "flex";
});

document.getElementById("fechar-obter-obra").addEventListener("click", () => {
  popupObterObra.style.display = "none";
});

cancelarDetalheCatalogo.addEventListener("click", () => {
  obraCatalogoSelecionada = null;
  telaDetalheCatalogo.hidden = true;
  telaPesquisaCatalogo.hidden = false;
  erroCatalogoObras.textContent = "";
  buscaCatalogoObras.focus();
});

buscaCatalogoObras.addEventListener("input", renderizarResultadosCatalogo);

document.querySelectorAll("[data-progresso-catalogo]").forEach((botao) => {
  botao.addEventListener("click", async () => {
    if (!obraCatalogoSelecionada) {
      return;
    }

    const obraExistente = obrasCarregadas.some(
      (obra) => normalizarTexto(obra.title) === normalizarTexto(obraCatalogoSelecionada.titulo),
    );

    if (obraExistente) {
      erroCatalogoObras.textContent = "Essa obra já está na sua biblioteca.";
      return;
    }

    const progresso = preencherProgressoCatalogo(
      obraCatalogoSelecionada,
      botao.dataset.progressoCatalogo,
    );

    botao.disabled = true;
    erroCatalogoObras.textContent = "";

    try {
      const resposta = await fetch("/obras", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          title: obraCatalogoSelecionada.titulo,
          tipo: obraCatalogoSelecionada.tipo,
          status: obraCatalogoSelecionada.status,
          imagem: obraCatalogoSelecionada.imagem,
          imagem_arquivo: obraCatalogoSelecionada.imagemArquivo || null,
          imagem_preferencia: obraCatalogoSelecionada.imagemPreferencia || "url",
          link_leitura: obraCatalogoSelecionada.linkLeitura || null,
          link_leituras: obraCatalogoSelecionada.linksLeitura || [],
          temporadas: progresso.temporadas,
          capitulos: obraCatalogoSelecionada.capitulos || null,
          volumes: progresso.volumes,
          titulos_alternativos: obraCatalogoSelecionada.titulosAlternativos,
          titulo_exibicao: "principal",
        }),
      });

      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(resultado.erro || "Não foi possível obter a obra.");
      }

      popupObterObra.style.display = "none";
      await carregarObras();
      mostrarMensagem("Obra adicionada à biblioteca!", "sucesso");
    } catch (erro) {
      erroCatalogoObras.textContent = erro.message;
    } finally {
      botao.disabled = false;
    }
  });
});
