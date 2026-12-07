import React from 'react';
import {
  AbsoluteFill, Sequence, useCurrentFrame,
  interpolate, spring, useVideoConfig, Audio, staticFile
} from 'remotion';
import { MascoteQuackLab, PersonagemTipo } from './MascoteQuackLab';

const USAR_AUDIO = false;

export const CENAS = [
  {
    ini: 0, dur: 240, pers: 'pato_novato' as PersonagemTipo, pos: 'centro' as const,
    efeito: 'cascata', titulo: 'CREDITOS ACABANDO RAPIDO?', num: '0 CREDITOS',
    sub: 'Claude / ChatGPT travando no meio do projeto',
    leg: 'Nao da! Mando tres mensagens e os creditos acabam em cascata!',
    dest: 'acabam em cascata!'
  },
  {
    ini: 240, dur: 540, pers: 'pato_explicando' as PersonagemTipo, pos: 'direita' as const,
    efeito: 'normal', titulo: 'GITHUB: FreeLLMAPI / OmniRoute', num: '+1.300 MODELOS',
    sub: 'Claude, Gemini, GPT e DeepSeek 100% Gratis',
    leg: 'Voce ta pagando caro a toa, novato. Esse projeto aberto junta mil e trezentos modelos gratis!',
    dest: 'modelos gratis!'
  },
  {
    ini: 780, dur: 240, pers: 'pato_novato' as PersonagemTipo, pos: 'esquerda' as const,
    efeito: 'erros', titulo: 'MUITA INFORMACAO?', num: 'API - SKILLS - CLI',
    sub: 'Configuracao tecnica trava quem ta comecando',
    leg: 'Calma ai... sao tantas ferramentas e Skills que eu ja to ficando ate confuso!',
    dest: 'ate confuso!'
  },
  {
    ini: 1020, dur: 330, pers: 'pato_explicando' as PersonagemTipo, pos: 'direita' as const,
    efeito: 'normal', titulo: 'GUIA QUACKLAB: IA NA PRATICA', num: 'COMENTE: LIVRE',
    sub: 'Passo a passo mastigado + comandos prontos',
    leg: 'Relaxa, novato. Deixa que a QuackLab faz tudo! Comenta LIVRE ou clica no link da bio!',
    dest: 'QuackLab faz tudo!'
  }
];

const CascataCreditos: React.FC = () => {
  const frame = useCurrentFrame();
  const itens = Array.from({ length: 12 }, (_, i) => i);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {itens.map((idx) => {
        const x = 70 + ((idx * 197) % 880);
        const vel = 14 + (idx % 4) * 5;
        const y = ((frame * vel + idx * 160) % 2050) - 100;
        const rot = (idx % 2 === 0 ? 1 : -1) * 10;
        return (
          <div key={idx} style={{
            position: 'absolute', left: x, top: y,
            backgroundColor: 'rgba(239, 68, 68, 0.22)',
            border: '2px solid #EF4444', borderRadius: 10,
            padding: '6px 14px', color: '#FCA5A5',
            fontFamily: 'monospace', fontWeight: 'bold', fontSize: 22,
            transform: 'rotate(' + rot + 'deg)'
          }}>-50 TOKENS</div>
        );
      })}
    </AbsoluteFill>
  );
};

const NuvemErros: React.FC = () => {
  const frame = useCurrentFrame();
  const tags = ['PYTHON?', 'API KEY?', 'NODE.JS?', 'GITHUB?', 'SKILLS?', 'ERRO 401'];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {tags.map((tag, i) => {
        const ang = frame * 0.04 + (i * Math.PI * 2) / tags.length;
        const rx = 540 + Math.cos(ang) * 330;
        const ry = 840 + Math.sin(ang) * 180;
        return (
          <div key={i} style={{
            position: 'absolute', left: rx - 90, top: ry,
            backgroundColor: '#1E1B4B', border: '2px solid #FACC15',
            color: '#FACC15', padding: '8px 18px', borderRadius: 12,
            fontFamily: 'monospace', fontWeight: 'bold', fontSize: 26
          }}>{tag}</div>
        );
      })}
    </AbsoluteFill>
  );
};

const CenaItem: React.FC<{ c: typeof CENAS[0] }> = ({ c }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ent = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const esc = interpolate(ent, [0, 1], [0.85, 1]);
  const isAlerta = c.efeito === 'cascata' || c.efeito === 'erros';
  const cor = isAlerta ? '#EF4444' : '#22C55E';
  const pts = c.leg.split(c.dest);

  return (
    <AbsoluteFill>
      {c.efeito === 'cascata' && <CascataCreditos />}
      {c.efeito === 'erros' && <NuvemErros />}

      <div style={{
        position: 'absolute', top: 70, left: 60, right: 60,
        display: 'flex', justifyContent: 'space-between',
        backgroundColor: 'rgba(15,23,42,0.92)', border: '2px solid #22C55E',
        borderRadius: 16, padding: '14px 24px', fontFamily: 'monospace'
      }}>
        <span style={{ color: '#22C55E', fontSize: 28, fontWeight: 'bold' }}>QUACKLAB.IA</span>
        <span style={{ color: '#94A3B8', fontSize: 22 }}>EP.01</span>
      </div>

      <div style={{
        position: 'absolute', top: 230, left: 60, right: 60,
        backgroundColor: '#0D1117', border: '4px solid ' + cor,
        borderRadius: 28, padding: '44px 36px', transform: 'scale(' + esc + ')',
        display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'
      }}>
        <div style={{
          backgroundColor: cor, color: '#050505', fontFamily: 'monospace',
          fontWeight: 'bold', fontSize: 24, padding: '6px 18px', borderRadius: 8, marginBottom: 24
        }}>{c.titulo}</div>
        <div style={{
          color: '#FFF', fontFamily: 'sans-serif', fontWeight: 900,
          fontSize: 70, marginBottom: 20
        }}>{c.num}</div>
        <div style={{ color: '#CBD5E1', fontFamily: 'sans-serif', fontSize: 34 }}>{c.sub}</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 410, left: 55, right: 55,
        backgroundColor: 'rgba(5,7,12,0.92)', borderRadius: 20,
        padding: '22px 28px', textAlign: 'center'
      }}>
        <p style={{ margin: 0, color: '#FFF', fontFamily: 'sans-serif', fontWeight: 800, fontSize: 44 }}>
          {pts[0]}<span style={{ color: '#FACC15' }}>{c.dest}</span>{pts[1] || ''}
        </p>
      </div>
      <MascoteQuackLab personagem={c.pers} posicao={c.pos} />
    </AbsoluteFill>
  );
};

export const QuackLabVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const dy = (frame * 2) % 80;
  return (
    <AbsoluteFill style={{
      backgroundColor: '#07090E',
      backgroundImage: 'linear-gradient(rgba(34,197,94,0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(34,197,94,0.08) 2px, transparent 2px)',
      backgroundSize: '80px 80px', backgroundPosition: '0px ' + dy + 'px'
    }}>
      {USAR_AUDIO && <Audio src={staticFile('narracao_ep1.mp3')} />}
      {CENAS.map((c, i) => (
        <Sequence key={i} from={c.ini} durationInFrames={c.dur}>
          <CenaItem c={c} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
export default QuackLabVideo;

