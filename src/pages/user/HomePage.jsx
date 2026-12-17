import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import {
  Rocket, Trophy, Terminal, Zap,
  ChevronRight, ArrowUpRight, Globe, Users,
  Clock, Flame, CheckCircle2, ArrowRight, MessageSquare,
  Calendar, RefreshCw, Sparkles, Code2,
  Layers, ChevronDown, ArrowUp, Bell, User,
  Compass, BookOpen, BarChart3
} from 'lucide-react';
import axiosClient from '../../utils/axiosClient';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.04 }
  }
};

const sectionVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 110, damping: 18 }
  }
};

const LIGHT_THEMES = new Set([
  'light', 'cupcake', 'bumblebee', 'emerald', 'corporate',
  'retro', 'valentine', 'garden', 'lofi', 'pastel', 'fantasy',
  'wireframe', 'cmyk', 'autumn', 'acid', 'lemonade', 'winter', 'nord', 'silk'
]);

const detectLightTheme = () => {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const body = document.body;
  if (
    root.classList.contains('light-theme') ||
    body?.classList.contains('light-theme') ||
    root.classList.contains('light') ||
    body?.classList.contains('light')
  ) {
    return true;
  }
  const theme = root.getAttribute('data-theme') || body?.getAttribute('data-theme');
  if (theme && LIGHT_THEMES.has(theme.toLowerCase())) return true;
  return false;
};

const useIsLightTheme = () => {
  const [isLight, setIsLight] = useState(detectLightTheme);

  useEffect(() => {
    const update = () => setIsLight(detectLightTheme());
    update();

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['data-theme', 'class']
      });
    }
    return () => observer.disconnect();
  }, []);

  return isLight;
};

const findScrollableElements = (node) => {
  if (typeof window === 'undefined') return [];
  const list = [];
  let el = node;
  while (el && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight) {
      list.push(el);
    }
    el = el.parentElement;
  }
  const sc = document.querySelector('.scroll-container');
  if (sc && !list.includes(sc)) list.push(sc);
  return list;
};

const getCountdownParts = (targetIso) => {
  if (!targetIso) return { hrs: '--', mins: '--', secs: '--' };
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const hrs = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  return { hrs, mins, secs };
};

