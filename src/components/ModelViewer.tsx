import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface ModelViewerProps {
  objPath: string;
  mtlPath: string;
  /** Имя материала из .mtl, который перекрашивается выбором цвета */
  recolorMaterial: string;
  color: string;
  /** Размер модели по самой длинной стороне в метрах (модель масштабируется под него) */
  modelSize: number;
  /** Имена объектов (строки «o ...» в .obj), которые нужно скрыть */
  hiddenParts: string[];
  autoRotate: boolean;
  /** Каждое изменение значения сбрасывает камеру в исходное положение */
  resetKey: number;
}

type Status = 'loading' | 'parsing' | 'ready' | 'error';

const resolveAssetPath = (assetPath: string) => {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const cleanPath = assetPath.replace(/^\/+/, '');
  return `${base}${cleanPath}`;
};

export default function ModelViewer({
  objPath,
  mtlPath,
  recolorMaterial,
  color,
  modelSize,
  hiddenParts,
  autoRotate,
  resetKey,
}: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const homeRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  // актуальные значения пропсов для колбэка загрузки
  const colorRef = useRef(color);
  const hiddenRef = useRef(hiddenParts);
  const autoRotateRef = useRef(autoRotate);

  const [status, setStatus] = useState<Status>('loading');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const applyColor = (model: THREE.Object3D, hex: string) => {
    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      materials.forEach((m) => {
        if (m.name === recolorMaterial && 'color' in m) {
          (m as THREE.MeshPhongMaterial).color.set(hex);
        }
      });
    });
  };

  const applyVisibility = (model: THREE.Object3D, hidden: string[]) => {
    model.children.forEach((child) => {
      child.visible = !hidden.includes(child.name);
    });
  };

  // ---------- Инициализация сцены ----------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setStatus('loading');
    setProgress(0);
    setError(null);

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ece7df');
    scene.fog = new THREE.Fog('#ece7df', modelSize * 4, modelSize * 9);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.05,
      200,
    );
    camera.position.set(modelSize * 0.9, modelSize * 0.6, modelSize * 1.3);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Освещение — без него модель была бы чёрной
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7f72, 0.7));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(modelSize * 1.2, modelSize * 2.2, modelSize * 1.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    const s = modelSize * 0.9;
    keyLight.shadow.camera.left = -s;
    keyLight.shadow.camera.right = s;
    keyLight.shadow.camera.top = s;
    keyLight.shadow.camera.bottom = -s;
    keyLight.shadow.camera.far = modelSize * 8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdfe8ff, 0.8);
    fillLight.position.set(-modelSize * 2, modelSize, -modelSize * 1.5);
    scene.add(fillLight);

    // Пол-подиум
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(modelSize * 1.4, 96),
      new THREE.MeshStandardMaterial({ color: '#d8d0c4', roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // OrbitControls — вращение и зум мышью
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = modelSize * 0.5;
    controls.maxDistance = modelSize * 3.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // не опускаться под пол
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.2;
    controlsRef.current = controls;

    // Загрузка: сначала MTL, затем OBJ с этими материалами
    let disposed = false;
    const fail = (msg: string) => (err: unknown) => {
      console.error(msg, err);
      if (!disposed) {
        setError(msg);
        setStatus('error');
      }
    };

    const resolvedMtlPath = resolveAssetPath(mtlPath);
    const resolvedObjPath = resolveAssetPath(objPath);

    new MTLLoader().load(
      resolvedMtlPath,
      (materials) => {
        if (disposed) return;
        materials.preload();
        const objLoader = new OBJLoader();
        objLoader.setMaterials(materials);
        objLoader.load(
          resolvedObjPath,
          (object) => {
            if (disposed) return;
            object.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });

            // Масштаб под реальный размер и постановка на пол по центру
            const box = new THREE.Box3().setFromObject(object);
            const size = box.getSize(new THREE.Vector3());
            object.scale.setScalar(modelSize / Math.max(size.x, size.y, size.z));
            const scaled = new THREE.Box3().setFromObject(object);
            const center = scaled.getCenter(new THREE.Vector3());
            object.position.x -= center.x;
            object.position.z -= center.z;
            object.position.y -= scaled.min.y;

            // Камера: смотрим на центр модели с расстояния, при котором она целиком в кадре
            const finalBox = new THREE.Box3().setFromObject(object);
            const sphere = finalBox.getBoundingSphere(new THREE.Sphere());
            const target = new THREE.Vector3(0, sphere.center.y * 0.8, 0);
            const fov = THREE.MathUtils.degToRad(camera.fov);
            const dist = (sphere.radius / Math.sin(fov / 2)) * 1.05;
            const dir = new THREE.Vector3(0.55, 0.35, 1).normalize();
            const position = target.clone().addScaledVector(dir, dist);
            homeRef.current = { position, target };
            camera.position.copy(position);
            controls.target.copy(target);
            controls.update();

            applyColor(object, colorRef.current);
            applyVisibility(object, hiddenRef.current);
            scene.add(object);
            modelRef.current = object;
            setStatus('ready');
          },
          (xhr) => {
            if (disposed) return;
            if (xhr.lengthComputable) {
              const p = Math.round((xhr.loaded / xhr.total) * 100);
              setProgress(p);
              if (p >= 100) setStatus('parsing');
            }
          },
          fail('Не удалось загрузить 3D-модель (.obj)'),
        );
      },
      undefined,
      fail('Не удалось загрузить материалы (.mtl)'),
    );

    // Подстройка под размер контейнера
    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Цикл рендера
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    // Очистка ресурсов
    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      modelRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objPath, mtlPath, modelSize]);

  // ---------- Смена цвета ----------
  useEffect(() => {
    colorRef.current = color;
    if (modelRef.current) applyColor(modelRef.current, color);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color]);

  // ---------- Показ/скрытие частей ----------
  useEffect(() => {
    hiddenRef.current = hiddenParts;
    if (modelRef.current) applyVisibility(modelRef.current, hiddenParts);
  }, [hiddenParts]);

  // ---------- Автовращение ----------
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // ---------- Сброс камеры ----------
  useEffect(() => {
    const home = homeRef.current;
    if (!home || !cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.copy(home.position);
    controlsRef.current.target.copy(home.target);
    controlsRef.current.update();
  }, [resetKey]);

  return (
    <div className="viewer" ref={containerRef}>
      {(status === 'loading' || status === 'parsing') && (
        <div className="viewer__overlay">
          <div className="spinner" />
          <span>
            {status === 'loading'
              ? `Загрузка модели… ${progress > 0 ? `${progress}%` : ''}`
              : 'Подготовка модели…'}
          </span>
          {status === 'loading' && (
            <div className="progress">
              <div className="progress__bar" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}
      {status === 'error' && (
        <div className="viewer__overlay viewer__overlay--error">{error}</div>
      )}
      {status === 'ready' && (
        <div className="viewer__hint">🖱 ЛКМ — вращать · колесо — зум · ПКМ — сдвиг</div>
      )}
    </div>
  );
}
