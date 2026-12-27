
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { motion, useReducedMotion } from 'framer-motion';

interface ElectricMistProps {
  speed?: number;
  color?: string;
  detail?: number;
  distortion?: number;
  brightness?: number;
}

const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uColor;
  uniform float uDetail;
  uniform float uDistortion;
  uniform float uBrightness;

  varying vec2 vUv;

  #define time uTime * 0.2

  mat2 makem2(float theta) {
    float c = cos(theta);
    float s = sin(theta);
    return mat2(c, -s, s, c);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  float noise(vec2 x, float detail) {
    x *= detail;

    vec2 p = floor(x);
    vec2 f = fract(x);

    f = f * f * (3.0 - 2.0 * f);

    float a = hash(p);
    float b = hash(p + vec2(1.0, 0.0));
    float c = hash(p + vec2(0.0, 1.0));
    float d = hash(p + vec2(1.0, 1.0));

    return mix(
      mix(a, b, f.x),
      mix(c, d, f.x),
      f.y
    );
  }

  mat2 m2 = mat2(
    0.80, 0.60,
    -0.60, 0.80
  );

  float fbm(vec2 p, float detail, int octaves) {
    float z = 2.0;
    float rz = 0.0;

    for (int i = 0; i < 7; i++) {
      if (i >= octaves) break;

      rz += abs((noise(p, detail) - 0.5) * 4.0) / z;

      z *= 2.0;
      p *= 2.0;
      p *= m2;
    }

    return rz;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;

    p.x *= uResolution.x / uResolution.y;

    vec2 bp = p;

    p += 5.0;
    p *= 0.5;

    float rb = fbm(p * 0.5 + time * 0.17, uDetail, 3) * 0.1;

    p *= makem2(
      rb * 0.2 + atan(p.y, p.x) * uDistortion
    );

    float rz = fbm(p * 0.9 - time * 0.7, uDetail, 5);

    rz *= 12.0;

    rz *= abs(
      sin(bp.x * 0.5 - time * 4.0 - 2.0)
    );

    float energy = max(uBrightness - rz, 0.08);

    vec3 col = uColor / energy;

    col = sqrt(abs(col));

    // Soft cinematic glow
    col *= 0.35;

    // Add subtle blue energy illumination
    col += vec3(0.0, 0.025, 0.08) * rz;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function EnergyShader({
  speed,
  color,
  detail,
  distortion,
  brightness,
}: Required<ElectricMistProps>) {
  const material = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uColor: { value: new THREE.Color(color) },
      uDetail: { value: detail },
      uDistortion: { value: distortion },
      uBrightness: { value: brightness },
    }),
    [],
  );

  useEffect(() => {
    if (!material.current) return;

    material.current.uniforms.uColor.value.set(color);
    material.current.uniforms.uDetail.value = detail;
    material.current.uniforms.uDistortion.value = distortion;
    material.current.uniforms.uBrightness.value = brightness;
  }, [color, detail, distortion, brightness]);

  useFrame((state) => {
    if (!material.current) return;

    material.current.uniforms.uTime.value =
      state.clock.getElapsedTime() * speed;

    material.current.uniforms.uResolution.value.set(
      state.size.width * state.viewport.dpr,
      state.size.height * state.viewport.dpr,
    );
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />

      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export default function AnimatedBackground() {
  const reduceMotion = useReducedMotion();

  const particles = useMemo(
    () =>
      Array.from({ length: 35 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 1 + Math.random() * 2,
        duration: 6 + Math.random() * 10,
        delay: Math.random() * 8,
      })),
    [],
  );

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#01030a] pointer-events-none">

      {/* Main Electric Mist Shader */}
      <div className="absolute inset-0">
        <Canvas
          orthographic
          camera={{
            position: [0, 0, 1],
            left: -1,
            right: 1,
            top: 1,
            bottom: -1,
            near: 0.1,
            far: 10,
          }}
          dpr={[1, 1.5]}
          gl={{
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
          }}
          style={{
            width: '100%',
            height: '100%',
          }}
        >
          <EnergyShader
            speed={0.65}
           color="#003b85"
            detail={1.5}
            distortion={2.5}
            brightness={2.8}
          />
        </Canvas>
      </div>
    <div
  className="absolute inset-0"
 style={{
  background: `
    linear-gradient(
      180deg,
      rgba(0, 3, 12, 0.65) 0%,
      rgba(0, 8, 25, 0.48) 50%,
      rgba(0, 3, 12, 0.72) 100%
    ),
    radial-gradient(
      ellipse at center,
      transparent 15%,
      rgba(0, 0, 0, 0.45) 100%
    )
  `,
}}
/>
      {/* Deep blue atmospheric lighting */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              ellipse at 15% 50%,
              rgba(0, 80, 210, 0.18),
              transparent 55%
            ),
            radial-gradient(
              ellipse at 85% 75%,
              rgba(0, 150, 255, 0.13),
              transparent 55%
            )
          `,
        }}
      />

      {/* Floating energy particles */}
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full"
          style={{
            left: `${particle.left}%`,
            top: `${particle.top}%`,
            width: particle.size,
            height: particle.size,
            background: '#54caff',
            boxShadow:
              '0 0 8px #008cff, 0 0 18px rgba(0,130,255,0.6)',
          }}
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, 20, -15, 0],
                  y: [0, -35, -65, 0],
                  opacity: [0.15, 0.8, 0.3, 0.15],
                  scale: [0.8, 1.4, 0.7, 0.8],
                }
          }
          transition={{
            duration: particle.duration,
            repeat: Infinity,
            delay: particle.delay,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Occasional blue electrical flashes */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute inset-0"
          style={{
            background:
              i % 2 === 0
                ? 'radial-gradient(ellipse at 20% 30%, rgba(0,140,255,0.22), transparent 55%)'
                : 'radial-gradient(ellipse at 80% 65%, rgba(0,120,255,0.20), transparent 55%)',
          }}
          animate={
            reduceMotion
              ? undefined
              : { opacity: [0, 0, 0.7, 0] }
          }
          transition={{
            duration: 1.8,
            repeat: Infinity,
            repeatDelay: 9 + i * 4,
            delay: i * 3,
            ease: 'easeOut',
          }}
        />
      ))}

      {/* Keep login area visually readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(1,5,15,0.30) 0%, transparent 70%)',
        }}
      />

      {/* Cinematic dark edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.42) 100%)',
        }}
      />
    </div>
  );
}
