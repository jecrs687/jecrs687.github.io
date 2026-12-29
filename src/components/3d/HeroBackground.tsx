import { memo, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { Color, DoubleSide, Object3D, type Group, type InstancedMesh } from 'three';
import { useMediaQuery } from '@/hooks/useDevice';

interface HeroBackgroundProps {
  theme: string;
  eventSource: RefObject<HTMLElement>;
}

const petalCount = 72;

// Repeatable positions keep the blossoms in place as the heading types and the theme changes.
const petals = Array.from({ length: petalCount }, (_, i) => ({
  x: (i * .618034) % 1,
  y: (i * .414214) % 1,
  z: (i * .732051) % 1,
}));

function Scene({ dark, still }: { dark: boolean; still: boolean }) {
  const petalsRef = useRef<InstancedMesh>(null);
  const shapes = useRef<Group>(null);
  const { width, height } = useThree(state => state.viewport);
  const matrix = useMemo(() => new Object3D(), []);
  const palette = useMemo(() => (dark
    ? ['#ffc0da', '#99deff', '#c4b5fd']
    : ['#ed7eae', '#7bbcdf', '#ba93e4']).map(hex => new Color(hex)), [dark]);

  useFrame(({ clock, pointer }) => {
    const mesh = petalsRef.current;
    if (!mesh || !shapes.current) return;
    const t = still ? 0 : clock.elapsedTime;
    shapes.current.rotation.y = still ? 0 : Math.sin(t * .26) * .08 + pointer.x * .09;
    shapes.current.rotation.x = still ? 0 : pointer.y * .05;
    for (let i = 0; i < petals.length; i++) {
      const { x, y, z } = petals[i];
      const phase = t * (.35 + .2 * z) + i;
      const fall = (y + t * (.025 + z * .02)) % 1;
      const size = .055 + .095 * z;
      matrix.position.set((x - .5) * width + .42 * Math.sin(phase), (.5 - fall) * height * 1.35, z * 4 - 2);
      matrix.rotation.set(.6 * Math.sin(phase), phase * .8, phase);
      matrix.scale.set(size, size * .52, size * .25);
      matrix.updateMatrix();
      mesh.setMatrixAt(i, matrix.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <hemisphereLight args={[dark ? '#c4ceff' : '#fff1dc', '#956391', 1.45]} />
      <directionalLight position={[6, 8, 5]} intensity={2.1} color="#ffe4cb" />
      <pointLight position={[-width * .34, 1, 3]} intensity={28} color="#ff85b9" />
      <instancedMesh ref={petalsRef} args={[undefined, undefined, petalCount]}
        frustumCulled={false}
        onUpdate={mesh => {
          petals.forEach((_, i) => mesh.setColorAt(i, palette[i % palette.length]));
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }}>
        <circleGeometry args={[1, 8]} />
        <meshStandardMaterial side={DoubleSide} forceSinglePass transparent opacity={.68} roughness={.68} depthWrite={false} />
      </instancedMesh>
      <group ref={shapes}>
        <mesh position={[-width * .39, height * .19, -1]} rotation={[.3, .6, .2]}>
          <octahedronGeometry args={[1.35]} />
          <meshStandardMaterial color="#ed669e" wireframe />
        </mesh>
        <mesh position={[width * .39, -height * .13, -2]} rotation={[.4, .2, .6]}>
          <icosahedronGeometry args={[1.5, 0]} />
          <meshStandardMaterial color="#299edb" wireframe />
        </mesh>
        <mesh position={[-width * .38, -height * .22, -1]} rotation={[.55, .42, .3]}>
          <torusGeometry args={[.88, .22, 12, 36]} />
          <meshStandardMaterial color="#ab77db" roughness={.26} metalness={.22} />
        </mesh>
        <mesh position={[width * .35, height * .23, -1]} rotation={[.4, .24, .6]}>
          <tetrahedronGeometry args={[1]} />
          <meshStandardMaterial color="#82b972" roughness={.76} />
        </mesh>
      </group>
    </>
  );
}

const HeroBackground = memo(function HeroBackground({ theme, eventSource }: HeroBackgroundProps) {
  const container = useRef<HTMLDivElement>(null);
  const visible = useInView(container);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const compact = useMediaQuery('(max-width: 1024px), (pointer: coarse)');

  return (
    <div ref={container} aria-hidden="true" className="absolute inset-0 -z-10">
      <Canvas eventSource={eventSource} eventPrefix="client" camera={{ position: [0, 0, 15], fov: 48 }} dpr={[1, compact ? 1 : 1.5]}
        frameloop={visible && !still ? 'always' : 'demand'}>
        <Scene dark={theme === 'dark'} still={still} />
      </Canvas>
    </div>
  );
});

export default HeroBackground;
