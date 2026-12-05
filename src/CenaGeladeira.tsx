import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useGLTF} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

/* ============================================================
   TRAVAS DE HARDWARE (2 GB VRAM)
   - dpr={1}, PCFShadowMap, sombra 1024, sem antialias, sem pós-processamento
   - dispose: ao trocar de cena a cena antiga é desmontada (R3F descarta as
     geometrias/materiais declarativos) e os .glb clonados são descartados no
     cleanup do <Model/>; o <SceneHost/> ainda limpa as render lists.
   - Render local: npx remotion render CenaGeladeira out/video.mp4 --concurrency=1
   ============================================================ */

type V3 = [number, number, number];

/* ---------- timestamps da ElevenLabs (convert_with_timestamps) ---------- */
export type Alignment = {chars: string[]; starts: number[]; ends: number[]};
export type CenaGeladeiraProps = {align: Alignment | null};

export const parseAlignment = (raw: any): Alignment => {
  const a = raw?.alignment ?? raw?.normalized_alignment ?? raw;
  const chars = a?.characters;
  const starts = a?.character_start_times_seconds;
  const ends = a?.character_end_times_seconds;
  if (!Array.isArray(chars) || !Array.isArray(starts) || !Array.isArray(ends) || chars.length === 0) {
    throw new Error(
      'timestamps.json fora do formato esperado. Preciso de "characters", ' +
        '"character_start_times_seconds" e "character_end_times_seconds" ' +
        '(direto na raiz ou dentro de "alignment").'
    );
  }
  return {chars, starts, ends};
};

type Word = {text: string; norm: string; start: number; end: number};
const norm = (w: string) => w.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');

const buildWords = (a: Alignment): Word[] => {
  const words: Word[] = [];
  let cur = '';
  let s = 0;
  let e = 0;
  const flush = () => {
    if (cur) {
      words.push({text: cur, norm: norm(cur), start: s, end: e});
      cur = '';
    }
  };
  a.chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      flush();
      return;
    }
    if (!cur) s = a.starts[i];
    cur += c;
    e = a.ends[i];
  });
  flush();
  return words;
};

const findPhrase = (words: Word[], phrase: string, from: number): number => {
  const target = phrase.split(' ').map(norm);
  for (let i = from; i <= words.length - target.length; i++) {
    if (target.every((w, k) => words[i + k].norm === w)) return i;
  }
  throw new Error('Frase-âncora não encontrada no timestamps.json: "' + phrase + '"');
};

/* ---------- abertura de boca por letra (vogal abre mais) ---------- */
const charOpen = (c: string) => {
  if (/[aáàâã]/i.test(c)) return 1;
  if (/[eéêioóôõuúü]/i.test(c)) return 0.7;
  if (/[\s.,;:!?-]/.test(c)) return 0;
  return 0.35;
};
const mouthAt = (a: Alignment, t: number): number => {
  let lo = 0;
  let hi = a.starts.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (t < a.starts[m]) hi = m - 1;
    else if (t >= a.ends[m]) lo = m + 1;
    else return charOpen(a.chars[m]);
  }
  return 0;
};

/* ---------- utilidades ---------- */
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const bowCurve = (dt: number, len = 1.1, amt = 0.9) =>
  dt < 0 || dt > len ? 0 : Math.sin((dt / len) * Math.PI) * amt;
const safe = (x: number) => Math.max(x, 0.001);
const FONT = 'Impact, "Arial Black", Arial, sans-serif';
const SUB_Y = 0.68; // posição vertical das legendas (0 = topo, 1 = base)

/* ---------- modelos do ACERVO (.glb) ---------- */
const MODEL_DIR = 'modelos/';
const modelUrl = (n: string) => staticFile(MODEL_DIR + n + '.glb');
const USED_MODELS = [
  'wall', 'wallWindow', 'kitchenFridgeLarge', 'kitchenMicrowave', 'kitchenCabinet',
  'rugRound', 'sideTable', 'lampRoundTable', 'trashcan', 'desk', 'computerScreen',
  'chairDesk', 'pottedPlant',
];
if (typeof window !== 'undefined') {
  USED_MODELS.forEach((n) => useGLTF.preload(modelUrl(n)));
}

// Normaliza qualquer .glb pela altura (h) ou largura (w), apoia na base e centraliza.
const Model: React.FC<{name: string; h?: number; w?: number; pos?: V3; rot?: V3}> = ({
  name, h, w, pos = [0, 0, 0], rot = [0, 0, 0],
}) => {
  const {scene} = useGLTF(modelUrl(name));
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.material = Array.isArray(m.material)
          ? m.material.map((x) => x.clone())
          : (m.material as THREE.Material).clone();
      }
    });
    const size = new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3());
    const k = h ? h / (size.y || 1) : w ? w / (size.x || 1) : 1;
    c.scale.setScalar(k);
    const b = new THREE.Box3().setFromObject(c);
    const ctr = b.getCenter(new THREE.Vector3());
    c.position.set(-ctr.x, -b.min.y, -ctr.z);
    const g = new THREE.Group();
    g.add(c);
    return g;
  }, [scene, h, w]);
  useEffect(
    () => () => {
      obj.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
        }
      });
    },
    [obj]
  );
  return <primitive object={obj} position={pos} rotation={rot} />;
};

