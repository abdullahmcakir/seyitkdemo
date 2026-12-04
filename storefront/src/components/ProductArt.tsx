import type { ArtKind } from "@/lib/types";

/**
 * Ürün fotoğrafı yokken kullanılan özgün, düz renkli SVG illüstrasyonlar.
 * Saleor'a ürün görseli yüklendiğinde otomatik olarak fotoğraf gösterilir.
 * `tag`, şişe/kavanoz etiketindeki alt yazıyı ürüne göre değiştirir.
 */
export default function ProductArt({
  kind,
  tone = "#EFE7D6",
  tag,
  label,
  className,
}: {
  kind: ArtKind;
  tone?: string;
  tag?: string;
  label?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={label || kind} preserveAspectRatio="xMidYMid meet">
      <rect width="400" height="400" fill={tone} />
      <ellipse cx="200" cy="338" rx="120" ry="14" fill="#231F20" opacity="0.08" />
      {kind === "bottle" && <Bottle tag={tag ?? "SÜT"} />}
      {kind === "jar" && <Jar tag={tag ?? "EV MAYASI"} />}
      {kind === "tray" && <Tray />}
      {kind === "cheese" && <Cheese />}
      {kind === "wheel" && <Wheel />}
      {kind === "lor" && <Lor />}
      {kind === "butter" && <Butter />}
      {kind === "cream" && <Cream />}
      {kind === "cup" && <Cup />}
      {kind === "basket" && <Basket />}
      {kind === "board" && <Board />}
      {kind === "crate" && <Crate />}
    </svg>
  );
}

const INK = "#231F20";
const BUTTER = "#F4C430";
const GRASS = "#00A651";
const CREAM = "#FBF8F1";
const WOOD = "#D9A95B";
const FONT = "Inter, Arial, sans-serif";

function Label({ x, y, w, h, tag, fill = BUTTER }: { x: number; y: number; w: number; h: number; tag: string; fill?: string }) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={INK} strokeWidth="3" />
      <text x={cx} y={y + h / 2 - 2} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="20" fill={INK}>
        Keçeci
      </text>
      <text x={cx} y={y + h / 2 + 20} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="11" letterSpacing="2" fill={INK}>
        {tag}
      </text>
    </g>
  );
}

function Bottle({ tag }: { tag: string }) {
  return (
    <g>
      <path d="M170 70h60v40c0 18 32 30 32 62v150c0 12-10 20-22 20h-80c-12 0-22-8-22-20V172c0-32 32-44 32-62z" fill="#fff" stroke={INK} strokeWidth="4" />
      <path d="M140 200h120v118c0 10-8 16-18 16h-84c-10 0-18-6-18-16z" fill={CREAM} />
      <rect x="164" y="56" width="72" height="22" rx="6" fill={GRASS} stroke={INK} strokeWidth="4" />
      <Label x={150} y={214} w={100} h={64} tag={tag} />
      <path d="M152 150c10-6 18-8 30-8" stroke={INK} strokeWidth="3" fill="none" opacity=".25" strokeLinecap="round" />
    </g>
  );
}

function Jar({ tag }: { tag: string }) {
  return (
    <g>
      <rect x="118" y="120" width="164" height="200" rx="28" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="110" y="96" width="180" height="36" rx="10" fill={GRASS} stroke={INK} strokeWidth="4" />
      <path d="M126 160c22 12 44-6 74 4s52 0 74-6v124c0 14-10 24-24 24H150c-14 0-24-10-24-24z" fill={CREAM} />
      <Label x={142} y={196} w={116} h={70} tag={tag} />
    </g>
  );
}

/** Kaymaklı tava yoğurdu: geniş, sığ bakır tava; üstte kalın kaymak tabakası. */
function Tray() {
  return (
    <g>
      <path d="M70 200h-26c-8 0-8 14 0 14h26M330 200h26c8 0 8 14 0 14h-26" stroke={INK} strokeWidth="4" fill="#C9773A" strokeLinejoin="round" />
      <path d="M70 196h260l-18 104c-2 12-12 20-24 20H112c-12 0-22-8-24-20z" fill="#C9773A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M92 236h216" stroke={INK} strokeWidth="3" opacity=".25" />
      <ellipse cx="200" cy="196" rx="130" ry="26" fill="#FFF6DA" stroke={INK} strokeWidth="4" />
      <path d="M100 194c20 10 50-6 80 2s54 8 80-2 30 4 40 0" stroke="#E8CF8E" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M130 186c14-6 28-4 36 2M232 184c12-4 26-2 34 4" stroke="#E8CF8E" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M268 120l-34 62" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="226" cy="190" rx="16" ry="8" fill="#fff" stroke={INK} strokeWidth="3" transform="rotate(-28 226 190)" />
      <path d="M268 120l14-24" stroke={GRASS} strokeWidth="12" strokeLinecap="round" />
    </g>
  );
}

