import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const DEFAULTS = {
  cols: 5,
  rows: 4,
  depth: 5,
  spacing: 2.2,
  showLines: true,
  showDots: true,
  autoRotate: true,
};

export default function MatrixViz() {
  const mountRef = useRef(null);
  const sceneRef = useRef({});
  const [config, setConfig] = useState(DEFAULTS);
  const configRef = useRef(config);

  useEffect(() => { configRef.current = config; }, [config]);

  useEffect(() => {
    const el = mountRef.current;
    const W = el.clientWidth, H = el.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x060d14, 1);
    el.appendChild(renderer.domElement);

    // Scene & camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 1000);
    camera.position.set(8, 7, 14);
    camera.lookAt(0, 0, 0);

    // Fog
    scene.fog = new THREE.FogExp2(0x060d14, 0.04);

    // --- Build matrix geometry ---
    const buildMatrix = () => {
      // Remove old objects
      while (scene.children.length) scene.remove(scene.children[0]);

      const { cols, rows, depth, spacing } = configRef.current;
      const ox = ((cols - 1) * spacing) / 2;
      const oy = ((rows - 1) * spacing) / 2;
      const oz = ((depth - 1) * spacing) / 2;

      const points = [];
      for (let z = 0; z < depth; z++)
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++)
            points.push(new THREE.Vector3(x * spacing - ox, y * spacing - oy, z * spacing - oz));

      // Lines along X
      if (configRef.current.showLines) {
        const lineMat = new THREE.LineBasicMaterial({ color: 0x1a4a7a, transparent: true, opacity: 0.6 });
        for (let z = 0; z < depth; z++) {
          for (let y = 0; y < rows; y++) {
            const geo = new THREE.BufferGeometry().setFromPoints(
              Array.from({ length: cols }, (_, x) => new THREE.Vector3(x * spacing - ox, y * spacing - oy, z * spacing - oz))
            );
            scene.add(new THREE.Line(geo, lineMat));
          }
        }
        // Lines along Y
        for (let z = 0; z < depth; z++) {
          for (let x = 0; x < cols; x++) {
            const geo = new THREE.BufferGeometry().setFromPoints(
              Array.from({ length: rows }, (_, y) => new THREE.Vector3(x * spacing - ox, y * spacing - oy, z * spacing - oz))
            );
            scene.add(new THREE.Line(geo, lineMat));
          }
        }
        // Lines along Z
        const lineMat2 = new THREE.LineBasicMaterial({ color: 0x0d3a5c, transparent: true, opacity: 0.4 });
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const geo = new THREE.BufferGeometry().setFromPoints(
              Array.from({ length: depth }, (_, z) => new THREE.Vector3(x * spacing - ox, y * spacing - oy, z * spacing - oz))
            );
            scene.add(new THREE.Line(geo, lineMat2));
          }
        }
      }

      // Dots at intersections
      if (configRef.current.showDots) {
        const dotGeo = new THREE.SphereGeometry(0.07, 8, 8);
        points.forEach((p, i) => {
          // Colour by depth layer
          const t = (i % (cols * rows)) / (cols * rows);
          const layerT = Math.floor(i / (cols * rows)) / Math.max(depth - 1, 1);
          const col = new THREE.Color().setHSL(0.58 + layerT * 0.15, 0.9, 0.45 + t * 0.3);
          const mat = new THREE.MeshBasicMaterial({ color: col });
          const mesh = new THREE.Mesh(dotGeo, mat);
          mesh.position.copy(p);
          scene.add(mesh);
        });
      }

      // Axis labels as sprites
      const makeSprite = (text, pos, color = "#4af0ff") => {
        const canvas = document.createElement("canvas");
        canvas.width = 128; canvas.height = 64;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "transparent";
        ctx.clearRect(0, 0, 128, 64);
        ctx.font = "bold 28px monospace";
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.fillText(text, 64, 40);
        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(pos);
        sprite.scale.set(1.2, 0.6, 1);
        scene.add(sprite);
      };

      // Node index labels on front face (z=0)
      const { cols: c, rows: r } = configRef.current;
      for (let y = 0; y < r; y++) {
        for (let x = 0; x < c; x++) {
          const val = y * c + x + 1;
          const pos = new THREE.Vector3(x * spacing - ox, y * spacing - oy, 0 - oz - 0.5);
          makeSprite(`${val}`, pos, y === 0 ? "#ff6b6b" : y === r - 1 ? "#4af0ff" : "#a0c8f0");
        }
      }

      // Axis arrows
      scene.add(new THREE.ArrowHelper(new THREE.Vector3(1,0,0), new THREE.Vector3(-ox-0.5, -oy-0.5, -oz-0.5), 1.5, 0xff4466, 0.3, 0.15));
      scene.add(new THREE.ArrowHelper(new THREE.Vector3(0,1,0), new THREE.Vector3(-ox-0.5, -oy-0.5, -oz-0.5), 1.5, 0x44ff88, 0.3, 0.15));
      scene.add(new THREE.ArrowHelper(new THREE.Vector3(0,0,-1), new THREE.Vector3(-ox-0.5, -oy-0.5, -oz-0.5), 1.5, 0x4488ff, 0.3, 0.15));

      makeSprite("X", new THREE.Vector3(-ox + cols * spacing - 0.5, -oy - 0.5, -oz - 0.5), "#ff4466");
      makeSprite("Y", new THREE.Vector3(-ox - 0.5, -oy + rows * spacing - 0.5, -oz - 0.5), "#44ff88");
      makeSprite("Z", new THREE.Vector3(-ox - 0.5, -oy - 0.5, -oz - 1.5), "#4488ff");
    };

    buildMatrix();
    sceneRef.current.buildMatrix = buildMatrix;

    // Mouse orbit
    let isDragging = false, prevMouse = { x: 0, y: 0 };
    const pivot = new THREE.Group();
    scene.add(pivot);
    let rotX = 0.3, rotY = 0.4;

    const onDown = e => { isDragging = true; prevMouse = { x: e.clientX, y: e.clientY }; };
    const onUp   = () => { isDragging = false; };
    const onMove = e => {
      if (!isDragging) return;
      rotY += (e.clientX - prevMouse.x) * 0.01;
      rotX += (e.clientY - prevMouse.y) * 0.01;
      prevMouse = { x: e.clientX, y: e.clientY };
    };
    const onWheel = e => { camera.position.multiplyScalar(1 + e.deltaY * 0.001); };

    el.addEventListener("mousedown", onDown);
    el.addEventListener("mouseup", onUp);
    el.addEventListener("mousemove", onMove);
    el.addEventListener("wheel", onWheel);

    // Animate
    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (configRef.current.autoRotate && !isDragging) rotY += 0.003;
      camera.position.set(
        Math.sin(rotY) * Math.cos(rotX) * camera.position.length(),
        Math.sin(rotX) * camera.position.length(),
        Math.cos(rotY) * Math.cos(rotX) * camera.position.length()
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const onResize = () => {
      const W = el.clientWidth, H = el.clientHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
    };
    window.addEventListener("resize", onResize);

    sceneRef.current = { buildMatrix, renderer, scene, camera };

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("mousedown", onDown);
      el.removeEventListener("mouseup", onUp);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  // Rebuild when config changes
  useEffect(() => {
    if (sceneRef.current.buildMatrix) sceneRef.current.buildMatrix();
  }, [config]);

  const set = (k, v) => setConfig(c => ({ ...c, [k]: v }));

  return (
    <div style={{ width: "100%", height: "100vh", background: "#060d14", display: "flex", flexDirection: "column", fontFamily: "'DM Mono', monospace" }}>
      {/* Controls */}
      <div style={{ display: "flex", gap: 16, padding: "12px 20px", background: "#0b1620", borderBottom: "1px solid #1a3048", flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ color: "#4af0ff", fontWeight: "bold", fontSize: 13, letterSpacing: 2 }}>3D MATRIX</span>

        {[["Cols", "cols", 2, 10], ["Rows", "rows", 2, 8], ["Depth", "depth", 2, 10]].map(([label, key, min, max]) => (
          <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, color: "#6b8aaa", fontSize: 12 }}>
            {label}
            <input type="range" min={min} max={max} value={config[key]}
              onChange={e => set(key, Number(e.target.value))}
              style={{ width: 70, accentColor: "#3b82f6" }} />
            <span style={{ color: "#e2eaf2", minWidth: 16 }}>{config[key]}</span>
          </label>
        ))}

        <label style={{ display: "flex", alignItems: "center", gap: 6, color: "#6b8aaa", fontSize: 12 }}>
          Spacing
          <input type="range" min={1.2} max={4} step={0.1} value={config.spacing}
            onChange={e => set("spacing", Number(e.target.value))}
            style={{ width: 70, accentColor: "#3b82f6" }} />
          <span style={{ color: "#e2eaf2" }}>{config.spacing.toFixed(1)}</span>
        </label>

        {[["Lines", "showLines"], ["Dots", "showDots"], ["Auto-rotate", "autoRotate"]].map(([label, key]) => (
          <label key={key} style={{ display: "flex", alignItems: "center", gap: 5, color: "#6b8aaa", fontSize: 12, cursor: "pointer" }}>
            <input type="checkbox" checked={config[key]} onChange={e => set(key, e.target.checked)}
              style={{ accentColor: "#3b82f6" }} />
            {label}
          </label>
        ))}

        <span style={{ color: "#2a4a6a", fontSize: 11, marginLeft: "auto" }}>drag to orbit · scroll to zoom</span>
      </div>

      {/* Canvas */}
      <div ref={mountRef} style={{ flex: 1, cursor: "grab" }} />

      {/* Stats */}
      <div style={{ padding: "8px 20px", background: "#0b1620", borderTop: "1px solid #1a3048", display: "flex", gap: 24, fontSize: 11, color: "#4a6a8a" }}>
        <span>Nodes: <b style={{ color: "#e2eaf2" }}>{config.cols * config.rows * config.depth}</b></span>
        <span>X lines: <b style={{ color: "#ff4466" }}>{config.rows * config.depth}</b></span>
        <span>Y lines: <b style={{ color: "#44ff88" }}>{config.cols * config.depth}</b></span>
        <span>Z lines: <b style={{ color: "#4488ff" }}>{config.cols * config.rows}</b></span>
        <span>Total edges: <b style={{ color: "#e2eaf2" }}>{config.rows * config.depth + config.cols * config.depth + config.cols * config.rows}</b></span>
      </div>
    </div>
  );
}
