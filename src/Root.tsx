import React from 'react';
import {Composition, CalculateMetadataFunction, staticFile} from 'remotion';
import {CenaGeladeira, CenaGeladeiraProps, parseAlignment} from './CenaGeladeira';

const FPS = 30;
const TAIL_SECONDS = 1.2; // respiro depois da última letra da narração

// Lê o timestamps.json ANTES do render e define a duração exata do vídeo.
const calculateMetadata: CalculateMetadataFunction<CenaGeladeiraProps> = async ({props}) => {
  const res = await fetch(staticFile('audio/timestamps.json'));
  if (!res.ok) {
    throw new Error('Não achei public/audio/timestamps.json (HTTP ' + res.status + ')');
  }
  const align = parseAlignment(await res.json());
  const lastEnd = align.ends[align.ends.length - 1];
  return {
    durationInFrames: Math.ceil((lastEnd + TAIL_SECONDS) * FPS),
    props: {...props, align},
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CenaGeladeira"
      component={CenaGeladeira}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={900} // valor provisório; calculateMetadata substitui
      defaultProps={{align: null} as CenaGeladeiraProps}
      calculateMetadata={calculateMetadata}
    />
  );
};