import React from 'react';
import { useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';

export const TopBarQuackLab: React.FC<{ episodio: string; badge?: string }> = ({ episodio, badge = 'AI LAB' }) => (
  <div style={{
    position: 'absolute', top: 64, left: 56, right: 56, zIndex: 25,
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 23, 0.94)', border: '2px solid #22C55E', borderRadius: 18, padding: '14px 24px'
  }}>
    <span style={{ color: '#22C55E', fontFamily: 'monospace', fontSize: 26, fontWeight: 900 }}>QUACKLAB.IA</span>
    <span style={{ color: '#94A3B8', fontFamily: 'monospace', fontSize: 20, fontWeight: 'bold' }}>{episodio} · {badge}</span>
  </div>
);

export const LegendaCinema: React.FC<{ texto: string; destaque: string }> = ({ texto, destaque }) => {
  const ok = Boolean(destaque && texto.includes(destaque));
  const pts = ok ? texto.split(destaque) : [texto, ''];
  return (
    <div style={{
      position: 'absolute', bottom: 395, left: 52, right: 52, zIndex: 30,
      backgroundColor: 'rgba(6, 9, 15, 0.95)', border: '2px solid rgba(255,255,255,0.16)',
      borderRadius: 22, padding: '22px 26px', textAlign: 'center'
    }}>
      <p style={{ margin: 0, color: '#F8FAFC', fontFamily: 'sans-serif', fontWeight: 800, fontSize: 41, lineHeight: 1.24 }}>
        {pts[0]}{ok && <span style={{ color: '#FACC15' }}>{destaque}</span>}{pts.slice(1).join(destaque)}
      </p>
    </div>
  );
};

export const EfeitoCascataTokens: React.FC<{ textoEtiqueta?: string }> = ({ textoEtiqueta = '-50 TOKENS' }) => {
  const frame = useCurrentFrame();
  const itens = Array.from({ length: 14 }, (_, i) => i);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 5 }}>
      {itens.map((idx) => {
        const x = 60 + ((idx * 193) % 860);
        const y = ((frame * (14 + (idx % 4) * 5) + idx * 155) % 2050) - 100;
        return (
          <div key={idx} style={{
            position: 'absolute', left: x, top: y, backgroundColor: 'rgba(239,68,68,0.22)',
            border: '2px solid #EF4444', borderRadius: 10, padding: '6px 14px',
            color: '#FCA5A5', fontFamily: 'monospace', fontWeight: 'bold', fontSize: 21
          }}>{textoEtiqueta}</div>
        );
      })}
    </div>
  );
};
export const BentoQuotaAlert: React.FC<{ titulo: string; subtitulo: string }> = ({ titulo, subtitulo }) => {
  const frame = useCurrentFrame();
  const pct = Math.max(0, Math.round(interpolate(frame, [0, 75], [100, 0], { extrapolateRight: 'clamp' })));
  return (
    <div style={{ backgroundColor: '#0D1117', border: '3px solid #EF4444', borderRadius: 28, padding: '34px 30px', width: '100%' }}>
      <div style={{ color: '#FCA5A5', fontFamily: 'monospace', fontSize: 25, fontWeight: 'bold', marginBottom: 6 }}>{titulo}</div>
      <div style={{ color: '#FFF', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 74, marginBottom: 14 }}>{pct}%</div>
      <div style={{ width: '100%', height: 26, backgroundColor: '#1E293B', borderRadius: 13, overflow: 'hidden' }}>
        <div style={{ width: pct + '%', height: '100%', backgroundColor: '#EF4444' }} />
      </div>
      <div style={{ color: '#CBD5E1', fontFamily: 'sans-serif', fontSize: 28, marginTop: 14 }}>{subtitulo}</div>
    </div>
  );
};