function Cheese() {
  return (
    <g>
      <path d="M96 230l60-60h170l-60 60z" fill="#FFFDF6" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M96 230h170v86H96z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M266 230l60-60v86l-60 60z" fill="#F1EEE4" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="140" cy="262" r="6" fill={INK} opacity=".12" />
      <circle cx="196" cy="290" r="9" fill={INK} opacity=".10" />
      <circle cx="232" cy="254" r="5" fill={INK} opacity=".12" />
      <path d="M230 198c-2-22 4-40 14-52" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M244 146c8-20 30-26 40-20-6 16-24 26-40 20z" fill={GRASS} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M236 170c-14-14-36-12-42-4 12 10 30 12 42 4z" fill={GRASS} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </g>
  );
}

function Wheel() {
  return (
    <g>
      <ellipse cx="200" cy="290" rx="130" ry="40" fill="#E9B949" stroke={INK} strokeWidth="4" />
      <path d="M70 200v90c0 22 58 40 130 40s130-18 130-40v-90" fill="#F2CB61" stroke={INK} strokeWidth="4" />
      <ellipse cx="200" cy="200" rx="130" ry="40" fill="#F8DE8A" stroke={INK} strokeWidth="4" />
      <path d="M200 200L330 200c0 16-30 30-70 36z" fill="#FCE9A8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 250c40 22 180 22 220 0" stroke={INK} strokeWidth="2" opacity=".2" fill="none" />
    </g>
  );
}

/** Taze lor: kâsede ufalanmış, topak topak beyaz peynir. */
function Lor() {
  const lumps: [number, number, number][] = [
    [140, 214, 26], [182, 200, 30], [226, 204, 28], [264, 216, 24],
    [160, 186, 22], [204, 176, 26], [244, 186, 20], [190, 222, 20], [232, 226, 18],
  ];
  return (
    <g>
      {lumps.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#fff" stroke={INK} strokeWidth="3" />
      ))}
      <path d="M92 220h216c0 60-48 104-108 104S92 280 92 220z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M92 220h216" stroke={INK} strokeWidth="4" />
      <path d="M112 252h176" stroke={GRASS} strokeWidth="8" strokeLinecap="round" />
      <circle cx="176" cy="196" r="3" fill={INK} opacity=".15" />
      <circle cx="222" cy="188" r="3" fill={INK} opacity=".15" />
      <path d="M270 150c10-16 26-18 34-14-4 12-18 20-34 14z" fill={GRASS} />
      <path d="M262 168c4-8 6-14 8-18" stroke={GRASS} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Butter() {
  return (
    <g>
      <path d="M90 300h220l-14-40H104z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M120 258l20-80h140l-10 80z" fill={BUTTER} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M140 178l24-26h126l-10 26z" fill="#F8D978" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M270 258l10-80 10-26-6 92z" fill="#E3AE1F" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M176 200c18 10 46 10 64 0" stroke={INK} strokeWidth="3" opacity=".2" fill="none" strokeLinecap="round" />
      <path d="M300 120l-60 66" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M300 120l22-22" stroke={GRASS} strokeWidth="14" strokeLinecap="round" />
    </g>
  );
}