/* ---------- primitivas procedurais (low-poly, material Lambert) ---------- */
type Pt = {pos?: V3; rot?: V3; s?: V3 | number; c?: string; em?: number};
const Ball: React.FC<Pt & {r?: number}> = ({pos, rot, s, c = '#fff', em = 0, r = 0.5}) => (
  <mesh position={pos} rotation={rot} scale={s} castShadow>
    <sphereGeometry args={[r, 16, 12]} />
    <meshLambertMaterial color={c} emissive={c} emissiveIntensity={em} />
  </mesh>
);
const Cyl: React.FC<Pt & {r?: number; h?: number}> = ({pos, rot, s, c = '#fff', em = 0, r = 0.1, h = 1}) => (
  <mesh position={pos} rotation={rot} scale={s} castShadow>
    <cylinderGeometry args={[r, r, h, 12]} />
    <meshLambertMaterial color={c} emissive={c} emissiveIntensity={em} />
  </mesh>
);
const Cone: React.FC<Pt & {r?: number; h?: number}> = ({pos, rot, s, c = '#fff', em = 0, r = 0.3, h = 0.7}) => (
  <mesh position={pos} rotation={rot} scale={s} castShadow>
    <coneGeometry args={[r, h, 12]} />
    <meshLambertMaterial color={c} emissive={c} emissiveIntensity={em} />
  </mesh>
);
const Box: React.FC<Pt & {size: V3}> = ({pos, rot, s, c = '#fff', em = 0, size}) => (
  <mesh position={pos} rotation={rot} scale={s} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshLambertMaterial color={c} emissive={c} emissiveIntensity={em} />
  </mesh>
);
const Ring: React.FC<Pt & {r?: number; tube?: number}> = ({pos, rot, s, c = '#fff', r = 0.16, tube = 0.03}) => (
  <mesh position={pos} rotation={rot} scale={s}>
    <torusGeometry args={[r, tube, 8, 20]} />
    <meshBasicMaterial color={c} />
  </mesh>
);
const Ground: React.FC<{c: string}> = ({c}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
    <planeGeometry args={[40, 40]} />
    <meshLambertMaterial color={c} />
  </mesh>
);
const Backdrop: React.FC<{c: string}> = ({c}) => (
  <mesh position={[0, 8, -4.5]}>
    <planeGeometry args={[40, 30]} />
    <meshBasicMaterial color={c} />
  </mesh>
);

/* ---------- BONECO procedural estilo Rick's Clips ---------- */
type BonecoProps = {
  pos?: V3; rotY?: number; flip?: boolean; mouth?: number; walk?: number; t?: number;
  pombo?: boolean; sleepy?: boolean; baker?: boolean; bow?: number; armsFwd?: number; scale?: number;
};
const Boneco: React.FC<BonecoProps> = ({
  pos = [0, 0, 0], rotY = 0, flip = false, mouth = 0, walk = 0, t = 0,
  pombo = false, sleepy = false, baker = false, bow = 0, armsFwd = 0, scale = 1,
}) => {
  const sw = Math.sin(walk);
  const blink = sleepy ? 0.1 : t % 3.2 < 0.12 ? 0.1 : 1;
  const skin = pombo ? '#98a2ad' : '#ffd9a8';
  const shirt = pombo ? '#6b7683' : baker ? '#ffffff' : '#e8503a';
  return (
    <group position={pos} rotation={[0, rotY, flip ? Math.PI : 0]} scale={scale}>
      <group position={[-0.16, 0.8, 0]} rotation={[sw * 0.7, 0, 0]}>
        <Cyl pos={[0, -0.4, 0]} r={0.1} h={0.8} c="#2b3a67" />
      </group>
      <group position={[0.16, 0.8, 0]} rotation={[-sw * 0.7, 0, 0]}>
        <Cyl pos={[0, -0.4, 0]} r={0.1} h={0.8} c="#2b3a67" />
      </group>
      <Cyl pos={[0, 1.25, 0]} r={0.3} h={0.85} c={shirt} />
      <group position={[-0.4, 1.6, 0]} rotation={[-sw * 0.6 - armsFwd * 1.5, 0, 0.12]}>
        <Cyl pos={[0, -0.35, 0]} r={0.08} h={0.7} c={shirt} />
      </group>
      <group position={[0.4, 1.6, 0]} rotation={[sw * 0.6 - armsFwd * 1.5, 0, -0.12]}>
        <Cyl pos={[0, -0.35, 0]} r={0.08} h={0.7} c={shirt} />
      </group>
      <group position={[0, 2.05, 0]} rotation={[bow, 0, 0]}>
        <Ball r={0.45} c={skin} />
        <Ball pos={[-0.17, 0.1, 0.36]} r={0.12} s={[1, blink, 1]} c="#ffffff" />
        <Ball pos={[0.17, 0.1, 0.36]} r={0.12} s={[1, blink, 1]} c="#ffffff" />
        <Ball pos={[-0.17, 0.1, 0.46]} r={0.055} s={[1, blink, 1]} c="#111111" />
        <Ball pos={[0.17, 0.1, 0.46]} r={0.055} s={[1, blink, 1]} c="#111111" />
        <Ball pos={[0, -0.2, 0.4]} r={0.13} s={[1, 0.18 + mouth * 1.1, 0.5]} c="#5a1220" />
        {pombo && <Cone pos={[0, -0.02, 0.55]} rot={[Math.PI / 2, 0, 0]} r={0.1} h={0.3} c="#f2a33a" />}
        {baker && <Cyl pos={[0, 0.55, 0]} r={0.3} h={0.45} c="#ffffff" />}
      </group>
    </group>
  );
};