const formatDuration = (startIso, endIso) => {
  const diffMins = Math.max(0, Math.round((new Date(endIso) - new Date(startIso)) / 60000));
  if (diffMins < 60) return `${diffMins}m`;
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h`;
  }
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

const MARQUEE_ITEMS = [
  'C++', 'Python', 'JavaScript', 'Java',
  'Arrays & Hashing', 'Trees & Graphs', 'Dynamic Programming',
  'Binary Search', 'Sliding Window', 'Weekly Contests',
  'Hackathons', 'Daily Challenge', 'Global Leaderboard'
];

const FAQS = [
  {
    q: 'How do the Daily Challenge and Streaks work?',
    a: 'Every day at midnight, a new problem is featured as the Daily Challenge. Solving it before the timer resets extends your daily streak and earns bonus points.'
  },
  {
    q: 'Which programming languages can I use?',
    a: 'You can write and submit solutions in C++, Python, JavaScript, Java, and more right inside the browser code editor with automatic test-case checking.'
  },
  {
    q: 'How are Contests and Hackathons scored?',
    a: 'Contests rank participants based on the number of problems solved and total submission time. Hackathons let you team up, build projects, and submit before the deadline.'
  },
  {
    q: 'Where can I see explanations if I get stuck?',
    a: 'Visit the Discuss section to read community solutions, time and space complexity explanations, and interview tips from other coders.'
  }
];

/* ============================================================================
   CLEAN OPEN HERO ILLUSTRATION (NO BOX, NO FLOATING PILLS)
   ============================================================================ */
const CodingWomanIllustration = ({ isLight, t }) => {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 6, ry: x * 8 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <motion.div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
      transition={{ type: 'spring', stiffness: 180, damping: 18 }}
      style={{ transformStyle: 'preserve-3d', perspective: 900 }}
      className="relative flex flex-col items-center gap-4"
    >
      <div className="relative w-full max-w-[480px] flex flex-col items-center">
        {/* Soft Ambient Backlight Behind Her */}
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.55, 0.3] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`pointer-events-none absolute top-6 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl ${
            isLight ? 'bg-sky-400/20' : 'bg-cyan-500/15'
          }`}
        />
        <motion.div
          animate={{ scale: [1.05, 0.96, 1.05], opacity: [0.25, 0.5, 0.25] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`pointer-events-none absolute bottom-6 right-10 w-52 h-52 rounded-full blur-3xl ${
            isLight ? 'bg-indigo-400/20' : 'bg-indigo-500/18'
          }`}
        />

        {/* Subtle Rotating Rings Behind Her */}
        <div className="pointer-events-none absolute inset-x-0 top-4 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            className={`w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-dashed ${
              isLight ? 'border-cyan-500/30' : 'border-cyan-400/18'
            }`}
          />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-8 flex items-center justify-center">
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className={`w-52 h-52 sm:w-60 sm:h-60 rounded-full border ${
              isLight ? 'border-indigo-500/20' : 'border-indigo-400/15'
            }`}
          />
        </div>

        {/* Clean Image in Open Space */}
        <motion.img
          src="/landingpage-girl.png"
          alt="Woman practicing coding on a computer"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 block w-full max-w-[460px] h-auto select-none drop-shadow-[0_14px_28px_rgba(34,211,238,0.16)]"
        />

        {/* Subtle Glowing Line Under the Laptop Base */}
        <div className="relative z-10 w-full max-w-[440px] h-[2px] bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
        <div className="relative z-10 w-2/3 h-3 bg-gradient-to-r from-cyan-400/20 via-indigo-500/25 to-cyan-400/20 blur-md -mt-1" />
      </div>

      {/* Clean Caption Row */}
      <div className="flex w-full max-w-[460px] items-center justify-between text-xs">
        <span className={`font-medium ${t.muted}`}>Practice consistently, master every pattern</span>
        <NavLink to="/practice" className={`font-bold flex items-center gap-1 shrink-0 ${t.accentText}`}>
          Start Practicing <ArrowRight size={13} />
        </NavLink>
      </div>
    </motion.div>
  );
};

/* ============================================================================
   3D BACKGROUND: CYAN & INDIGO ALGORITHMIC CORE, GRAPH NETWORK & WAVE GRID
   ============================================================================ */
const CodingUniverse3D = ({ isLight, pageRef }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }

    const fogColor = isLight ? 0xe2e8f0 : 0x030306;
    const primaryColor = isLight ? 0x0284c7 : 0x22d3ee;
    const secondaryColor = isLight ? 0x4338ca : 0x818cf8;
    const gridColor = isLight ? 0x0369a1 : 0x0ea5e9;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(fogColor, 0.03);

    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    camera.position.set(0, 1.2, 16);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // 1. Central Geometric Core
    const coreGroup = new THREE.Group();
    coreGroup.position.set(5.2, 1.8, -3.2);
    scene.add(coreGroup);

    const outerGeo = new THREE.IcosahedronGeometry(3.2, 1);
    const outerWire = new THREE.WireframeGeometry(outerGeo);
    const outerMat = new THREE.LineBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: isLight ? 0.24 : 0.22
    });
    const outerCore = new THREE.LineSegments(outerWire, outerMat);
    coreGroup.add(outerCore);

    const innerGeo = new THREE.OctahedronGeometry(1.8, 0);
    const innerWire = new THREE.WireframeGeometry(innerGeo);
    const innerMat = new THREE.LineBasicMaterial({
      color: secondaryColor,
      transparent: true,
      opacity: isLight ? 0.32 : 0.42
    });
    const innerCore = new THREE.LineSegments(innerWire, innerMat);
    coreGroup.add(innerCore);

    const nucleusGeo = new THREE.IcosahedronGeometry(0.65, 1);
    const nucleusMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.38 : 0.52
    });
    const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat);
    coreGroup.add(nucleus);

    const ring1Geo = new THREE.TorusGeometry(4.4, 0.018, 8, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: isLight ? 0.24 : 0.28
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = 0.4;
    coreGroup.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(5.2, 0.014, 8, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: secondaryColor,
      transparent: true,
      opacity: isLight ? 0.22 : 0.24
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 3.2;
    ring2.rotation.z = 0.7;
    coreGroup.add(ring2);

    const satelliteGroup = new THREE.Group();
    const satGeo = new THREE.OctahedronGeometry(0.15, 0);
    const satMatCyan = new THREE.MeshBasicMaterial({ color: primaryColor });
    const satMatIndigo = new THREE.MeshBasicMaterial({ color: secondaryColor });
    for (let i = 0; i < 6; i++) {
      const sat = new THREE.Mesh(satGeo, i % 2 === 0 ? satMatCyan : satMatIndigo);
      const angle = (i / 6) * Math.PI * 2;
      sat.position.set(Math.cos(angle) * 4.4, Math.sin(angle) * 1.3, Math.sin(angle) * 4.4);
      satelliteGroup.add(sat);
    }
    coreGroup.add(satelliteGroup);

    // 2. 3D Connected Graph Nodes
    const graphGroup = new THREE.Group();
    scene.add(graphGroup);

    const nodeCount = 56;
    const nodePositions = [];
    const nodeVelocities = [];
    for (let i = 0; i < nodeCount; i++) {
      nodePositions.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 32,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 14 - 4
        )
      );
      nodeVelocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.008,
          (Math.random() - 0.5) * 0.008,
          (Math.random() - 0.5) * 0.006
        )
      );
    }

    const nodeGeo = new THREE.BufferGeometry();
    const nodePosArr = new Float32Array(nodeCount * 3);
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePosArr, 3));
    const nodeMat = new THREE.PointsMaterial({
      color: primaryColor,
      size: 0.14,
      transparent: true,
      opacity: isLight ? 0.58 : 0.75
    });
    graphGroup.add(new THREE.Points(nodeGeo, nodeMat));

    const maxEdges = nodeCount * nodeCount;
    const edgePosArr = new Float32Array(maxEdges * 6);
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePosArr, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: secondaryColor,
      transparent: true,
      opacity: isLight ? 0.16 : 0.16
    });
    graphGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));

    // 3. 3D Wave Grid
    const terrainGeo = new THREE.PlaneGeometry(54, 34, 42, 26);
    terrainGeo.rotateX(-Math.PI / 2.15);
    const terrainPos = terrainGeo.attributes.position;
    const baseTerrainY = new Float32Array(terrainPos.count);
    for (let i = 0; i < terrainPos.count; i++) {
      baseTerrainY[i] = terrainPos.getY(i);
    }

    const terrainMat = new THREE.MeshBasicMaterial({
      color: gridColor,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.1 : 0.11
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.position.set(0, -6.2, -5);
    scene.add(terrain);

    // 4. Floating Particles
    const dustCount = 340;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);
    const c1 = new THREE.Color(primaryColor);
    const c2 = new THREE.Color(secondaryColor);
    const c3 = new THREE.Color(isLight ? 0x475569 : 0xf8fafc);

    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 44;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 24 - 3;
      const pick = i % 5 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
      dustColors[i * 3] = pick.r;
      dustColors[i * 3 + 1] = pick.g;
      dustColors[i * 3 + 2] = pick.b;
    }

    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: isLight ? 0.5 : 0.65
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let scrollProgress = 0;

    const handlePointerMove = (e) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleScroll = (e) => {
      const targetEl = e?.target;
      if (targetEl && targetEl !== document && targetEl.scrollHeight > targetEl.clientHeight) {
        const maxS = Math.max(1, targetEl.scrollHeight - targetEl.clientHeight);
        scrollProgress = targetEl.scrollTop / maxS;
        return;
      }
      const list = findScrollableElements(pageRef?.current);
      if (list.length > 0) {
        const el = list[0];
        const maxS = Math.max(1, el.scrollHeight - el.clientHeight);
        scrollProgress = el.scrollTop / maxS;
      } else {
        const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgress = window.scrollY / maxS;
      }
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('resize', handleResize);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      currentMouseX += (targetMouseX - currentMouseX) * 0.04;
      currentMouseY += (targetMouseY - currentMouseY) * 0.04;

      outerCore.rotation.y = t * 0.16 + currentMouseX * 0.35;
      outerCore.rotation.x = t * 0.09 + currentMouseY * 0.25;
      innerCore.rotation.y = -t * 0.28;
      innerCore.rotation.z = t * 0.18;
      nucleus.rotation.y = t * 0.5;
      const pulse = 1 + Math.sin(t * 2.2) * 0.08;
      nucleus.scale.set(pulse, pulse, pulse);

      ring1.rotation.z = t * 0.25;
      ring2.rotation.y = -t * 0.2;
      satelliteGroup.rotation.y = t * 0.38;
      satelliteGroup.rotation.z = Math.sin(t * 0.4) * 0.2;

      coreGroup.position.y = 1.8 + Math.sin(t * 0.7) * 0.25 - scrollProgress * 2.8;
      coreGroup.position.x = window.innerWidth < 768 ? 1.8 : 5.2 - scrollProgress * 1.4;

      let edgeIndex = 0;
      const maxDistSq = 28;
      for (let i = 0; i < nodeCount; i++) {
        const p = nodePositions[i];
        const v = nodeVelocities[i];
        p.add(v);
        if (p.x > 16 || p.x < -16) v.x *= -1;
        if (p.y > 9 || p.y < -9) v.y *= -1;
        if (p.z > 3 || p.z < -11) v.z *= -1;

        nodePosArr[i * 3] = p.x;
        nodePosArr[i * 3 + 1] = p.y;
        nodePosArr[i * 3 + 2] = p.z;

        for (let j = i + 1; j < nodeCount; j++) {
          const p2 = nodePositions[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dz = p.z - p2.z;
          if (dx * dx + dy * dy + dz * dz < maxDistSq) {
            edgePosArr[edgeIndex++] = p.x;
            edgePosArr[edgeIndex++] = p.y;
            edgePosArr[edgeIndex++] = p.z;
            edgePosArr[edgeIndex++] = p2.x;
            edgePosArr[edgeIndex++] = p2.y;
            edgePosArr[edgeIndex++] = p2.z;
          }
        }
      }
      nodeGeo.attributes.position.needsUpdate = true;
      edgeGeo.setDrawRange(0, edgeIndex / 3);
      edgeGeo.attributes.position.needsUpdate = true;

      for (let i = 0; i < terrainPos.count; i++) {
        const x = terrainPos.getX(i);
        const z = terrainPos.getZ(i);
        terrainPos.setY(i, baseTerrainY[i] + Math.sin(x * 0.28 + t * 0.9) * Math.cos(z * 0.28 + t * 0.7) * 0.65);
      }
      terrainPos.needsUpdate = true;

      dustPoints.rotation.y = t * 0.02 + currentMouseX * 0.06;
      dustPoints.rotation.x = currentMouseY * 0.04;

      camera.position.x += (currentMouseX * 1.15 - camera.position.x) * 0.05;
      camera.position.y += (1.2 - currentMouseY * 0.75 - scrollProgress * 1.8 - camera.position.y) * 0.05;
      camera.lookAt(0, -scrollProgress * 1.2, -2);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      [
        outerGeo, outerWire, outerMat, innerGeo, innerWire, innerMat,
        nucleusGeo, nucleusMat, ring1Geo, ring1Mat, ring2Geo, ring2Mat,
        satGeo, satMatCyan, satMatIndigo, nodeGeo, nodeMat, edgeGeo,
        edgeMat, terrainGeo, terrainMat, dustGeo, dustMat
      ].forEach((item) => item?.dispose?.());
      renderer.dispose();
    };
  }, [isLight, pageRef]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div ref={containerRef} className="absolute inset-0" />
      <motion.div
        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.6, 0.35], x: [0, 30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-0 left-1/4 w-[520px] h-[520px] blur-[130px] rounded-full ${
          isLight ? 'bg-sky-400/15' : 'bg-cyan-500/5'
        }`}
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.6, 0.35], x: [0, -30, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute bottom-0 right-1/4 w-[520px] h-[520px] blur-[130px] rounded-full ${
          isLight ? 'bg-indigo-400/15' : 'bg-indigo-500/5'
        }`}
      />
      <div
        className={`absolute inset-0 bg-gradient-to-b ${
          isLight
            ? 'from-[#e2e8f0]/35 via-[#f1f5f9]/55 to-[#e2e8f0]/90'
            : 'from-[#030306]/35 via-[#030306]/55 to-[#030306]/92'
        }`}
      />
      {!isLight && (
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-50 contrast-150 mix-blend-overlay" />
      )}
    </div>
  );
};

/* ============================================================================
   ANIMATED NUMERIC COUNTER
   ============================================================================ */
const AnimatedCounter = ({ value = 0, duration = 900 }) => {
  const [display, setDisplay] = useState(0);
  const numericTarget = Number(value) || 0;

  useEffect(() => {
    let raf;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numericTarget * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [numericTarget, duration]);

  return <span>{display.toLocaleString()}</span>;
};

/* ============================================================================
   CURSOR SPOTLIGHT INTERACTIVE CARD
   ============================================================================ */
const SpotlightCard = ({ children, className = '', glowColor = 'rgba(34, 211, 238, 0.14)' }) => {
  const cardRef = useRef(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, ${glowColor}, transparent 75%)`
        }}
      />
      {children}
    </div>
  );
};

