import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Humanoide from './Humanoide';

// O boneco mede 3,40 unidades (1,70m): a camera mira o meio do corpo.
const Cena = () => (
  <div className="fixed inset-0 bg-gray-900">
    <Canvas camera={{ position: [3, 2.4, 5], fov: 45 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 8, 5]} intensity={1.2} />
      <Humanoide />
      <OrbitControls target={[0, 1.7, 0]} />
    </Canvas>
  </div>
);

export default Cena;
