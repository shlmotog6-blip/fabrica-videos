import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

export type TemaCenario = 'matrix-cyber' | 'blocos-cripto' | 'neon-grid';

// FUNDO 1: CHUVA MATRIX CYBER + BLOCOS DE CRIPTOGRAFIA
export const FundoCinemaQuackLab: React.FC<{ tema?: TemaCenario }> = ({ tema = 'blocos-cripto' }) => {
  const frame = useCurrentFrame();
  const cols = Array.from({ length: 16 }, (_, i) => i);
  const chars = ['01', 'FF', 'A9', '7E', '10', '8B', 'C4', '00'];

  return (
    <AbsoluteFill style={{ backgroundColor: '#05070B', overflow: 'hidden' }}>
      {/* Grade de Blocos de Dados Escuros */}
      <div style={{
        position: 'absolute', inset: -80,
        backgroundImage: tema === 'neon-grid'
          ? 'linear-gradient(rgba(6,182,212,0.12) 2px, transparent 2px), linear-gradient(90deg, rgba(34,197,94,0.12) 2px, transparent 2px)'
          : 'linear-gradient(rgba(34,197,94,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(34,197,94,0.06) 2px, transparent 2px)',
        backgroundSize: '90px 90px',
        transform: 'translateY(' + ((frame * 1.5) % 90) + 'px)'
      }} />

      {/* Chuva Matrix / Hexadecimal Criptografada */}
      {cols.map((c) => {
        const x = 35 + c * 66;
        const speed = 7 + (c % 5) * 3;
        const y = ((frame * speed + c * 190) % 2100) - 180;
        const opacity = tema === 'matrix-cyber' ? 0.35 : 0.16;
        return (
          <div key={c} style={{
            position: 'absolute', left: x, top: y, opacity,
            color: c % 3 === 0 ? '#06B6D4' : '#22C55E',
            fontFamily: 'monospace', fontSize: 20, fontWeight: 'bold',
            lineHeight: 1.4, textShadow: '0 0 8px #22C55E'
          }}>
            {chars[(c + Math.floor(frame / 6)) % 8]}<br />
            {chars[(c + 3 + Math.floor(frame / 6)) % 8]}<br />
            {chars[(c + 5 + Math.floor(frame / 6)) % 8]}
          </div>
        );
      })}

      {/* Vinheta cinematografica nas bordas */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle at center, transparent 45%, rgba(2,4,8,0.88) 100%)'
      }} />
    </AbsoluteFill>
  );
};
export type MarcaIA = 'claude' | 'chatgpt' | 'gemini' | 'deepseek' | 'github';

const MARCAS_INFO: Record<MarcaIA, { nome: string; cor: string; simbolo: string }> = {
  claude: { nome: 'CLAUDE AI', cor: '#D97757', simbolo: '✳' },
  chatgpt: { nome: 'CHATGPT', cor: '#10A37F', simbolo: '◎' },
  gemini: { nome: 'GEMINI', cor: '#3B82F6', simbolo: '✦' },
  deepseek: { nome: 'DEEPSEEK', cor: '#06B6D4', simbolo: '◈' },
  github: { nome: 'GITHUB OPEN', cor: '#22C55E', simbolo: '⌘' },
};

export const BadgeMarcaIA: React.FC<{ marca: MarcaIA; subtexto?: string }> = ({ marca, subtexto }) => {
  const info = MARCAS_INFO[marca];
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 12,
      backgroundColor: 'rgba(13, 17, 23, 0.95)',
      border: '2px solid ' + info.cor, borderRadius: 14,
      padding: '10px 20px', boxShadow: '0 0 20px ' + info.cor + '44'
    }}>
      <span style={{ color: info.cor, fontSize: 30, fontWeight: 900 }}>{info.simbolo}</span>
      <div style={{ textAlign: 'left' }}>
        <div style={{ color: '#FFF', fontFamily: 'monospace', fontWeight: 900, fontSize: 22 }}>{info.nome}</div>
        {subtexto && <div style={{ color: info.cor, fontFamily: 'monospace', fontSize: 16, fontWeight: 'bold' }}>{subtexto}</div>}
      </div>
    </div>
  );
};
