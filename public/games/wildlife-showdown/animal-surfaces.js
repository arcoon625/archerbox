import * as T from '../../vendor/three.module.js';

const size = 512;
const tiles = {fur:[0,0], wool:[1,0], feathers:[2,0], scales:[0,1], hide:[1,1], marine:[2,1]};
const caches = new Map();
let atlas;
let atlasReady = false;

function randomGenerator(seed) {
 return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function markings(context, kind) {
 const random = randomGenerator(461);
 if (kind === 'rings') {
  for (const x of [.17, .37, .58, .77, .96]) {
   const width = .12 - x * .038;
   const shade = context.createLinearGradient((x - width) * size, 0, x * size, 0);
   shade.addColorStop(0, '#1b191600');
   shade.addColorStop(.20, '#1b1916e8');
   shade.addColorStop(.82, '#1b1916e8');
   shade.addColorStop(1, '#1b191600');
   context.fillStyle = shade;
   context.fillRect((x - width) * size, 0, width * size, size);
  }
 }
 if (kind === 'stripes') {
  context.fillStyle = '#251b16eb';
  for (let n = 0; n < 10; n++) {
   const x = n * 54 + random() * 13;
   for (const side of [-1, 1]) {
    const top = size * .74;
    const end = top - side * (102 + random() * 147);
    const tilt = (random() - .5) * 49;
    context.beginPath();
    context.moveTo(x - 9, top);
    context.bezierCurveTo(x + 32, top - side * 74, x - 18, end + side * 45, x + tilt, end);
    context.bezierCurveTo(x + 12, end + side * 28, x + 46, top - side * 69, x + 6, top);
    context.fill();
   }
  }
 }
 if (['spots', 'rosettes', 'bars'].includes(kind)) {
  const rows = kind === 'bars' ? 7 : 12;
  for (let y = 0; y < rows; y++) {
   for (let x = 0; x < 15; x++) {
    const px = (x + random() * .9) * size / 15;
    const py = (y + random()) * size / rows;
    if (random() < .13) continue;
    const radius = 2.8 + random() * (kind === 'rosettes' ? 7 : 4.5);
    context.fillStyle = kind === 'bars' ? '#43352676' : '#241914dd';
    context.beginPath();
    context.ellipse(px, py, kind === 'bars' ? 15 + random() * 9 : radius, kind === 'bars' ? 2.4 : radius * .75, random() * 1.5, 0, Math.PI * 2);
    context.fill();
    if (kind === 'rosettes') {
     context.globalCompositeOperation = 'destination-out';
     context.beginPath();
     context.ellipse(px + 1, py - .3, radius * .56, radius * .38, .6, 0, Math.PI * 2);
     context.fill();
     context.globalCompositeOperation = 'source-over';
    }
   }
  }
 }
}

function fallback(context, surface) {
 const random = randomGenerator(37);
 context.fillStyle = '#c6c3bf';
 context.fillRect(0, 0, size, size);
 for (let i = 0; i < 14000; i++) {
  const x = random() * size, y = random() * size;
  context.strokeStyle = random() < .56 ? '#ffffff24' : '#2d272233';
  context.lineWidth = .4 + random() * .7;
  context.beginPath();
  if (surface === 'scales' || surface === 'hide') context.ellipse(x, y, 1 + random() * 5, 1 + random() * 4, .4, 0, 5);
  else {
   context.moveTo(x, y);
   context.lineTo(x + (random() - .44) * 4, y + (surface === 'wool' ? 18 : 7) * random());
  }
  context.stroke();
 }
}

function surfaceTextures(pattern) {
 if (caches.has(pattern)) return caches.get(pattern);
 const surface = tiles[pattern] ? pattern : 'fur';
 const makeCanvas = () => Object.assign(document.createElement('canvas'), {width:size, height:size});
 const base = makeCanvas();
 const color = makeCanvas();
 const overlay = makeCanvas();
 markings(overlay.getContext('2d'), pattern);
 const map = new T.CanvasTexture(color);
 map.colorSpace = T.SRGBColorSpace;
 const bumpMap = new T.CanvasTexture(base);
 map.anisotropy = bumpMap.anisotropy = 4;
 const contexts = {map, bumpMap, repaint() {
  const background = base.getContext('2d');
  if (atlasReady) {
   const [col, row] = tiles[surface], w = atlas.naturalWidth / 3, h = atlas.naturalHeight / 2;
   background.drawImage(atlas, col * w + 5, row * h + 5, w - 10, h - 10, 0, 0, size, size);
  } else fallback(background, surface);
  const diffuse = color.getContext('2d');
  if (atlasReady) diffuse.filter = 'brightness(1.33)';
  diffuse.drawImage(base, 0, 0);
  diffuse.filter = 'none';
  diffuse.drawImage(overlay, 0, 0);
  map.needsUpdate = bumpMap.needsUpdate = true;
 }};
 contexts.repaint();
 caches.set(pattern, contexts);
 if (!atlas) {
  atlas = new Image();
  atlas.onload = () => {
   atlasReady = true;
   for (const entry of caches.values()) entry.repaint();
  };
  atlas.src = new URL('./art/animal-surfaces.webp', import.meta.url).href;
 }
 return contexts;
}

export function animalMaterial(color, pattern, options = {}) {
 const textures = pattern ? surfaceTextures(pattern) : null;
 return new T.MeshStandardMaterial({
  color, map:textures?.map ?? null, bumpMap:textures?.bumpMap ?? null,
  bumpScale:pattern === 'hide' ? .070 : pattern === 'marine' ? .014 : .032,
  roughness:.83, ...options
 });
}

// Smooth cross-sections run along the animal's length. Paint may tint each vertex
// to blend the belly, flank, brow, or face markings into a continuous surface.
export function sculpt(sections, paint, sides = 32, subdivisions = 6) {
 const profiles = new T.CatmullRomCurve3(sections.map(([z, y, w]) => new T.Vector3(z, y, w)));
 const heights = new T.CatmullRomCurve3(sections.map(([z, , , h]) => new T.Vector3(z, h, 0)));
 const steps = (sections.length - 1) * subdivisions;
 const positions = [], colors = [], uvs = [], indices = [];
 for (let i = 0; i <= steps; i++) {
  const u = i / steps, profile = profiles.getPoint(u);
  const height = Math.max(.001, heights.getPoint(u).y);
  const width = Math.max(.001, profile.z);
  for (let j = 0; j <= sides; j++) {
   const v = j / sides, angle = v * Math.PI * 2, vertical = Math.sin(angle);
   positions.push(Math.cos(angle) * width, profile.y + vertical * height, profile.x);
   uvs.push(u, v);
   if (paint) colors.push(...paint(u, angle, vertical).toArray());
   if (i && j) {
    const n = i * (sides + 1) + j;
    indices.push(n - sides - 2, n - sides - 1, n, n - sides - 2, n, n - 1);
   }
  }
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 if (paint) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 // Average the duplicated UV seam normals so the coat reads as a single surface.
 const normals = geometry.attributes.normal, normal = new T.Vector3(), other = new T.Vector3();
 for (let i = 0; i <= steps; i++) {
  const start = i * (sides + 1), end = start + sides;
  normal.fromBufferAttribute(normals, start).add(other.fromBufferAttribute(normals, end)).normalize();
  normals.setXYZ(start, ...normal);normals.setXYZ(end, ...normal);
 }
 return geometry;
}
