import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Walang brand sa mga tsokolate rito: iba't ibang brand ang ibinebenta ng Teveni Go.

const COLORS = {
  dark: 0x2b1208,
  milk: 0x6b3a1e,
  white: 0xefe0c8,
  bean: 0x5a2e1a,
  gold: 0xd4a94f,
  red: 0xa8232c,
  caramel: 0xc47a2c,
};
const SPRINKLE_COLORS = [0xf28fb0, 0xfff3d6, 0xf6c445, 0x7fc8a9, 0x8fb8f2];

// Laging pareho ang "random" na resulta, para pareho ang itsura bawat load
const seededRandom = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const chocolateMaterial = (color) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.35,
    clearcoat: 0.4,
    clearcoatRoughness: 0.4,
    sheen: 0.25,
    sheenColor: new THREE.Color(0x8a4a2a),
  });

// Isang parisukat na piraso: base + 2×2 na kuwadrado sa ibabaw
const makeSquare = (material) => {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.2, 1.5, 4, 0.06), material);
  group.add(base);
  const blockGeo = new RoundedBoxGeometry(0.66, 0.2, 0.66, 4, 0.08);
  [-0.36, 0.36].forEach((x) =>
    [-0.36, 0.36].forEach((z) => {
      const block = new THREE.Mesh(blockGeo, material);
      block.position.set(x, 0.16, z);
      group.add(block);
    }),
  );
  return group;
};

const makeTruffle = (material) => new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), material);

const makeBean = (material) => {
  const bean = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), material);
  bean.scale.set(0.7, 0.42, 1);
  return bean;
};

// Gusot na foil: bilog na ginalaw-galaw ang bawat punto, kaya may mga kulubot
const makeFoilBall = (material, seed = 7) => {
  const random = seededRandom(seed);
  const geometry = mergeVertices(new THREE.IcosahedronGeometry(0.55, 4));
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).multiplyScalar(0.96 + random() * 0.08);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
};

// Bonbon na nakabalot: foil na bilog + pilipit na dulo sa magkabilang gilid
const makeBonbon = (foil) => {
  const group = new THREE.Group();
  const body = makeFoilBall(foil, 11);
  body.scale.set(1.15, 0.85, 0.85);
  group.add(body);
  const twistGeo = new THREE.ConeGeometry(0.34, 0.6, 18, 3, true);
  [-1, 1].forEach((side) => {
    const twist = new THREE.Mesh(twistGeo, foil);
    twist.rotation.z = (side * Math.PI) / 2; // nakaturo ang tulis papunta sa bonbon
    twist.position.x = side * 0.78;
    group.add(twist);
  });
  return group;
};

// Pusong tsokolate: hugis-puso na pinakapal (extrude) at may bilugang gilid
const makeHeart = (material) => {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.6);
  shape.bezierCurveTo(-0.15, -0.42, -0.7, -0.15, -0.7, 0.2);
  shape.bezierCurveTo(-0.7, 0.5, -0.45, 0.62, -0.3, 0.62);
  shape.bezierCurveTo(-0.12, 0.62, 0, 0.5, 0, 0.36);
  shape.bezierCurveTo(0, 0.5, 0.12, 0.62, 0.3, 0.62);
  shape.bezierCurveTo(0.45, 0.62, 0.7, 0.5, 0.7, 0.2);
  shape.bezierCurveTo(0.7, -0.15, 0.15, -0.42, 0, -0.6);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 6,
    curveSegments: 32,
  });
  geometry.center();
  return new THREE.Mesh(geometry, material);
};

// Isang kuwadrado ng bar. Kapag may laman: tsokolate–caramel–tsokolate
const makeSegment = (chocolate, filling) => {
  const group = new THREE.Group();
  if (!filling) {
    group.add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.26, 0.5, 3, 0.06), chocolate));
    return group;
  }
  const shell = new RoundedBoxGeometry(0.5, 0.08, 0.5, 3, 0.03);
  const top = new THREE.Mesh(shell, chocolate);
  top.position.y = 0.09;
  const bottom = new THREE.Mesh(shell, chocolate);
  bottom.position.y = -0.09;
  const middle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), filling);
  group.add(top, middle, bottom);
  return group;
};

