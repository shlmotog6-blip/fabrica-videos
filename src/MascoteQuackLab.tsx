import React from 'react';
import { Loop, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';

export type PersonagemTipo = 'pato_explicando' | 'pato_surpreso' | 'pato_novato';

export const MascoteQuackLab: React.FC<{
  personagem?: PersonagemTipo;
  posicao?: 'esquerda' | 'direita' | 'centro';
}> = ({ personagem = 'pato_explicando', posicao = 'direita' }) => {
  const frame = useCurrentFrame();
  const isNovato = personagem === 'pato_novato';
  const pos = posicao === 'esquerda' ? { left: 40 }
    : posicao === 'centro' ? { left: 370 } : { right: 40 };
  const cor = isNovato ? '#FACC15' : '#22C55E';
  const tag = isNovato ? 'NOVATO.EXE' : '@quacklab.ia';

  const shakeX = isNovato ? Math.sin(frame * 1.8) * 4 : 0;
  const videoSrc = isNovato ? 'mascote/pato_novato.mp4' : 'mascote/pato_senior.mp4';
  const videoTransform = isNovato ? 'scale(1.44)' : 'scale(1.24) translate(-4%, 4%)';

  return (
    <div style={{
      position: 'absolute', bottom: 55, width: 340, height: 340,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      transform: 'translateX(' + shakeX + 'px)',
      zIndex: 20, ...pos
    }}>
      <div style={{
        width: 320, height: 320, overflow: 'hidden',
        borderRadius: 24,
        mixBlendMode: 'lighten', display: 'flex',
        alignItems: 'center', justifyContent: 'center'
      }}>
        <Loop durationInFrames={150}>
          <OffthreadVideo
            src={staticFile(videoSrc)}
            muted
            style={{
              width: '100%', height: '100%',
              objectFit: 'cover',
              transform: videoTransform
            }}
          />
        </Loop>
      </div>
      <div style={{
        marginTop: -6, backgroundColor: '#07090E',
        border: '2px solid ' + cor, borderRadius: 8,
        padding: '4px 14px', color: cor, fontFamily: 'monospace',
        fontSize: 20, fontWeight: 'bold'
      }}>{tag}</div>
    </div>
  );
};
