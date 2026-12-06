import React from "react";
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Audio,
  staticFile,
} from "remotion";

// ============================================================
// CenaPresidio.tsx  |  1080x1920  |  30fps  |  2700 frames (90 s)
// Estilo stick-figure, 100% SVG, só imports de "react" e "remotion".
// ============================================================

// Mude para true quando public/narracao_lucas.mp3 existir.
const USAR_AUDIO: boolean = false;

const OURO = "#FFD700";
const PELE = "#ffd9b0";
const TINTA = "#111111";

/* ------------------------- utilidades ------------------------- */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => {
  const c = clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
};
const ramp = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/* ------------------------- legendas ------------------------- */
const normaliza = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\u00c0-\u017f-]/g, "");

const dividir = (texto: string, max: number): string[] => {
  const palavras = texto.split(" ");
  const out: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const t = atual ? atual + " " + p : p;
    if (t.length > max && atual) {
      out.push(atual);
      atual = p;
    } else {
      atual = t;
    }
    if (/[.!?:]$/.test(p) && atual.length > 22) {
      out.push(atual);
      atual = "";
    }
  }
  if (atual) out.push(atual);
  return out;
};

const Legenda: React.FC<{
  texto: string;
  destaques: string[];
  duracao: number;
}> = ({texto, destaques, duracao}) => {
  const f = useCurrentFrame();
  const partes = dividir(texto, 44);
  const total = partes.reduce((a, p) => a + p.length, 0);
  const util = duracao - 6;
  const inicios: number[] = [];
  let acc = 0;
  partes.forEach((p) => {
    inicios.push((acc / total) * util);
    acc += p.length;
  });
  let idx = 0;
  inicios.forEach((ini, i) => {
    if (f >= ini) idx = i;
  });
  const pop = ramp(f - inicios[idx], 0, 5, 0.94, 1);
  const chaves = destaques.map(normaliza);
  const palavras = partes[idx].split(" ");
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 260,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: "88%",
          boxSizing: "border-box",
          padding: "18px 30px",
          textAlign: "center",
          wordWrap: "break-word",
          overflowWrap: "break-word",
          fontFamily: "Arial, Helvetica, sans-serif",
          fontWeight: 800,
          fontSize: 54,
          lineHeight: 1.25,
          color: "#ffffff",
          background: "rgba(0,0,0,0.68)",
          borderRadius: 28,
          transform: "scale(" + pop + ")",
        }}
      >
        {palavras.map((w, i) => (
          <span
            key={i}
            style={{color: chaves.includes(normaliza(w)) ? OURO : "#ffffff"}}
          >
            {i > 0 ? " " : ""}
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

/* ------------------------- câmera ------------------------- */
type Cam = {z: number; x: number; y: number};

const Mundo: React.FC<{
  dur: number;
  de: Cam;
  para: Cam;
  fundo?: string;
  children: React.ReactNode;
}> = ({dur, de, para, fundo = "#000000", children}) => {
  const f = useCurrentFrame();
  const k = ease(f / dur);
  const z = lerp(de.z, para.z, k);
  const x = lerp(de.x, para.x, k) + Math.sin(f / 23) * 2;
  const y = lerp(de.y, para.y, k) + Math.cos(f / 29) * 2;
  return (
    <AbsoluteFill style={{backgroundColor: fundo}}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 1920"
        preserveAspectRatio="xMidYMid slice"
        style={{display: "block"}}
      >
        <defs>
          <radialGradient id="vinheta" cx="50%" cy="50%" r="75%">
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.6" />
          </radialGradient>
        </defs>
        <g
          transform={
            "translate(540 960) scale(" +
            z +
            ") translate(" +
            -x +
            " " +
            -y +
            ")"
          }
        >
          {children}
        </g>
        <rect x="0" y="0" width="1080" height="1920" fill="url(#vinheta)" />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------- boneco palito ------------------------- */
type Expr =
  | "neutro"
  | "medo"
  | "choque"
  | "serio"
  | "sonolento"
  | "fala"
  | "alivio"
  | "tedio";
type Roupa = "civil" | "macacao" | "guarda" | "escrivao" | "detenta";
type Cabelo = "longo" | "coque" | "rabo" | "curto" | "none";

type PessoaProps = {
  x: number;
  y: number;
  f: number;
  s?: number;
  flip?: boolean;
  roupa?: Roupa;
  expr?: Expr;
  boca?: number;
  olhar?: [number, number];
  bE?: number;
  bD?: number;
  cE?: number;
  cD?: number;
  passo?: number;
  tremor?: number;
  suor?: number;
  cabelo?: Cabelo;
  corCabelo?: string;
  tattoo?: boolean;
  cabeca?: number;
  maoNaFrente?: boolean;
  itemE?: React.ReactNode;
  itemD?: React.ReactNode;
};

const ROUPAS: Record<Roupa, {corpo: string; perna: string}> = {
  civil: {corpo: "#3b82f6", perna: "#374151"},
  macacao: {corpo: "#ff7a00", perna: "#ff7a00"},
  guarda: {corpo: "#1e3a8a", perna: "#172554"},
  escrivao: {corpo: "#9ca3af", perna: "#4b5563"},
  detenta: {corpo: "#1e3a8a", perna: "#1e3a8a"},
};

const OLHOS: Record<Expr, {r: number; p: number; lid: number}> = {
  neutro: {r: 11, p: 4.5, lid: 0},
  medo: {r: 15, p: 3, lid: 0},
  choque: {r: 18, p: 2.5, lid: 0},
  serio: {r: 10, p: 4.5, lid: 0.25},
  sonolento: {r: 11, p: 4, lid: 0.7},
  fala: {r: 11, p: 4.5, lid: 0},
  alivio: {r: 11, p: 4, lid: 0.4},
  tedio: {r: 11, p: 4, lid: 0.5},
};

const SOBRANCELHA: Record<Expr, [number, number, number, number]> = {
  neutro: [-30, -24, -9, -24],
  medo: [-30, -22, -9, -32],
  choque: [-30, -30, -9, -37],
  serio: [-30, -35, -9, -22],
  sonolento: [-30, -20, -9, -22],
  fala: [-30, -25, -9, -26],
  alivio: [-30, -24, -9, -27],
  tedio: [-30, -22, -9, -22],
};

const bracoPts = (lado: number, a: number, b: number) => {
  const sx = lado * 24;
  const sy = -218;
  const ex = sx + lado * Math.sin(rad(a)) * 62;
  const ey = sy + Math.cos(rad(a)) * 62;
  const c = a + b;
  const hx = ex + lado * Math.sin(rad(c)) * 58;
  const hy = ey + Math.cos(rad(c)) * 58;
  return {sx, sy, ex, ey, hx, hy};
};

const pernaPts = (lado: number, ang: number) => {
  const qx = lado * 14;
  const qy = -112;
  const jx = qx + Math.sin(rad(ang)) * 56;
  const jy = qy + Math.cos(rad(ang)) * 56;
  const px = jx + Math.sin(rad(ang * 0.3)) * 56;
  const py = jy + Math.cos(rad(ang * 0.3)) * 56;
  return {qx, qy, jx, jy, px, py};
};

const Membro: React.FC<{pts: [number, number][]; cor: string; w: number}> = ({
  pts,
  cor,
  w,
}) => {
  const d = pts.map((p, i) => (i === 0 ? "M" : "L") + p[0] + " " + p[1]).join(" ");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={TINTA} strokeWidth={w + 8} />
      <path d={d} stroke={cor} strokeWidth={w} />
    </g>
  );
};

const Gota: React.FC<{x: number; y: number}> = ({x, y}) => (
  <path
    d="M0,-9 Q7,2 0,7 Q-7,2 0,-9Z"
    transform={"translate(" + x + " " + y + ")"}
    fill="#7dd3fc"
    stroke="#0369a1"
    strokeWidth={2}
  />
);

const Pessoa: React.FC<PessoaProps> = ({
  x,
  y,
  f,
  s = 1,
  flip = false,
  roupa = "civil",
  expr = "neutro",
  boca = 0,
  olhar = [0, 0],
  bE,
  bD,
  cE = 0,
  cD = 0,
  passo,
  tremor = 0,
  suor = 0,
  cabelo = "none",
  corCabelo = "#2b1b12",
  tattoo = false,
  cabeca = 0,
  maoNaFrente = false,
  itemE,
  itemD,
}) => {
  const cores = ROUPAS[roupa];
  const andando = passo !== undefined;
  const sw = andando ? Math.sin(passo as number) : 0;
  const aE = bE !== undefined ? bE : 8 - sw * 22;
  const aD = bD !== undefined ? bD : 8 + sw * 22;
  const lE = sw * 28;
  const lD = -sw * 28;
  const bracoE = bracoPts(-1, aE, cE);
  const bracoD = bracoPts(1, aD, cD);
  const pernaE = pernaPts(-1, lE);
  const pernaD = pernaPts(1, lD);
  const ol = OLHOS[expr];
  const piscando = f % 90 < 4;
  const lid = piscando ? 1 : ol.lid;
  const sob = SOBRANCELHA[expr];
  const tx = Math.sin(f * 1.7) * tremor;
  const ty = Math.cos(f * 2.3) * tremor * 0.5;
  const escala = flip ? -s : s;
  const olhos = [-19, 19];

  let boc: React.ReactNode;
  if (expr === "choque") {
    boc = (
      <ellipse cx={0} cy={26} rx={13} ry={12 + boca * 8} fill="#7f1d1d" stroke={TINTA} strokeWidth={3} />
    );
  } else if (expr === "medo") {
    boc =
      boca > 0.2 ? (
        <ellipse cx={0} cy={26} rx={11} ry={4 + boca * 9} fill="#7f1d1d" stroke={TINTA} strokeWidth={3} />
      ) : (
        <path d="M-15,27 q7.5,-9 15,0 q7.5,9 15,0" fill="none" stroke={TINTA} strokeWidth={4} strokeLinecap="round" />
      );
  } else if (expr === "alivio") {
    boc = <path d="M-15,22 Q0,38 15,22" fill="none" stroke={TINTA} strokeWidth={4} strokeLinecap="round" />;
  } else if (boca > 0.05) {
    boc = (
      <ellipse cx={0} cy={26} rx={12} ry={3 + boca * 12} fill="#7f1d1d" stroke={TINTA} strokeWidth={3} />
    );
  } else {
    boc = <path d="M-13,26 L13,26" stroke={TINTA} strokeWidth={4} strokeLinecap="round" />;
  }

  const bracoDNode = (
    <g>
      <Membro pts={[[bracoD.sx, bracoD.sy], [bracoD.ex, bracoD.ey], [bracoD.hx, bracoD.hy]]} cor={cores.corpo} w={16} />
      <circle cx={bracoD.hx} cy={bracoD.hy} r={11} fill={PELE} stroke={TINTA} strokeWidth={3} />
      {itemD ? <g transform={"translate(" + bracoD.hx + " " + bracoD.hy + ")"}>{itemD}</g> : null}
    </g>
  );

  return (
    <g transform={"translate(" + (x + tx) + " " + (y + ty) + ") scale(" + escala + " " + s + ")"}>
      <Membro pts={[[pernaE.qx, pernaE.qy], [pernaE.jx, pernaE.jy], [pernaE.px, pernaE.py]]} cor={cores.perna} w={20} />
      <Membro pts={[[pernaD.qx, pernaD.qy], [pernaD.jx, pernaD.jy], [pernaD.px, pernaD.py]]} cor={cores.perna} w={20} />
      <ellipse cx={pernaE.px - 3} cy={pernaE.py + 3} rx={17} ry={8} fill="#222" />
      <ellipse cx={pernaD.px + 3} cy={pernaD.py + 3} rx={17} ry={8} fill="#222" />
      <rect x={-9} y={-256} width={18} height={30} fill={PELE} stroke={TINTA} strokeWidth={3} />
      <rect x={-27} y={-234} width={54} height={128} rx={22} fill={cores.corpo} stroke={TINTA} strokeWidth={4} />
      {roupa === "macacao" ? (
        <path d="M0,-232 L0,-110" stroke="#c2410c" strokeWidth={3} />
      ) : null}
      {roupa === "guarda" ? (
        <circle cx={14} cy={-196} r={7} fill={OURO} stroke={TINTA} strokeWidth={2} />
      ) : null}
      {roupa === "detenta" ? (
        <g>
          <path d="M-26,-234 L0,-200 L26,-234 L15,-238 L0,-218 L-15,-238 Z" fill="#e5e7eb" stroke={TINTA} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-27,-150 H27" stroke="#e5e7eb" strokeWidth={4} />
        </g>
      ) : null}
      {tattoo ? (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-24,-238 l6,-9 l6,9 l6,-9 l6,9 l6,-9 l6,9 l6,-9 l6,9" stroke="#14532d" strokeWidth={4} />
          <circle cx={-14} cy={-228} r={5} stroke="#14532d" strokeWidth={3} />
          <path d="M14,-232 l3,-8 l3,8 l-7,-5 l8,0 z" stroke="#7f1d1d" strokeWidth={2.5} />
        </g>
      ) : null}
      <Membro pts={[[bracoE.sx, bracoE.sy], [bracoE.ex, bracoE.ey], [bracoE.hx, bracoE.hy]]} cor={cores.corpo} w={16} />
      <circle cx={bracoE.hx} cy={bracoE.hy} r={11} fill={PELE} stroke={TINTA} strokeWidth={3} />
      {itemE ? <g transform={"translate(" + bracoE.hx + " " + bracoE.hy + ")"}>{itemE}</g> : null}
      {!maoNaFrente ? bracoDNode : null}
      <g transform={"translate(0 -300) rotate(" + cabeca + ")"}>
        {cabelo === "longo" ? (
          <path d="M-54,-6 Q-64,50 -46,96 L46,96 Q64,50 54,-6 Z" fill={corCabelo} stroke={TINTA} strokeWidth={3} />
        ) : null}
        {cabelo === "rabo" ? (
          <path d="M42,-14 Q96,6 84,76 Q62,42 40,12 Z" fill={corCabelo} stroke={TINTA} strokeWidth={3} />
        ) : null}
        <circle cx={0} cy={0} r={48} fill={PELE} stroke={TINTA} strokeWidth={5} />
        {cabelo !== "none" ? (
          <path d="M-49,-8 A49,49 0 0 1 49,-8 Q24,-30 0,-24 Q-24,-30 -49,-8 Z" fill={corCabelo} stroke={TINTA} strokeWidth={3} />
        ) : null}
        {cabelo === "coque" ? (
          <circle cx={0} cy={-60} r={20} fill={corCabelo} stroke={TINTA} strokeWidth={3} />
        ) : null}
        {roupa === "guarda" ? (
          <g>
            <path d="M-52,-16 L52,-16 L48,-56 Q0,-74 -48,-56 Z" fill="#172554" stroke={TINTA} strokeWidth={3} />
            <rect x={-60} y={-22} width={120} height={11} rx={4} fill="#0f172a" stroke={TINTA} strokeWidth={3} />
            <circle cx={0} cy={-42} r={8} fill={OURO} stroke={TINTA} strokeWidth={2} />
          </g>
        ) : null}
        {olhos.map((ex, i) => {
          const px = ex + olhar[0] * (ol.r - ol.p - 1);
          const py = -4 + olhar[1] * (ol.r - ol.p - 1);
          return (
            <g key={i}>
              <circle cx={ex} cy={-4} r={ol.r} fill="#ffffff" stroke={TINTA} strokeWidth={3} />
              <circle cx={px} cy={py} r={ol.p} fill={TINTA} />
              {lid > 0 ? (
                <g>
                  <rect x={ex - ol.r - 2} y={-4 - ol.r - 2} width={ol.r * 2 + 4} height={ol.r * 2 * lid + 2} fill={PELE} />
                  <line x1={ex - ol.r} y1={-4 - ol.r + ol.r * 2 * lid} x2={ex + ol.r} y2={-4 - ol.r + ol.r * 2 * lid} stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
                </g>
              ) : null}
            </g>
          );
        })}
        <line x1={sob[0]} y1={sob[1]} x2={sob[2]} y2={sob[3]} stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
        <line x1={-sob[0]} y1={sob[1]} x2={-sob[2]} y2={sob[3]} stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
        {boc}
        {suor > 0 ? (
          <g>
            <Gota x={-44} y={-18 + ((f * 2) % 70)} />
            {suor > 1 ? <Gota x={46} y={-30 + ((f * 2 + 30) % 80)} /> : null}
            {suor > 2 ? <Gota x={-30} y={-40 + ((f * 3 + 12) % 90)} /> : null}
          </g>
        ) : null}
      </g>
      {maoNaFrente ? bracoDNode : null}
    </g>
  );
};

/* ------------------------- silhueta feminina ------------------------- */
const Silhueta: React.FC<{
  x: number;
  y: number;
  f: number;
  s?: number;
  tipo?: number;
  olhar?: number;
  cor?: string;
}> = ({x, y, f, s = 1, tipo = 0, olhar = 0, cor = "#0f1115"}) => {
  const bob = Math.sin(f / 9 + tipo * 1.7) * 2;
  return (
    <g transform={"translate(" + x + " " + (y + bob) + ") scale(" + s + ")"}>
      <path d="M-24,-232 L24,-232 L48,-70 L-48,-70 Z" fill={cor} />
      <path d="M-26,-226 L-44,-120" stroke={cor} strokeWidth={14} strokeLinecap="round" />
      <path d="M26,-226 L44,-120" stroke={cor} strokeWidth={14} strokeLinecap="round" />
      <path d="M-14,-72 L-16,0" stroke={cor} strokeWidth={16} strokeLinecap="round" />
      <path d="M14,-72 L16,0" stroke={cor} strokeWidth={16} strokeLinecap="round" />
      <g transform="translate(0 -290)">
        {tipo % 4 === 0 ? <path d="M-50,-4 Q-60,50 -44,90 L44,90 Q60,50 50,-4 Z" fill={cor} /> : null}
        {tipo % 4 === 2 ? <path d="M38,-12 Q92,8 80,72 Q58,40 38,10 Z" fill={cor} /> : null}
        <circle cx={0} cy={0} r={44} fill={cor} />
        {tipo % 4 === 1 ? <circle cx={0} cy={-54} r={19} fill={cor} /> : null}
        <ellipse cx={-16} cy={-2} rx={9} ry={5.5} fill="#f8fafc" />
        <ellipse cx={16} cy={-2} rx={9} ry={5.5} fill="#f8fafc" />
        <circle cx={-16 + olhar * 4} cy={-2} r={3} fill="#0f1115" />
        <circle cx={16 + olhar * 4} cy={-2} r={3} fill="#0f1115" />
      </g>
    </g>
  );
};

/* ------------------------- peças de cenário reutilizáveis ------------------------- */
const Estrelas: React.FC<{f: number; n: number; ymax: number}> = ({f, n, ymax}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const x = (i * 173 + 41) % 1080;
      const y = (i * 97 + 23) % ymax;
      const r = 1 + (i % 3) * 0.8;
      const o = 0.5 + 0.5 * Math.sin(f / 12 + i);
      return <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" opacity={o} />;
    })}
  </g>
);

const Grades: React.FC<{x0: number; x1: number; y0: number; y1: number; passo: number}> = ({
  x0,
  x1,
  y0,
  y1,
  passo,
}) => {
  const n = Math.floor((x1 - x0) / passo) + 1;
  return (
    <g stroke="#1f2937" strokeLinecap="round">
      {Array.from({length: n}, (_, i) => (
        <line key={i} x1={x0 + i * passo} y1={y0} x2={x0 + i * passo} y2={y1} strokeWidth={12} />
      ))}
      <line x1={x0 - 8} y1={y0 + 40} x2={x1 + 8} y2={y0 + 40} strokeWidth={14} />
      <line x1={x0 - 8} y1={(y0 + y1) / 2} x2={x1 + 8} y2={(y0 + y1) / 2} strokeWidth={14} />
      <line x1={x0 - 8} y1={y1 - 40} x2={x1 + 8} y2={y1 - 40} strokeWidth={14} />
    </g>
  );
};

/* =========================================================
   SEQUÊNCIA 1 — Pátio do presídio (0–390)
   ========================================================= */
const TEXTO_1 =
  "Meu nome é Lucas e eu sou o único homem nesse presídio feminino. Um erro absurdo no sistema fez isso acontecer... mas para entender como eu vim parar aqui, a gente precisa voltar quarenta e oito horas no tempo.";
const DEST_1 = ["Lucas", "único", "homem", "feminino", "erro", "absurdo", "quarenta", "oito", "horas"];

const Cena1: React.FC = () => {
  const f = useCurrentFrame();
  const arame =
    "M-20,515 " +
    Array.from({length: 32}, (_, i) => "L" + i * 36 + "," + (i % 2 ? 498 : 532)).join(" ");
  const fundo: [number, number, number][] = [
    [120, 1125, 0],
    [260, 1135, 1],
    [410, 1120, 2],
    [670, 1125, 3],
    [810, 1135, 4],
    [950, 1120, 5],
  ];
  const frente: [number, number, number][] = [
    [170, 1335, 6],
    [345, 1350, 7],
    [750, 1350, 8],
    [920, 1335, 9],
  ];
  return (
    <AbsoluteFill>
      <Mundo dur={390} de={{z: 1, x: 540, y: 960}} para={{z: 1.22, x: 540, y: 1040}} fundo="#6b7280">
        <defs>
          <linearGradient id="c1ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8d96a3" />
            <stop offset="100%" stopColor="#d1d5db" />
          </linearGradient>
          <pattern id="c1tijolo" width="80" height="40" patternUnits="userSpaceOnUse">
            <rect width="80" height="40" fill="#8b8f96" />
            <path d="M0,0 H80 M0,20 H80 M20,0 V20 M60,20 V40" stroke="#6f737a" strokeWidth="3" fill="none" />
          </pattern>
        </defs>
        <rect x={-300} y={-300} width={1680} height={1000} fill="url(#c1ceu)" />
        <rect x={-300} y={520} width={1680} height={760} fill="url(#c1tijolo)" />
        <rect x={-300} y={505} width={1680} height={24} fill="#5b5f66" />
        <path d={arame} fill="none" stroke="#1f2937" strokeWidth={4} />
        <g>
          <rect x={60} y={150} width={150} height={360} fill="#4b5563" stroke={TINTA} strokeWidth={5} />
          <rect x={30} y={110} width={210} height={50} fill="#374151" stroke={TINTA} strokeWidth={5} />
          <rect x={85} y={200} width={100} height={60} fill="#fde68a" stroke={TINTA} strokeWidth={4} />
          <polygon points="150,260 390,1240 -90,1240" fill="#fef9c3" opacity={0.1 + 0.04 * Math.sin(f / 8)} />
        </g>
        <rect x={-300} y={1250} width={1680} height={900} fill="#9a9a94" />
        <rect x={-300} y={1250} width={1680} height={14} fill="#6b6b66" />
        <path d="M-300,1480 H1380 M-300,1700 H1380" stroke="#7d7d77" strokeWidth={6} />
        <path d="M200,1250 L120,1920 M880,1250 L960,1920" stroke="#7d7d77" strokeWidth={6} />
        <ellipse cx={540} cy={1180} rx={280} ry={55} fill="#ffffff" opacity={0.16 + 0.04 * Math.sin(f / 6)} />
        {fundo.map((p) => (
          <Silhueta key={p[2]} x={p[0]} y={p[1]} f={f} s={0.8} tipo={p[2]} olhar={p[0] < 540 ? 1 : -1} cor="#2a2d34" />
        ))}
        <Pessoa
          x={540}
          y={1170}
          f={f}
          s={1.15}
          roupa="macacao"
          expr="medo"
          olhar={[Math.sin(f / 18), 0.1]}
          bE={38 + Math.sin(f / 5) * 5}
          bD={38 - Math.sin(f / 5) * 5}
          cE={-25}
          cD={-25}
          tremor={2.2}
          suor={3}
        />
        {frente.map((p) => (
          <Silhueta key={p[2]} x={p[0]} y={p[1]} f={f} s={1.08} tipo={p[2]} olhar={p[0] < 540 ? 1 : -1} cor="#0f1115" />
        ))}
        <Grades x0={-20} x1={150} y0={330} y1={1560} passo={42} />
        <Grades x0={930} x1={1100} y0={330} y1={1560} passo={42} />
      </Mundo>
      <Legenda texto={TEXTO_1} destaques={DEST_1} duracao={390} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 2 — Ponte Nova (390–750)
   ========================================================= */
const TEXTO_2 =
  "Na sexta-feira à noite, eu tive a brilhante ideia de pichar o pilar da Ponte Nova. Eu achei que não tinha ninguém olhando, mas a viatura brotou do escuro em menos de dois minutos e me levou direto para a delegacia.";
const DEST_2 = ["sexta-feira", "pichar", "pilar", "Ponte", "Nova", "viatura", "dois", "minutos", "delegacia"];

const EfeitoRebobinar: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= 30) {
    return null;
  }
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        <rect width="1080" height="1920" fill="#000000" opacity={0.22} />
        {Array.from({length: 16}, (_, i) => {
          const y = (i * 131 + f * 70) % 1920;
          return <rect key={i} x={0} y={y} width={1080} height={4 + (i % 4) * 7} fill="#ffffff" opacity={0.28} />;
        })}
        <rect x={0} y={(f * 97) % 1700} width={1080} height={120} fill="#ff2d55" opacity={0.18} />
        <rect x={0} y={(f * 53 + 600) % 1700} width={1080} height={90} fill="#22d3ee" opacity={0.18} />
        <g opacity={f % 8 < 6 ? 1 : 0.2}>
          <polygon points="60,130 130,90 130,170" fill="#ffffff" stroke="#000" strokeWidth={4} />
          <polygon points="125,130 195,90 195,170" fill="#ffffff" stroke="#000" strokeWidth={4} />
          <text x={215} y={166} fontFamily="Courier New, monospace" fontWeight={900} fontSize={80} fill="#ffffff" stroke="#000" strokeWidth={4} paintOrder="stroke">
            REW
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Cena2: React.FC = () => {
  const f = useCurrentFrame();
  const sirene = f >= 170;
  const azul = f % 16 < 8;
  const carroX = ramp(f, 170, 260, 1350, 760);
  const pegou = f >= 200;
  const reveal = ramp(f, 40, 170, 0, 360);
  const tracado = 1 - ramp(f, 60, 190, 0, 1);
  const particulas = Array.from({length: 6}, (_, i) => {
    const t = ((f * 5 + i * 15) % 90) / 90;
    return {x: 44 + t * 60, y: Math.sin(i * 2.1) * 10 * t, o: 1 - t};
  });
  return (
    <AbsoluteFill>
      <Mundo dur={360} de={{z: 1, x: 500, y: 960}} para={{z: 1.25, x: 600, y: 1130}} fundo="#050816">
        <defs>
          <linearGradient id="c2ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#070b22" />
            <stop offset="100%" stopColor="#25346b" />
          </linearGradient>
          <radialGradient id="c2lua" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#fff7d6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="c2poste" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <clipPath id="c2clip">
            <rect x={470} y={880} width={reveal} height={120} />
          </clipPath>
        </defs>
        <rect x={-300} y={-300} width={1680} height={1700} fill="url(#c2ceu)" />
        <Estrelas f={f} n={46} ymax={600} />
        <circle cx={820} cy={330} r={230} fill="url(#c2lua)" />
        <circle cx={820} cy={330} r={118} fill="#fff7d6" />
        <circle cx={785} cy={305} r={22} fill="#e8dfb8" />
        <circle cx={850} cy={365} r={30} fill="#e8dfb8" />
        <circle cx={800} cy={375} r={12} fill="#e8dfb8" />
        <rect x={-300} y={560} width={1680} height={80} fill="#2a2f3a" stroke="#0b0d14" strokeWidth={5} />
        <rect x={-300} y={520} width={1680} height={12} fill="#3a4050" />
        {Array.from({length: 22}, (_, i) => (
          <line key={i} x1={-260 + i * 70} y1={532} x2={-260 + i * 70} y2={560} stroke="#3a4050" strokeWidth={6} />
        ))}
        {[250, 830].map((px) => (
          <g key={px}>
            <circle cx={px} cy={430} r={90} fill="url(#c2poste)" />
            <rect x={px - 5} y={440} width={10} height={90} fill="#4b5563" />
            <circle cx={px} cy={432} r={12} fill="#fde68a" />
          </g>
        ))}
        <rect x={470} y={640} width={180} height={730} fill="#8a8d93" stroke="#0b0d14" strokeWidth={6} />
        <rect x={470} y={640} width={50} height={730} fill="#a7aab1" />
        {Array.from({length: 9}, (_, i) => (
          <line key={i} x1={470} y1={700 + i * 80} x2={650} y2={700 + i * 80} stroke="#6f7279" strokeWidth={3} />
        ))}
        <rect x={-300} y={1350} width={1680} height={700} fill="#14171f" />
        <rect x={-300} y={1350} width={1680} height={10} fill="#2a2f3a" />
        <g clipPath="url(#c2clip)">
          <text x={474} y={970} fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={100} fill="#22c55e" stroke="#052e16" strokeWidth={5} paintOrder="stroke" transform="rotate(-5 560 930)">
            LUCAS
          </text>
        </g>
        <path d="M500,1090 q40,-60 80,0 t80,0 M520,1130 l110,-30" pathLength={1} strokeDasharray={1} strokeDashoffset={tracado} fill="none" stroke="#ec4899" strokeWidth={10} strokeLinecap="round" />
        {[140, 940].map((px) => (
          <g key={px}>
            <circle cx={px} cy={870} r={170} fill="url(#c2poste)" />
            <rect x={px - 9} y={880} width={18} height={480} fill="#374151" stroke="#0b0d14" strokeWidth={3} />
            <rect x={px - 30} y={860} width={60} height={18} rx={6} fill="#4b5563" />
            <circle cx={px} cy={880} r={13} fill="#fde68a" />
          </g>
        ))}
        <Pessoa
          x={330}
          y={1330}
          f={f}
          s={1.05}
          roupa="civil"
          expr={pegou ? "choque" : "neutro"}
          olhar={pegou ? [1, 0] : [0.6, -0.2]}
          bE={pegou ? 165 : 10}
          bD={pegou ? 165 : 95 + Math.sin(f / 5) * 8}
          cD={pegou ? 0 : 40}
          suor={pegou ? 3 : 0}
          tremor={pegou ? 2 : 0}
          boca={pegou ? 1 : 0}
          itemD={
            pegou ? null : (
              <g transform="rotate(90)">
                <rect x={-9} y={-42} width={18} height={42} rx={4} fill="#9ca3af" stroke={TINTA} strokeWidth={3} />
                <rect x={-6} y={-52} width={12} height={12} fill="#ef4444" stroke={TINTA} strokeWidth={2} />
                {particulas.map((p, i) => (
                  <circle key={i} cx={-p.y} cy={-52 - p.x} r={4} fill="#22c55e" opacity={p.o} />
                ))}
              </g>
            )
          }
        />
        {sirene ? (
          <g transform={"translate(" + carroX + " 1390)"}>
            <rect x={-150} y={-90} width={300} height={70} rx={20} fill="#e5e7eb" stroke={TINTA} strokeWidth={5} />
            <path d="M-90,-90 L-60,-150 L70,-150 L100,-90 Z" fill="#cbd5e1" stroke={TINTA} strokeWidth={5} />
            <rect x={-30} y={-168} width={60} height={16} fill={azul ? "#3b82f6" : "#ef4444"} stroke={TINTA} strokeWidth={3} />
            <circle cx={-90} cy={-12} r={30} fill="#111827" stroke="#000" strokeWidth={4} />
            <circle cx={90} cy={-12} r={30} fill="#111827" stroke="#000" strokeWidth={4} />
            <text x={-60} y={-45} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={34} fill="#1d4ed8">POLÍCIA</text>
          </g>
        ) : null}
      </Mundo>
      {sirene ? (
        <AbsoluteFill style={{pointerEvents: "none"}}>
          <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="c2sirR" cx="100%" cy="0%" r="90%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="c2sirB" cx="0%" cy="0%" r="90%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="1080" height="1920" fill={azul ? "url(#c2sirB)" : "url(#c2sirR)"} />
          </svg>
        </AbsoluteFill>
      ) : null}
      <EfeitoRebobinar />
      <Legenda texto={TEXTO_2} destaques={DEST_2} duracao={360} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 3 — Delegacia (750–1170)
   ========================================================= */
const TEXTO_3 =
  "Era para ser só uma multa e serviço comunitário. Mas o escrivão estava virado no sono, digitou meu número de processo errado e vinculou a minha ficha ao mandado de transferência de uma detenta de alta periculosidade.";
const DEST_3 = ["multa", "escrivão", "sono", "errado", "mandado", "transferência", "detenta", "periculosidade"];

const Cena3: React.FC = () => {
  const f = useCurrentFrame();
  const numero = "9921-04-X";
  const digitados = Math.floor(ramp(f, 20, 140, 0, numero.length));
  const cursor = f % 20 < 12 ? "_" : " ";
  const alerta = f >= 150;
  const piscaAlerta = f % 14 < 8;
  const nod = 8 + 12 * Math.max(0, Math.sin(f / 16));
  const bateu = f % 10 < 5 ? 4 : -4;
  const zs = [0, 1, 2].map((i) => {
    const t = ((f + i * 28) % 84) / 84;
    return {x: 330 + t * 50 + i * 10, y: 880 - t * 130, o: 1 - t, tam: 40 + i * 10};
  });
  const ponteiro = f / 3;
  return (
    <AbsoluteFill>
      <Mundo dur={420} de={{z: 1, x: 540, y: 1000}} para={{z: 1.35, x: 650, y: 1010}} fundo="#d9d2c1">
        <rect x={-300} y={-300} width={1680} height={1500} fill="#d9d2c1" />
        <rect x={-300} y={820} width={1680} height={500} fill="#7c8a8f" />
        <rect x={-300} y={812} width={1680} height={16} fill="#4b5a5f" />
        <rect x={-300} y={1250} width={1680} height={800} fill="#8b7d6b" />
        {Array.from({length: 12}, (_, i) => (
          <line key={i} x1={-300 + i * 160} y1={1250} x2={-300 + i * 160 - 120} y2={1920} stroke="#6f6354" strokeWidth={4} />
        ))}
        <rect x={160} y={250} width={760} height={140} rx={18} fill="#1e3a8a" stroke={TINTA} strokeWidth={6} />
        <text x={540} y={345} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={54} fill={OURO}>
          DELEGACIA DE POLÍCIA
        </text>
        <circle cx={90} cy={320} r={50} fill={OURO} stroke={TINTA} strokeWidth={5} />
        <polygon points="90,285 99,310 126,310 104,326 112,352 90,336 68,352 76,326 54,310 81,310" fill="#1e3a8a" />
        <rect x={60} y={470} width={230} height={300} fill="#f5f0dc" stroke={TINTA} strokeWidth={5} />
        <text x={175} y={520} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={30} fill="#b91c1c">
          PROCURADO
        </text>
        <circle cx={175} cy={610} r={50} fill="#9ca3af" stroke={TINTA} strokeWidth={4} />
        <rect x={125} y={660} width={100} height={70} fill="#9ca3af" stroke={TINTA} strokeWidth={4} />
        <circle cx={860} cy={560} r={78} fill="#ffffff" stroke={TINTA} strokeWidth={6} />
        <line x1={860} y1={560} x2={860 + Math.sin(rad(ponteiro)) * 50} y2={560 - Math.cos(rad(ponteiro)) * 50} stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
        <line x1={860} y1={560} x2={860 + Math.sin(rad(ponteiro / 12)) * 34} y2={560 - Math.cos(rad(ponteiro / 12)) * 34} stroke={TINTA} strokeWidth={8} strokeLinecap="round" />
        <rect x={380} y={430} width={320} height={24} rx={8} fill="#fef9c3" opacity={0.85} />
        <Pessoa
          x={250}
          y={1345}
          f={f}
          s={1.15}
          roupa="escrivao"
          expr="sonolento"
          boca={0.7 * Math.max(0, Math.sin(f / 40))}
          olhar={[0.5, 0.6]}
          bE={20 + bateu * 0.3}
          bD={20 - bateu * 0.3}
          cE={-70}
          cD={-70}
          cabeca={nod}
        />
        {zs.map((z, i) => (
          <text key={i} x={z.x} y={z.y} fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={z.tam} fill="#ffffff" stroke="#1e3a8a" strokeWidth={4} paintOrder="stroke" opacity={z.o}>
            Z
          </text>
        ))}
        <rect x={150} y={1216} width={200} height={16} rx={4} fill="#374151" stroke={TINTA} strokeWidth={3} />
        <rect x={60} y={1230} width={940} height={36} rx={6} fill="#a16207" stroke={TINTA} strokeWidth={5} />
        <rect x={90} y={1266} width={880} height={260} fill="#854d0e" stroke={TINTA} strokeWidth={5} />
        <rect x={120} y={1300} width={380} height={190} rx={10} fill="#713f12" stroke={TINTA} strokeWidth={4} />
        <rect x={690} y={1170} width={60} height={62} fill="#4b5563" stroke={TINTA} strokeWidth={4} />
        <rect x={640} y={1222} width={160} height={14} rx={5} fill="#374151" stroke={TINTA} strokeWidth={3} />
        <rect x={470} y={850} width={440} height={330} rx={18} fill="#1f2937" stroke={TINTA} strokeWidth={6} />
        <rect x={490} y={870} width={400} height={285} fill="#0b3a6b" />
        <g fontFamily="Courier New, monospace" fontWeight={700} fontSize={26} fill="#a7f3d0">
          <text x={506} y={908}>SISTEMA PENAL v2.1</text>
          <text x={506} y={954}>NOME: LUCAS M.</text>
          <text x={506} y={1000}>PROC: {numero.slice(0, digitados)}{digitados < numero.length ? cursor : ""}</text>
          {alerta ? <text x={506} y={1046} fill="#fca5a5">MANDADO: #4471-F</text> : null}
        </g>
        {alerta ? (
          <g opacity={piscaAlerta ? 1 : 0.35}>
            <rect x={490} y={1062} width={400} height={92} fill="#dc2626" stroke="#ffffff" strokeWidth={4} />
            <polygon points="520,1076 546,1122 494,1122" transform="translate(8 0)" fill={OURO} stroke={TINTA} strokeWidth={3} />
            <text x={556} y={1104} fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={22} fill="#ffffff">
              ERRO DE TRANSFERÊNCIA
            </text>
            <text x={560} y={1136} fontFamily="Arial, sans-serif" fontWeight={700} fontSize={20} fill="#ffe4e6">
              FICHA VINCULADA AO MANDADO
            </text>
          </g>
        ) : null}
        <Pessoa
          x={930}
          y={1500}
          f={f}
          s={0.95}
          flip={true}
          roupa="civil"
          expr={alerta ? "choque" : "medo"}
          olhar={[-1, 0]}
          bE={90 + Math.sin(f / 6) * 15}
          cE={20}
          bD={10}
          suor={alerta ? 3 : 1}
          tremor={alerta ? 2 : 0.5}
          boca={alerta ? 1 : 0}
        />
      </Mundo>
      {alerta ? (
        <AbsoluteFill style={{backgroundColor: "#dc2626", opacity: piscaAlerta ? 0.16 : 0, pointerEvents: "none"}} />
      ) : null}
      <Legenda texto={TEXTO_3} destaques={DEST_3} duracao={420} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 4 — Portão da penitenciária, 4h da manhã (1170–1620)
   ========================================================= */
const TEXTO_4 =
  "Quando o camburão chegou na penitenciária às quatro da manhã, o sistema estadual tinha acabado de cair. Eu tentei explicar que tinha um erro, mas a agente de plantão só mandou eu calar a boca, vestir o uniforme e entrar na cela.";
const DEST_4 = ["camburão", "quatro", "sistema", "cair", "erro", "calar", "uniforme", "cela"];

const Cena4: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ciclo = f % 40;
  const carimbo = ciclo < 20 ? ramp(ciclo, 0, 20, 0, 1) : ramp(ciclo, 20, 40, 1, 0);
  const batida = ciclo >= 18 && ciclo < 26;
  const uniforme = f >= 340;
  const poof = f >= 336 && f < 372;
  const caminha = f >= 395;
  const lx = caminha ? lerp(400, 520, ease((f - 395) / 55)) : 400;
  const falaP = Math.abs(Math.sin(f / 3));
  const pop = spring({frame: f % 24, fps, config: {damping: 8}});
  const luz = f % 60 < 52 ? 1 : 0.5;
  return (
    <AbsoluteFill>
      <Mundo dur={450} de={{z: 1, x: 540, y: 1000}} para={{z: 1.22, x: 560, y: 1060}} fundo="#0a1022">
        <defs>
          <linearGradient id="c4ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#040712" />
            <stop offset="100%" stopColor="#1b2548" />
          </linearGradient>
          <pattern id="c4tijolo" width="80" height="40" patternUnits="userSpaceOnUse">
            <rect width="80" height="40" fill="#3b3f48" />
            <path d="M0,0 H80 M0,20 H80 M20,0 V20 M60,20 V40" stroke="#2a2d34" strokeWidth="3" fill="none" />
          </pattern>
          <radialGradient id="c4holofote" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={-300} y={-300} width={1680} height={1000} fill="url(#c4ceu)" />
        <Estrelas f={f} n={30} ymax={420} />
        <rect x={-300} y={420} width={1680} height={940} fill="url(#c4tijolo)" />
        <rect x={-300} y={410} width={1680} height={20} fill="#1f2229" />
        <path d={"M-20,400 " + Array.from({length: 32}, (_, i) => "L" + i * 36 + "," + (i % 2 ? 384 : 414)).join(" ")} fill="none" stroke="#9ca3af" strokeWidth={3} />
        <rect x={80} y={230} width={230} height={110} rx={10} fill="#050505" stroke="#374151" strokeWidth={6} />
        <text x={195} y={310} textAnchor="middle" fontFamily="Courier New, monospace" fontWeight={900} fontSize={80} fill="#ef4444">
          04:00
        </text>
        <rect x={250} y={520} width={580} height={150} rx={12} fill="#dc2626" stroke="#ffffff" strokeWidth={8} />
        <text x={540} y={620} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={76} fill="#ffffff">
          ALA FEMININA
        </text>
        <rect x={290} y={470} width={500} height={40} fill="#4b5563" stroke={TINTA} strokeWidth={4} />
        <text x={540} y={500} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={800} fontSize={26} fill="#e5e7eb">
          PENITENCIÁRIA ESTADUAL
        </text>
        <rect x={290} y={700} width={500} height={650} fill="#2b2f38" stroke={TINTA} strokeWidth={6} />
        <rect x={300} y={710} width={235} height={630} fill="#4b5563" stroke={TINTA} strokeWidth={5} />
        <rect x={545} y={710} width={235} height={630} fill="#4b5563" stroke={TINTA} strokeWidth={5} />
        {Array.from({length: 8}, (_, i) => (
          <g key={i}>
            <line x1={330 + i * 28} y1={730} x2={330 + i * 28} y2={1320} stroke="#1f2937" strokeWidth={8} />
            <line x1={572 + i * 28} y1={730} x2={572 + i * 28} y2={1320} stroke="#1f2937" strokeWidth={8} />
          </g>
        ))}
        <rect x={296} y={950} width={488} height={20} fill="#1f2937" />
        <circle cx={540} cy={1000} r={26} fill="#fbbf24" stroke={TINTA} strokeWidth={5} />
        {[140, 940].map((px) => (
          <g key={px} opacity={luz}>
            <circle cx={px} cy={700} r={230} fill="url(#c4holofote)" />
            <rect x={px - 10} y={700} width={20} height={650} fill="#374151" />
            <rect x={px - 40} y={680} width={80} height={36} rx={8} fill="#e5e7eb" stroke={TINTA} strokeWidth={4} />
          </g>
        ))}
        <rect x={-300} y={1350} width={1680} height={700} fill="#1c1f27" />
        <path d="M-300,1560 H1380 M-300,1760 H1380" stroke="#3a3f4a" strokeWidth={8} />
        <g transform="translate(-170 1300)">
          <rect x={0} y={20} width={330} height={170} rx={20} fill="#e5e7eb" stroke={TINTA} strokeWidth={5} />
          <rect x={20} y={50} width={130} height={60} fill="#1f2937" stroke={TINTA} strokeWidth={4} />
          <line x1={55} y1={50} x2={55} y2={110} stroke="#9ca3af" strokeWidth={5} />
          <line x1={90} y1={50} x2={90} y2={110} stroke="#9ca3af" strokeWidth={5} />
          <line x1={125} y1={50} x2={125} y2={110} stroke="#9ca3af" strokeWidth={5} />
          <rect x={120} y={0} width={80} height={22} fill={f % 16 < 8 ? "#3b82f6" : "#ef4444"} stroke={TINTA} strokeWidth={3} />
          <circle cx={70} cy={192} r={34} fill="#111827" stroke="#000" strokeWidth={4} />
          <circle cx={260} cy={192} r={34} fill="#111827" stroke="#000" strokeWidth={4} />
        </g>
        <Pessoa
          x={lx}
          y={1480}
          f={f}
          s={1.08}
          roupa={uniforme ? "macacao" : "civil"}
          expr={caminha ? "tedio" : "fala"}
          boca={caminha ? 0 : falaP}
          olhar={[1, 0]}
          bE={caminha ? 10 : 100 + Math.sin(f / 4) * 40}
          bD={caminha ? 10 : 100 + Math.cos(f / 4) * 40}
          cE={caminha ? 0 : 30 * Math.sin(f / 4)}
          cD={caminha ? 0 : -30 * Math.cos(f / 4)}
          suor={2}
          passo={caminha ? f / 3 : undefined}
        />
        {poof ? (
          <g>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const k = ramp(f, 336, 372, 0, 1);
              return (
                <circle key={i} cx={lx + Math.cos(i * 1.05) * 110 * k} cy={1260 + Math.sin(i * 1.05) * 140 * k} r={30 + 40 * k} fill="#e5e7eb" opacity={1 - k} />
              );
            })}
          </g>
        ) : null}
        {!caminha ? (
          <g transform={"translate(" + (lx - 30) + " 1040) scale(" + (0.9 + pop * 0.15) + ")"}>
            <ellipse cx={0} cy={0} rx={130} ry={64} fill="#ffffff" stroke={TINTA} strokeWidth={5} />
            <polygon points="30,52 70,95 70,48" fill="#ffffff" stroke={TINTA} strokeWidth={5} />
            <ellipse cx={0} cy={0} rx={126} ry={60} fill="#ffffff" />
            <text x={0} y={18} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={54} fill="#dc2626">
              ERRO!?
            </text>
          </g>
        ) : null}
        <Pessoa
          x={720}
          y={1480}
          f={f}
          s={1.08}
          flip={true}
          roupa="guarda"
          expr="tedio"
          olhar={[0.9, -0.5]}
          bE={caminha ? 95 : 30}
          cE={caminha ? 0 : -70}
          bD={caminha ? 10 : 55 + carimbo * 55}
          cD={caminha ? 0 : 40 - carimbo * 40}
          cabeca={-10}
          itemE={
            caminha ? null : (
              <g transform="rotate(8)">
                <rect x={-8} y={-62} width={78} height={100} rx={6} fill="#92400e" stroke={TINTA} strokeWidth={4} />
                <rect x={0} y={-52} width={62} height={80} fill="#fefce8" />
                <path d="M8,-36 H54 M8,-22 H54 M8,-8 H54" stroke="#9ca3af" strokeWidth={3} />
                <circle cx={32} cy={10} r={10} fill="none" stroke="#dc2626" strokeWidth={3} opacity={batida ? 1 : 0.35} />
              </g>
            )
          }
          itemD={
            caminha ? null : (
              <g>
                <rect x={-10} y={-26} width={20} height={26} rx={4} fill="#dc2626" stroke={TINTA} strokeWidth={3} />
                <rect x={-5} y={-52} width={10} height={28} fill="#7c2d12" stroke={TINTA} strokeWidth={3} />
              </g>
            )
          }
        />
        {batida ? (
          <text x={640} y={1170} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={52} fill="#fde047" stroke={TINTA} strokeWidth={5} paintOrder="stroke">
            TUM!
          </text>
        ) : null}
      </Mundo>
      <Legenda texto={TEXTO_4} destaques={DEST_4} duracao={450} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 5 — Corredor e a detenta alta (1620–2040)
   ========================================================= */
const TEXTO_5 =
  "Quando a sirene tocou às seis da manhã e as portas abriram, quatrocentas mulheres olharam para mim ao mesmo tempo. A maior delas, cheia de tatuagens no pescoço, veio caminhando devagar na minha direção e parou a um palmo do meu rosto.";
const DEST_5 = ["sirene", "seis", "portas", "quatrocentas", "mulheres", "tatuagens", "pescoço", "palmo"];

const parede = (d: number) => ({
  xe: lerp(-200, 440, d),
  xd: lerp(1280, 640, d),
  topo: lerp(-100, 790, d),
  base: lerp(2020, 960, d),
});

const Cena5: React.FC = () => {
  const f = useCurrentFrame();
  const q = ease(ramp(f, 40, 340, 0, 1));
  const chegou = f >= 340;
  const portas: [number, number][] = [
    [0.16, 0.3],
    [0.4, 0.5],
    [0.58, 0.68],
    [0.74, 0.82],
  ];
  const multidao: [number, number, number][] = [
    [0.72, 0.15, 0],
    [0.7, 0.88, 1],
    [0.58, 0.25, 2],
    [0.56, 0.78, 3],
    [0.45, 0.08, 4],
    [0.44, 0.93, 5],
    [0.4, 0.4, 6],
    [0.38, 0.62, 7],
    [0.28, 0.2, 8],
    [0.27, 0.84, 9],
    [0.8, 0.45, 10],
    [0.82, 0.58, 11],
    [0.14, 0.1, 12],
    [0.12, 0.92, 13],
  ];
  const inm = {
    x: lerp(560, 700, q),
    y: lerp(985, 1700, q),
    s: lerp(0.3, 1.45, q),
  };
  const poly = (pts: [number, number][]) => pts.map((p) => p[0] + "," + p[1]).join(" ");
  const lado = (esq: boolean, d1: number, d2: number, f1: number, f2: number) => {
    const a = parede(d1);
    const b = parede(d2);
    const xa = esq ? a.xe : a.xd;
    const xb = esq ? b.xe : b.xd;
    return poly([
      [xa, lerp(a.topo, a.base, f1)],
      [xb, lerp(b.topo, b.base, f1)],
      [xb, lerp(b.topo, b.base, f2)],
      [xa, lerp(a.topo, a.base, f2)],
    ]);
  };
  return (
    <AbsoluteFill>
      <Mundo dur={420} de={{z: 1, x: 540, y: 960}} para={{z: 2.4, x: 540, y: 1300}} fundo="#1f2430">
        <polygon points="-200,-100 440,790 440,960 -200,2020" fill="#59606e" />
        <polygon points="1280,-100 640,790 640,960 1280,2020" fill="#59606e" />
        <polygon points="-200,2020 440,960 640,960 1280,2020" fill="#7b7f88" />
        <polygon points="-200,-100 440,790 640,790 1280,-100" fill="#3b404b" />
        <rect x={440} y={790} width={200} height={170} fill="#cbd5e1" />
        <rect x={470} y={820} width={140} height={140} fill="#fef9c3" />
        {portas.map((p, i) => (
          <g key={i}>
            <polygon points={lado(true, p[0], p[1], 0.3, 0.9)} fill="#0b0c10" stroke={TINTA} strokeWidth={4} />
            <polygon points={lado(false, p[0], p[1], 0.3, 0.9)} fill="#0b0c10" stroke={TINTA} strokeWidth={4} />
            <polygon points={lado(true, p[1] - 0.02, p[1], 0.3, 0.9)} fill="#9ca3af" stroke={TINTA} strokeWidth={3} />
            <polygon points={lado(false, p[1] - 0.02, p[1], 0.3, 0.9)} fill="#9ca3af" stroke={TINTA} strokeWidth={3} />
          </g>
        ))}
        {[0.2, 0.45, 0.65, 0.82].map((d, i) => {
          const a = parede(d);
          return (
            <g key={i}>
              <rect x={(a.xe + a.xd) / 2 - 50 * lerp(1.4, 0.2, d)} y={a.topo + 10} width={100 * lerp(1.4, 0.2, d)} height={16 * lerp(1.4, 0.3, d)} fill="#fef9c3" opacity={0.7} />
            </g>
          );
        })}
        {multidao.map((m) => {
          const p = parede(m[0]);
          const v = Math.round(lerp(14, 60, m[0]));
          return (
            <Silhueta
              key={m[2]}
              x={lerp(p.xe, p.xd, m[1])}
              y={p.base - 6}
              f={f}
              s={lerp(1.35, 0.2, m[0])}
              tipo={m[2]}
              olhar={m[1] < 0.5 ? 1 : -1}
              cor={"rgb(" + v + "," + v + "," + (v + 6) + ")"}
            />
          );
        })}
        <g transform={"translate(540 330) rotate(" + f * 12 + ")"}>
          <polygon points="0,0 -260,-60 -260,60" fill="#ef4444" opacity={0.28} />
          <polygon points="0,0 260,-60 260,60" fill="#ef4444" opacity={0.28} />
        </g>
        <circle cx={540} cy={330} r={30} fill={f % 20 < 10 ? "#ef4444" : "#7f1d1d"} stroke={TINTA} strokeWidth={5} />
        <rect x={880} y={120} width={180} height={90} rx={10} fill="#050505" stroke="#374151" strokeWidth={5} />
        <text x={970} y={190} textAnchor="middle" fontFamily="Courier New, monospace" fontWeight={900} fontSize={64} fill="#ef4444">
          06:00
        </text>
        <Pessoa
          x={inm.x}
          y={inm.y}
          f={f}
          s={inm.s}
          roupa="detenta"
          expr="serio"
          olhar={[-1, 0.1]}
          cabelo="rabo"
          corCabelo="#1a1a1a"
          tattoo={true}
          passo={chegou ? undefined : f / 3}
          bE={chegou ? 6 : undefined}
          bD={chegou ? 6 : undefined}
        />
        <Pessoa
          x={380}
          y={1700}
          f={f}
          s={1.2}
          roupa="macacao"
          expr={chegou ? "choque" : "medo"}
          olhar={[1, 0.1]}
          bE={22 + Math.sin(f / 4) * 4}
          bD={22 - Math.sin(f / 4) * 4}
          cE={-40}
          cD={-40}
          tremor={2.6}
          suor={3}
          boca={chegou ? 0.8 : 0}
        />
      </Mundo>
      <AbsoluteFill style={{backgroundColor: "#ef4444", opacity: 0.06 + 0.07 * Math.sin(f / 5), pointerEvents: "none"}} />
      <Legenda texto={TEXTO_5} destaques={DEST_5} duracao={420} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 6 — Close nos dois rostos, SHHH! (2040–2400)
   ========================================================= */
const TEXTO_6 =
  "Eu achei que era o meu fim... até ela sussurrar: Fica quieto e finge que é meu primo transferido. Se os guardas descobrirem o erro agora, vão cancelar a visita íntima do pavilhão inteiro hoje.";
const DEST_6 = ["fim", "sussurrar", "quieto", "finge", "primo", "transferido", "cancelar", "visita"];

const Cena6: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const aliviado = f >= 260;
  const chegaK = ease(ramp(f, 0, 70, 0, 1));
  const gesto = ramp(f, 110, 140, 0, 1);
  const shhh = spring({frame: Math.max(0, f - 140), fps, config: {damping: 9, stiffness: 140}});
  const mostraShhh = f >= 140;
  const sussurro = Math.abs(Math.sin(f / 4));
  const ondas = [0, 1, 2].map((i) => {
    const t = ((f + i * 14) % 42) / 42;
    return {r: 20 + t * 60, o: 0.7 * (1 - t)};
  });
  return (
    <AbsoluteFill>
      <Mundo dur={360} de={{z: 1, x: 540, y: 1000}} para={{z: 1.12, x: 540, y: 1020}} fundo="#1b1226">
        <defs>
          <radialGradient id="c6luz" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1b1226" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={-300} y={-300} width={1680} height={2400} fill="#1b1226" />
        <rect x={-300} y={-300} width={1680} height={2400} fill="url(#c6luz)" />
        <rect x={-300} y={1150} width={1680} height={30} fill="#2d2040" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={-100 + i * 260} y1={-300} x2={-100 + i * 260} y2={1150} stroke="#2d2040" strokeWidth={10} />
        ))}
        <Pessoa
          x={330}
          y={1930}
          f={f}
          s={3.1}
          roupa="macacao"
          expr={aliviado ? "alivio" : "medo"}
          olhar={[1, 0.1]}
          cabeca={8}
          suor={aliviado ? 0 : 3}
          tremor={aliviado ? 0 : 1.5}
          bE={20}
          bD={20}
        />
        <Pessoa
          x={lerp(900, 750, chegaK)}
          y={1930}
          f={f}
          s={3.1}
          flip={true}
          roupa="detenta"
          expr="serio"
          olhar={[1, 0]}
          cabeca={-8}
          cabelo="rabo"
          corCabelo="#1a1a1a"
          tattoo={true}
          maoNaFrente={f >= 110}
          boca={mostraShhh ? 0 : 0.3 * sussurro}
          bD={ramp(f, 110, 140, 20, 140)}
          cD={ramp(f, 110, 140, 0, -226)}
          bE={20}
          itemD={
            gesto > 0.5 ? (
              <rect x={-8} y={-34} width={16} height={34} rx={8} fill={PELE} stroke={TINTA} strokeWidth={3} />
            ) : null
          }
        />
        {mostraShhh ? null : (
          <g>
            {ondas.map((o, i) => (
              <circle key={i} cx={640} cy={1090} r={o.r} fill="none" stroke="#ffffff" strokeWidth={4} opacity={o.o} />
            ))}
          </g>
        )}
        {mostraShhh ? (
          <g transform={"translate(540 640) rotate(-8) scale(" + (0.4 + shhh * 0.6) + ")"}>
            <circle cx={0} cy={-190} r={110} fill={OURO} stroke={TINTA} strokeWidth={8} />
            <path d="M-50,-170 Q-25,-205 0,-185 Q25,-205 50,-170 Q0,-130 -50,-170Z" fill="#dc2626" stroke={TINTA} strokeWidth={5} />
            <rect x={-12} y={-290} width={24} height={110} rx={12} fill={PELE} stroke={TINTA} strokeWidth={5} />
            <text x={0} y={60} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={150} fill="#ffffff" stroke={TINTA} strokeWidth={14} paintOrder="stroke">
              SHHH!
            </text>
          </g>
        ) : null}
      </Mundo>
      <Legenda texto={TEXTO_6} destaques={DEST_6} duracao={360} />
    </AbsoluteFill>
  );
};

/* =========================================================
   SEQUÊNCIA 7 — A sombra do inspetor (2400–2700) — corte seco no 2700
   ========================================================= */
const TEXTO_7 =
  "Agora eu tenho que sobreviver até segunda-feira sem abrir a boca... e o pior: o inspetor chefe acabou de chamar o meu número para a revista...";
const DEST_7 = ["sobreviver", "segunda-feira", "abrir", "boca", "pior", "inspetor", "revista"];

const Inspetor: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
    <path d="M-40,-240 L40,-240 L52,-80 L-52,-80 Z" fill="#05060a" />
    <rect x={-34} y={-90} width={26} height={90} fill="#05060a" />
    <rect x={8} y={-90} width={26} height={90} fill="#05060a" />
    <path d="M-34,-226 L-74,-168" stroke="#05060a" strokeWidth={18} strokeLinecap="round" />
    <path d="M34,-226 L52,-130" stroke="#05060a" strokeWidth={18} strokeLinecap="round" />
    <circle cx={0} cy={-290} r={46} fill="#05060a" />
    <path d="M-56,-318 L56,-318 L44,-352 Q0,-372 -44,-352 Z" fill="#05060a" />
    <rect x={-60} y={-326} width={120} height={12} fill="#05060a" />
    <rect x={-24} y={-292} width={16} height={6} fill="#ffffff" />
    <rect x={8} y={-292} width={16} height={6} fill="#ffffff" />
    <g transform="rotate(-12 -90 -170)">
      <rect x={-132} y={-222} width={84} height={108} rx={6} fill="#f5f0dc" stroke="#05060a" strokeWidth={5} />
      <text x={-90} y={-176} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={19} fill="#111111">
        Nº 4471
      </text>
      <path d="M-120,-156 H-60 M-120,-138 H-60" stroke="#9ca3af" strokeWidth={3} />
    </g>
  </g>
);

const Cena7: React.FC = () => {
  const f = useCurrentFrame();
  const entra = ease(ramp(f, 30, 110, 0, 1));
  const inspX = lerp(1250, 900, entra);
  const sombra = ramp(f, 30, 130, 0, 1);
  const piscar = 0.08 + 0.1 * Math.abs(Math.sin(f / 7));
  return (
    <AbsoluteFill>
      <Mundo dur={300} de={{z: 1, x: 540, y: 1000}} para={{z: 1.18, x: 560, y: 1040}} fundo="#2a2f3a">
        <defs>
          <linearGradient id="c7porta" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
          <linearGradient id="c7sombra" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x={-300} y={-300} width={1680} height={1600} fill="#3b404b" />
        <rect x={-300} y={1250} width={1680} height={800} fill="#575c66" />
        <rect x={-300} y={1244} width={1680} height={12} fill="#2a2f3a" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={40 + i * 180} y1={-300} x2={40 + i * 180} y2={1244} stroke="#2a2f3a" strokeWidth={8} />
        ))}
        <rect x={760} y={470} width={250} height={800} fill="#1f2229" stroke={TINTA} strokeWidth={8} />
        <rect x={776} y={486} width={218} height={770} fill="url(#c7porta)" />
        <polygon points="776,1256 994,1256 120,1480 -300,1480" fill="#fde68a" opacity={0.28} />
        <polygon points={"880," + 1256 + " 1000," + 1256 + " " + (1000 - 1180 * sombra) + ",1600 " + (880 - 1180 * sombra) + ",1560"} fill="url(#c7sombra)" />
        <Inspetor x={inspX} y={1256} s={1.55} />
        <Pessoa
          x={470}
          y={1500}
          f={f}
          s={1.75}
          roupa="macacao"
          expr="choque"
          olhar={[1, 0]}
          boca={0.9}
          suor={3}
          tremor={3}
          bE={28}
          bD={28}
          cE={-20}
          cD={-20}
        />
        <circle cx={540} cy={150} r={26} fill="#ef4444" opacity={0.9} />
      </Mundo>
      <AbsoluteFill style={{backgroundColor: "#ef4444", opacity: piscar, pointerEvents: "none"}} />
      <Legenda texto={TEXTO_7} destaques={DEST_7} duracao={300} />
    </AbsoluteFill>
  );
};

/* =========================================================
   COMPOSIÇÃO FINAL — 2700 frames, corte seco no último frame
   ========================================================= */
export const CenaPresidio: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: "#000000"}}>
      {USAR_AUDIO ? <Audio src={staticFile("narracao_lucas.mp3")} /> : null}
      <Sequence from={0} durationInFrames={390}>
        <Cena1 />
      </Sequence>
      <Sequence from={390} durationInFrames={360}>
        <Cena2 />
      </Sequence>
      <Sequence from={750} durationInFrames={420}>
        <Cena3 />
      </Sequence>
      <Sequence from={1170} durationInFrames={450}>
        <Cena4 />
      </Sequence>
      <Sequence from={1620} durationInFrames={420}>
        <Cena5 />
      </Sequence>
      <Sequence from={2040} durationInFrames={360}>
        <Cena6 />
      </Sequence>
      <Sequence from={2400} durationInFrames={300}>
        <Cena7 />
      </Sequence>
    </AbsoluteFill>
  );
};

export default CenaPresidio;