// Bar na may nabaling piraso: kulang ang isang kanto, at lumulutang ang piraso na kita ang caramel
const makeBrokenBar = (chocolate, filling) => {
  const group = new THREE.Group();
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      if (row === 0 && col === 2) continue; // ito ang nabaling kanto
      const segment = makeSegment(chocolate);
      segment.position.set((col - 1) * 0.54, 0, (row - 0.5) * 0.54);
      group.add(segment);
    }
  }
  const broken = makeSegment(chocolate, filling);
  broken.position.set(0.85, 0.35, -0.55);
  broken.rotation.set(0.5, 0.3, -0.6);
  group.add(broken);
  return group;
};

// Truffle na may drizzle (guhit na puting tsokolate) at sprinkles
const makeDrizzleTruffle = (base, drizzle, sprinkles) => {
  const group = new THREE.Group();
  const radius = 0.55;
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), base));

  // Paikot na linya sa itaas na bahagi ng truffle, pataas-baba na parang iwinisik
  const points = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 6;
    const lat = 0.75 + Math.sin(a * 2.3) * 0.28; // taas sa bilog (radians mula sa gitna)
    points.push(
      new THREE.Vector3(
        Math.cos(a) * Math.cos(lat),
        Math.sin(lat),
        Math.sin(a) * Math.cos(lat),
      ).multiplyScalar(radius + 0.02),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points, true);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 500, 0.032, 8, true), drizzle));

  const random = seededRandom(3);
  const sprinkleGeo = new THREE.CapsuleGeometry(0.018, 0.08, 2, 6);
  for (let i = 0; i < 40; i++) {
    const theta = random() * Math.PI * 2;
    const phi = random() * 1.1; // sa itaas na bahagi lang
    const normal = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta),
    );
    const sprinkle = new THREE.Mesh(sprinkleGeo, sprinkles[i % sprinkles.length]);
    sprinkle.position.copy(normal).multiplyScalar(radius + 0.015);
    // Nakahiga sa ibabaw ng truffle, iba-iba ang direksyon
    sprinkle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    sprinkle.rotateX(Math.PI / 2);
    sprinkle.rotateY(random() * Math.PI);
    group.add(sprinkle);
  }
  return group;
};

// Lahat ng piraso: [gawa, x, y, z, laki]
// "full": puno ang gitna (kapag walang background na larawan)
// "edges": maliliit at nasa mga gilid lang, para kita ang larawan sa likod
const LAYOUTS = {
  full: (m) => [
    [makeSquare(m.dark), -1.5, 0.6, 0, 1.05],
    [makeSquare(m.milk), 1.8, -0.7, 0.4, 0.95],
    [makeSquare(m.white), 0.3, 1.7, -1.2, 0.75],
    [makeTruffle(m.truffle), 0.2, -0.2, 1.2, 1.0],
    [makeTruffle(m.gold), -1.2, -1.5, 0.2, 0.7],
    [makeBonbon(m.redFoil), 2.6, 1.6, -0.6, 0.75],
    [makeFoilBall(m.goldFoil, 5), -2.9, -1.4, 0.2, 0.7],
    [makeHeart(m.milk), -0.4, -2.0, 0.6, 0.85],
    [makeBrokenBar(m.dark, m.caramel), 3.0, -1.7, -0.4, 0.9],
    [makeDrizzleTruffle(m.truffle, m.white, m.sprinkles), -3.1, 2.2, -1.0, 0.9],
    [makeBean(m.bean), -2.6, -0.2, 1.0, 0.7],
    [makeBean(m.bean), 1.0, -1.9, 0.9, 0.6],
    [makeBean(m.bean), 3.1, 0.3, -0.2, 0.6],
  ],
  edges: (m) => [
    [makeSquare(m.dark), -3.5, 1.9, 0, 0.55],
    [makeBrokenBar(m.milk, m.caramel), 3.4, -2.0, 0, 0.6],
    [makeBonbon(m.redFoil), 3.5, 2.2, 0, 0.45],
    [makeFoilBall(m.goldFoil, 5), -3.7, -2.2, 0.3, 0.42],
    [makeHeart(m.milk), -4.0, 0.3, 0.2, 0.42],
    [makeDrizzleTruffle(m.truffle, m.white, m.sprinkles), 4.0, 0.2, 0, 0.48],
    [makeTruffle(m.gold), -1.9, 2.8, 0, 0.32],
    [makeBean(m.bean), 1.8, 2.8, 0, 0.42],
    [makeBean(m.bean), -1.5, -2.8, 0.2, 0.45],
    [makeBean(m.bean), 1.3, -2.8, 0.4, 0.4],
  ],
};