/* ---------- POMBO procedural ---------- */
const Pombo: React.FC<{pos?: V3; rotY?: number; bow?: number; scale?: number}> = ({
  pos = [0, 0, 0], rotY = 0, bow = 0, scale = 1,
}) => (
  <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
    <Cyl pos={[-0.12, 0.15, 0]} r={0.03} h={0.3} c="#e08a3c" />
    <Cyl pos={[0.12, 0.15, 0]} r={0.03} h={0.3} c="#e08a3c" />
    <group position={[0, 0.55, 0]} rotation={[bow, 0, 0]}>
      <Ball r={0.5} s={[0.9, 0.8, 1.25]} c="#8e98a3" />
      <Ball pos={[0, 0.12, 0.4]} r={0.27} s={[1, 0.7, 1]} c="#3f8f78" />
      <Ball pos={[0, 0.42, 0.52]} r={0.24} c="#8e98a3" />
      <Cone pos={[0, 0.4, 0.8]} rot={[Math.PI / 2, 0, 0]} r={0.07} h={0.2} c="#f2a33a" />
      <Ball pos={[-0.13, 0.48, 0.68]} r={0.05} c="#111111" />
      <Ball pos={[0.13, 0.48, 0.68]} r={0.05} c="#111111" />
      <Ball pos={[-0.42, 0.05, -0.05]} r={0.3} s={[0.25, 0.9, 1.3]} c="#737d88" />
      <Ball pos={[0.42, 0.05, -0.05]} r={0.3} s={[0.25, 0.9, 1.3]} c="#737d88" />
      <Box pos={[0, 0, -0.6]} rot={[0.4, 0, 0]} size={[0.4, 0.1, 0.4]} c="#5f6974" />
    </group>
  </group>
);

/* ---------- PÃO DE QUEIJO + SOGRA ---------- */
const PaoQueijo: React.FC<{r?: number}> = ({r = 0.9}) => (
  <group>
    <Ball r={r} s={[1, 0.95, 1]} c="#f3c46b" />
    <Ball pos={[-r * 0.45, r * 0.5, r * 0.7]} r={r * 0.12} c="#d99a3c" />
    <Ball pos={[r * 0.5, -r * 0.1, r * 0.82]} r={r * 0.1} c="#d99a3c" />
    <Ball pos={[r * 0.1, r * 0.75, r * 0.5]} r={r * 0.1} c="#d99a3c" />
  </group>
);
const SograFace: React.FC = () => (
  <group>
    <Ball pos={[0, 0.95, 0]} r={0.38} c="#cfd2d6" />
    <Ball pos={[-0.3, 0.2, 0.78]} r={0.13} c="#ffffff" />
    <Ball pos={[0.3, 0.2, 0.78]} r={0.13} c="#ffffff" />
    <Ball pos={[-0.3, 0.2, 0.89]} r={0.06} c="#111111" />
    <Ball pos={[0.3, 0.2, 0.89]} r={0.06} c="#111111" />
    <Ring pos={[-0.3, 0.2, 0.9]} c="#222222" />
    <Ring pos={[0.3, 0.2, 0.9]} c="#222222" />
    <Box pos={[-0.3, 0.45, 0.82]} rot={[0, 0, -0.4]} size={[0.3, 0.06, 0.05]} c="#4a3b2a" />
    <Box pos={[0.3, 0.45, 0.82]} rot={[0, 0, 0.4]} size={[0.3, 0.06, 0.05]} c="#4a3b2a" />
    <Box pos={[0, -0.3, 0.86]} size={[0.45, 0.07, 0.05]} c="#5a1220" />
  </group>
);

