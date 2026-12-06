import React from 'react';
import { Composition } from 'remotion';
import { CenaPresidio } from './CenaPresidio';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CenaPresidio"
        component={CenaPresidio}
        durationInFrames={2700}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
