import { BadgeMarcaIA } from "./QuackLabThemes";
import React from "react";
import {AbsoluteFill, Sequence} from "remotion";

// ------------------------------------------------------------------
// Componentes prontos do projeto (nada Ã© desenhado aqui dentro).
// Se algum export estiver em outro arquivo, ajuste sÃ³ estas 3 linhas.
// ------------------------------------------------------------------
import {MascoteQuackLab} from "./MascoteQuackLab";
import {FundoCinemaQuackLab} from "./QuackLabThemes";
import {
  TopBarQuackLab,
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

// false = nÃºmeros conferidos em fontes pÃºblicas (padrÃ£o).
// true  = textos e nÃºmeros exatamente como no roteiro original.
const USAR_DADOS_ORIGINAIS: boolean = false;

const DADOS = USAR_DADOS_ORIGINAIS
  ? {
      badgeProvedores: "59 PROVEDORES GRÃTIS",
      descricaoRepo: "Roteador aberto que unifica FreeLLMAPI e modelos gratuitos numa chave local",
      topoRede: "COTA AGREGADA GRATUITA",
      numeroRede: "11,7 BILHÃ•ES",
      cap4: "Ele junta quase trezentos modelos abertos e soma mais de onze bilhÃµes de tokens grÃ¡tis!",
      dest4: "onze bilhÃµes de tokens grÃ¡tis!",
      tituloTerminal: "omniroute --start",
      linhasTerminal: [
        "$ npx omniroute@latest",
        "âœ” 59 provedores conectados",
        "âœ” Failover automÃ¡tico ativo",
        "âœ” Custo atual: R$ 0,00",
      ],
      precoAssinaturas: "R$ 310+/mÃªs",
      cap6: "Sem cartÃ£o de crÃ©dito e sem precisar pagar mensalidade cara!",
      dest6: "sem precisar pagar",
    }
  : {
      badgeProvedores: "47 PROVEDORES GRÃTIS",
      descricaoRepo: "Roteador open source (MIT) que reÃºne centenas de provedores de IA numa Ãºnica chave local",
      topoRede: "PROVEDORES DE IA EM UM SÃ“ ENDPOINT",
      numeroRede: "412 PROVEDORES",
      cap4: "Ele junta mais de quatrocentos provedores de IA num endpoint sÃ³, e vÃ¡rios tÃªm cota grÃ¡tis!",
      dest4: "vÃ¡rios tÃªm cota grÃ¡tis!",
      tituloTerminal: "omniroute",
      linhasTerminal: [
        "$ npm install -g omniroute",
        "$ omniroute",
        "# endpoint local: http://localhost:20128/v1",
        "# model: auto (failover automÃ¡tico entre provedores)",
      ],
      precoAssinaturas: "R$ 209,90/mÃªs",
      cap6: "Sem precisar pagar mensalidade cara: o roteador Ã© grÃ¡tis e open source!",
      dest6: "Sem precisar pagar",
    };

/* ------------------------- camadas de layout ------------------------- */
// Ãrea central dos cards Bento: top 195, left 55, right 55, zIndex 20.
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

// Cena 1 (0â€“120) | dor: janela esgotada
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
    <BaseLegenda texto="NÃ£o dÃ¡! Eu abro a IA pra trabalhar e a janela trava em cascata!" destaque="trava em cascata!" />
  </AbsoluteFill>
);

// Cena 2 (120â€“240) | dor: dois planos pagos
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
    <BaseLegenda texto="E pra nÃ£o travar vocÃª precisa pagar mais de duzentos reais todo mÃªs!" destaque="duzentos reais todo mÃªs!" />
  </AbsoluteFill>
);

// Cena 3 (240â€“420) | soluÃ§Ã£o: repositÃ³rio
const Cena3: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BadgeMarcaIA marca="github" subtexto="REPOSITÃ“RIO ANTAGONISTA" />
      <div style={{marginTop: 24}}>
        <BentoGitHubCard repo="cheaper-inference / OmniRoute" badge={DADOS.badgeProvedores} descricao={DADOS.descricaoRepo} />
      </div>
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="VocÃª tÃ¡ pagando assinatura Ã  toa, novato. Olha esse roteador aberto no GitHub!" destaque="roteador aberto no GitHub!" />
  </AbsoluteFill>
);

// Cena 4 (420â€“570) | soluÃ§Ã£o: rede de provedores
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

// Cena 5 (570â€“720) | soluÃ§Ã£o: terminal
const Cena5: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoTerminalLive titulo={DADOS.tituloTerminal} linhas={DADOS.linhasTerminal} />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="Ele troca de servidor sozinho quando um acaba, rodando direto no seu PC!" destaque="troca de servidor sozinho" />
  </AbsoluteFill>
);

// Cena 6 (720â€“840) | soluÃ§Ã£o: comparativo de custo
const Cena6: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoComparativo itemA="Assinaturas Pagas" precoA={DADOS.precoAssinaturas} itemB="OmniRoute Aberto" precoB="R$ 0,00" />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto={DADOS.cap6} destaque={DADOS.dest6} />
  </AbsoluteFill>
);

// Cena 7 (840â€“1020) | dor: confusÃ£o tÃ©cnica
const Cena7: React.FC = () => (
  <AbsoluteFill>
    <EfeitoCaosTecnico />
    <AreaCentral>
      <BentoQuotaAlert titulo="CONFIGURAÃ‡ÃƒO TÃ‰CNICA" subtitulo="Node.js, portas locais, chaves API e Skills" />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_novato" posicao="esquerda" />
    <BaseLegenda texto="Calma aÃ­... Node, servidor local, API Key, Skills... eu jÃ¡ tÃ´ ficando atÃ© confuso!" destaque="ficando atÃ© confuso!" />
  </AbsoluteFill>
);

// Cena 8 (1020â€“1350) | CTA
const Cena8: React.FC = () => (
  <AbsoluteFill>
    <AreaCentral>
      <BentoProdutoQuackLab
        titulo="Guia QuackLab: IA na PrÃ¡tica"
        itens={["Passo a passo em 60 segundos", "Ordem exata sem enrolaÃ§Ã£o", "Comandos prontos pra colar"]}
        palavraChave="LABS"
      />
    </AreaCentral>
    <MascoteQuackLab personagem="pato_explicando" posicao="direita" />
    <BaseLegenda texto="Relaxa, novato. Deixa que a QuackLab faz tudo! Comenta LABS aqui embaixo ou clica no link da bio!" destaque="Comenta LABS" />
  </AbsoluteFill>
);

/* ------------------------- composiÃ§Ã£o final (1350 frames) ------------------------- */
export const QuackLabVideo: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* Fundo: matrix-cyber atÃ© o frame 239, blocos-cripto a partir do 240 */}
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


