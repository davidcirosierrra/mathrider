import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createGestureController,
  type GestureFeedback,
  type GestureGame,
} from '../../core/gestureController';
import type { GestureView } from '../../core/gestureTargets';
import { getLevelByIndex } from '../../core/levels';
import {
  flashKind,
  setEditFeedback,
  setPhysicsFeedback,
  setTouching,
} from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { playClickSound, playLaunchSound } from '../../utils/sound';

function getGame(): GestureGame {
  const state = useGameStore.getState();
  return {
    ...state,
    level: getLevelByIndex(state.currentLevelIndex),
    canEdit: state.status !== 'running' && state.status !== 'won',
  };
}

const feedback: GestureFeedback = {
  setEdit: setEditFeedback,
  setPhysics: setPhysicsFeedback,
  setTouching,
  flashKind,
  playClick: playClickSound,
  playLaunch: playLaunchSound,
};

function createView(camera: THREE.Camera, canvas: HTMLElement): GestureView {
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  return {
    toScreen: (x, y, z = 0) => {
      const rect = canvas.getBoundingClientRect();
      const v = new THREE.Vector3(x, y, z).project(camera);
      return {
        x: rect.left + ((v.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - v.y) / 2) * rect.height,
      };
    },
    toWorld: (p) => {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((p.x - rect.left) / rect.width) * 2 - 1,
        1 - ((p.y - rect.top) / rect.height) * 2
      );
      raycaster.setFromCamera(ndc, camera);
      return raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    },
  };
}

/**
 * El dedo (o el botón izquierdo) solo edita: cada tramo responde en toda su
 * franja vertical de pantalla. Aquí solo se traducen eventos; qué hace cada
 * gesto está en `core/gestureController`. Escucha en fase de captura para que
 * nada llegue a OrbitControls: la cámara va con el giroscopio o el botón derecho.
 */
export function SegmentGestures() {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const connected = useThree(
    (s) => s.events.connected as HTMLElement | undefined
  );

  useEffect(() => {
    const element = connected ?? canvas;
    const controller = createGestureController({
      getGame,
      feedback,
      view: createView(camera, canvas),
    });

    const claim = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const toInput = (event: PointerEvent) => ({
      id: event.pointerId,
      p: { x: event.clientX, y: event.clientY },
      isTouch: event.pointerType !== 'mouse',
      at: event.timeStamp,
    });

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      // Botones HTML dentro de la escena (repetir tiro)
      if (event.target instanceof Element && event.target.closest('button'))
        return;
      claim(event);
      if (controller.pointerDown(toInput(event))) {
        element.setPointerCapture(event.pointerId);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (controller.pointerMove(toInput(event))) claim(event);
    };
    const onPointerEnd = (event: PointerEvent) => {
      const isCancelled = event.type === 'pointercancel';
      if (controller.pointerEnd(toInput(event), isCancelled)) claim(event);
    };
    const onWheel = (event: WheelEvent) => {
      // Con Shift, los navegadores dan la rueda como desplazamiento horizontal
      const step = -Math.sign(event.deltaY || event.deltaX);
      const p = { x: event.clientX, y: event.clientY };
      if (controller.wheel(p, step, event.shiftKey)) claim(event);
    };

    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    element.addEventListener('pointerdown', onPointerDown, options);
    element.addEventListener('pointermove', onPointerMove, options);
    // Se puede soltar encima del HUD: el final se escucha en toda la ventana
    window.addEventListener('pointerup', onPointerEnd, options);
    window.addEventListener('pointercancel', onPointerEnd, options);
    element.addEventListener('wheel', onWheel, { ...options, passive: false });
    return () => {
      listeners.abort();
      controller.dispose();
    };
  }, [camera, connected, canvas]);

  return null;
}
