import type { ReactNode } from 'react';
import type { PetMood, PetStage } from '../domain/pets';
import type { PetSpecies } from '../domain/types';
import './pet.css';

export interface PetArtProps {
  species: PetSpecies;
  /** 0 egg, 1 hatchling, 2 young, 3 grown-up, 4 released */
  stage: PetStage;
  /** 0 to 1 through the 21 days; scales the body so it grows a little every day. */
  growth?: number;
  mood?: PetMood;
  /** A lost pet is drawn as a quiet star. */
  lost?: boolean;
  /** Spoken description. Without it the art is hidden from screen readers. */
  label?: string;
  /** Still, with no idle motion. */
  still?: boolean;
  className?: string;
}

/** Size of the pet's body: from 70% on day 1 to full size on day 21. */
export const growthScale = (g: number) => 0.7 + 0.3 * Math.min(1, Math.max(0, g));

function Eyes({ mood, y = 66, dx = 12 }: { mood: PetMood; y?: number; dx?: number }) {
  if (mood === 'asleep') {
    return (
      <>
        <path className="line" d={`M${60 - dx - 4.5} ${y} q4.5 4.5 9 0`} />
        <path className="line" d={`M${60 + dx - 4.5} ${y} q4.5 4.5 9 0`} />
      </>
    );
  }
  return (
    <>
      <circle className="eye" cx={60 - dx} cy={y} r="3.6" />
      <circle className="eye" cx={60 + dx} cy={y} r="3.6" />
      <circle className="shine" cx={60 - dx + 1.2} cy={y - 1.3} r="1.1" />
      <circle className="shine" cx={60 + dx + 1.2} cy={y - 1.3} r="1.1" />
      {mood === 'hungry' && (
        <>
          <path className="line" d={`M${60 - dx - 5} ${y - 8} l8 -2`} />
          <path className="line" d={`M${60 + dx + 5} ${y - 8} l-8 -2`} />
        </>
      )}
    </>
  );
}

function Mouth({ mood, y = 78 }: { mood: PetMood; y?: number }) {
  if (mood === 'hungry') return <ellipse className="eye" cx="60" cy={y + 3} rx="3" ry="3.8" />;
  if (mood === 'asleep') return <path className="line" d={`M56.5 ${y + 2} h7`} />;
  return <path className="line" d={`M54 ${y} q6 6.5 12 0`} />;
}

function Cheeks({ y = 76, dx = 21 }: { y?: number; dx?: number }) {
  return (
    <>
      <ellipse className="cheek" cx={60 - dx} cy={y} rx="4.6" ry="3" />
      <ellipse className="cheek" cx={60 + dx} cy={y} rx="4.6" ry="3" />
    </>
  );
}

