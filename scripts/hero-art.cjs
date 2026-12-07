// Node-only asset generator: render the original particle-helix hero artwork.
// Usage: node scripts/hero-art.cjs [output.webp]. The fixed seed keeps the output repeatable.
/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS asset script. */
const sharp = require("sharp");

const WIDTH = 2400;
const HEIGHT = 1350;
const OUTPUT = process.argv[2] ?? "public/media/hero-helix.webp";
const pixels = new Float32Array(WIDTH * HEIGHT * 3);

let seed = 20261207;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}
const gaussian = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());
const mix = (from, to, amount) => from.map((value, index) => value + (to[index] - value) * amount);

const DEEP = [0.01, 0.045, 0.09];
const BLUE = [0.10, 0.42, 0.78];
const ICE = [0.62, 0.90, 1.0];
const ORANGE = [1.0, 0.42, 0.12];

function paintBackground() {
  for (let y = 0; y < HEIGHT; y += 1) for (let x = 0; x < WIDTH; x += 1) {
    const glow = Math.exp(-(((x / WIDTH - 0.74) / 0.27) ** 2) - ((y / HEIGHT - 0.42) / 0.5) ** 2);
    const low = Math.exp(-(((x / WIDTH - 0.2) / 0.3) ** 2) - ((y / HEIGHT - 1.05) / 0.3) ** 2);
    const index = (y * WIDTH + x) * 3;
    pixels[index] = 0.006 + 0.008 * glow;
    pixels[index + 1] = 0.012 + 0.05 * glow + 0.02 * low;
    pixels[index + 2] = 0.022 + 0.088 * glow + 0.045 * low;
  }
}

// Solid splats hide what is behind them; light splats add, like out-of-focus bokeh.
function splat({ x, y, radius, color, alpha, solid }) {
  const reach = Math.ceil(radius + 1);
  for (let row = Math.max(0, Math.floor(y - reach)); row <= Math.min(HEIGHT - 1, y + reach); row += 1) {
    for (let column = Math.max(0, Math.floor(x - reach)); column <= Math.min(WIDTH - 1, x + reach); column += 1) {
      const coverage = Math.min(1, Math.max(0, radius + 0.5 - Math.hypot(column - x, row - y))) * alpha;
      if (!coverage) continue;
      const index = (row * WIDTH + column) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        const base = solid ? pixels[index + channel] * (1 - coverage) : pixels[index + channel];
        pixels[index + channel] = base + color[channel] * coverage;
      }
    }
  }
}

function createHelix({ center, angle, radius, pitch, phase, tube, length, count, rungs }) {
  const axis = [Math.sin(angle), -Math.cos(angle)];
  const side = [Math.cos(angle), Math.sin(angle)];
  const strand = (distance, offset) => {
    const turn = (distance / pitch) * 2 * Math.PI + phase + offset;
    return [Math.cos(turn) * radius, distance, Math.sin(turn) * radius];
  };
  const points = [];
  const addPoint = (local, thickness, brightness) => {
    const normal = [gaussian(), gaussian(), gaussian()];
    const size = Math.hypot(...normal);
    const unit = normal.map(value => value / size);
    const [across, along, depth] = local.map((value, index) => value + unit[index] * thickness * (0.92 + random() * 0.16));
    // Light comes from the upper left and the viewer; the rim catches extra light.
    const light = Math.max(0, unit[0] * -0.35 + unit[1] * 0.5 + unit[2] * 0.62);
    const perspective = 1 + (depth / radius) * 0.16;
    points.push({
      x: center[0] + (side[0] * across + axis[0] * along) * perspective,
      y: center[1] + (side[1] * across + axis[1] * along) * perspective,
      depth: depth / radius, front: unit[2], light: light * brightness, along: along / length,
    });
  };
  for (let index = 0; index < count; index += 1) {
    addPoint(strand((random() - 0.5) * length, index % 2 ? Math.PI * 0.86 : 0), tube, 1);
  }
  const spacing = pitch / rungs;
  for (let distance = -length / 2; distance < length / 2; distance += spacing) {
    const start = strand(distance, 0);
    const end = strand(distance, Math.PI * 0.86);
    for (let index = 0; index < count / ((length / spacing) * 1.6); index += 1) {
      addPoint(mix(start, end, random()), tube * 0.42, 0.85);
    }
  }
  return points.sort((first, second) => first.depth - second.depth);
}

function drawFocused(points) {
  for (const point of points) {
    if (point.front < -0.25) continue;
    const near = (point.depth + 1) / 2;
    // Uneven grain brightness keeps the strands in shadow with scattered bright glints.
    const grain = 0.25 + 0.75 * random() ** 2.2;
    const focus = Math.exp(-((point.along / 0.3) ** 2));
    const tone = Math.min(1, point.light ** 1.5 * (0.3 + near * 0.8) * grain * (0.45 + focus * 0.75));
    let color = tone < 0.5 ? mix(DEEP, BLUE, tone * 2) : mix(BLUE, ICE, (tone - 0.5) * 2);
    const warmth = Math.max(0, -point.along - 0.1) * 2.8;
    if (random() < warmth * 0.6) color = mix(color, ORANGE, Math.min(0.9, tone * 1.6));
    const sparkle = random() > 0.975 ? 2.4 : 1;
    splat({ ...point, color: color.map(value => value * sparkle), radius: 1.1 + near * 1.3 + (1 - near) * 1.5, alpha: 0.5 + near * 0.45, solid: true });
  }
}

function drawBlurred(points, blur, strength) {
  for (const point of points) {
    const warm = random() < 0.2;
    const color = warm ? ORANGE : mix(BLUE, ICE, random() * 0.5);
    splat({ ...point, color, radius: blur * (0.5 + random()), alpha: strength * (0.25 + point.light), solid: false });
  }
}

function drawDust() {
  for (let index = 0; index < 900; index += 1) {
    const far = random();
    const x = WIDTH * (0.72 + gaussian() * 0.25);
    splat({ x, y: random() * HEIGHT, radius: far > 0.94 ? 5 + random() * 9 : 0.8 + random() * 1.8,
      color: random() > 0.9 ? ORANGE : mix(BLUE, ICE, random()), alpha: far > 0.94 ? 0.12 : 0.15 + random() * 0.6, solid: false });
  }
}

async function save() {
  const bytes = Buffer.alloc(pixels.length);
  pixels.forEach((value, index) => { bytes[index] = Math.min(255, 255 * Math.pow(1 - Math.exp(-value * 1.5), 0.75)); });
  const raw = { raw: { width: WIDTH, height: HEIGHT, channels: 3 } };
  const bloom = await sharp(bytes, raw).blur(16).linear(0.55, -10).png().toBuffer();
  await sharp(bytes, raw).composite([{ input: bloom, blend: "screen" }]).webp({ quality: 74 }).toFile(OUTPUT);
}

paintBackground();
drawBlurred(createHelix({ center: [2300, 420], angle: -0.75, radius: 210, pitch: 900, phase: 1, tube: 42, length: 2300, count: 5000, rungs: 9 }), 13, 0.028);
drawBlurred(createHelix({ center: [620, 1230], angle: 1.25, radius: 170, pitch: 840, phase: 0.4, tube: 30, length: 2100, count: 6500, rungs: 10 }), 8, 0.05);
drawFocused(createHelix({ center: [1500, 640], angle: 0.36, radius: 265, pitch: 1180, phase: 2.5, tube: 44, length: 2100, count: 190000, rungs: 11 }));
drawDust();
save();
