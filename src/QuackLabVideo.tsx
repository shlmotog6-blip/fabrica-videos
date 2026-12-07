import React from "react";
import {AbsoluteFill, Sequence} from "remotion";

// ------------------------------------------------------------------
// Componentes prontos do projeto (nada é desenhado aqui dentro).
// Se algum export estiver em outro arquivo, ajuste só estas 3 linhas.
// ------------------------------------------------------------------
import {MascoteQuackLab} from "./MascoteQuackLab";
import {FundoCinemaQuackLab} from "./QuackLabThemes";
import {
  TopBarQuackLab,
  BadgeMarcaIA,
  LegendaCinema,
  EfeitoCascataTokens,
  EfeitoCaosTecnico,
  BentoQuotaAlert,
  BentoComparativo,
  BentoGitHubCard,
  BentoRedeChips,
  BentoTerminalLive,
  BentoProdutoQuackLab,
} from "./QuackLabArsenal";

// ============================================================
// QuackLabVideo.tsx | @quacklab.ia | 1080x1920 | 30fps | 1350 frames
// ============================================================

// false = números conferidos em fontes públicas (padrão).
// true  = textos e números exatamente como no roteiro original.
const USAR_DADOS_ORIGINAIS: boolean = false;

const DADOS = USAR_DADOS_ORIGINAIS
  ? {
      badgeProvedores: "59 PROVEDORES GRÁTIS",
      descricaoRepo: "Roteador aberto que unifica FreeLLMAPI e modelos gratuitos numa chave local",
      topoRede: "COTA AGREGADA GRATUITA",
      numeroRede: "11,7 BILHÕES",
      cap4: "Ele junta quase trezentos modelos abertos e soma mais de onze bilhões de tokens grátis!",
      dest4: "onze bilhões de tokens grátis!",
      tituloTerminal: "omniroute --start",
      linhasTerminal: [
        "$ npx omniroute@latest",
        "✔ 59 provedores conectados",
        "✔ Failover automático ativo",
        "✔ Custo atual: R$ 0,00",
      ],
      precoAssinaturas: "R$ 310+/mês",
      cap6: "Sem cartão de crédito e sem precisar pagar mensalidade cara!",
      dest6: "sem precisar pagar",
    }
  : {
      badgeProvedores: "47 PROVEDORES GRÁTIS",
      descricaoRepo: "Roteador open source (MIT) que reúne centenas de provedores de IA numa única chave local",
      topoRede: "PROVEDORES DE IA EM UM SÓ ENDPOINT",
      numeroRede: "412 PROVEDORES",
      cap4: "Ele junta mais de quatrocentos provedores de IA num endpoint só, e vários têm cota grátis!",
      dest4: "vários têm cota grátis!",
      tituloTerminal: "omniroute",
      linhasTerminal: [
        "$ npm install -g omniroute",
        "$ omniroute",
        "# endpoint local: http://localhost:20128/v1",
        "# model: auto (failover automático entre provedores)",
      ],
      precoAssinaturas: "R$ 209,90/mês",
      cap6: "Sem precisar pagar mensalidade cara: o roteador é grátis e open source!",
      dest6: "Sem precisar pagar",
    };

/* ------------------------- camadas de layout ------------------------- */
// Área central dos cards Bento: top 195, left 55, right 55, zIndex 20.
const AreaCentral: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: "absolute", top: 195, left: 55, right: 55, zIndex: 20}}>{children}</div>
);

const LinhaBadges: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{display: "flex", flexDirection: "row", justifyContent: "center", gap: 24, marginTop: 24}}>
    {children}
  </div>
);

// Legenda na base: bottom 395.
const BaseLegenda: React.FC<{texto: string; destaque: string}> = ({texto, destaque}) => (
  <div style={{position: "absolute", left: 0, right: 0, bottom: 395, zIndex: 30}}>
    <LegendaCinema texto={texto} destaque={destaque} />
  </div>
);

/* ------------------------- cenas ------------------------- */

// Cena 1 (0–120) | dor: janela esgotada
const Cena1: React.FC = () => (
  <AbsoluteFill>
    <EfeitoCascataTokens textoEtiqueta="-50 TOKENS" />
    <AreaCentral>
      <BentoQuotaAlert titulo="JANELA DE 5H ESGOTADA" subtitulo="Claude e ChatGPT travando no meio da tarefa" />
      <LinhaBadges>
        <BadgeMarcaIA marca="claude" subtexto="TRAVADO" />
        <BadgeMarcaIA marca="chatgpt" subtexto="LIMITE" />
      </LinhaBadges>
    </AreaCentral>
    <MascoteQuackLab personagem="pato_novato" posicao="centro" />
    <BaseLegenda texto="Não dá! Eu abro a IA pra trabalhar e a janela trava em cascata!" destaque="trava em cascata!" />
  </AbsoluteFill>
);