function Flower({ x = 86, y = 38 }: { x?: number; y?: number }) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${x} ${y})`}>
      {petals.map((a) => <circle key={a} className="petal" cx={0} cy={-5.2} r="3.8" transform={`rotate(${a})`} />)}
      <circle className="flower-eye" r="3" />
    </g>
  );
}

function Zzz() {
  return (
    <g transform="translate(94 20)">
      <path className="zzz" d="M0 0 h8 l-8 9 h8" />
      <path className="zzz" d="M12 -12 h5.5 l-5.5 6.5 h5.5" />
    </g>
  );
}

const EGG = 'M60 26 C82 26 91 62 91 82 C91 98 78 105 60 105 C42 105 29 98 29 82 C29 62 38 26 60 26 Z';

/** The egg: same shape for all, a different pattern and tint for each species. */
function Egg({ species, mood }: { species: PetSpecies; mood: PetMood }) {
  const spots: Record<PetSpecies, ReactNode> = {
    chick: <><circle className="spot" cx="48" cy="60" r="3.6" /><circle className="spot" cx="70" cy="52" r="2.8" /><circle className="spot" cx="64" cy="78" r="4" /><circle className="spot" cx="46" cy="86" r="2.6" /></>,
    frog: <><circle className="spot" cx="50" cy="58" r="5" /><circle className="spot" cx="71" cy="70" r="4" /><circle className="spot" cx="53" cy="86" r="3.4" /></>,
    mochi: <><circle className="spot" cx="48" cy="62" r="4" /><circle className="spot" cx="70" cy="58" r="3" /><circle className="spot" cx="62" cy="80" r="4.4" /><circle className="spot" cx="44" cy="88" r="2.8" /></>,
    sprout: <path className="acc" d="M60 54 c-14 -4 -18 -16 -16 -22 c12 0 20 8 16 22 z" />,
    bunny: <><circle className="spot" cx="50" cy="58" r="2.6" /><circle className="spot" cx="70" cy="62" r="2.6" /><circle className="spot" cx="60" cy="76" r="3" /><circle className="spot" cx="48" cy="88" r="2.4" /><circle className="spot" cx="72" cy="86" r="2.4" /></>,
    bear: <><circle className="spot" cx="60" cy="80" r="7" /><circle className="spot" cx="49" cy="68" r="3.2" /><circle className="spot" cx="60" cy="63" r="3.2" /><circle className="spot" cx="71" cy="68" r="3.2" /></>,
    turtle: <><path className="spot" d="M50 56 l9 -4 l9 4 l0 10 l-9 4 l-9 -4 z" /><path className="spot" d="M40 78 l8 -3 l8 3 l0 9 l-8 3 l-8 -3 z" /><path className="spot" d="M64 80 l8 -3 l8 3 l0 9 l-8 3 l-8 -3 z" /></>,
    penguin: <><ellipse className="belly" cx="60" cy="82" rx="15" ry="18" /><path className="acc" d="M55 62 h10 l-5 6 z" /></>,
  };
  return (
    <>
      <ellipse className="ground" cx="60" cy="106" rx="30" ry="5" />
      <g className={mood === 'asleep' ? undefined : 'pet-wobble'}>
        <path className="body" d={EGG} />
        <path className="belly" d="M44 70 C44 58 50 44 58 38" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
        {spots[species]}
      </g>
      {mood === 'asleep' && <Zzz />}
    </>
  );
}

function Chick({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const big = stage >= 3;
  return (
    <>
      {stage >= 2 && (
        <path className="part" d={big ? 'M54 41 q-3 -13 -10 -14 q3 6 3 14 z M60 40 q0 -16 0 -17 q4 7 3 17 z M66 41 q4 -11 11 -12 q-4 7 -4 13 z' : 'M56 41 q-2 -9 -7 -10 q2 5 2 10 z M64 41 q2 -9 7 -10 q-2 5 -2 10 z'} />
      )}
      <ellipse className="part" cx={big ? 26 : 29} cy={big ? 68 : 74} rx={big ? 9 : 8} ry={big ? 14 : 11} transform={`rotate(${big ? 22 : 14} ${big ? 26 : 29} 74)`} />
      <ellipse className="part" cx={big ? 94 : 91} cy={big ? 68 : 74} rx={big ? 9 : 8} ry={big ? 14 : 11} transform={`rotate(${big ? -22 : -14} ${big ? 94 : 91} 74)`} />
      <ellipse className="body" cx="60" cy="72" rx="33" ry="31" />
      <ellipse className="belly" cx="60" cy="82" rx="21" ry="17" />
      <path className="acc" d="M45 101 l-4 5 h9 z M75 101 l4 5 h-9 z" />
      <Eyes mood={mood} y={64} dx={14} />
      <Cheeks y={74} dx={24} />
      {mood === 'hungry'
        ? <><path className="acc" d="M55 72 h10 l-5 4 z" /><path className="acc" d="M55.5 79 h9 l-4.5 4.2 z" /></>
        : mood === 'asleep'
          ? <path className="acc" d="M55 72 h10 l-5 6 z" />
          : <path className="acc" d="M55 71 h10 l-5 7 z" />}
    </>
  );
}

function Frog({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const big = stage >= 3;
  const r = stage === 1 ? 7.5 : 9;
  return (
    <>
      {stage >= 3 && (
        <>
          <ellipse className="part" cx="27" cy="94" rx="12" ry="8" />
          <ellipse className="part" cx="93" cy="94" rx="12" ry="8" />
        </>
      )}
      <ellipse className="body" cx="60" cy="76" rx="35" ry="27" />
      <ellipse className="belly" cx="60" cy="87" rx="23" ry="15" />
      {stage >= 2 && <><circle className="spot" cx="42" cy="68" r="3.4" /><circle className="spot" cx="78" cy="66" r="4" /><circle className="spot" cx="70" cy="58" r="2.4" /></>}
      <circle className="part" cx="42" cy="52" r={r + 2.2} />
      <circle className="part" cx="78" cy="52" r={r + 2.2} />
      {mood === 'asleep'
        ? <><path className="line" d="M36.5 53 q5.5 5 11 0" /><path className="line" d="M72.5 53 q5.5 5 11 0" /></>
        : <>
            <circle className="sclera" cx="42" cy="52" r={r - 1.6} />
            <circle className="sclera" cx="78" cy="52" r={r - 1.6} />
            <circle className="eye" cx="43" cy={mood === 'hungry' ? 50 : 52.5} r="3.6" />
            <circle className="eye" cx="79" cy={mood === 'hungry' ? 50 : 52.5} r="3.6" />
          </>}
      <Cheeks y={79} dx={26} />
      {mood === 'hungry' ? <ellipse className="eye" cx="60" cy="80" rx="3.4" ry="4" /> : mood === 'asleep' ? <path className="line" d="M54 79 h12" /> : <path className="line" d="M49 77 q11 9 22 0" />}
      <path className="acc" d={`M${big ? 38 : 40} 100 q-6 5 -12 4 q2 -4 6 -6 z M${big ? 82 : 80} 100 q6 5 12 4 q-2 -4 -6 -6 z`} />
    </>
  );
}

function Mochi({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const ears = stage >= 2;
  return (
    <>
      {stage >= 3 && <path className="part" d="M92 92 q18 -4 18 -20 q0 -10 -9 -8" />}
      {ears && (
        <>
          <path className="part" d="M32 52 L30 24 Q30 20 34 22 L52 38 Z" />
          <path className="part" d="M88 52 L90 24 Q90 20 86 22 L68 38 Z" />
          <path className="acc" d="M35 43 L34 29 L46 39 Z" />
          <path className="acc" d="M85 43 L86 29 L74 39 Z" />
        </>
      )}
      {stage === 1 && <circle className="part" cx="60" cy="43" r="6" />}
      <path className="body" d="M60 44 C90 44 95 66 95 80 C95 96 82 104 60 104 C38 104 25 96 25 80 C25 66 30 44 60 44 Z" />
      <ellipse className="belly" cx="60" cy="90" rx="19" ry="10" />
      {stage >= 3 && <path className="line" d="M30 76 h-9 M30 82 l-8 3 M90 76 h9 M90 82 l8 3" />}
      <Eyes mood={mood} y={72} dx={15} />
      <Cheeks y={81} dx={25} />
      <path className="acc" d="M57.5 79 h5 l-2.5 3 z" />
      {mood === 'hungry' ? <ellipse className="eye" cx="60" cy="88" rx="2.6" ry="3.2" /> : mood === 'asleep' ? <path className="line" d="M56.5 86 h7" /> : <path className="line" d="M54 85 q3 3.5 6 0 q3 3.5 6 0" />}
    </>
  );
}

function Sprout({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const leaf = (d: string, k: string) => <path key={k} className="acc" d={d} />;
  return (
    <>
      <path className="line" d="M60 46 v-7" />
      {stage === 1 && leaf('M60 40 c-4 -12 -14 -13 -20 -10 c3 10 11 14 20 10 z', 'a')}
      {stage >= 2 && [leaf('M60 40 c-4 -12 -16 -15 -24 -11 c3 11 13 16 24 11 z', 'a'), leaf('M60 40 c4 -12 16 -15 24 -11 c-3 11 -13 16 -24 11 z', 'b')]}
      {stage >= 3 && leaf('M60 40 c-7 -9 -4 -18 0 -23 c4 5 7 14 0 23 z', 'c')}
      {stage >= 3 && (
        <>
          <ellipse className="part" cx="27" cy="82" rx="7" ry="9" transform="rotate(20 27 82)" />
          <ellipse className="part" cx="93" cy="82" rx="7" ry="9" transform="rotate(-20 93 82)" />
        </>
      )}
      <ellipse className="body" cx="60" cy="76" rx="33" ry="30" />
      <ellipse className="belly" cx="60" cy="88" rx="20" ry="14" />
      <Eyes mood={mood} y={70} dx={13} />
      <Cheeks y={79} dx={23} />
      <Mouth mood={mood} y={79} />
      <path className="acc" d="M46 103 q-4 3 -10 2 q2 -4 6 -5 z M74 103 q4 3 10 2 q-2 -4 -6 -5 z" />
    </>
  );
}

function Bunny({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const tall = stage >= 2;
  const ry = tall ? 21 : 11;
  const cy = tall ? 38 : 46;
  return (
    <>
      <ellipse className="part" cx="47" cy={cy} rx="8.5" ry={ry} transform={`rotate(-9 47 60)`} />
      <ellipse className="part" cx="73" cy={cy} rx="8.5" ry={ry} transform={`rotate(9 73 60)`} />
      <ellipse className="inner" cx="47" cy={cy + 2} rx="4" ry={ry - 6} transform={`rotate(-9 47 60)`} />
      <ellipse className="inner" cx="73" cy={cy + 2} rx="4" ry={ry - 6} transform={`rotate(9 73 60)`} />
      {stage >= 3 && <circle className="part" cx="93" cy="96" r="7" />}
      <ellipse className="body" cx="60" cy="78" rx="32" ry="28" />
      <ellipse className="belly" cx="60" cy="90" rx="19" ry="13" />
      {stage >= 3 && <><ellipse className="part" cx="44" cy="104" rx="10" ry="5.5" /><ellipse className="part" cx="76" cy="104" rx="10" ry="5.5" /></>}
      {stage >= 2 && <path className="line" d="M33 80 h-9 M34 86 l-8 3 M87 80 h9 M86 86 l8 3" />}
      <Eyes mood={mood} y={72} dx={14} />
      <Cheeks y={81} dx={24} />
      <path className="acc" d="M57.5 78 h5 l-2.5 3 z" />
      {mood === 'hungry' ? <ellipse className="eye" cx="60" cy="88" rx="2.6" ry="3.2" /> : mood === 'asleep' ? <path className="line" d="M56.5 86 h7" /> : <path className="line" d="M54 85 q3 3.5 6 0 q3 3.5 6 0" />}
    </>
  );
}

function Bear({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const r = stage === 1 ? 8 : 10;
  return (
    <>
      <circle className="part" cx="36" cy="48" r={r} />
      <circle className="part" cx="84" cy="48" r={r} />
      <circle className="inner" cx="36" cy="48" r={r - 4.5} />
      <circle className="inner" cx="84" cy="48" r={r - 4.5} />
      {stage >= 3 && (
        <>
          <ellipse className="part" cx="26" cy="88" rx="8" ry="11" transform="rotate(18 26 88)" />
          <ellipse className="part" cx="94" cy="88" rx="8" ry="11" transform="rotate(-18 94 88)" />
          <ellipse className="part" cx="44" cy="104" rx="10" ry="6" />
          <ellipse className="part" cx="76" cy="104" rx="10" ry="6" />
        </>
      )}
      <ellipse className="body" cx="60" cy="76" rx="34" ry="30" />
      <ellipse className="belly" cx="60" cy="92" rx="19" ry="12" />
      <ellipse className="belly" cx="60" cy="79" rx="12" ry="9" />
      <Eyes mood={mood} y={66} dx={16} />
      <Cheeks y={76} dx={27} />
      <ellipse className="eye" cx="60" cy="75" rx="3.6" ry="2.8" />
      {mood === 'hungry' ? <ellipse className="eye" cx="60" cy="83" rx="2.6" ry="3.2" /> : mood === 'asleep' ? <path className="line" d="M56.5 82 h7" /> : <path className="line" d="M54.5 81 q5.5 5 5.5 0 q0 5 5.5 0" />}
    </>
  );
}

function Turtle({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const peak = stage === 1 ? 58 : stage === 2 ? 48 : 38;
  const top = 94 - (94 - peak) * 0.75 + 9; // a little under the top of the dome
  return (
    <>
      <ellipse className="part" cx="28" cy="100" rx="9" ry="6.5" />
      <ellipse className="part" cx="92" cy="100" rx="9" ry="6.5" />
      {stage >= 3 && <path className="part" d="M98 94 q13 0 15 -8 q-7 2 -15 0 z" />}
      <path className="acc" d={`M18 94 C16 ${peak} 104 ${peak} 102 94 Z`} />
      {stage >= 2 && <><circle className="scute" cx="32" cy="82" r="5" /><circle className="scute" cx="88" cy="82" r="5" /></>}
      {stage >= 3 && <><circle className="scute" cx="41" cy={top + 6} r="4.6" /><circle className="scute" cx="79" cy={top + 6} r="4.6" /><circle className="scute" cx="60" cy={top} r="5" /></>}
      <ellipse className="body" cx="60" cy="88" rx="19" ry="16" />
      <ellipse className="belly" cx="60" cy="95" rx="11" ry="6.5" />
      <Eyes mood={mood} y={83} dx={9} />
      <Cheeks y={90} dx={15} />
      {mood === 'hungry' ? <ellipse className="eye" cx="60" cy="93" rx="2.2" ry="2.8" /> : mood === 'asleep' ? <path className="line" d="M56.5 92 h7" /> : <path className="line" d="M55.5 90.5 q4.5 4.5 9 0" />}
    </>
  );
}

function Penguin({ stage, mood }: { stage: PetStage; mood: PetMood }) {
  const fl = stage >= 2 ? 15 : 10;
  return (
    <>
      {stage >= 3 && <path className="part" d="M52 42 q8 -11 16 0 z" />}
      <ellipse className="part" cx="27" cy="78" rx="7" ry={fl} transform="rotate(14 27 78)" />
      <ellipse className="part" cx="93" cy="78" rx="7" ry={fl} transform="rotate(-14 93 78)" />
      <ellipse className="body" cx="60" cy="72" rx="32" ry="34" />
      <ellipse className="belly" cx="60" cy="82" rx="20" ry="22" />
      <ellipse className="belly" cx="48" cy="60" rx="9.5" ry="10.5" />
      <ellipse className="belly" cx="72" cy="60" rx="9.5" ry="10.5" />
      <Eyes mood={mood} y={60} dx={12} />
      <Cheeks y={72} dx={22} />
      {mood === 'hungry'
        ? <><path className="acc" d="M55 67 h10 l-5 4 z" /><path className="acc" d="M55.5 74 h9 l-4.5 4.2 z" /></>
        : <path className="acc" d={mood === 'asleep' ? 'M55 67 h10 l-5 6 z' : 'M54 66 h12 l-6 8 z'} />}
      <path className="acc" d="M44 103 q-5 3 -12 1 q3 -5 9 -5 z M76 103 q5 3 12 1 q-3 -5 -9 -5 z" />
    </>
  );
}

function Star() {
  return (
    <>
      <ellipse className="ground" cx="60" cy="106" rx="22" ry="4" />
      <path className="star" d="M60 34 l7.4 15.6 17 2.2 -12.5 11.9 3.2 16.9 -15.1 -8.3 -15.1 8.3 3.2 -16.9 -12.5 -11.9 17 -2.2 z" transform="translate(12 18) scale(0.8)" />
      <circle className="dust" cx="32" cy="46" r="2.4" />
      <circle className="dust" cx="92" cy="40" r="1.8" />
      <circle className="dust" cx="88" cy="84" r="2.2" />
    </>
  );
}

/** Where a released pet wears its flower. */
const FLOWER: Record<PetSpecies, [number, number]> = {
  chick: [84, 40], frog: [84, 36], mochi: [60, 46], sprout: [84, 40],
  bunny: [94, 62], bear: [60, 41], turtle: [84, 66], penguin: [88, 44],
};

export function PetArt({ species, stage, growth = 1, mood = 'happy', lost = false, label, still = false, className }: PetArtProps) {
  const scale = stage === 0 ? 0.82 : stage === 4 ? 1 : growthScale(growth);
  const body = stage === 0
    ? <Egg species={species} mood={mood} />
    : (
      <>
        <ellipse className="ground" cx="60" cy="106" rx={26 + 8 * scale} ry="5" />
        <g transform={`translate(60 105) scale(${scale.toFixed(3)}) translate(-60 -105)`}>
          <g className={still || mood === 'asleep' ? undefined : 'pet-bob'}>
            {species === 'chick' && <Chick stage={stage} mood={mood} />}
            {species === 'frog' && <Frog stage={stage} mood={mood} />}
            {species === 'mochi' && <Mochi stage={stage} mood={mood} />}
            {species === 'sprout' && <Sprout stage={stage} mood={mood} />}
            {species === 'bunny' && <Bunny stage={stage} mood={mood} />}
            {species === 'bear' && <Bear stage={stage} mood={mood} />}
            {species === 'turtle' && <Turtle stage={stage} mood={mood} />}
            {species === 'penguin' && <Penguin stage={stage} mood={mood} />}
            {stage === 4 && <Flower x={FLOWER[species][0]} y={FLOWER[species][1]} />}
          </g>
        </g>
        {mood === 'asleep' && <Zzz />}
      </>
    );
  return (
    <svg
      className={`pet pet-${species}${className ? ` ${className}` : ''}`}
      viewBox="0 0 120 120"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {lost ? <Star /> : body}
    </svg>
  );
}
