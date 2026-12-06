import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';

export type PersonagemTipo = 'pato_explicando' | 'pato_surpreso' | 'pato_novato';

export const MascoteQuackLab: React.FC<{
  personagem?: PersonagemTipo;
  posicao?: 'esquerda' | 'direita' | 'centro';
}> = ({ personagem = 'pato_explicando', posicao = 'direita' }) => {
  const frame = useCurrentFrame();
  const f8 = Math.floor(frame / 4);
  const y = f8 % 2 === 0 ? 0 : -8;
  const rot = Math.sin(f8 * 0.6) * 2.5;
  const pos = posicao === 'esquerda' ? { left: 40 }
    : posicao === 'centro' ? { left: 390 } : { right: 40 };
  const isNovato = personagem === 'pato_novato';
  const cor = isNovato ? '#FACC15' : '#22C55E';
  const tag = isNovato ? 'NOVATO.EXE' : '@quacklab.ia';

  return (
    <div style={{
      position: 'absolute', bottom: 60, width: 300, height: 300,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      transform: 'translateY(' + y + 'px) rotate(' + rot + 'deg)',
      imageRendering: 'pixelated', zIndex: 20, ...pos
    }}>
      <Img src={staticFile('mascote/' + personagem + '.png')}
        style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      <div style={{
        marginTop: -10, backgroundColor: '#07090E',
        border: '2px solid ' + cor, borderRadius: 8,
        padding: '4px 12px', color: cor, fontFamily: 'monospace',
        fontSize: 20, fontWeight: 'bold'
      }}>{tag}</div>
    </div>
  );
};