const webglAvailable = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

export const ChocolateScene = ({ className = "", layout = "full" }) => {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(() => !webglAvailable());

  useEffect(() => {
    const container = containerRef.current;
    if (!container || failed) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // Bihira: may WebGL pero hindi nagawa ang renderer. Ipakita ang simpleng larawan.
      queueMicrotask(() => setFailed(true));
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.6;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 10);

    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6e4a33, 0.6));
    const key = new THREE.DirectionalLight(0xfff1de, 2.2);
    key.position.set(-4, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc48a, 1.2);
    rim.position.set(5, -2, -4);
    scene.add(rim);

    const materials = {
      dark: chocolateMaterial(COLORS.dark),
      milk: chocolateMaterial(COLORS.milk),
      white: chocolateMaterial(COLORS.white),
      truffle: new THREE.MeshStandardMaterial({ color: 0x3b1d10, roughness: 0.85 }),
      gold: new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.25 }),
      bean: new THREE.MeshStandardMaterial({ color: COLORS.bean, roughness: 0.55 }),
      // flatShading: kita ang bawat kulubot ng foil
      goldFoil: new THREE.MeshStandardMaterial({
        color: COLORS.gold,
        metalness: 1,
        roughness: 0.3,
        flatShading: true,
      }),
      redFoil: new THREE.MeshStandardMaterial({
        color: COLORS.red,
        metalness: 0.9,
        roughness: 0.3,
        flatShading: true,
        side: THREE.DoubleSide, // bukas ang pilipit na dulo, kaya kita rin ang loob nito
      }),
      caramel: new THREE.MeshPhysicalMaterial({
        color: COLORS.caramel,
        roughness: 0.3,
        clearcoat: 0.6,
      }),
      sprinkles: SPRINKLE_COLORS.map(
        (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
      ),
    };

    const world = new THREE.Group();
    scene.add(world);
    const pieces = LAYOUTS[layout](materials).map(([object, x, y, z, size], i) => {
      object.position.set(x, y, z);
      object.scale.multiplyScalar(size);
      object.rotation.set(i * 0.7, i * 1.3, i * 0.4);
      world.add(object);
      return {
        object,
        baseY: y,
        spin: new THREE.Vector3(0.15 + (i % 3) * 0.08, 0.2 + (i % 4) * 0.06, 0.1),
        phase: i * 1.1,
      };
    });

    // Sundan ang cursor: kumikiling nang bahagya ang buong grupo
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onPointerLeave = () => Object.assign(pointer, { x: 0, y: 0 });
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      // Sa makitid na screen, lumayo nang kaunti para kasya lahat
      camera.position.z = w / h < 1 ? 13 : 10;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    let last = performance.now();
    let t = 0;
    const render = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05); // max 0.05s para walang biglang talon
      last = now;
      t += dt;
      pieces.forEach(({ object, baseY, spin, phase }) => {
        object.rotation.x += spin.x * dt;
        object.rotation.y += spin.y * dt;
        object.position.y = baseY + Math.sin(t * 0.8 + phase) * 0.18;
      });
      world.rotation.y += (pointer.x * 0.35 + t * 0.05 - world.rotation.y) * 0.05;
      world.rotation.x += (pointer.y * 0.2 - world.rotation.x) * 0.05;
      renderer.render(scene, camera);
    };

    // Tumatakbo lang kapag nakikita ang scene, para hindi maubos ang baterya
    let frame = null;
    let visible = true;
    const loop = () => {
      render();
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (frame === null && visible && !document.hidden && !reduceMotion) {
        last = performance.now();
        loop();
      }
    };
    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visible ? start() : stop();
    });
    intersection.observe(container);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    if (reduceMotion)
      render(); // isang larawan lang, walang galaw
    else start();

    return () => {
      stop();
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      scene.traverse((obj) => obj.geometry?.dispose());
      Object.values(materials)
        .flat() // ang sprinkles ay listahan ng materials
        .forEach((m) => m.dispose());
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [failed, layout]);

  return (
    <div
      ref={containerRef}
      // Walang "relative" kapag may className: babanggain nito ang "absolute" na ipinasa
      className={`overflow-hidden ${className || "relative"}`}
      role="img"
      aria-label="Floating chocolates, bonbons, truffles and cocoa beans"
    >
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center text-7xl">🍫</div>
      )}
    </div>
  );
};

export default ChocolateScene;