/* ---------- PADARIA procedural ---------- */
const Padaria: React.FC<{pos: V3; s?: number}> = ({pos, s = 1}) => (
  <group position={pos} scale={s}>
    <Box pos={[0, 1.5, 0]} size={[3.2, 3, 1.5]} c="#e9b872" />
    <Box pos={[0, 3.3, 0.5]} size={[2.2, 0.5, 0.1]} c="#7a4a2b" />
    <Ball pos={[0, 3.3, 0.6]} r={0.2} c="#f3c46b" />
    {[0, 1, 2, 3, 4].map((i) => (
      <Box key={i} pos={[(i - 2) * 0.64, 2.35, 1.2]} rot={[0.25, 0, 0]} size={[0.64, 0.08, 1.1]} c={i % 2 ? '#ffffff' : '#d9453b'} />
    ))}
    <Box pos={[0, 0.8, 0.78]} size={[0.9, 1.6, 0.05]} c="#5a3a22" />
    <Box pos={[0, 1.3, 0.82]} size={[0.4, 0.25, 0.03]} c="#d9453b" />
    <Box pos={[-1.05, 1.3, 0.78]} size={[0.8, 0.8, 0.05]} c="#bfe3f2" />
  </group>
);

/* ============================================================
   CENAS  (cada uma lê o tempo ABSOLUTO t e o tempo local lt)
   ============================================================ */
type SceneProps = {
  t: number; lt: number; p: number; dur: number; mouth: number;
  wt: (w: string, nth?: number) => number; // início da palavra (s)
  we: (w: string, nth?: number) => number; // fim da palavra (s)
};

// 1) geladeira te segue / abraça o micro-ondas
const S1: React.FC<SceneProps> = ({t, lt, mouth, wt}) => {
  const pop = ease(clamp((t - wt('micro-ondas')) / 0.35));
  const hop = Math.abs(Math.sin(lt * 7)) * 0.18;
  return (
    <>
      <Ground c="#d8c7a4" />
      <Backdrop c="#a8d8cc" />
      <Model name="wall" w={9} pos={[0, 0, -3]} />
      <Model name="kitchenCabinet" h={1} pos={[-2.3, 0, -2.4]} />
      <Model name="kitchenFridgeLarge" h={2.5} pos={[1.2, hop, 0.2]} rot={[0, -0.5, Math.sin(lt * 7) * 0.05]} />
      <Boneco pos={[-0.9, 0, 0]} rotY={0.35} walk={lt * 8} t={t} mouth={mouth} armsFwd={pop} />
      <group position={[-0.5, 1.1, 0.9]} scale={safe(pop)}>
        <Model name="kitchenMicrowave" h={0.7} rot={[0, 0.3, 0]} />
      </group>
    </>
  );
};

// 2) meia molhada na janela + primeiro pombo + reverência
const S2: React.FC<SceneProps> = ({t, mouth, wt}) => {
  const tSock = wt('meia');
  const tRev = wt('reverência');
  const tPomb = wt('pombo');
  const k = clamp((t - tSock) / 0.8);
  const A: V3 = [-0.4, 1.7, 0.8];
  const B: V3 = [0.9, 2.2, -2.7];
  const sock: V3 = [lerp(A[0], B[0], k), lerp(A[1], B[1], k) + Math.sin(k * Math.PI) * 1.2, lerp(A[2], B[2], k)];
  const enter = ease(clamp((t - tPomb) / 0.4));
  return (
    <>
      <Ground c="#cdbb97" />
      <Backdrop c="#8fbfd8" />
      <Model name="wallWindow" w={5} pos={[0.8, 0, -3]} />
      <Boneco
        pos={[-0.9, 0, 0]} rotY={0.4} t={t} mouth={mouth}
        armsFwd={clamp(1 - Math.abs(t - tSock - 0.1) * 4)} bow={bowCurve(t - tRev)}
      />
      {t >= tSock && (
        <group position={sock} rotation={[0, 0, k * 6]}>
          <Cyl rot={[0, 0, Math.PI / 2]} r={0.12} h={0.5} c="#4f6fd8" />
          <Ball pos={[0.28, -0.08, 0]} r={0.14} c="#4f6fd8" />
          <Ball pos={[0, -0.22, 0]} r={0.05} c="#7fb4ff" />
        </group>
      )}
      <Box pos={[1.6, 0.5, -0.5]} size={[1.4, 0.1, 0.7]} c="#7d6b57" />
      <Pombo pos={[1.6, 0.55, -0.5]} rotY={-1.1} scale={safe(enter)} bow={bowCurve(t - tRev - 0.5, 1, 0.8)} />
    </>
  );
};

