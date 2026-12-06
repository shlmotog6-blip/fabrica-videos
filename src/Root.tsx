import React from 'react';
import { Composition } from 'remotion';
import { QuackLabVideo } from './QuackLabVideo';

export const RemotionRoot: React.FC = () => (
  <Composition id="QuackLabVideo" component={QuackLabVideo}
    durationInFrames={1350} fps={30} width={1080} height={1920} />
);