// Cena 2 (120–240) | dor: dois planos pagos
const Cena2: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoComparativo
        itemA="Claude Pro (Mensal)"
        precoA="R$ 110,00"
        itemB="ChatGPT Plus (Mensal)"
        precoB="R$ 99,90"
        modoDoisPagos={true}
      />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_novato" posicao="centro" />
    <BaseLegenda texto="E pra não travar você precisa pagar mais de duzentos reais todo mês!" destaque="duzentos reais todo mês!" />
  </AbsoluteFill>
);

// Cena 3 (240–420) | solução: repositório
const Cena3: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BadgeMarcaIA marca="github" subtexto="REPOSITÓRIO ANTAGONISTA" />
      <div style={{marginTop: 24}}>
        <BentoGitHubCard repo="cheaper-inference / OmniRoute" badge={DADOS.badgeProvedores} descricao={DADOS.descricaoRepo} />
      </div>
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="Você tá pagando assinatura à toa, novato. Olha esse roteador aberto no GitHub!" destaque="roteador aberto no GitHub!" />
  </AbsoluteFill>
);

// Cena 4 (420–570) | solução: rede de provedores
const Cena4: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoRedeChips topo={DADOS.topoRede} numero={DADOS.numeroRede} chips={["DEEPSEEK", "QWEN", "LLAMA", "MISTRAL"]} />
      <LinhaBadges>
        <BadgeMarcaIA marca="deepseek" />
        <BadgeMarcaIA marca="gemini" />
      </LinhaBadges>
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto={DADOS.cap4} destaque={DADOS.dest4} />
  </AbsoluteFill>
);

// Cena 5 (570–720) | solução: terminal
const Cena5: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoTerminalLive titulo={DADOS.tituloTerminal} linhas={DADOS.linhasTerminal} />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="Ele troca de servidor sozinho quando um acaba, rodando direto no seu PC!" destaque="troca de servidor sozinho" />
  </AbsoluteFill>
);

// Cena 6 (720–840) | solução: comparativo de custo
const Cena6: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoComparativo itemA="Assinaturas Pagas" precoA={DADOS.precoAssinaturas} itemB="OmniRoute Aberto" precoB="R$ 0,00" />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto={DADOS.cap6} destaque={DADOS.dest6} />
  </AbsoluteFill>
);

// Cena 7 (840–1020) | dor: confusão técnica
const Cena7: React.FC = () => (
  <AbsoluteFill>
    <EfeitoCaosTecnico />
    <AreaCentral>
      <BentoQuotaAlert titulo="CONFIGURAÇÃO TÉCNICA" subtitulo="Node.js, portas locais, chaves API e Skills" />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_novato" posicao="esquerda" />
    <BaseLegenda texto="Calma aí... Node, servidor local, API Key, Skills... eu já tô ficando até confuso!" destaque="ficando até confuso!" />
  </AbsoluteFill>
);

// Cena 8 (1020–1350) | CTA
const Cena8: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoProdutoQuackLab
        titulo="Guia QuackLab: IA na Prática"
        itens={["Passo a passo em 60 segundos", "Ordem exata sem enrolação", "Comandos prontos pra colar"]}
        palavraChave="LABS"
      />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="Relaxa, novato. Deixa que a QuackLab faz tudo! Comenta LABS aqui embaixo ou clica no link da bio!" destaque="Comenta LABS" />
  </AbsoluteFill>
);

/* ------------------------- composição final (1350 frames) ------------------------- */
export const QuackLabVideo: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* Fundo: matrix-cyber até o frame 239, blocos-cripto a partir do 240 */}
      <Sequence from={0} durationInFrames={240}>
        <FundoCinemaQuackLab tema="matrix-cyber" />
      </Sequence>
      <Sequence from={240} durationInFrames={1110}>
        <FundoCinemaQuackLab tema="blocos-cripto" />
      </Sequence>

      <Sequence from={0} durationInFrames={120}>
        <Cena1 />
      </Sequence>
      <Sequence from={120} durationInFrames={120}>
        <Cena2 />
      </Sequence>
      <Sequence from={240} durationInFrames={180}>
        <Cena3 />
      </Sequence>
      <Sequence from={420} durationInFrames={150}>
        <Cena4 />
      </Sequence>
      <Sequence from={570} durationInFrames={150}>
        <Cena5 />
      </Sequence>
      <Sequence from={720} durationInFrames={120}>
        <Cena6 />
      </Sequence>
      <Sequence from={840} durationInFrames={180}>
        <Cena7 />
      </Sequence>
      <Sequence from={1020} durationInFrames={330}>
        <Cena8 />
      </Sequence>

      <TopBarQuackLab episodio="EP.01" />
    </AbsoluteFill>
  );
};

export default QuackLabVideo;