// 3) pombo devolve a reverência → "agora você é o pombo"
const S3: React.FC<SceneProps> = ({t, mouth, wt}) => {
  const tRev = wt('reverência');
  const tNow = wt('agora');
  const done = t >= tNow;
  const f = clamp((t - tNow) / 0.5);
  return (
    <>
      <Ground c="#cdbb97" />
      <Backdrop c="#8fbfd8" />
      <Boneco pos={[-0.9, 0, 0]} rotY={0.5} t={t} mouth={mouth} pombo={done} bow={bowCurve(t - tRev, 1, 0.8)} />
      <Pombo pos={[1.1, 0, 0]} rotY={-0.9} bow={bowCurve(t - tRev - 0.7, 1, 0.8)} scale={done ? safe(1 - f) : 1} />
      {done && f < 1 && <Ring pos={[0, 1.5, 0.5]} s={0.5 + f * 3} r={1} tube={0.08} c="#ffffff" />}
    </>
  );
};

// 4) 3 minutos para engolir o pão de queijo gigante (timer no HUD)
const S4: React.FC<SceneProps> = ({t, lt, mouth, wt}) => {
  const gulp = clamp((t - wt('engolir')) / 1.5);
  const shake = Math.sin(lt * 14) * 0.04 * gulp;
  return (
    <>
      <Ground c="#b9c98b" />
      <Backdrop c="#f5dba0" />
      <Boneco pos={[-1, 0, 0]} rotY={0.5} t={t} mouth={mouth} pombo bow={0.25 * gulp} armsFwd={0.6} />
      <group position={[1 + shake, 0.95, 0.2]} rotation={[0, lt * 0.8, shake * 3]}>
        <PaoQueijo r={0.95} />
      </group>
    </>
  );
};

// 5) pão de queijo vira sua sogra
const S5: React.FC<SceneProps> = ({t, lt, mouth, wt}) => {
  const tV = wt('vira');
  const sogra = t >= tV;
  const pop = ease(clamp((t - tV) / 0.3));
  const tremor = sogra ? Math.sin(lt * 22) * 0.03 : 0;
  return (
    <>
      <Ground c="#b9c98b" />
      <Backdrop c="#f5dba0" />
      <Boneco pos={[-1.3 + tremor, 0, 0.4]} rotY={0.6} t={t} mouth={mouth} pombo />
      <group position={[0.9, 0.95, 0]} scale={1 + (sogra ? (1 - pop) * 0.3 : 0)}>
        <PaoQueijo r={0.9} />
        {sogra && <SograFace />}
      </group>
    </>
  );
};

// 6) conta de luz atrasada, saindo de ré
const S6: React.FC<SceneProps> = ({t, mouth, wt}) => {
  const tRe = wt('ré');
  const back = Math.max(0, t - tRe);
  const x = -0.8 - back * 0.5;
  const lampOn = t < wt('atrasada');
  return (
    <>
      <Ground c="#c9b79a" />
      <Backdrop c="#e8cfc0" />
      <Model name="rugRound" w={3.2} pos={[0, 0.02, 0.3]} />
      <Model name="sideTable" h={0.8} pos={[2.2, 0, -1.2]} />
      <group position={[2.2, 0.8, -1.2]} visible={lampOn}>
        <Model name="lampRoundTable" h={0.6} />
      </group>
      <group position={[1, 0.95, 0.2]}>
        <PaoQueijo r={0.9} />
        <SograFace />
      </group>
      <Boneco pos={[x, 0, 0.2]} rotY={1.2} t={t} mouth={mouth} pombo armsFwd={1} walk={back > 0 ? -t * 5 : 0} />
      <group position={[x + 0.65, 1.3, 0.3]} rotation={[0, 0.4, 0]}>
        <Box size={[0.5, 0.7, 0.03]} c="#ffffff" />
        <Box pos={[0, 0, 0.02]} size={[0.15, 0.3, 0.04]} c="#ffd21f" />
      </group>
    </>
  );
};

