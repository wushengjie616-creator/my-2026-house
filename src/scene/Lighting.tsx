/** Cool sky fill for the snow, warm reflected light at furniture height. */
export function Lighting() {
  return (
    <>
      <ambientLight color="#e3dcf7" intensity={0.44} />
      <hemisphereLight color="#d1dbff" groundColor="#b49380" intensity={0.84} />
      <pointLight position={[0, 2.98, -0.2]} color="#ffd39d" intensity={32} distance={12} decay={2} />
      <directionalLight
        position={[-8, 15, 11]}
        color="#c8d6ff"
        intensity={1.24}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={13}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={44}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
      />
    </>
  )
}
