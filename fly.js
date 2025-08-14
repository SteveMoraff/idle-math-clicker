import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.js';
import { SpaceStation } from './spaceStation.js';

export let spaceStation;

/* --- Helper functions for ImprovedNoise --- */
function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(t, a, b) {
    return a + t * (b - a);
}

function grad(hash, x, y, z) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

/* --- ImprovedNoise implementation (from Three.js examples) --- */
class ImprovedNoise {
    constructor() {
        this.p = [
            151, 160, 137, 91, 90, 15,
            131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
            140, 36, 103, 30, 69, 142, 8, 99, 37, 240,
            21, 10, 23, 190, 6, 148, 247, 120, 234, 75,
            0, 26, 197, 62, 94, 252, 219, 203, 117, 35,
            11, 32, 57, 177, 33, 88, 237, 149, 56, 87,
            174, 20, 125, 136, 171, 168, 68, 175, 74, 165,
            71, 134, 139, 48, 27, 166, 77, 146, 158, 231,
            83, 111, 229, 122, 60, 211, 133, 230, 220, 105,
            92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
            65, 25, 63, 161, 1, 216, 80, 73, 209, 76,
            132, 187, 208, 89, 18, 169, 200, 196, 135, 130,
            116, 188, 159, 86, 164, 100, 109, 198, 173, 186,
            3, 64, 52, 217, 226, 250, 124, 123, 5, 202,
            38, 147, 118, 126, 255, 82, 85, 212, 207, 206,
            59, 227, 47, 16, 58, 17, 182, 189, 28, 42,
            223, 183, 170, 213, 119, 248, 152, 2, 44, 154,
            163, 70, 221, 153, 101, 155, 167, 43, 172, 9,
            129, 22, 39, 253, 19, 98, 108, 110, 79, 113,
            224, 232, 178, 185, 112, 104, 218, 246, 97, 228,
            251, 34, 242, 193, 238, 210, 144, 12, 191, 179,
            162, 241, 81, 51, 145, 235, 249, 14, 239, 107,
            49, 192, 214, 31, 181, 199, 106, 157, 184, 84,
            204, 176, 115, 121, 50, 45, 127, 4, 150, 254,
            138, 236, 205, 93, 222, 114, 67, 29, 24, 72,
            243, 141, 128, 195, 78, 66, 215, 61, 156, 180
        ];
        this.perm = new Array(512);
        for (let i = 0; i < 512; i++) {
            this.perm[i] = this.p[i & 255];
        }
    }

    noise(x, y, z) {
        const floorX = Math.floor(x), floorY = Math.floor(y), floorZ = Math.floor(z);
        const X = floorX & 255, Y = floorY & 255, Z = floorZ & 255;
        x -= floorX; y -= floorY; z -= floorZ;
        const xMinus1 = x - 1, yMinus1 = y - 1, zMinus1 = z - 1;
        const u = fade(x), v = fade(y), w = fade(z);
        const A = this.perm[X] + Y, AA = this.perm[A] + Z, AB = this.perm[A + 1] + Z;
        const B = this.perm[X + 1] + Y, BA = this.perm[B] + Z, BB = this.perm[B + 1] + Z;

        return lerp(w,
            lerp(v,
                lerp(u, grad(this.perm[AA], x, y, z),
                    grad(this.perm[BA], xMinus1, y, z)),
                lerp(u, grad(this.perm[AB], x, yMinus1, z),
                    grad(this.perm[BB], xMinus1, yMinus1, z))
            ),
            lerp(v,
                lerp(u, grad(this.perm[AA + 1], x, y, zMinus1),
                    grad(this.perm[BA + 1], xMinus1, y, zMinus1)),
                lerp(u, grad(this.perm[AB + 1], x, yMinus1, zMinus1),
                    grad(this.perm[BB + 1], xMinus1, yMinus1, zMinus1))
            )
        );
    }
}

/* --- Sky Sphere Addition --- */
function createSkySphere(scene, texturePath, radius) {
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    const texture = new THREE.TextureLoader().load(texturePath);
    const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.BackSide // Render inside the sphere
    });
    const skySphere = new THREE.Mesh(geometry, material);
    // Sky should neither cast nor receive shadows.
    skySphere.castShadow = false;
    skySphere.receiveShadow = false;
    scene.add(skySphere);
}

