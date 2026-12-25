/** Luz de antorcha para peanas, puente y Möbius. */
export function SceneLights() {
  return (
    <>
      <hemisphereLight args={['#fde68a', '#3b2412', 1.15]} />
      <directionalLight
        position={[12, 18, 14]}
        intensity={1.85}
        color="#ffedd5"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
    </>
  );
}
