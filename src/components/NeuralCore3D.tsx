import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface NeuralCore3DProps {
  className?: string;
  activeLayer?: 'parsing' | 'matching' | 'explainability';
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function NeuralCore3D({ className = '', activeLayer = 'matching' }: NeuralCore3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeLayerRef = useRef(activeLayer);
  activeLayerRef.current = activeLayer;

  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setFallbackActive(true);
      return;
    }

    // Software WebGL probe per Three.js engineering standards
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070b16, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 7.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.72;

    // 3-point balanced studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xeef2ff, 2.2);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x818cf8, 0x0f172a, 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.8);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Composite Procedural 3D Neural Core Group
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // 1. Primary inner crystalline nucleus
    const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x4f46e5,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.7,
      metalness: 0.35,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    // 2. Wireframe geodesic cage
    const cageGeo = new THREE.IcosahedronGeometry(1.38, 1);
    const cageEdges = new THREE.EdgesGeometry(cageGeo, 10);
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    });
    const cageMesh = new THREE.LineSegments(cageEdges, cageMat);
    coreGroup.add(cageMesh);

    // 3. Concentric calibrated telemetry rings
    const ringGeo1 = new THREE.TorusGeometry(2.05, 0.025, 16, 96);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x312e81,
      emissiveIntensity: 0.4,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI * 0.35;
    coreGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.55, 0.018, 16, 96);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      metalness: 0.8,
      roughness: 0.25,
      emissive: 0x083344,
      emissiveIntensity: 0.5,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.y = Math.PI * 0.28;
    ring2.rotation.x = -Math.PI * 0.22;
    coreGroup.add(ring2);

    // 4. Instanced neural nodes (28 spherical nodes around the core)
    const nodeCount = 28;
    const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.5,
    });
    const nodesInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    nodesInstanced.frustumCulled = false;

    const nodePositions: THREE.Vector3[] = [];
    const paletteHex = [0x38bdf8, 0x818cf8, 0xa855f7, 0x22d3ee];

    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 1.9 + (i % 3) * 0.45;
      const pos = new THREE.Vector3(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
      nodePositions.push(pos);
      _dummy.position.copy(pos);
      _dummy.scale.setScalar(0.85 + (i % 4) * 0.18);
      _dummy.updateMatrix();
      nodesInstanced.setMatrixAt(i, _dummy.matrix);
      _color.setHex(paletteHex[i % paletteHex.length]);
      nodesInstanced.setColorAt(i, _color);
    }
    nodesInstanced.instanceMatrix.needsUpdate = true;
    if (nodesInstanced.instanceColor) nodesInstanced.instanceColor.needsUpdate = true;
    nodesInstanced.computeBoundingSphere();
    coreGroup.add(nodesInstanced);

    // 5. Synaptic connections between nearby neural nodes and the core
    const lineVertices: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      // Connect to core
      if (i % 2 === 0) {
        lineVertices.push(0, 0, 0, nodePositions[i].x, nodePositions[i].y, nodePositions[i].z);
      }
      // Connect to nearest neighbors
      for (let j = i + 1; j < nodeCount; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.85) {
          lineVertices.push(
            nodePositions[i].x,
            nodePositions[i].y,
            nodePositions[i].z,
            nodePositions[j].x,
            nodePositions[j].y,
            nodePositions[j].z,
          );
        }
      }
    }
    const synapseGeo = new THREE.BufferGeometry();
    synapseGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3));
    const synapseMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.35,
    });
    const synapses = new THREE.LineSegments(synapseGeo, synapseMat);
    coreGroup.add(synapses);

    // 6. Ambient floating data particles
    const particleCount = 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 11;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.045,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      const layer = activeLayerRef.current;
      const speedMult = layer === 'parsing' ? 1.35 : layer === 'explainability' ? 0.75 : 1.0;

      coreGroup.rotation.y += delta * 0.28 * speedMult;
      coreMesh.rotation.x += delta * 0.32 * speedMult;
      cageMesh.rotation.y -= delta * 0.18 * speedMult;
      ring1.rotation.z += delta * 0.4 * speedMult;
      ring2.rotation.z -= delta * 0.32 * speedMult;
      particles.rotation.y = elapsed * 0.03;

      // Subtle breathing scale
      const targetScale = layer === 'explainability' ? 1.06 : 1.0;
      coreGroup.scale.x = THREE.MathUtils.damp(coreGroup.scale.x, targetScale, 4, delta);
      coreGroup.scale.y = THREE.MathUtils.damp(coreGroup.scale.y, targetScale, 4, delta);
      coreGroup.scale.z = THREE.MathUtils.damp(coreGroup.scale.z, targetScale, 4, delta);

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageEdges.dispose();
      cageMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      synapseGeo.dispose();
      synapseMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallbackActive) {
    return (
      <div className={`relative overflow-hidden rounded-2xl border border-slate-800 bg-[#070B16] ${className}`}>
        <img
          src="/src/assets/images/hero_neural_backdrop_1797498996051.jpg"
          alt="HireWise AI Neural Core Architecture"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D AI Neural Network Visualization"
      className={`relative w-full h-full cursor-grab active:cursor-grabbing ${className}`}
    />
  );
}