/* --- Mobius Strip Geometry Creation --- */
function createMobiusGeometry(radius, width, segmentsU = 50, segmentsV = 10) {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const indices = [];
    for (let i = 0; i <= segmentsU; i++) {
        const u = (i / segmentsU) * Math.PI * 2;
        for (let j = 0; j <= segmentsV; j++) {
            const v = -width + (j / segmentsV) * (2 * width);
            const x = (radius + v * Math.cos(u / 2)) * Math.cos(u);
            const y = v * Math.sin(u / 2);
            const z = (radius + v * Math.cos(u / 2)) * Math.sin(u);
            vertices.push(x, y, z);
        }
    }
    for (let i = 0; i < segmentsU; i++) {
        for (let j = 0; j < segmentsV; j++) {
            const a = i * (segmentsV + 1) + j;
            const b = (i + 1) * (segmentsV + 1) + j;
            const c = (i + 1) * (segmentsV + 1) + j + 1;
            const d = i * (segmentsV + 1) + j + 1;
            indices.push(a, b, d);
            indices.push(b, c, d);
        }
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function createSpaceStation(scene) {
    // 🛰️ Create the space station and add it to the scene
    spaceStation = new SpaceStation();
    spaceStation.loadState(); // Load previous state if it exists
    scene.add(spaceStation.group);

    // 🧱 Build the station one piece at a time
    spaceStation.addBlockPile();
    spaceStation.addTetrahedrons();
    spaceStation.addSticks();
    spaceStation.addHexCylinders();
    spaceStation.addLowPolySpheres();
    spaceStation.addFlatPanels();
}

// Helper functions for Mobius strip.
function F(u, v, radius) {
    return new THREE.Vector3(
        (radius + v * Math.cos(u / 2)) * Math.cos(u),
        v * Math.sin(u / 2),
        (radius + v * Math.cos(u / 2)) * Math.sin(u)
    );
}

function computeDerivatives(u, v, radius) {
    const Fu = new THREE.Vector3(
        - (radius + v * Math.cos(u / 2)) * Math.sin(u) - (v / 2) * Math.sin(u / 2) * Math.cos(u),
        (v / 2) * Math.cos(u / 2),
        (radius + v * Math.cos(u / 2)) * Math.cos(u) - (v / 2) * Math.sin(u / 2) * Math.sin(u)
    );
    const Fv = new THREE.Vector3(
        Math.cos(u / 2) * Math.cos(u),
        Math.sin(u / 2),
        Math.cos(u / 2) * Math.sin(u)
    );
    return { Fu, Fv };
}

function addBallToMobius(mobius) {
    const radius = mobius.userData.radius;
    const stripWidth = mobius.userData.stripWidth;
    const u = Math.random() * Math.PI * 2;
    const v = stripWidth / 2;
    const ballRadius = stripWidth * 1.3;
    const contactPoint = F(u, v, radius);
    const { Fu, Fv } = computeDerivatives(u, v, radius);
    let normal = new THREE.Vector3().crossVectors(Fu, Fv).normalize();
    // Flip normal if needed: normal.multiplyScalar(-1);
    const ballCenter = contactPoint.clone().add(normal.clone().multiplyScalar(ballRadius));
    const ballGeometry = new THREE.SphereGeometry(ballRadius, 16, 16);
    const ballMaterial = new THREE.MeshPhongMaterial({ color: 0xff0000 });
    const ball = new THREE.Mesh(ballGeometry, ballMaterial);
    ball.position.copy(ballCenter);
    ball.userData.mobiusU = u;
    ball.userData.mobiusV = v;
    ball.userData.ballRadius = ballRadius;
    ball.userData.initialU = u;
    ball.userData.startTime = undefined;
    ball.castShadow = true;
    ball.receiveShadow = true;
    mobius.add(ball);
    return ball;
}

function moveBallOnMobius(ball, currentTime) {
    if (!ball.userData.startTime) {
        ball.userData.startTime = currentTime;
    }
    const elapsedTime = currentTime - ball.userData.startTime;
    const angularSpeed = 0.5;
    const newU = ball.userData.initialU + angularSpeed * elapsedTime;
    ball.userData.mobiusU = newU;
    const mobius = ball.parent;
    const radius = mobius.userData.radius;
    const v = ball.userData.mobiusV;
    const contactPoint = F(newU, v, radius);
    const { Fu, Fv } = computeDerivatives(newU, v, radius);
    let normal = new THREE.Vector3().crossVectors(Fu, Fv).normalize();
    // Flip normal if needed: normal.multiplyScalar(-1);
    const ballRadius = ball.userData.ballRadius;
    const newCenter = contactPoint.clone().add(normal.clone().multiplyScalar(ballRadius));
    ball.position.copy(newCenter);
}

function colorMobiusStrip(strip) {
    const geometry = strip.geometry.toNonIndexed();
    const count = geometry.getAttribute('position').count;
    const colorA = new THREE.Color(Math.random(), Math.random(), Math.random());
    const colorB = new THREE.Color(Math.random(), Math.random(), Math.random());
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 3) {
        const chosenColor = Math.random() < 0.5 ? colorA : colorB;
        for (let j = 0; j < 3; j++) {
            const idx = (i + j) * 3;
            colors[idx] = chosenColor.r;
            colors[idx + 1] = chosenColor.g;
            colors[idx + 2] = chosenColor.b;
        }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    strip.geometry = geometry;
    if (strip.material) {
        strip.material.vertexColors = true;
    }
}

/* --- FlyScene Class with Spaceship-style Camera Movement --- */
export default class FlyScene {
    spaceStationClock = new THREE.Clock();

    constructor(container, statsDiv) {
        this.statsDiv = statsDiv;
        this.container = container;

        // Terrain/world settings.
        this.terrainSize = 10000;
        this.terrainSegments = 400;
        this.terrainScale = 0.002;
        this.terrainAmplitude = 200;
        this.waterLevel = 20;
        this.fancyLevel = 0;
        this.autopilotOn = true;

        this.camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 30000);
        this.camera.position.set(-1000, 150, 200);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        // (Optional) For softer shadows:
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);

        // Flight control settings.
        this.speed = 1.5;
        this.minSpeed = 0.02;
        this.maxSpeed = 100;
        this.pitchUp = false;
        this.pitchDown = false;
        this.rollLeft = false;
        this.rollRight = false;
        this.accelerate = false;
        this.decelerate = false;
        this.zoomIn = false;
        this.zoomOut = false;
        this.rollSpeed = 0.01;
        this.pitchSpeed = 0.01;
        this.turnFactor = 0.005;
        this.autopilotYawSpeed = 0.02;
        this.autopilotRollAdjust = 0.05;
        this.maxBank = 0.5;
        this.lastUserInputTime = Date.now();

        this.noise = new ImprovedNoise();
        this.scene = new THREE.Scene();

        // --- New Lighting Scheme --- //
        // Add a low-intensity ambient light.
        const ambientLight = new THREE.AmbientLight(0x404040, 1);
        this.scene.add(ambientLight);
        // Directional light with a properly sized shadow camera.
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
        directionalLight.position.set(200, 500, 200);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048 * 4;
        directionalLight.shadow.mapSize.height = 2048 * 4;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 10000;
        directionalLight.shadow.camera.left = -5000;
        directionalLight.shadow.camera.right = 5000;
        directionalLight.shadow.camera.top = 5000;
        directionalLight.shadow.camera.bottom = -5000;
        this.scene.add(directionalLight);
        // ------------------------------------------------ //

        // Add sky sphere (does not cast/receive shadows).
        createSkySphere(this.scene, 'images/0.webp', this.terrainSize * 2);

        // Groups for scene elements.
        this.terrainGroup = new THREE.Group();
        this.shipsGroup = new THREE.Group();
        this.structuresGroup = new THREE.Group();
        this.treesGroup = new THREE.Group();
        this.cloudsGroup = new THREE.Group();
        this.flyingObjectsGroup = new THREE.Group();
        this.riverGroup = new THREE.Group();
        this.mobiusGroup = new THREE.Group();
        this.scene.add(this.terrainGroup, this.shipsGroup, this.structuresGroup,
            this.treesGroup, this.cloudsGroup, this.flyingObjectsGroup,
            this.riverGroup, this.mobiusGroup);

        // Base water (only receives shadows).
        this._createWater();
        this.terrainGroup.clear();
        this._createTerrain();

        this._initControls();
        this._onWindowResize();
        window.addEventListener('resize', () => this._onWindowResize());
        this._animate();

        createSpaceStation(this.scene);
    }

    _onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    fancier(iters) {
        for (let i = 0; i < iters; i++) {
            if (this.fancyLevel < 500) this.fancyLevel++;

            if (Math.random() < 0.5) this._addShip();
            if (Math.random() < 0.5) this._addStructure();
            if (Math.random() < 0.5) this._addTree();
            if (Math.random() < 0.5) this._addCloud();
            if (Math.random() < 0.5) this._addFlyingObject();
            if (Math.random() < 0.5) this._addMobiusStrip();

            if (this.fancyLevel > 10 && this.riverGroup.children.length === 0) {
                this._createRiver();
            }
        }
        this.terrainGroup.clear();
        this._createTerrain();
    }

    _createTerrain() {
        const levelFactor = this.fancyLevel / 250;
        const size = this.terrainSize;
        const segments = this.terrainSegments;
        const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
        geometry.rotateX(-Math.PI / 2);
        const vertices = geometry.attributes.position.array;
        const colors = [];
        const scale = this.terrainScale;
        const amplitude = this.terrainAmplitude * levelFactor;
        for (let i = 0; i < vertices.length; i += 3) {
            const x = vertices[i];
            const z = vertices[i + 2];
            let y = 0;
            let freq = scale;
            let amp = amplitude;
            for (let octave = 0; octave < 4; octave++) {
                y += this.noise.noise(x * freq, z * freq, 0) * amp;
                freq *= 2;
                amp *= 0.5;
            }
            vertices[i + 1] = y;
            const color = new THREE.Color();
            if (y < this.waterLevel + 2) {
                color.set(0x339933);
            } else if (y < this.waterLevel + 30) {
                color.set(0x228B22);
            } else if (y < this.waterLevel + 70) {
                color.set(0x8B4513);
            } else {
                color.set(0xffffff);
            }
            colors.push(color.r, color.g, color.b);
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.computeVertexNormals();
        const material = new THREE.MeshLambertMaterial({ vertexColors: true });
        const terrain = new THREE.Mesh(geometry, material);
        // Ground: only receives shadows.
        terrain.castShadow = false;
        terrain.receiveShadow = true;
        this.terrainGroup.add(terrain);
    }

    _createWater() {
        const size = this.terrainSize;
        const geometry = new THREE.PlaneGeometry(size, size, 10, 10);
        geometry.rotateX(-Math.PI / 2);
        const material = new THREE.MeshPhongMaterial({
            color: 0x3366ff,
            transparent: true,
            opacity: 0.6
        });
        const water = new THREE.Mesh(geometry, material);
        water.position.y = this.waterLevel;
        // Water: only receives shadows.
        water.castShadow = false;
        water.receiveShadow = true;
        this.scene.add(water);
    }

    _addShip() {
        const ship = new FlyScene.Ship(this.waterLevel, 4);
        ship.group.rotation.y = Math.random() * Math.PI * 2;
        const x = (Math.random() - 0.5) * this.terrainSize;
        const z = (Math.random() - 0.5) * this.terrainSize;
        ship.group.position.set(x, 130 + 1200 * Math.random(), z);
        ship.group.userData.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 4.5,
            0,
            (Math.random() - 0.5) * 4.5
        );
        this.shipsGroup.add(ship.group);
    }

    _addStructure() {
        const shapeType = Math.floor(Math.random() * 3);
        let geometry;
        switch (shapeType) {
            case 0:
                geometry = new THREE.TorusGeometry(500, 50, 16, 40);
                break;
            case 1:
                geometry = new THREE.BoxGeometry(200, 2000, 200);
                break;
            case 2:
                geometry = new THREE.ConeGeometry(100, 2000, 20);
                break;
        }
        const material = new THREE.MeshPhongMaterial({
            color: new THREE.Color(Math.random(), Math.random(), Math.random()),
            emissive: 0x111111,
        });
        const mesh = new THREE.Mesh(geometry, material);
        const x = (Math.random() - 0.5) * this.terrainSize;
        const z = (Math.random() - 0.5) * this.terrainSize;
        const y = this.getTerrainHeight(x, z);
        mesh.position.set(x, y, z);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        if (geometry.type === 'TorusGeometry') {
            mesh.userData = {
                rotationSpeed: (Math.random() - 0.5) * 0.01,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.2,
                    0,
                    (Math.random() - 0.5) * 0.2
                )
            };
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.structuresGroup.add(mesh);
    }

    _addTree() {
        const x = (Math.random() - 0.5) * this.terrainSize;
        const z = (Math.random() - 0.5) * this.terrainSize;
        const y = this.getTerrainHeight(x, z);
        if (y > this.waterLevel + 2) {
            const trunkColor = new THREE.Color(Math.random(), Math.random(), Math.random());
            const foliageColor = new THREE.Color(Math.random(), Math.random(), Math.random());
            const scale = 20;
            const trunkGeometry = new THREE.CylinderGeometry(1 * scale, 1 * scale, 10 * scale, 8);
            const trunkMaterial = new THREE.MeshLambertMaterial({ color: trunkColor });
            const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
            trunk.position.y = y + 5 * scale;
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            const foliageGeometry = new THREE.ConeGeometry(5 * scale, 20 * scale, 8);
            const foliageMaterial = new THREE.MeshLambertMaterial({ color: foliageColor });
            const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
            foliage.position.y = y + 20 * scale;
            foliage.castShadow = true;
            foliage.receiveShadow = true;
            const tree = new THREE.Group();
            tree.add(trunk);
            tree.add(foliage);
            tree.position.set(x, 0, z);
            this.treesGroup.add(tree);
        }
    }

    _addCloud() {
        const cloudGeometry = new THREE.SphereGeometry(30, 16, 16);
        const cloudMaterial = new THREE.MeshLambertMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.8
        });
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
        const x = (Math.random() - 0.5) * this.terrainSize;
        const y = 500 + Math.random() * 200;
        const z = (Math.random() - 0.5) * this.terrainSize;
        cloud.position.set(x, y, z);
        cloud.castShadow = true;
        cloud.receiveShadow = true;
        this.cloudsGroup.add(cloud);
    }

    _addFlyingObject() {
        const geometry = new THREE.ConeGeometry(50, 200, 8);
        const material = new THREE.MeshPhongMaterial({
            color: new THREE.Color(Math.random(), Math.random(), Math.random()),
        });
        const flying = new THREE.Mesh(geometry, material);
        const center = new THREE.Vector3(
            (Math.random() - 0.5) * this.terrainSize,
            300,
            (Math.random() - 0.5) * this.terrainSize
        );
        const radius = 200 + Math.random() * 300;
        const angle = Math.random() * Math.PI * 2;
        flying.position.set(
            center.x + Math.cos(angle) * radius,
            center.y,
            center.z + Math.sin(angle) * radius
        );
        flying.userData = {
            center: center,
            radius: radius,
            angle: angle,
            speed: 0.01 + Math.random() * 0.01
        };
        flying.castShadow = true;
        flying.receiveShadow = true;
        this.flyingObjectsGroup.add(flying);
    }

    _addMobiusStrip() {
        const diameter = 50 + Math.random() * 100;
        const radius = diameter;
        const stripWidth = diameter * 0.2;
        const geometry = createMobiusGeometry(radius, stripWidth, 50, 10);
        const material = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide });
        const mobius = new THREE.Mesh(geometry, material);
        const x = (Math.random() - 0.5) * this.terrainSize;
        const y = 100 + Math.random() * 600;
        const z = (Math.random() - 0.5) * this.terrainSize;
        mobius.position.set(x, y, z);
        mobius.userData.radius = radius;
        mobius.userData.stripWidth = stripWidth;
        mobius.castShadow = true;
        mobius.receiveShadow = true;
        colorMobiusStrip(mobius);
        addBallToMobius(mobius);
        const axis = new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize();
        mobius.userData.rotationAxis = axis;
        mobius.userData.rotationSpeed = 0.01 + Math.random() * 0.02;
        this.mobiusGroup.add(mobius);
    }

    _createRiver() {
        class RiverCurve extends THREE.Curve {
            constructor(scale, waterLevel) {
                super();
                this.scale = scale;
                this.waterLevel = waterLevel;
            }
            getPoint(t) {
                const x = (t - 0.5) * this.scale;
                const z = Math.sin(t * Math.PI * 4) * 200 * t;
                const y = this.waterLevel + 0.5;
                return new THREE.Vector3(x, y, z);
            }
        }
        const path = new RiverCurve(this.terrainSize, this.waterLevel);
        const geometry = new THREE.TubeGeometry(path, 200, 10, 8, false);
        const material = new THREE.MeshPhongMaterial({ color: 0x3366ff });
        const river = new THREE.Mesh(geometry, material);
        river.castShadow = true;
        river.receiveShadow = true;
        this.riverGroup.add(river);
    }

    getTerrainHeight(x, z) {
        let y = 0;
        let freq = this.terrainScale * (this.fancyLevel / 500);
        let amp = this.terrainAmplitude * (this.fancyLevel / 500);
        for (let octave = 0; octave < 4; octave++) {
            y += this.noise.noise(x * freq, z * freq, 0) * amp;
            freq *= 2;
            amp *= 0.5;
        }
        return y;
    }

    _initControls() {
        window.addEventListener('keydown', (event) => this._onKeyDown(event));
        window.addEventListener('keyup', (event) => this._onKeyUp(event));
    }

    _onKeyDown(event) {
        switch (event.keyCode) {
            case 65: // 'A' or 'a'
                if (!event.repeat) {
                    this.autopilotOn = !this.autopilotOn;
                    if (this.autopilotOn) {
                        this.lastUserInputTime = Date.now() - 8000;
                    }
                }
                break;
            case 83: // S
                if (!event.repeat) {
                    this.accelerate = false;
                    this.decelerate = false;
                    this.autopilotOn = false;
                    this.speed = 0;
                    this.pitchSpeed = 0;
                    this.rollSpeed = 0;
                    this.rotationSpeed = 0;
                    this.angularSpeed = 0;
                    this.autopilotYawSpeed = 0;
                    this.zoomSpeed = 0;
                }
                break;
            case 13: // Enter
                this.camera.position.set(-1000, 350, -600);
                this.camera.position.set(0, 1250, 1500);
                this.camera.lookAt(0, 1200, 0);
                this.camera.quaternion.setFromEuler(new THREE.Euler(this.camera.rotation.x, this.camera.rotation.y, 0, 'YXZ'));
                break;
            case 38:
                this.pitchUp = true;
                this.lastUserInputTime = Date.now();
                break;
            case 40:
                this.pitchDown = true;
                this.lastUserInputTime = Date.now();
                break;
            case 37:
                this.rollLeft = true;
                this.lastUserInputTime = Date.now();
                break;
            case 39:
                this.rollRight = true;
                this.lastUserInputTime = Date.now();
                break;
            case 81:
                this.accelerate = true;
                break;
            case 87:
                this.decelerate = true;
                break;
            default:
                break;
        }
        if (event.key === '+' || event.key === '=') {
            this.zoomIn = true;
        } else if (event.key === '-') {
            this.zoomOut = true;
        }
    }

    _onKeyUp(event) {
        switch (event.keyCode) {
            case 38:
                this.pitchUp = false;
                break;
            case 40:
                this.pitchDown = false;
                break;
            case 37:
                this.rollLeft = false;
                break;
            case 39:
                this.rollRight = false;
                break;
            case 81:
                this.accelerate = false;
                break;
            case 87:
                this.decelerate = false;
                break;
            default:
                break;
        }
        if (event.key === '+' || event.key === '=') {
            this.zoomIn = false;
        } else if (event.key === '-') {
            this.zoomOut = false;
        }
    }

    autopilotUserMovement(delta) {
        const pos = this.camera.position;
        const halfSize = this.terrainSize / 2;
        const innerThreshold = (0.25 * halfSize * 2) / 3;
        const horizontalDist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
        if (horizontalDist <= innerThreshold) return;
        const desiredDirection = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();
        const currentForward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(this.camera.quaternion)
            .normalize();
        const horizontalForward = new THREE.Vector3(currentForward.x, 0, currentForward.z).normalize();
        const horizontalErrorAngle = horizontalForward.angleTo(desiredDirection);
        const cross = new THREE.Vector3().crossVectors(horizontalForward, desiredDirection);
        const turnSign = cross.y >= 0 ? 1 : -1;
        const maxRoll = Math.PI / 4;
        let rollFactor = (horizontalDist - innerThreshold) / (halfSize - innerThreshold);
        rollFactor = THREE.MathUtils.clamp(rollFactor, 0, 1);
        let desiredRoll = turnSign * rollFactor * maxRoll;
        const maxPitch = Math.PI / 6;
        let desiredPitch = maxPitch * rollFactor;
        if (pos.y > 500) {
            if (desiredPitch > 0) desiredPitch = 0;
        } else if (pos.y < 50) {
            if (desiredPitch < 0) desiredPitch = 0;
        }
        const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
        let desiredYaw = euler.y + turnSign * rollFactor * 0.1;
        let adjust = horizontalErrorAngle / Math.PI;
        if (adjust < Math.PI / 4) {
            desiredRoll *= 0.9;
        }
        let newRoll = THREE.MathUtils.lerp(euler.z, desiredRoll, 0.03 * adjust);
        let newYaw = THREE.MathUtils.lerp(euler.y, desiredYaw, 0.2 * adjust);
        let newPitch = THREE.MathUtils.lerp(euler.x, desiredPitch, 0.02 * adjust);
        if (pos.y > 300) {
            newPitch -= 0.001;
        } else if (pos.y < 150) {
            newPitch += 0.001;
        }
        if (pos.y > 550) {
            newPitch -= 0.001;
        } else if (pos.y < 0) {
            newPitch += 0.001;
        }
        this.camera.quaternion.setFromEuler(new THREE.Euler(newPitch, newYaw, newRoll, 'YXZ'));
    }

    clock = new THREE.Clock();

    _animate() {
        requestAnimationFrame(() => this._animate());
        const delta = 0.016;
        if (this.pitchUp) {
            this.camera.rotateX(-this.pitchSpeed);
        }
        if (this.pitchDown) {
            this.camera.rotateX(this.pitchSpeed);
        }
        if (this.rollLeft) {
            this.camera.rotateZ(this.rollSpeed);
        }
        if (this.rollRight) {
            this.camera.rotateZ(-this.rollSpeed);
        }
        if (this.autopilotOn && Date.now() - this.lastUserInputTime > 8000) {
            this.autopilotUserMovement(delta);
        }
        const zoomSpeed = 1;
        if (this.zoomIn) {
            this.camera.fov = Math.max(45, this.camera.fov - zoomSpeed);
            this.camera.updateProjectionMatrix();
        }
        if (this.zoomOut) {
            this.camera.fov = Math.min(180, this.camera.fov + zoomSpeed);
            this.camera.updateProjectionMatrix();
        }
        const accelerationRate = 0.05;
        if (this.accelerate) this.speed += accelerationRate;
        if (this.decelerate) this.speed -= accelerationRate;
        this.speed = Math.max(this.minSpeed, Math.min(this.maxSpeed, this.speed));
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
        forward.multiplyScalar(this.speed);
        this.camera.position.add(forward);
        this.flyingObjectsGroup.children.forEach(flying => {
            const data = flying.userData;
            data.angle += data.speed;
            flying.position.x = data.center.x + Math.cos(data.angle) * data.radius;
            flying.position.z = data.center.z + Math.sin(data.angle) * data.radius;
            flying.position.y = data.center.y + Math.sin(data.angle * 2) * 20;
        });
        this.shipsGroup.children.forEach(ship => {
            if (ship.userData.velocity) {
                this.steerMovingObject(ship, delta);
                ship.position.add(ship.userData.velocity);
                if (ship.userData.velocity.length() > 0.001) {
                    ship.rotation.y = Math.atan2(ship.userData.velocity.x, -ship.userData.velocity.z);
                }
            }
        });
        this.structuresGroup.children.forEach(mesh => {
            if (mesh.geometry && mesh.geometry.type === 'TorusGeometry' && mesh.userData && mesh.userData.velocity) {
                mesh.rotation.y += mesh.userData.rotationSpeed;
                this.steerMovingObject(mesh, delta);
                mesh.position.add(mesh.userData.velocity);
                if (mesh.userData.velocity.length() > 0.001) {
                    mesh.rotation.y = Math.atan2(mesh.userData.velocity.x, -mesh.userData.velocity.z);
                }
            }
        });
        this.mobiusGroup.children.forEach(strip => {
            if (strip.userData.rotationAxis && strip.userData.rotationSpeed) {
                strip.rotateOnAxis(strip.userData.rotationAxis, strip.userData.rotationSpeed * 0.16);
            }
        });
        const currentTime = this.clock.getElapsedTime();
        this.mobiusGroup.children.forEach(mobiusStrip => {
            mobiusStrip.children.forEach(child => {
                if (child.userData.mobiusU !== undefined) {
                    moveBallOnMobius(child, currentTime);
                }
            });
        });
        this.renderer.render(this.scene, this.camera);
        const fps = Math.round(1 / delta);
        this.statsDiv.textContent = `x: ${this.camera.position.x.toFixed(2)}, y: ${this.camera.position.y.toFixed(2)}, z: ${this.camera.position.z.toFixed(2)} , vel: ${this.speed.toFixed(2)} fps: ${fps}`;

        const clock = new THREE.Clock();

        if (spaceStation && typeof spaceStation.update === "function") {
            const deltaSS = this.spaceStationClock.getDelta();
            spaceStation.update(deltaSS);
        }
        
    }

    steerMovingObject(object, delta) {
        const halfSize = this.terrainSize / 2;
        const sceneRadius = halfSize;
        const pos = object.position;
        const horizontalDist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
        const innerThreshold = (sceneRadius * 2) / 3;
        if (horizontalDist < innerThreshold) return;
        const currentVel = object.userData.velocity || new THREE.Vector3(0, 0, 0);
        const speed = currentVel.length() || 0.1;
        const currentDir = currentVel.clone().setY(0).normalize();
        const toCenter = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();
        const blendFactor = THREE.MathUtils.clamp((horizontalDist - innerThreshold) / (sceneRadius - innerThreshold), 0, 1);
        const desiredDir = new THREE.Vector3().lerpVectors(currentDir, toCenter, blendFactor).normalize();
        const newVel = currentVel.clone().lerp(desiredDir.multiplyScalar(speed), 0.05);
        object.userData.velocity.copy(newVel);
    }

    /* --- Nested Ship Class --- */
    static Ship = class {
        constructor(waterLevel, scale = 1) {
            this._scale = scale;
            this._deckLevel = waterLevel + 1.7 * 9 * scale;
            this.group = new THREE.Group();
            this._createHull(waterLevel);
            this._createDeck();
            this._createCabin(1);
            this._createFigurehead();
            this._createMastsAndSails();
        }
        _createHull(waterLevel) {
            const s = this._scale;
            const hullPoints = [
                new THREE.Vector2(0, 0),
                new THREE.Vector2(0.2, 0.2),
                new THREE.Vector2(0.5, 0.3),
                new THREE.Vector2(1.0, 0.4),
                new THREE.Vector2(1.2, 0.5),
                new THREE.Vector2(1.5, 0.6),
                new THREE.Vector2(1.7, 0.8),
                new THREE.Vector2(1.8, 1.0),
                new THREE.Vector2(1.9, 1.2),
                new THREE.Vector2(1.8, 1.4),
                new THREE.Vector2(1.5, 1.6),
                new THREE.Vector2(1.0, 1.7),
                new THREE.Vector2(0.5, 1.7),
                new THREE.Vector2(0, 1.7)
            ];
            const latheGeometry = new THREE.LatheGeometry(hullPoints, 32);
            latheGeometry.scale(5 * s, 9 * s, 20 * s);
            const hullMaterial = new THREE.MeshPhongMaterial({
                color: 0x8B4513,
                flatShading: false
            });
            const hullMesh = new THREE.Mesh(latheGeometry, hullMaterial);
            hullMesh.position.y = waterLevel;
            hullMesh.castShadow = true;
            hullMesh.receiveShadow = true;
            this.group.add(hullMesh);
        }
        _createDeck() {
            const s = this._scale;
            const deckShape = new THREE.Shape();
            deckShape.moveTo(-2 * 6 * s, 0);
            deckShape.lineTo(2 * 6 * s, 0);
            deckShape.lineTo(2 * 6 * s, 1 * 6 * s);
            deckShape.lineTo(-2 * 6 * s, 1 * 6 * s);
            deckShape.lineTo(-2 * 6 * s, 0);
            const extrudeSettings = {
                depth: 6 * 6 * s,
                bevelEnabled: true,
                bevelThickness: 0.4 * 6 * s,
                bevelSize: 0.4 * 6 * s,
                bevelSegments: 3
            };
            const deckGeometry = new THREE.ExtrudeGeometry(deckShape, extrudeSettings);
            const deckMaterial = new THREE.MeshPhongMaterial({ color: 0x444444 });
            const deckMesh = new THREE.Mesh(deckGeometry, deckMaterial);
            deckMesh.rotation.x = -Math.PI / 2;
            deckMesh.position.y = this._deckLevel;
            deckMesh.castShadow = true;
            deckMesh.receiveShadow = true;
            this.group.add(deckMesh);
        }
        _createCabin(size) {
            const s = this._scale;
            const cabinWidth = 2 * size * s;
            const cabinHeight = 1.5 * size * s;
            const cabinDepth = 3 * size * s;
            const cabinGeometry = new THREE.BoxGeometry(cabinWidth, cabinHeight, cabinDepth);
            const cabinMaterial = new THREE.MeshPhongMaterial({ color: 0xffcc00 });
            const cabinMesh = new THREE.Mesh(cabinGeometry, cabinMaterial);
            cabinMesh.position.y = this._deckLevel + cabinHeight / 2;
            cabinMesh.position.set(0, cabinMesh.position.y, 1 * 6 * s);
            cabinMesh.castShadow = true;
            cabinMesh.receiveShadow = true;
            this.group.add(cabinMesh);
        }
        _createFigurehead() {
            const s = this._scale;
            const radius = 0.5 * 6 * s;
            const height = 2 * 6 * s;
            const figureheadGeometry = new THREE.ConeGeometry(radius, height, 16);
            const figureheadMaterial = new THREE.MeshPhongMaterial({ color: 0xff6699 });
            const figureheadMesh = new THREE.Mesh(figureheadGeometry, figureheadMaterial);
            figureheadMesh.rotation.x = Math.PI;
            figureheadMesh.position.set(0, this._deckLevel - 1 * s, -10 * s);
            figureheadMesh.castShadow = true;
            figureheadMesh.receiveShadow = true;
            this.group.add(figureheadMesh);
        }
        _createMastsAndSails() {
            const s = this._scale;
            const mastCount = Math.random() < 0.5 ? 2 : 3;
            for (let i = 0; i < mastCount; i++) {
                const mastHeight = (10 + Math.random() * 10) * 6 * s;
                const mastGeometry = new THREE.CylinderGeometry(0.2 * s, 0.2 * s, mastHeight, 16);
                const mastMaterial = new THREE.MeshPhongMaterial({ color: 0x8B4513 });
                const mastMesh = new THREE.Mesh(mastGeometry, mastMaterial);
                mastMesh.position.y = this._deckLevel + mastHeight / 2;
                let offsetZ = (i - (mastCount - 1) / 2) * 4 * 6 * s;
                mastMesh.position.z = offsetZ;
                mastMesh.castShadow = true;
                mastMesh.receiveShadow = true;
                this.group.add(mastMesh);
                const sailWidth = (5 + Math.random() * 3) * 6 * s;
                const sailHeight = mastHeight * 0.8;
                const sailGeometry = new THREE.PlaneGeometry(sailWidth, sailHeight);
                sailGeometry.translate(sailWidth / 2, 0, 0);
                const sailColor = new THREE.Color(Math.random(), Math.random(), Math.random());
                const sailMaterial = new THREE.MeshPhongMaterial({ color: sailColor, side: THREE.DoubleSide });
                const sailMesh = new THREE.Mesh(sailGeometry, sailMaterial);
                sailMesh.position.set(0, 0, 0);
                sailMesh.rotation.y = Math.PI / 8;
                sailMesh.castShadow = true;
                sailMesh.receiveShadow = true;
                mastMesh.add(sailMesh);
            }
        }
    };
}