/** Manda kaymağı: tabakta rulo yapılmış kat kat kaymak, üstünde bal. */
function Cream() {
  return (
    <g>
      <ellipse cx="200" cy="290" rx="146" ry="34" fill="#fff" stroke={INK} strokeWidth="4" />
      <ellipse cx="200" cy="284" rx="112" ry="22" fill={CREAM} />
      <path d="M100 270c0-40 30-62 60-62h80c30 0 60 22 60 62z" fill="#FFF6DA" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M118 270c0-26 20-44 44-44h76c24 0 44 18 44 44" stroke="#E8CF8E" strokeWidth="4" fill="none" />
      <path d="M138 270c0-14 12-26 28-26h68c16 0 28 12 28 26" stroke="#E8CF8E" strokeWidth="4" fill="none" />
      <path d="M100 270h200" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M150 212c10 0 14 8 22 4s14-10 26-6 16 10 28 6 14-6 24 0" stroke="#E3AE1F" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M198 214c0 14 6 18 6 28" stroke="#E3AE1F" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M268 196c10-22 34-28 44-22-6 16-26 26-44 22z" fill={GRASS} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M262 206c4-10 10-18 18-24" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Cup() {
  return (
    <g>
      <path d="M130 120h140l-18 200c-1 10-9 16-18 16h-68c-9 0-17-6-18-16z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M136 150h128" stroke={INK} strokeWidth="3" />
      <path d="M134 128c20-16 40 8 66-4s46 10 66-4v22H134z" fill={CREAM} />
      <circle cx="170" cy="138" r="5" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="226" cy="134" r="4" fill="#fff" stroke={INK} strokeWidth="2" />
      <rect x="152" y="200" width="96" height="56" rx="10" fill={GRASS} stroke={INK} strokeWidth="3" />
      <text x="200" y="234" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="18" fill={CREAM}>ayran</text>
      <path d="M248 88c0 30-20 36-20 56" stroke={GRASS} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Basket() {
  return (
    <g>
      <path d="M120 180c0-60 160-60 160 0" stroke={INK} strokeWidth="8" fill="none" />
      <rect x="150" y="150" width="46" height="70" rx="10" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="152" y="142" width="42" height="14" rx="4" fill={GRASS} stroke={INK} strokeWidth="3" />
      <path d="M200 190l30-30h70l-30 30z" fill="#FCE9A8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M86 196h228l-24 124c-2 10-10 16-20 16H130c-10 0-18-6-20-16z" fill={WOOD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M100 230h200M106 264h188M114 298h172" stroke={INK} strokeWidth="3" opacity=".35" />
      <path d="M150 196v136M200 196v140M250 196v136" stroke={INK} strokeWidth="3" opacity=".35" />
      <rect x="76" y="186" width="248" height="18" rx="9" fill={BUTTER} stroke={INK} strokeWidth="4" />
    </g>
  );
}

/** Peynir tabağı: ahşap servis tahtasında beyaz peynir, kaşar dilimi, tereyağı ve zeytin. */
function Board() {
  return (
    <g>
      <rect x="306" y="248" width="56" height="20" rx="10" fill={WOOD} stroke={INK} strokeWidth="4" />
      <circle cx="346" cy="258" r="4" fill={INK} />
      <rect x="44" y="236" width="276" height="74" rx="18" fill={WOOD} stroke={INK} strokeWidth="4" />
      <path d="M64 290h236" stroke={INK} strokeWidth="3" opacity=".25" />
      {/* beyaz peynir */}
      <path d="M70 248l24-24h70l-24 24z" fill="#FFFDF6" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M70 248h70v32H70z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M140 248l24-24v32l-24 24z" fill="#F1EEE4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* kaşar dilimi */}
      <path d="M176 280l40-90 46 90z" fill="#F8DE8A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M176 280h86v10h-86z" fill="#F2CB61" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="214" cy="250" r="6" fill="#E9B949" />
      <circle cx="230" cy="268" r="4" fill="#E9B949" />
      {/* tereyağı küpü */}
      <rect x="272" y="246" width="34" height="30" rx="4" fill={BUTTER} stroke={INK} strokeWidth="3" />
      {/* zeytinler */}
      <ellipse cx="104" cy="214" rx="9" ry="7" fill="#3C3A36" stroke={INK} strokeWidth="2" />
      <ellipse cx="124" cy="208" rx="9" ry="7" fill="#3C3A36" stroke={INK} strokeWidth="2" />
      <ellipse cx="290" cy="232" rx="9" ry="7" fill={GRASS} stroke={INK} strokeWidth="2" />
    </g>
  );
}

/** Haftalık süt paketi: ahşap kasada süt şişeleri ve bir kavanoz yoğurt. */
function Crate() {
  const bottles = [96, 146, 196];
  return (
    <g>
      {bottles.map((x) => (
        <g key={x}>
          <path d={`M${x + 12} 120h26v20c0 8 12 14 12 28v60h-50v-60c0-14 12-20 12-28z`} fill="#fff" stroke={INK} strokeWidth="3" />
          <rect x={x + 10} y="110" width="30" height="14" rx="4" fill={GRASS} stroke={INK} strokeWidth="3" />
        </g>
      ))}
      <rect x="250" y="168" width="64" height="70" rx="12" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="246" y="156" width="72" height="18" rx="6" fill={GRASS} stroke={INK} strokeWidth="3" />
      <path d="M78 216h244v96c0 8-6 14-14 14H92c-8 0-14-6-14-14z" fill={WOOD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M78 252h244M78 288h244" stroke={INK} strokeWidth="3" opacity=".35" />
      <rect x="150" y="242" width="100" height="44" rx="8" fill={BUTTER} stroke={INK} strokeWidth="3" />
      <text x="200" y="263" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="16" fill={INK}>Keçeci</text>
      <text x="200" y="279" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="10" letterSpacing="2" fill={INK}>7 GÜN</text>
    </g>
  );
}
