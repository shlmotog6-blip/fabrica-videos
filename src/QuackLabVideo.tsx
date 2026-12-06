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
    alerta: true, titulo: 'CREDITOS ACABANDO RAPIDO?', num: '0 CREDITOS',
    sub: 'Claude / ChatGPT travando no meio do projeto',
    leg: 'Nao da! Mando tres mensagens e os creditos acabam em cascata!',
    dest: 'acabam em cascata!'
  },
  {
    ini: 240, dur: 540, pers: 'pato_explicando' as PersonagemTipo, pos: 'direita' as const,
    alerta: false, titulo: 'GITHUB: FreeLLMAPI / OmniRoute', num: '+1.300 MODELOS',
    sub: 'Claude, Gemini, GPT e DeepSeek 100% Gratis',
    leg: 'Voce ta pagando caro a toa, novato. Esse projeto aberto junta mil e trezentos modelos gratis!',
    dest: 'modelos gratis!'
  },
  {
    ini: 780, dur: 240, pers: 'pato_novato' as PersonagemTipo, pos: 'esquerda' as const,
    alerta: true, titulo: 'MUITA INFORMACAO?', num: 'API - SKILLS - CLI',
    sub: 'Configuracao tecnica trava quem ta comecando',
    leg: 'Calma ai... sao tantas ferramentas e Skills que eu ja to ficando ate confuso!',
    dest: 'ate confuso!'
  },
  {
    ini: 1020, dur: 330, pers: 'pato_explicando' as PersonagemTipo, pos: 'direita' as const,
    alerta: false, titulo: 'GUIA QUACKLAB: IA NA PRATICA', num: 'COMENTE: LIVRE',
    sub: 'Passo a passo mastigado + comandos prontos',
    leg: 'Relaxa, novato. Deixa que a QuackLab faz tudo! Comenta LIVRE ou clica no link da bio!',
    dest: 'QuackLab faz tudo!'
  }
];

const CenaItem: React.FC<{ c: typeof CENAS[0] }> = ({ c }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ent = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const esc = interpolate(ent, [0, 1], [0.85, 1]);
  const cor = c.alerta ? '#EF4444' : '#22C55E';
  const pts = c.leg.split(c.dest);

  return (
    <AbsoluteFill>
      <div style={{
        position: 'absolute', top: 70, left: 60, right: 60,
        display: 'flex', justifyContent: 'space-between',
        backgroundColor: 'rgba(15,23,42,0.9)', border: '2px solid #22C55E',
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