/* ============================================================================
   MAIN HOMEPAGE COMPONENT
   ============================================================================ */
const HomePage = () => {
  const { user } = useSelector((state) => state.auth);
  const isLight = useIsLightTheme();
  const pageRef = useRef(null);
  const activeScrollElRef = useRef(null);

  const [dashboard, setDashboard] = useState(null);
  const [contests, setContests] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [countdownParts, setCountdownParts] = useState({ hrs: '--', mins: '--', secs: '--' });
  const [openFaq, setOpenFaq] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);

  // Original Cyan & Indigo theme tokens (with .light-theme support)
  const t = useMemo(() => ({
    page: isLight ? 'bg-[#f1f5f9] text-[#334155]' : 'bg-[#030306] text-slate-300',
    heading: isLight ? 'text-[#0f172a]' : 'text-white',
    muted: isLight ? 'text-[#475569]' : 'text-slate-400',
    subtle: isLight ? 'text-[#64748b]' : 'text-white/45',
    faint: isLight ? 'text-[#94a3b8]' : 'text-white/25',
    border: isLight ? 'border-slate-300/70' : 'border-white/10',
    borderSoft: isLight ? 'border-slate-200' : 'border-white/5',
    card: isLight
      ? 'bg-white/90 backdrop-blur-xl border-slate-200/90 shadow-sm hover:shadow-md'
      : 'bg-black/55 backdrop-blur-xl border-white/10',
    primaryBtn: isLight
      ? 'bg-[#0f172a] text-[#ffffff] hover:bg-cyan-700 shadow-md'
      : 'bg-white text-black hover:bg-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.25)]',
    secondaryBtn: isLight
      ? 'bg-white/95 border-slate-300 text-[#0f172a] hover:border-cyan-600 hover:bg-cyan-50 shadow-sm'
      : 'bg-white/[0.04] border-white/10 text-white hover:border-cyan-500/40 hover:bg-cyan-500/10',
    pillBg: isLight ? 'bg-[#f8fafc] border-slate-200 text-[#334155]' : 'bg-white/5 border-white/10 text-slate-300',
    progressTrack: isLight ? 'bg-slate-200 border-slate-300/70' : 'bg-black/70 border-white/10',
    footer: isLight ? 'bg-white/90 border-slate-200' : 'bg-[#020204]/92 border-white/5',
    accentText: isLight ? 'text-cyan-700' : 'text-cyan-400',
    indigoText: isLight ? 'text-indigo-700' : 'text-indigo-400',
    amberText: isLight ? 'text-amber-700' : 'text-amber-400',
    emeraldText: isLight ? 'text-emerald-700' : 'text-emerald-400',
    roseText: isLight ? 'text-rose-600' : 'text-rose-400',
    hoverLink: isLight ? 'hover:text-cyan-700' : 'hover:text-cyan-400',
    hoverCardBorder: isLight ? 'hover:border-cyan-500/60' : 'hover:border-cyan-500/35',
    hoverTitle: isLight ? 'group-hover:text-cyan-700' : 'group-hover:text-cyan-300'
  }), [isLight]);

  useEffect(() => {
    const checkAllScrollers = (eventTarget) => {
      let bestTop = 0;
      let bestMax = 1;

      const consider = (el) => {
        if (!el || el === document || el === window) return;
        const top = el.scrollTop || 0;
        const max = Math.max(1, (el.scrollHeight || 0) - (el.clientHeight || 0));
        if (top > bestTop) {
          bestTop = top;
          bestMax = max;
          activeScrollElRef.current = el;
        }
      };

      if (eventTarget && eventTarget !== document && eventTarget !== window) {
        consider(eventTarget);
      }

      findScrollableElements(pageRef.current).forEach(consider);

      const winTop = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (winTop > bestTop) {
        bestTop = winTop;
        bestMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      }

      setShowScrollTop(bestTop > 120);
      setScrollRatio(Math.min(1, Math.max(0, bestTop / bestMax)));
    };

    const handleScroll = (e) => checkAllScrollers(e?.target);

    checkAllScrollers();
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      document.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    const targets = [
      activeScrollElRef.current,
      ...findScrollableElements(pageRef.current),
      document.scrollingElement,
      document.documentElement,
      document.body
    ].filter(Boolean);

    targets.forEach((el) => {
      try {
        el.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        el.scrollTop = 0;
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const fetchGlobalData = useCallback(async () => {
    try {
      setLoading(true);
      const [dashRes, contestRes, hackRes] = await Promise.allSettled([
        axiosClient.get('/problem/home-dashboard'),
        axiosClient.get('/contest/getAllContests'),
        axiosClient.get('/hackathon/all')
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.data) {
        setDashboard(dashRes.value.data);
      }

      if (contestRes.status === 'fulfilled') {
        const rawC = contestRes.value?.data;
        const fetchedContests = Array.isArray(rawC)
          ? rawC
          : (Array.isArray(rawC?.contests) ? rawC.contests : []);
        setContests(fetchedContests);
      }

      if (hackRes.status === 'fulfilled') {
        const rawH = hackRes.value?.data;
        const fetchedHackathons = Array.isArray(rawH)
          ? rawH
          : (Array.isArray(rawH?.hackathons) ? rawH.hackathons : []);
        setHackathons(fetchedHackathons);
      }
    } catch (error) {
      console.error('DATA_SYNC_ERROR', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGlobalData();
  }, [fetchGlobalData]);

  useEffect(() => {
    const nextResetAt = dashboard?.dailyChallenge?.nextResetAt;
    if (!nextResetAt) return;

    const tick = () => {
      const remaining = new Date(nextResetAt).getTime() - Date.now();
      if (remaining <= 0) {
        setCountdownParts({ hrs: '00', mins: '00', secs: '00' });
        fetchGlobalData();
        return;
      }
      setCountdownParts(getCountdownParts(nextResetAt));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [dashboard?.dailyChallenge?.nextResetAt, fetchGlobalData]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    const nextContests = contests
      .filter((c) => new Date(c.endTime) > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 2);

    const nextHackathons = hackathons
      .filter((h) => new Date(h.endTime) > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 2);

    return { nextContests, nextHackathons };
  }, [contests, hackathons]);

  const userStats = dashboard?.userStats || {
    currentStreak: user?.currentStreak ?? 0,
    longestStreak: user?.longestStreak ?? 0,
    totalPoints: user?.totalPoints ?? 0,
    solvedCount: Array.isArray(user?.problemSolved) ? user.problemSolved.length : 0
  };

  const platformStats = dashboard?.platformStats || {
    totalProblems: 0,
    totalUsers: 0
  };

  const dailyChallenge = dashboard?.dailyChallenge || null;
  const dailyProblem = dailyChallenge?.problem || null;
  const practiceTracks = Array.isArray(dashboard?.practiceTracks) ? dashboard.practiceTracks : [];

  const solvedRatio = platformStats.totalProblems > 0
    ? Math.min(100, Math.round((userStats.solvedCount / platformStats.totalProblems) * 100))
    : 0;

  return (
    <div
      ref={pageRef}
      className={`nav-font min-h-screen transition-colors duration-300 selection:bg-cyan-500 selection:text-black overflow-x-hidden ${t.page}`}
    >

      {/* --- TOP SCROLL PROGRESS LINE --- */}
      {typeof document !== 'undefined' && createPortal(
        <aside
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: '2.5px',
            zIndex: 9998,
            pointerEvents: 'none',
            transform: `scaleX(${scrollRatio})`,
            transformOrigin: 'left center'
          }}
          className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-amber-500 transition-transform duration-100"
        />,
        document.body
      )}

      {/* --- 3D INTERACTIVE BACKGROUND --- */}
      <CodingUniverse3D isLight={isLight} pageRef={pageRef} />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-7xl mx-auto pt-28 sm:pt-32 pb-24 px-6 lg:px-12"
      >

        {/* ================================================================
            1. HERO WELCOME + CLEAN ANIMATED /landingpage-girl.png (NO BOX)
           ================================================================ */}
        <motion.section variants={sectionVariants} className={`py-6 pb-12 border-b ${t.border}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Hero Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md ${
                isLight ? 'bg-sky-50 border-sky-200' : 'bg-cyan-500/10 border-cyan-500/25'
              }`}>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-600" />
                </span>
                <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${t.accentText}`}>
                  Welcome to Medhaverse
                </span>
              </div>

              <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight logo-font leading-[1.05] ${t.heading}`}>
                Welcome back,{' '}
                <span className={`bg-gradient-to-r bg-clip-text text-transparent ${
                  isLight
                    ? 'from-cyan-700 via-slate-900 to-indigo-700'
                    : 'from-cyan-300 via-white to-indigo-300'
                }`}>
                  {user?.firstName || 'Coder'}
                </span>
              </h1>

              <p className={`text-sm sm:text-base max-w-2xl leading-relaxed ${t.muted}`}>
                Practice coding interview questions, track your daily streak, compete in live contests, and collaborate in hackathons — all in one place.
              </p>

              {/* Hero Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <NavLink
                  to="/practice"
                  className={`group px-6 py-3.5 rounded-xl font-black uppercase text-xs tracking-widest transition-all flex items-center gap-2 active:scale-95 ${t.primaryBtn}`}
                >
                  <Code2 size={16} /> Solve Problems <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </NavLink>
                <NavLink
                  to="/contest"
                  className={`px-5 py-3.5 rounded-xl border font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-2 backdrop-blur-md ${t.secondaryBtn}`}
                >
                  <Trophy size={15} className={t.accentText} /> Contests
                </NavLink>
                <NavLink
                  to="/hackathon"
                  className={`px-5 py-3.5 rounded-xl border font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-2 backdrop-blur-md ${t.secondaryBtn}`}
                >
                  <Rocket size={15} className={t.indigoText} /> Hackathons
                </NavLink>
              </div>
            </div>

            {/* Right Hero Column: Open Animated /landingpage-girl.png */}
            <div className="lg:col-span-5">
              <CodingWomanIllustration isLight={isLight} t={t} />
            </div>
          </div>

          {/* 4-Card Quick Stats Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <SpotlightCard
                glowColor="rgba(245, 158, 11, 0.16)"
                className={`p-4 rounded-2xl border flex items-center gap-3.5 hover:border-amber-500/40 transition-colors ${t.card}`}
              >
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20">
                  <Flame size={20} className="animate-pulse" />
                </div>
                <div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest block ${t.subtle}`}>Daily Streak</span>
                  <span className={`text-xl font-black font-mono ${t.heading}`}>
                    <AnimatedCounter value={userStats.currentStreak} /> {userStats.currentStreak === 1 ? 'Day' : 'Days'}
                  </span>
                  <span className={`text-[9px] font-mono block ${t.amberText}`}>Best: {userStats.longestStreak} Days</span>
                </div>
              </SpotlightCard>
            </motion.div>

            <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <SpotlightCard
                glowColor="rgba(34, 211, 238, 0.16)"
                className={`p-4 rounded-2xl border flex items-center gap-3.5 hover:border-cyan-500/40 transition-colors ${t.card}`}
              >
                <div className={`p-2.5 rounded-xl border ${
                  isLight ? 'bg-sky-50 border-sky-200 text-cyan-700' : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                }`}>
                  <Trophy size={20} />
                </div>
                <div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest block ${t.subtle}`}>Total Points</span>
                  <span className={`text-xl font-black font-mono ${t.heading}`}>
                    <AnimatedCounter value={userStats.totalPoints} /> pts
                  </span>
                  <span className={`text-[9px] font-mono block ${t.accentText}`}>Earned Score</span>
                </div>
              </SpotlightCard>
            </motion.div>

            <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <SpotlightCard
                glowColor="rgba(16, 185, 129, 0.16)"
                className={`p-4 rounded-2xl border flex items-center gap-3.5 hover:border-emerald-500/40 transition-colors ${t.card}`}
              >
                <div className={`p-2.5 rounded-xl border ${
                  isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                }`}>
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest block ${t.subtle}`}>Solved</span>
                  <span className={`text-xl font-black font-mono ${t.heading}`}>
                    <AnimatedCounter value={userStats.solvedCount} />/{platformStats.totalProblems}
                  </span>
                  <span className={`text-[9px] font-mono block ${t.emeraldText}`}>{solvedRatio}% Complete</span>
                </div>
              </SpotlightCard>
            </motion.div>

            <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <SpotlightCard
                glowColor="rgba(99, 102, 241, 0.18)"
                className={`p-4 rounded-2xl border flex items-center gap-3.5 hover:border-indigo-500/40 transition-colors ${t.card}`}
              >
                <div className={`p-2.5 rounded-xl border ${
                  isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                }`}>
                  <Users size={20} />
                </div>
                <div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest block ${t.subtle}`}>Community</span>
                  <span className={`text-xl font-black font-mono ${t.heading}`}>
                    <AnimatedCounter value={platformStats.totalUsers} />
                  </span>
                  <span className={`text-[9px] font-mono block ${t.indigoText}`}>Registered Coders</span>
                </div>
              </SpotlightCard>
            </motion.div>
          </div>
        </motion.section>

        {/* ================================================================
            2. TOPICS & LANGUAGES MARQUEE
           ================================================================ */}
        <div className={`py-5 border-b overflow-hidden relative ${t.borderSoft}`}>
          <div className={`pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r to-transparent z-10 ${
            isLight ? 'from-[#f1f5f9]' : 'from-[#030306]'
          }`} />
          <div className={`pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l to-transparent z-10 ${
            isLight ? 'from-[#f1f5f9]' : 'from-[#030306]'
          }`} />
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            className="flex items-center gap-4 w-max"
          >
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={idx}
                className={`text-[10px] font-mono uppercase tracking-widest px-3.5 py-1.5 rounded-full border flex items-center gap-2 whitespace-nowrap ${t.pillBg}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500/80" />
                {item}
              </span>
            ))}
          </motion.div>
        </div>

        {/* ================================================================
            3. DAILY CHALLENGE BANNER
           ================================================================ */}
        <motion.section variants={sectionVariants} className="py-8">
          <div className={`relative overflow-hidden p-7 sm:p-8 rounded-3xl border backdrop-blur-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 group transition-colors ${
            isLight
              ? 'border-sky-200 bg-gradient-to-r from-indigo-50/90 via-white/95 to-sky-50/90 shadow-md hover:border-cyan-500'
              : 'border-white/10 bg-gradient-to-r from-indigo-950/40 via-black/70 to-cyan-950/40 hover:border-cyan-500/30'
          }`}>
            <motion.div
              animate={{ x: ['-120%', '240%'] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'linear', repeatDelay: 3.5 }}
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent skew-x-12"
            />

            {loading && !dailyChallenge ? (
              <div className="relative z-10 flex items-center gap-4 py-2">
                <RefreshCw size={22} className={`animate-spin ${t.accentText}`} />
                <span className={`text-xs font-mono uppercase tracking-widest ${t.subtle}`}>
                  Loading today&apos;s challenge...
                </span>
              </div>
            ) : dailyProblem ? (
              <>
                <div className="relative z-10 flex items-start sm:items-center gap-5">
                  <motion.div
                    animate={{ rotate: [0, 6, -6, 0], scale: [1, 1.04, 1] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 shadow-lg ${
                      dailyChallenge.isSolved
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600'
                        : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-600'
                    }`}
                  >
                    {dailyChallenge.isSolved ? <CheckCircle2 size={28} /> : <Zap size={28} />}
                  </motion.div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-600 border border-amber-500/30 flex items-center gap-1">
                        <Sparkles size={10} /> Daily Challenge · {dailyChallenge.dateKey}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                        dailyProblem.difficulty === 'easy'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25'
                          : dailyProblem.difficulty === 'medium'
                            ? 'bg-amber-500/10 text-amber-600 border-amber-500/25'
                            : 'bg-rose-500/10 text-rose-600 border-rose-500/25'
                      }`}>
                        {dailyProblem.difficulty}
                      </span>
                      {dailyChallenge.isSolved && (
                        <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                          Solved Today
                        </span>
                      )}
                    </div>

                    <h3 className={`text-xl sm:text-2xl font-bold uppercase tracking-tight logo-font ${t.heading}`}>
                      {dailyProblem.problemCode ? `${dailyProblem.problemCode}. ` : ''}{dailyProblem.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {(Array.isArray(dailyProblem.tags) && dailyProblem.tags.length > 0
                        ? dailyProblem.tags.slice(0, 3)
                        : [dailyProblem.category || 'DSA']
                      ).map((tag) => (
                        <span
                          key={tag}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border ${t.pillBg}`}
                        >
                          #{tag}
                        </span>
                      ))}
                      <span className={`text-xs font-mono font-bold ml-1 ${t.accentText}`}>
                        +{dailyChallenge.pointsReward} pts
                      </span>
                      {dailyProblem.totalSubmissions > 0 && (
                        <span className={`text-xs font-mono ${t.muted}`}>
                          · Acceptance: {dailyProblem.acceptanceRate || 0}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
                  <div className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border font-mono ${
                    isLight ? 'bg-slate-100 border-slate-200' : 'bg-black/65 border-white/10'
                  }`}>
                    <Clock size={12} className={`mr-1 ${t.accentText}`} />
                    <span className={`text-xs font-bold ${t.heading}`}>{countdownParts.hrs}</span>
                    <span className={`animate-pulse ${t.faint}`}>:</span>
                    <span className={`text-xs font-bold ${t.heading}`}>{countdownParts.mins}</span>
                    <span className={`animate-pulse ${t.faint}`}>:</span>
                    <span className={`text-xs font-bold ${t.accentText}`}>{countdownParts.secs}</span>
                  </div>

                  <NavLink
                    to={`/problem/${dailyProblem._id}`}
                    className={`group/btn px-6 py-3.5 rounded-xl font-black uppercase text-xs tracking-widest transition-all flex items-center gap-2 active:scale-95 ${t.primaryBtn}`}
                  >
                    {dailyChallenge.isSolved ? 'View Solution' : 'Solve Problem'}{' '}
                    <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                  </NavLink>
                </div>
              </>
            ) : (
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between w-full gap-4">
                <div>
                  <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/20 text-amber-600 border border-amber-500/30">
                    Daily Challenge
                  </span>
                  <h3 className={`text-lg font-bold mt-2 logo-font ${t.heading}`}>No Problems Published Yet</h3>
                  <p className={`text-xs mt-1 ${t.muted}`}>
                    Add problems to the database to activate the daily challenge.
                  </p>
                </div>
                <NavLink
                  to="/practice"
                  className={`px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all shrink-0 flex items-center gap-2 ${t.primaryBtn}`}
                >
                  Practice Problems <ArrowRight size={14} />
                </NavLink>
              </div>
            )}
          </div>
        </motion.section>

        {/* ================================================================
            4. STUDY PLANS / DSA PRACTICE TRACKS
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-10"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 ${t.accentText}`}>
                Study Plans
              </span>
              <h2 className={`text-3xl font-black uppercase italic tracking-tight logo-font ${t.heading}`}>
                DSA Practice Tracks
              </h2>
            </div>
            <NavLink to="/practice" className={`text-xs font-bold transition-colors flex items-center gap-1.5 group ${t.subtle} ${t.hoverLink}`}>
              Explore All Topics <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </NavLink>
          </div>

          {practiceTracks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {practiceTracks.map((track, i) => {
                const pct = track.total > 0 ? Math.round((track.solved / track.total) * 100) : 0;
                return (
                  <NavLink
                    to={track.nextProblemId ? `/problem/${track.nextProblemId}` : '/practice'}
                    key={track.tag || i}
                    className="block"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: i * 0.08, type: 'spring', stiffness: 130, damping: 18 }}
                      whileHover={{ y: -7 }}
                      className="h-full"
                    >
                      <SpotlightCard className={`h-full p-6 rounded-3xl border transition-colors flex flex-col justify-between group ${t.card} ${t.hoverCardBorder}`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[9px] font-mono uppercase tracking-widest ${t.subtle}`}>
                              Track 0{i + 1}
                            </span>
                            <ArrowUpRight size={14} className={`${t.faint} group-hover:text-cyan-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all`} />
                          </div>
                          <h4 className={`text-base font-bold transition-colors mb-5 ${t.heading} ${t.hoverTitle}`}>
                            {track.title}
                          </h4>
                        </div>

                        <div>
                          <div className={`flex justify-between items-center text-[10px] font-mono mb-1.5 ${t.subtle}`}>
                            <span>{track.solved}/{track.total} Solved</span>
                            <span className={`font-bold ${t.heading}`}>{pct}%</span>
                          </div>
                          <div className={`h-2 w-full rounded-full overflow-hidden border p-0.5 ${t.progressTrack}`}>
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${pct}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: 'easeOut' }}
                              className={`h-full rounded-full bg-gradient-to-r ${track.color}`}
                            />
                          </div>
                        </div>
                      </SpotlightCard>
                    </motion.div>
                  </NavLink>
                );
              })}
            </div>
          ) : (
            <div className={`p-8 rounded-3xl border border-dashed text-center text-xs ${t.card} ${t.muted}`}>
              Study tracks will appear automatically once problems are added.
            </div>
          )}
        </motion.section>

        {/* ================================================================
            5. EVERYTHING YOU NEED TO PREPARE (CORE FEATURES)
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-12"
        >
          <div className="mb-8">
            <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 ${t.indigoText}`}>
              Features
            </span>
            <h2 className={`text-3xl font-black uppercase italic tracking-tight logo-font ${t.heading}`}>
              Everything You Need to Prepare
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureModule
              to="/practice"
              icon={<Code2 size={22} />}
              badge="Code Editor"
              title="Online Code Editor"
              desc="Write, run, and test code in multiple languages with instant pass/fail results and runtime details."
              accent="text-cyan-600 border-cyan-500/20 bg-cyan-500/10"
              glow="rgba(34, 211, 238, 0.14)"
              t={t}
            />
            <FeatureModule
              to="/contest"
              icon={<Trophy size={22} />}
              badge="Contests"
              title="Weekly Contests"
              desc="Test your speed and accuracy against other programmers in timed contests with live rankings."
              accent="text-rose-600 border-rose-500/20 bg-rose-500/10"
              glow="rgba(244, 63, 94, 0.14)"
              t={t}
            />
            <FeatureModule
              to="/hackathon"
              icon={<Rocket size={22} />}
              badge="Hackathons"
              title="Team Hackathons"
              desc="Join teams, build real projects before the deadline, and showcase your work in coding events."
              accent="text-indigo-600 border-indigo-500/20 bg-indigo-500/10"
              glow="rgba(99, 102, 241, 0.16)"
              t={t}
            />
            <FeatureModule
              to="/practice"
              icon={<Layers size={22} />}
              badge="Study Plans"
              title="Topic Roadmaps"
              desc="Practice Arrays, Trees, Graphs, and Dynamic Programming step-by-step with saved progress."
              accent="text-emerald-600 border-emerald-500/20 bg-emerald-500/10"
              glow="rgba(16, 185, 129, 0.14)"
              t={t}
            />
            <FeatureModule
              to="/leaderboard"
              icon={<BarChart3 size={22} />}
              badge="Rankings"
              title="Global Leaderboard"
              desc="Track your total points, daily streaks, and rank compared to coders around the world."
              accent="text-amber-600 border-amber-500/20 bg-amber-500/10"
              glow="rgba(245, 158, 11, 0.14)"
              t={t}
            />
            <FeatureModule
              to="/discuss"
              icon={<BookOpen size={22} />}
              badge="Community"
              title="Discuss & Solutions"
              desc="Read step-by-step explanations, time complexity tips, and interview guides shared by peers."
              accent="text-sky-600 border-sky-500/20 bg-sky-500/10"
              glow="rgba(56, 189, 248, 0.14)"
              t={t}
            />
          </div>
        </motion.section>

        {/* ================================================================
            6. LIVE & UPCOMING CONTESTS & HACKATHONS
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-12"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 ${t.roseText}`}>
                Events
              </span>
              <h2 className={`text-3xl font-black uppercase italic tracking-tight logo-font ${t.heading}`}>
                Live &amp; Upcoming Contests
              </h2>
            </div>
            <div className="flex items-center gap-5">
              <NavLink to="/hackathon" className={`text-xs font-bold transition-colors flex items-center gap-1 group ${t.subtle} ${t.hoverLink}`}>
                Hackathons <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </NavLink>
              <NavLink to="/contest" className={`text-xs font-bold transition-colors flex items-center gap-1 group ${t.subtle} ${t.hoverLink}`}>
                All Contests <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </NavLink>
            </div>
          </div>

          {upcomingEvents.nextContests.length > 0 || upcomingEvents.nextHackathons.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upcomingEvents.nextContests.map((c, idx) => (
                <EventCard key={c._id} type="contest" data={c} index={idx} t={t} isLight={isLight} />
              ))}
              {upcomingEvents.nextHackathons.map((h, idx) => (
                <EventCard key={h._id} type="hackathon" data={h} index={idx + upcomingEvents.nextContests.length} t={t} isLight={isLight} />
              ))}
            </div>
          ) : (
            <div className={`p-8 rounded-3xl border border-dashed flex flex-col sm:flex-row items-center justify-between gap-4 ${t.card}`}>
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl border ${t.pillBg}`}>
                  <Calendar size={20} />
                </div>
                <div>
                  <h4 className={`text-sm font-bold uppercase tracking-tight ${t.heading}`}>No Live or Upcoming Events</h4>
                  <p className={`text-xs mt-0.5 ${t.muted}`}>
                    Check past contests &amp; hackathons or keep practicing in the problem set.
                  </p>
                </div>
              </div>
              <NavLink
                to="/contest"
                className={`px-5 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-colors ${t.secondaryBtn}`}
              >
                Browse Contests
              </NavLink>
            </div>
          )}
        </motion.section>

        {/* ================================================================
            7. HOW IT WORKS (CONNECTED 4-STEP CODING JOURNEY)
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-12"
        >
          <div className="mb-8">
            <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 ${t.emeraldText}`}>
              Getting Started
            </span>
            <h2 className={`text-3xl font-black uppercase italic tracking-tight logo-font ${t.heading}`}>
              How It Works
            </h2>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="hidden lg:block pointer-events-none absolute top-11 left-12 right-12 h-[1px] bg-gradient-to-r from-cyan-500/30 via-indigo-500/30 to-emerald-500/30 z-0" />
            {[
              { step: '01', title: 'Pick a Topic', desc: 'Choose a study track or start with today’s Daily Challenge.', icon: <Compass size={18} /> },
              { step: '02', title: 'Write & Test Code', desc: 'Solve in the online editor and verify against test cases.', icon: <Terminal size={18} /> },
              { step: '03', title: 'Join Contests', desc: 'Compete in live coding contests and team hackathons.', icon: <Zap size={18} /> },
              { step: '04', title: 'Track Progress', desc: 'Earn points, maintain your streak, and climb the ranks.', icon: <Trophy size={18} /> }
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className={`relative z-10 p-6 rounded-3xl border group transition-colors ${t.card} ${t.hoverCardBorder}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs font-mono font-black px-2.5 py-1 rounded-lg border ${
                    isLight ? 'bg-sky-50 border-sky-200 text-cyan-700' : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                  }`}>
                    STEP {item.step}
                  </span>
                  <span className={`${t.faint} group-hover:text-cyan-600 transition-colors`}>{item.icon}</span>
                </div>
                <h4 className={`text-base font-bold mb-2 logo-font ${t.heading}`}>{item.title}</h4>
                <p className={`text-xs leading-relaxed ${t.muted}`}>{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ================================================================
            8. QUICK LINKS
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-10 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <RouteCard
            to="/practice"
            icon={<Terminal />}
            title="Problems"
            desc="Browse and solve coding questions sorted by topic and difficulty."
            color={t.accentText}
            glow="rgba(34, 211, 238, 0.14)"
            index={0}
            t={t}
          />
          <RouteCard
            to="/leaderboard"
            icon={<Globe />}
            title="Leaderboard"
            desc="See top-ranked coders and compare your score worldwide."
            color={t.indigoText}
            glow="rgba(99, 102, 241, 0.15)"
            index={1}
            t={t}
          />
          <RouteCard
            to="/discuss"
            icon={<MessageSquare />}
            title="Discuss"
            desc="Read community solutions, tips, and interview experiences."
            color={t.amberText}
            glow="rgba(245, 158, 11, 0.14)"
            index={2}
            t={t}
          />
        </motion.section>

        {/* ================================================================
            9. FAQ SECTION
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 105, damping: 18 }}
          className="py-12"
        >
          <div className="mb-8">
            <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 ${t.amberText}`}>
              Help &amp; FAQ
            </span>
            <h2 className={`text-3xl font-black uppercase italic tracking-tight logo-font ${t.heading}`}>
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3 max-w-4xl">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border overflow-hidden transition-colors ${t.card}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className={`text-sm font-bold ${t.heading}`}>{faq.q}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 transition-transform duration-300 ${t.accentText} ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className={`px-6 pb-5 text-xs leading-relaxed border-t pt-3 ${t.muted} ${t.borderSoft}`}>
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ================================================================
            10. FINAL CALL-TO-ACTION BANNER
           ================================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="pt-8"
        >
          <div className={`relative overflow-hidden rounded-3xl border backdrop-blur-2xl p-8 sm:p-12 text-center ${
            isLight
              ? 'border-sky-200 bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-lg'
              : 'border-cyan-500/25 bg-gradient-to-br from-cyan-950/35 via-black/75 to-indigo-950/35'
          }`}>
            <span className={`text-[10px] font-mono uppercase tracking-[0.35em] block mb-3 ${t.accentText}`}>
              Get Started
            </span>
            <h2 className={`text-3xl sm:text-4xl font-black uppercase tracking-tight logo-font max-w-2xl mx-auto ${t.heading}`}>
              Ready to Level Up Your Coding Skills?
            </h2>
            <p className={`text-xs sm:text-sm max-w-xl mx-auto mt-3 mb-7 ${t.muted}`}>
              Jump into the problem set, keep your streak going, or check your profile stats.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <NavLink
                to="/practice"
                className={`px-7 py-3.5 rounded-xl font-black uppercase text-xs tracking-widest transition-all flex items-center gap-2 ${t.primaryBtn}`}
              >
                Start Solving <ArrowRight size={14} />
              </NavLink>
              <NavLink
                to="/profile"
                className={`px-6 py-3.5 rounded-xl border font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-2 ${t.secondaryBtn}`}
              >
                <User size={14} className={t.accentText} /> Profile
              </NavLink>
              <NavLink
                to="/notifications"
                className={`px-6 py-3.5 rounded-xl border font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-2 ${t.secondaryBtn}`}
              >
                <Bell size={14} className={t.indigoText} /> Notifications
              </NavLink>
            </div>
          </div>
        </motion.section>

      </motion.div>

      {/* ================================================================
          FLOATING CENTERED SCROLL-TO-TOP BUTTON
         ================================================================ */}
      {typeof document !== 'undefined' && createPortal(
        <aside
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            pointerEvents: showScrollTop ? 'auto' : 'none'
          }}
        >
          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                aria-label="Scroll to top"
                title="Back to top"
                initial={{ opacity: 0, y: 20, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.85 }}
                whileHover={{ y: -3, scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                onClick={scrollToTop}
                className={`w-12 h-12 rounded-full border backdrop-blur-xl flex items-center justify-center cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-[#0f172a] border-slate-300 text-[#ffffff] shadow-xl hover:bg-cyan-700 hover:border-cyan-700'
                    : 'bg-[#090d16]/90 border-cyan-500/50 text-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.3)] hover:bg-cyan-400 hover:text-black'
                }`}
              >
                <ArrowUp size={20} strokeWidth={2.5} />
              </motion.button>
            )}
          </AnimatePresence>
        </aside>,
        document.body
      )}

      {/* ================================================================
          SITE FOOTER
         ================================================================ */}
      <footer className={`relative z-10 backdrop-blur-xl border-t pt-16 pb-12 px-6 lg:px-12 overflow-hidden ${t.footer}`}>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16 mb-14">

            {/* COLUMN 1: BRAND */}
            <div className="space-y-5">
              <div>
                <h2 className={`font-black uppercase tracking-tighter text-2xl leading-none logo-font ${t.heading}`}>Medhaverse</h2>
                <p className={`text-[8px] font-black uppercase tracking-[0.4em] mt-1 ${t.faint}`}>Coding Platform</p>
              </div>
              <p className={`text-xs leading-relaxed font-light ${t.muted}`}>
                Empowering developers to practice algorithms, compete in contests, and grow their problem-solving skills.
              </p>
            </div>

            {/* COLUMN 2: EXPLORE */}
            <div className="space-y-5">
              <h4 className={`text-[10px] font-black uppercase tracking-[0.3em] border-l-2 border-cyan-500 pl-4 ${t.heading}`}>Explore</h4>
              <ul className="space-y-3">
                <FooterLink label="Problems" to="/practice" t={t} />
                <FooterLink label="Contests" to="/contest" t={t} />
                <FooterLink label="Hackathons" to="/hackathon" t={t} />
                <FooterLink label="Leaderboard" to="/leaderboard" t={t} />
              </ul>
            </div>

            {/* COLUMN 3: COMMUNITY */}
            <div className="space-y-5">
              <h4 className={`text-[10px] font-black uppercase tracking-[0.3em] border-l-2 border-indigo-500 pl-4 ${t.heading}`}>Community</h4>
              <ul className="space-y-3">
                <FooterLink label="Discuss" to="/discuss" t={t} />
                <FooterLink label="Notifications" to="/notifications" t={t} />
                <FooterLink label="Profile" to="/profile" t={t} />
              </ul>
            </div>

            {/* COLUMN 4: PLATFORM STATS */}
            <div className="space-y-5">
              <h4 className={`text-[10px] font-black uppercase tracking-[0.3em] border-l-2 border-rose-500 pl-4 ${t.heading}`}>Platform Stats</h4>
              <div className={`space-y-2.5 text-xs font-mono ${t.muted}`}>
                <div className="flex justify-between">
                  <span>Total Problems:</span>
                  <span className={`font-bold ${t.heading}`}>
                    <AnimatedCounter value={platformStats.totalProblems} />
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Registered Coders:</span>
                  <span className={`font-bold ${t.heading}`}>
                    <AnimatedCounter value={platformStats.totalUsers} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className={`pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-widest ${t.borderSoft} ${t.faint}`}>
            <span>© {new Date().getFullYear()} Medhaverse</span>
            <span>Practice · Compete · Grow</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// --- SUB COMPONENTS ---

const FeatureModule = ({ to, icon, badge, title, desc, accent, glow, t }) => (
  <NavLink to={to}>
    <motion.div whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 250, damping: 20 }} className="h-full">
      <SpotlightCard
        glowColor={glow}
        className={`group h-full p-6 rounded-3xl border transition-all flex flex-col justify-between ${t.card} ${t.hoverCardBorder}`}
      >
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-2.5 rounded-xl border ${accent}`}>{icon}</div>
            <span className={`text-[9px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full border ${t.pillBg}`}>
              {badge}
            </span>
          </div>
          <h3 className={`text-base font-bold transition-colors mb-2 logo-font ${t.heading} ${t.hoverTitle}`}>
            {title}
          </h3>
          <p className={`text-xs leading-relaxed ${t.muted}`}>{desc}</p>
        </div>
        <div className={`mt-5 pt-3 border-t flex items-center justify-between text-[10px] font-mono uppercase tracking-widest transition-colors ${t.borderSoft} ${t.subtle} group-hover:text-cyan-600`}>
          <span>Explore</span>
          <ArrowUpRight size={13} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </div>
      </SpotlightCard>
    </motion.div>
  </NavLink>
);

const EventCard = ({ type, data, index = 0, t, isLight }) => {
  const isContest = type === 'contest';
  const start = new Date(data.startTime);
  const now = new Date();
  const isLive = now >= start && now <= new Date(data.endTime);

  return (
    <NavLink to={isContest ? `/contest/${data._id}` : `/hackathon/${data._id}`}>
      <motion.div
        initial={{ opacity: 0, x: index % 2 === 0 ? -16 : 16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ delay: index * 0.08, type: 'spring', stiffness: 130, damping: 18 }}
        whileHover={{ x: 8, scale: 1.01 }}
      >
        <SpotlightCard className={`group border p-6 rounded-3xl flex items-center justify-between transition-all ${t.card} ${t.hoverCardBorder}`}>
          <div className="flex items-center gap-5">
            <div className={`p-3.5 rounded-2xl border transition-colors ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-black border-white/10'
            } ${isLive ? 'text-rose-500 border-rose-500/30' : 'group-hover:text-cyan-600'}`}>
              {isContest ? <Trophy size={20} /> : <Rocket size={20} />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${
                  isLive
                    ? 'bg-rose-500/10 border-rose-500/25 text-rose-500 animate-pulse'
                    : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-600'
                }`}>
                  {isLive ? 'LIVE NOW' : 'UPCOMING'}
                </span>
                {data.isRegistered && (
                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded border bg-emerald-500/10 border-emerald-500/25 text-emerald-600">
                    Registered
                  </span>
                )}
                <span className={`text-[10px] font-mono flex items-center gap-1 ${t.subtle}`}>
                  <Clock size={10} /> {start.toLocaleDateString()} · {formatDuration(data.startTime, data.endTime)}
                </span>
                {typeof data.participantCount === 'number' && (
                  <span className={`text-[10px] font-mono flex items-center gap-1 ${t.subtle}`}>
                    <Users size={10} /> {data.participantCount}
                  </span>
                )}
              </div>
              <h4 className={`text-base font-bold uppercase tracking-tight transition-colors ${t.heading} ${t.hoverTitle}`}>
                {data.title}
              </h4>
            </div>
          </div>
          <ArrowUpRight size={18} className={`${t.faint} group-hover:text-cyan-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0`} />
        </SpotlightCard>
      </motion.div>
    </NavLink>
  );
};