// 7) poste: segredo, pisca duas vezes, apaga, corra
const S7: React.FC<SceneProps> = ({t, mouth, wt}) => {
  const tP = wt('piscar');
  const tA = wt('apagar');
  const tC = wt('corra');
  const tS = wt('segredo');
  const off = (t > tP + 0.35 && t < tP + 0.6) || (t > tP + 1.0 && t < tP + 1.25);
  const on = t < tA && !off;
  const run = Math.max(0, t - tC);
  const x = -0.4 - run * 3.2;
  return (
    <>
      <Ground c="#4a4f57" />
      <Backdrop c="#1c2b4d" />
      <Box pos={[-2.5, 1.5, -3.4]} size={[2, 3, 1.5]} c="#6c7aa8" />
      <Box pos={[0.2, 2, -3.6]} size={[2.2, 4, 1.5]} c="#8e6f9c" />
      <Box pos={[2.8, 1.2, -3.4]} size={[2, 2.4, 1.5]} c="#5f8f9c" />
      <Box pos={[0, 0.05, 0.6]} size={[10, 0.1, 1.6]} c="#8a8f98" />
      <Cyl pos={[1.4, 2.5, -0.3]} r={0.09} h={5} c="#555a63" />
      <Ball pos={[1.4, 5.05, -0.3]} r={0.32} c={on ? '#ffe27a' : '#3a3d44'} em={on ? 1 : 0} />
      <Boneco
        pos={[x, 0, 0.3]} rotY={run > 0 ? -1.4 : 1.3} t={t} mouth={mouth} pombo
        bow={t > tS && t < tS + 1.5 ? 0.35 : 0} walk={run > 0 ? t * 16 : 0}
      />
    </>
  );
};

// 8) o bairro é seu, menos a padaria
const S8: React.FC<SceneProps> = ({t, mouth, wt}) => {
  const tN = wt('ninguém');
  const roll = Math.max(0, t - tN);
  return (
    <>
      <Ground c="#4a4f57" />
      <Backdrop c="#f2c88b" />
      <Padaria pos={[0.8, 0, -2]} />
      <Boneco pos={[-1.3, 0, 0.3]} rotY={0.5} t={t} mouth={mouth} pombo />
      {roll > 0 && (
        <Model name="trashcan" h={0.6} pos={[3 - roll * 2.2, 0, 1]} rot={[0, 0, Math.sin(roll * 6) * 0.2]} />
      )}
    </>
  );
};

// 9) cone de ponta a cabeça, padeiro e a escolha
const S9: React.FC<SceneProps> = ({t, lt, p, mouth, wt, we}) => {
  const tPad = wt('padeiro');
  const tSonho = wt('sonho');
  const eDest = we('destino', 0);
  const bakerSpeaks = t >= tSonho && t <= eDest;
  const x = -1.6 + p * 1.4;
  const hop = Math.abs(Math.sin(lt * 5)) * 0.12;
  return (
    <>
      <Ground c="#4a4f57" />
      <Backdrop c="#f2c88b" />
      <Padaria pos={[1.4, 0, -2.5]} s={0.85} />
      <Boneco flip pos={[x, 2.5 + hop, 0.3]} rotY={0.3} walk={lt * 5} t={t} mouth={bakerSpeaks ? 0 : mouth} />
      <Cone pos={[x, 2.95 + hop, 0.3]} r={0.3} h={0.7} c="#ff7a1a" />
      {t >= tPad && (
        <Boneco baker pos={[1.1, 0, 0.5]} rotY={-0.5} t={t} mouth={bakerSpeaks ? mouth : 0} scale={safe(ease(clamp((t - tPad) / 0.4)))} />
      )}
    </>
  );
};

// 10) acorda no escritório, geladeira chefe, pombo no telhado
const S10: React.FC<SceneProps> = ({t, lt, mouth, wt}) => {
  const tAc = wt('acorda');
  const tAum = wt('aumento');
  const tTel = wt('telhado');
  const awake = t >= tAc;
  const wob = t >= tAum && t < tAum + 1.2 ? Math.sin(lt * 30) * 0.03 : 0;
  const pigeonIn = ease(clamp((t - tTel) / 0.35));
  return (
    <>
      <Ground c="#8d8478" />
      <Backdrop c="#cfd8e3" />
      <Model name="wall" w={9} pos={[0, 0, -3]} />
      <Model name="desk" h={1} pos={[-0.6, 0, -1.4]} />
      <Model name="computerScreen" h={0.6} pos={[-0.6, 1, -1.4]} />
      <Model name="chairDesk" h={1.3} pos={[-0.6, 0, -0.5]} rot={[0, Math.PI, 0]} />
      <Model name="pottedPlant" h={1.2} pos={[-2.6, 0, -2.4]} />
      <Boneco pos={[-1.9, 0, 0.2]} rotY={awake ? 0.5 : 0.9} t={t} mouth={mouth} sleepy={!awake} bow={awake ? 0 : 0.9} />
      <group position={[1.5 + wob, 0, -0.3]} rotation={[0, -0.4, 0]}>
        <Model name="kitchenFridgeLarge" h={2.5} />
        <Ball pos={[-0.22, 2.0, 0.55]} r={0.16} c="#ffffff" />
        <Ball pos={[0.22, 2.0, 0.55]} r={0.16} c="#ffffff" />
        <Ball pos={[-0.22, 2.0, 0.69]} r={0.07} c="#111111" />
        <Ball pos={[0.22, 2.0, 0.69]} r={0.07} c="#111111" />
        <Box pos={[-0.22, 2.25, 0.6]} rot={[0, 0, -0.35]} size={[0.3, 0.06, 0.05]} c="#222222" />
        <Box pos={[0.22, 2.25, 0.6]} rot={[0, 0, 0.35]} size={[0.3, 0.06, 0.05]} c="#222222" />
        <Box pos={[0, 1.55, 0.58]} size={[0.18, 0.8, 0.04]} c="#c8202a" />
        <Box pos={[0, 1.98, 0.58]} size={[0.24, 0.14, 0.05]} c="#c8202a" />
      </group>
      <Pombo pos={[1.5, 2.5, -0.3]} rotY={-0.3} scale={safe(pigeonIn)} />
    </>
  );
};

