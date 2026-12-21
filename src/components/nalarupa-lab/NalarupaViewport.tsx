'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { NalarupaPresetConfig } from '@/types/nalarupa-lab';

interface NalarupaViewportProps {
  config: NalarupaPresetConfig;
}

export default function NalarupaViewport({ config }: NalarupaViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const configRef = useRef<NalarupaPresetConfig>(config);
  configRef.current = config;

  const rotRef = useRef({ x: 0.35, y: 0.6 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(configRef.current.bgHex);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 5.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Grid lantai tipis sebagai referensi skala diorama
    const gridHelper = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    gridHelper.position.y = -1.45;
    scene.add(gridHelper);

    // Studio Lighting Rig (Key + Fill + Iconic Nalarupa Rim Light)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, configRef.current.keyIntensity);
    keyLight.position.set(3.5, 5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
    fillLight.position.set(-4, 1.5, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
      configRef.current.rimHex,
      configRef.current.rimIntensity
    );
    rimLight.position.set(-2.5, 3.2, -4.5);
    scene.add(rimLight);

    // Material Solid Opaque PBR (Bebas X-Ray/Wireframe)
    const primaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.primaryHex),
      metalness: configRef.current.metalness,
      roughness: configRef.current.roughness,
    });

    const housingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.housingHex),
      metalness: 0.65,
      roughness: 0.38,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.primaryHex),
      emissive: new THREE.Color(configRef.current.primaryHex),
      emissiveIntensity: 0.35,
      metalness: 0.3,
      roughness: 0.25,
    });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Sub-grup untuk animasi Exploded Teardown
    const partTop = new THREE.Group();
    const partMid = new THREE.Group();
    const partBottom = new THREE.Group();
    const particles: THREE.Mesh[] = [];

    const pType = config.partType;

    if (pType === 'hex_bolt') {
      // Kepala baut heksagonal
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.42, 6),
        primaryMat
      );
      head.position.y = 0.75;
      partTop.add(head);

      // Ring / Washer
      const washer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 0.1, 32),
        housingMat
      );
      washer.position.y = 0.38;
      partMid.add(washer);

      // Batang ulir (shaft + cincin ulir)
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.5, 24),
        housingMat
      );
      shaft.position.y = -0.45;
      partBottom.add(shaft);

      for (let i = 0; i < 6; i++) {
        const thread = new THREE.Mesh(
          new THREE.TorusGeometry(0.43, 0.045, 10, 24),
          primaryMat
        );
        thread.rotation.x = Math.PI / 2;
        thread.position.y = -0.25 - i * 0.17;
        partBottom.add(thread);
      }
    } else if (pType === 'coil_spring') {
      // Plat penekan atas & bawah + pegas heliks di tengah
      const topCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.16, 32),
        housingMat
      );
      topCap.position.y = 1.05;
      partTop.add(topCap);

      const pts: THREE.Vector3[] = [];
      const turns = 5.5;
      const steps = 140;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2 * turns;
        const y = -0.85 + t * 1.7;
        pts.push(new THREE.Vector3(Math.cos(angle) * 0.58, y, Math.sin(angle) * 0.58));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const springMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 120, 0.11, 14, false),
        primaryMat
      );
      partMid.add(springMesh);

      const botCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.16, 32),
        housingMat
      );
      botCap.position.y = -1.05;
      partBottom.add(botCap);
    } else if (pType === 'pcb_module') {
      // IC Chip utama di atas
      const icChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.22, 0.85),
        housingMat
      );
      icChip.position.y = 0.42;
      partTop.add(icChip);

      const coreDie = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.25, 0.42),
        accentMat
      );
      coreDie.position.y = 0.43;
      partTop.add(coreDie);

      // Pin kaki IC
      for (let i = -2; i <= 2; i++) {
        const pinL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.07), primaryMat);
        pinL.position.set(-0.52, 0.26, i * 0.16);
        partMid.add(pinL);

        const pinR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.07), primaryMat);
        pinR.position.set(0.52, 0.26, i * 0.16);
        partMid.add(pinR);
      }

      // Papan PCB dasar + jalur tembaga
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.16, 1.6),
        new THREE.MeshStandardMaterial({
          color: 0x14532d,
          metalness: 0.25,
          roughness: 0.45,
        })
      );
      board.position.y = -0.2;
      partBottom.add(board);

      const trace = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.12), primaryMat);
      trace.position.set(0, -0.19, 0.45);
      partBottom.add(trace);
    } else if (pType === 'spur_gear') {
      // Baut pengunci hub
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16),
        housingMat
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.z = 0.55;
      partTop.add(cap);

      // Roda gigi tengah
      const gearBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.32, 24),
        primaryMat
      );
      gearBody.rotation.x = Math.PI / 2;
      partMid.add(gearBody);

      const teethCount = 12;
      for (let i = 0; i < teethCount; i++) {
        const angle = (i / teethCount) * Math.PI * 2;
        const tooth = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.28, 0.32),
          primaryMat
        );
        tooth.position.set(Math.cos(angle) * 1.04, Math.sin(angle) * 1.04, 0);
        tooth.rotation.z = angle;
        partMid.add(tooth);
      }

      // As / Poros belakang
      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 1.5, 20),
        housingMat
      );
      axle.rotation.x = Math.PI / 2;
      axle.position.z = -0.35;
      partBottom.add(axle);
    } else if (pType === 'flow_conduit') {
      // Pipa / Manifold & Partikel Aliran Energi/Panas
      const flangeA = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.18, 24),
        housingMat
      );
      flangeA.rotation.z = Math.PI / 2;
      flangeA.position.x = -1.15;
      partTop.add(flangeA);

      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 2.2, 24),
        housingMat
      );
      pipe.rotation.z = Math.PI / 2;
      partMid.add(pipe);

      const flangeB = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.18, 24),
        housingMat
      );
      flangeB.rotation.z = Math.PI / 2;
      flangeB.position.x = 1.15;
      partBottom.add(flangeB);

      // Partikel aliran berenergi di sekeliling saluran
      for (let i = 0; i < 6; i++) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 16, 16),
          accentMat
        );
        sphere.position.set(-1.0 + i * 0.4, 0.56, 0);
        rootGroup.add(sphere);
        particles.push(sphere);
      }
    }

    rootGroup.add(partTop, partMid, partBottom);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const cfg = configRef.current;

      // Update warna & lighting secara real-time tanpa rebuild WebGL
      scene.background = new THREE.Color(cfg.bgHex);
      primaryMat.color.set(cfg.primaryHex);
      primaryMat.metalness = cfg.metalness;
      primaryMat.roughness = cfg.roughness;

      housingMat.color.set(cfg.housingHex);
      accentMat.color.set(cfg.primaryHex);
      accentMat.emissive.set(cfg.primaryHex);

      keyLight.intensity = cfg.keyIntensity;
      rimLight.color.set(cfg.rimHex);
      rimLight.intensity = cfg.rimIntensity;

      // Staggered Exploded Teardown offset
      const t = cfg.teardownProgress / 100;
      if (cfg.partType === 'spur_gear') {
        partTop.position.z = 0.55 + t * 0.75;
        partBottom.position.z = -0.35 - t * 0.65;
      } else if (cfg.partType === 'flow_conduit') {
        partTop.position.x = -1.15 - t * 0.55;
        partBottom.position.x = 1.15 + t * 0.55;
      } else {
        partTop.position.y = t * 0.75;
        partBottom.position.y = -t * 0.65;
      }

      // Animasi partikel aliran
      particles.forEach((p, idx) => {
        const flow = ((elapsed * 1.1 + idx / particles.length) % 1) * 2.4 - 1.2;
        p.position.x = flow;
      });

      // Zero dead frames micro-motion
      if (cfg.autoMotion) {
        rotRef.current.y += 0.007;
        rootGroup.position.y = Math.sin(elapsed * 2.1) * 0.05;
        if (cfg.partType === 'spur_gear') {
          partMid.rotation.z = elapsed * 1.2;
        }
      }

      rootGroup.rotation.x = rotRef.current.x;
      rootGroup.rotation.y = rotRef.current.y;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [config.partType]);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    rotRef.current.y += dx * 0.012;
    rotRef.current.x = Math.max(-1.2, Math.min(1.2, rotRef.current.x + dy * 0.012));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="w-full h-[360px] sm:h-[420px] rounded-2xl border border-zinc-800 overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    />
  );
}