export const BentoGitHubCard: React.FC<{ repo: string; badge: string; descricao: string }> = ({ repo, badge, descricao }) => (
  <div style={{ backgroundColor: '#0D1117', border: '3px solid #30363D', borderRadius: 28, padding: '34px 30px', width: '100%' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
      <span style={{ backgroundColor: '#238636', color: '#FFF', fontFamily: 'monospace', fontSize: 20, fontWeight: 'bold', padding: '6px 14px', borderRadius: 99 }}>GITHUB // MIT</span>
      <span style={{ border: '2px solid #22C55E', color: '#22C55E', fontFamily: 'monospace', fontSize: 20, fontWeight: 'bold', padding: '6px 14px', borderRadius: 10 }}>{badge}</span>
    </div>
    <div style={{ color: '#58A6FF', fontFamily: 'monospace', fontWeight: 'bold', fontSize: 36, marginBottom: 14 }}>{repo}</div>
    <div style={{ color: '#E6EDF3', fontFamily: 'sans-serif', fontSize: 30 }}>{descricao}</div>
  </div>
);

export const BentoTerminalLive: React.FC<{ titulo: string; linhas: string[] }> = ({ titulo, linhas }) => {
  const frame = useCurrentFrame();
  const exibido = linhas.join('\n').slice(0, Math.floor(frame * 2.5));
  return (
    <div style={{ backgroundColor: '#090D14', border: '3px solid #22C55E', borderRadius: 26, overflow: 'hidden', width: '100%' }}>
      <div style={{ backgroundColor: '#161B22', padding: '12px 20px', color: '#94A3B8', fontFamily: 'monospace', fontSize: 20 }}>{titulo}</div>
      <pre style={{ margin: 0, padding: '24px', color: '#22C55E', fontFamily: 'monospace', fontSize: 25, whiteSpace: 'pre-wrap' }}>{exibido}_</pre>
    </div>
  );
};

export const BentoRedeChips: React.FC<{ topo: string; numero: string; chips: string[] }> = ({ topo, numero, chips }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ backgroundColor: '#0D1117', border: '3px solid #22C55E', borderRadius: 28, padding: '32px 26px', width: '100%', textAlign: 'center' }}>
      <div style={{ color: '#22C55E', fontFamily: 'monospace', fontSize: 21, fontWeight: 'bold', marginBottom: 6 }}>{topo}</div>
      <div style={{ color: '#FFF', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 66, marginBottom: 22 }}>{numero}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {chips.map((c, i) => (
          <div key={i} style={{
            backgroundColor: Math.floor(frame / 9) % chips.length === i ? '#22C55E' : '#161B22',
            color: Math.floor(frame / 9) % chips.length === i ? '#050505' : '#E2E8F0',
            border: '2px solid #22C55E', borderRadius: 12, padding: '10px 22px', fontFamily: 'monospace', fontWeight: 'bold', fontSize: 25
          }}>{c}</div>
        ))}
      </div>
    </div>
  );
};

export const BentoComparativo: React.FC<{ itemA: string; precoA: string; itemB: string; precoB: string; modoDoisPagos?: boolean }> = ({
  itemA, precoA, itemB, precoB, modoDoisPagos = false
}) => (
  <div style={{ backgroundColor: '#0D1117', border: '3px solid #334155', borderRadius: 28, padding: '30px 26px', width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
    <div style={{ backgroundColor: 'rgba(239,68,68,0.16)', border: '3px solid #EF4444', borderRadius: 18, padding: '20px', display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ color: '#FCA5A5', fontFamily: 'sans-serif', fontSize: 28, fontWeight: 'bold' }}>{itemA}</span>
      <span style={{ color: '#EF4444', fontFamily: 'monospace', fontSize: 34, fontWeight: 900 }}>{precoA}</span>
    </div>
    <div style={{ backgroundColor: modoDoisPagos ? 'rgba(239,68,68,0.16)' : 'rgba(34,197,94,0.18)', border: '3px solid ' + (modoDoisPagos ? '#EF4444' : '#22C55E'), borderRadius: 18, padding: '20px', display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ color: '#FFF', fontFamily: 'sans-serif', fontSize: 29, fontWeight: 900 }}>{itemB}</span>
      <span style={{ color: modoDoisPagos ? '#EF4444' : '#22C55E', fontFamily: 'monospace', fontSize: 36, fontWeight: 900 }}>{precoB}</span>
    </div>
  </div>
);

export const EfeitoCaosTecnico: React.FC<{ tags?: string[] }> = ({ tags = ['NODE.JS?', 'API KEY?', 'LOCALHOST?', 'SKILLS?', 'PATH?', 'ERRO 401'] }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 18 }}>
      {tags.map((tag, i) => {
        const ang = frame * 0.045 + (i * Math.PI * 2) / tags.length;
        return (
          <div key={i} style={{
            position: 'absolute', left: 445 + Math.cos(ang) * 330, top: 540 + Math.sin(ang) * 210,
            backgroundColor: '#1E1B4B', border: '2px solid #FACC15', color: '#FACC15',
            padding: '8px 18px', borderRadius: 12, fontFamily: 'monospace', fontWeight: 'bold', fontSize: 25
          }}>{tag}</div>
        );
      })}
    </div>
  );
};

export const BentoProdutoQuackLab: React.FC<{ titulo: string; itens: string[]; palavraChave: string }> = ({ titulo, itens, palavraChave }) => {
  const frame = useCurrentFrame();
  const pulso = 1 + Math.sin(frame * 0.24) * 0.04;
  return (
    <div style={{ backgroundColor: '#0B1324', border: '4px solid #22C55E', borderRadius: 30, padding: '30px 28px', width: '100%' }}>
      <div style={{ color: '#FACC15', fontFamily: 'monospace', fontSize: 20, fontWeight: 'bold', marginBottom: 6 }}>PROTOCOLO OFICIAL // QUACKLAB.IA</div>
      <div style={{ color: '#FFF', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 38, marginBottom: 16 }}>{titulo}</div>
      {itens.map((it, i) => (
        <div key={i} style={{ backgroundColor: '#111C33', borderRadius: 14, padding: '12px 18px', color: '#E2E8F0', fontFamily: 'sans-serif', fontSize: 26, fontWeight: 'bold', marginBottom: 10 }}>✔ {it}</div>
      ))}
      <div style={{ backgroundColor: '#22C55E', color: '#050505', borderRadius: 18, padding: '16px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 900, fontSize: 36, transform: 'scale(' + pulso + ')', marginTop: 12 }}>
        COMENTE: "{palavraChave}"
      </div>
    </div>
  );
};