/* ---------- câmera ---------- */
type CamFn = (s: SceneProps) => [V3, V3];
const dolly = (z0: number, z1: number, y = 1.7, ly = 1.4): CamFn => (s) => [
  [0, y, lerp(z0, z1, s.p)],
  [0, ly, 0],
];
const camEscritorio: CamFn = (s) => {
  const k = ease(clamp((s.t - s.wt('telhado')) / 0.8));
  return [
    [0, 1.8 + k * 0.8, 8.2 - s.p * 0.8],
    [0.3, 1.5 + k * 1.3, 0],
  ];
};

type SceneDef = {id: string; start: string; Comp: React.FC<SceneProps>; cam: CamFn};
const SCENES: SceneDef[] = [
  {id: 'geladeira', start: 'se a sua geladeira', Comp: S1, cam: dolly(9, 8)},
  {id: 'meia', start: 'em vez disso', Comp: S2, cam: dolly(8.6, 7.6)},
  {id: 'pombo', start: 'se o pombo fizer', Comp: S3, cam: dolly(7.5, 6.4)},
  {id: 'paoqueijo', start: 'como pombo', Comp: S4, cam: dolly(8, 7)},
  {id: 'sogra', start: 'se não conseguir', Comp: S5, cam: dolly(7.5, 6.2)},
  {id: 'conta', start: 'nunca discuta', Comp: S6, cam: dolly(8, 9.5)},
  {id: 'poste', start: 'na rua', Comp: S7, cam: dolly(8.5, 7.5, 2.2, 2.0)},
  {id: 'padaria', start: 'agora o bairro', Comp: S8, cam: dolly(9.5, 7.5)},
  {id: 'cone', start: 'para conquistar', Comp: S9, cam: dolly(9, 8)},
  {id: 'escritorio', start: 'na mesma hora', Comp: S10, cam: camEscritorio},
];

const Rig: React.FC<{pos: V3; look: V3}> = ({pos, look}) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    camera.updateProjectionMatrix();
  });
  return null;
};

// Limpa listas de render quando a cena é desmontada (troca de cena).
const SceneHost: React.FC<{children: React.ReactNode}> = ({children}) => {
  const gl = useThree((s) => s.gl);
  useEffect(() => () => gl.renderLists.dispose(), [gl]);
  return <>{children}</>;
};

/* ---------- HUD (HTML sobre o canvas) ---------- */
const Hud: React.FC<{id: string; sp: SceneProps}> = ({id, sp}) => {
  const base: React.CSSProperties = {
    position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: FONT,
    color: '#fff', WebkitTextStroke: '8px #000', paintOrder: 'stroke fill',
  };
  if (id === 'paoqueijo') {
    const rem = Math.ceil(180 * (1 - sp.p));
    const mm = String(Math.floor(rem / 60)).padStart(2, '0');
    const ss = String(rem % 60).padStart(2, '0');
    return <div style={{...base, top: '8%', fontSize: 150}}>⏱ {mm}:{ss}</div>;
  }
  if (id === 'cone' && sp.t >= sp.wt('sonho')) {
    const chosen = sp.t >= sp.wt('escolha');
    const card = (txt: string, bg: string, fg: string, win: boolean): React.CSSProperties => ({
      width: 420, minHeight: 170, borderRadius: 30, background: bg, color: fg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58,
      fontFamily: FONT, textAlign: 'center', padding: 16, boxSizing: 'border-box',
      transform: chosen && win ? 'scale(1.12)' : 'scale(1)', opacity: chosen && !win ? 0.35 : 1,
      border: '8px solid #000',
    });
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top: '6%', display: 'flex', justifyContent: 'center', gap: 28}}>
        <div style={card('', '#ffd1e8', '#7a1f4d', false)}>SONHO DE CREME</div>
        <div style={card('', '#3b2bff', '#ffffff', true)}>DESTINO</div>
      </div>
    );
  }
  if (id === 'escritorio' && sp.t >= sp.wt('comenta')) {
    return <div style={{...base, top: '8%', fontSize: 130}}>COMENTA: POMBO 🕊️</div>;
  }
  return null;
};