const RouteCard = ({ to, icon, title, desc, color, glow, index = 0, t }) => (
  <NavLink to={to}>
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 130, damping: 18 }}
      whileHover={{ y: -6 }}
      className="h-full"
    >
      <SpotlightCard
        glowColor={glow}
        className={`group h-full border p-8 rounded-3xl transition-all text-left flex flex-col justify-between ${t.card} ${t.hoverCardBorder}`}
      >
        <div>
          <div className={`mb-5 ${color} transform group-hover:scale-110 group-hover:-rotate-3 transition-transform w-fit`}>
            {React.cloneElement(icon, { size: 28 })}
          </div>
          <h3 className={`text-lg font-bold uppercase italic tracking-tight mb-2 logo-font transition-colors ${t.heading} ${t.hoverTitle}`}>
            {title}
          </h3>
          <p className={`text-xs leading-relaxed font-light ${t.muted}`}>{desc}</p>
        </div>

        <div className={`mt-6 pt-4 border-t flex items-center justify-between text-[10px] font-mono uppercase tracking-widest transition-colors ${t.borderSoft} ${t.subtle} group-hover:text-cyan-600`}>
          <span>View All</span>
          <ArrowRight size={13} className="group-hover:translate-x-1.5 transition-transform" />
        </div>
      </SpotlightCard>
    </motion.div>
  </NavLink>
);

const FooterLink = ({ label, to, t }) => (
  <li>
    <NavLink to={to} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-colors flex items-center gap-2 group ${t.subtle} ${t.hoverLink}`}>
      <ChevronRight size={10} className="opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all text-cyan-600" />
      {label}
    </NavLink>
  </li>
);

export default HomePage;