/* ---------- LEGENDAS centralizadas, palavra atual em destaque ---------- */
const Subtitles: React.FC<{words: Word[]; chunks: Word[][]; t: number}> = ({words, chunks, t}) => {
  let ci = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i][0].start <= t + 0.02) ci = i;
  if (ci < 0) return null;
  const chunk = chunks[ci];
  if (t > chunk[chunk.length - 1].end + 0.5) return null;
  return (
    <div
      style={{
        position: 'absolute', left: 0, right: 0, top: SUB_Y * 100 + '%', textAlign: 'center',
        padding: '0 60px', fontFamily: FONT, fontSize: 108, lineHeight: 1.05, textTransform: 'uppercase',
        WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)',
      }}
    >
      {chunk.map((w, i) => {
        const next = chunk[i + 1];
        const current = t >= w.start && (next ? t < next.start : t < w.end + 0.2);
        const pop = current && t - w.start < 0.1 ? 1.1 : 1;
        return (
          <span key={w.start + '-' + i} style={{display: 'inline-block', margin: '0 12px', color: current ? '#ffe14d' : '#ffffff', transform: 'scale(' + pop + ')'}}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/* ============================================================
   COMPOSIÇÃO PRINCIPAL
   ============================================================ */
export const CenaGeladeira: React.FC<CenaGeladeiraProps> = ({align}) => {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;

  const words = useMemo(() => (align ? buildWords(align) : []), [align]);

  const chunks = useMemo(() => {
    const out: Word[][] = [];
    let cur: Word[] = [];
    words.forEach((w) => {
      cur.push(w);
      if (cur.length >= 3 || /[.!?,:;]$/.test(w.text)) {
        out.push(cur);
        cur = [];
      }
    });
    if (cur.length) out.push(cur);
    return out;
  }, [words]);

  const layout = useMemo(() => {
    if (!words.length) return null;
    const idxs: number[] = [];
    let from = 0;
    SCENES.forEach((sc, i) => {
      const k = findPhrase(words, sc.start, i === 0 ? 0 : from + 1);
      idxs.push(k);
      from = k;
    });
    const starts = idxs.map((k, i) => (i === 0 ? 0 : Math.max(0, words[k].start - 0.08)));
    const lookups = idxs.map((a, i) => {
      const b = i + 1 < idxs.length ? idxs[i + 1] : words.length;
      const find = (w: string, nth: number) => {
        const n = norm(w);
        let c = 0;
        for (let k = a; k < b; k++) {
          if (words[k].norm === n) {
            if (c === nth) return words[k];
            c++;
          }
        }
        return null;
      };
      return {
        wt: (w: string, nth = 0) => find(w, nth)?.start ?? starts[i],
        we: (w: string, nth = 0) => find(w, nth)?.end ?? starts[i],
      };
    });
    return {starts, lookups};
  }, [words]);

  if (!align || !layout) return <AbsoluteFill style={{backgroundColor: '#000'}} />;

  let idx = 0;
  layout.starts.forEach((s, i) => {
    if (t >= s) idx = i;
  });
  const sceneStart = layout.starts[idx];
  const sceneEnd = idx + 1 < layout.starts.length ? layout.starts[idx + 1] : total;
  const sp: SceneProps = {
    t,
    lt: t - sceneStart,
    p: clamp((t - sceneStart) / Math.max(0.001, sceneEnd - sceneStart)),
    dur: sceneEnd - sceneStart,
    mouth: mouthAt(align, t),
    ...layout.lookups[idx],
  };
  const def = SCENES[idx];
  const Active = def.Comp;
  const [camPos, camLook] = def.cam(sp);

  return (
    <AbsoluteFill style={{backgroundColor: '#111'}}>
      <Audio src={staticFile('audio/narracao.mp3')} />
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows
        camera={{fov: 42, near: 0.1, far: 80, position: camPos}}
        gl={{antialias: false, powerPreference: 'low-power'}}
        onCreated={({gl}) => {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFShadowMap;
        }}
      >
        <Rig pos={camPos} look={camLook} />
        <ambientLight intensity={0.75} />
        <directionalLight
          position={[4, 8, 6]}
          intensity={1.1}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={8}
          shadow-camera-bottom={-3}
        />
        <SceneHost key={def.id}>
          <Active {...sp} />
        </SceneHost>
      </ThreeCanvas>
      <Hud id={def.id} sp={sp} />
      <Subtitles words={words} chunks={chunks} t={t} />
    </AbsoluteFill>
  );
};