import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.js';

export class SpaceStation {
  constructor() {
    // Set base size of the cube.
    this.baseSize = 500;
    // Create a main group for the space station and position it above the ground.
    this.group = new THREE.Group();
    this.group.position.set(0, 1200, 0);

    // Create the base cube and add it to the main group.
    const baseGeometry = new THREE.BoxGeometry(this.baseSize, this.baseSize, this.baseSize);
    const baseMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.baseCube = new THREE.Mesh(baseGeometry, baseMaterial);
    this.group.add(this.baseCube);

    // Create separate groups for each quadrant type.
    this.quadrants = {
      blockPile: new THREE.Group(),
      tetrahedrons: new THREE.Group(),
      sticks: new THREE.Group(),
      hexCylinders: new THREE.Group(),
      lowPolySpheres: new THREE.Group(),
      flatPanels: new THREE.Group()
    };

    // Add quadrant groups to the main group.
    for (const key in this.quadrants) {
      this.group.add(this.quadrants[key]);
    }

    // History object to store descriptors for all added pieces.
    this.history = {
      blockPile: [],
      tetrahedrons: [],
      sticks: [],
      hexCylinders: [],
      lowPolySpheres: [],
      flatPanels: []
    };
    // Additional array to keep track of "end" sticks (i.e. tips that haven't branched yet).
    this.stickEnds = [];
  }

  // Utility: Generate a random color.
  getRandomColor() {
    return Math.floor(Math.random() * 0xffffff);
  }

  // Utility: Add a mesh to the appropriate quadrant and store its descriptor.
  addMesh(quadrantKey, mesh, descriptor) {
    this.quadrants[quadrantKey].add(mesh);
    this.history[quadrantKey].push(descriptor);
    this.saveState();
  }

  // 1. Pile rectangular blocks (BoxGeometry) on top of one another.
  addBlockPile() {
    const width = THREE.MathUtils.randFloat(30, 70);
    const height = THREE.MathUtils.randFloat(20, 50);
    const depth = THREE.MathUtils.randFloat(30, 70);
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    // Determine the new block's position.
    let pos = new THREE.Vector3();
    const historyArr = this.history.blockPile;
    if (historyArr.length > 0) {
      // Stack on top of the last block.
      const last = historyArr[historyArr.length - 1];
      pos.set(last.position.x, last.position.y, last.position.z);
      pos.y += (last.dimensions.height / 2) + (height / 2) - THREE.MathUtils.randFloat(0, 5);
    } else {
      // Start from the top face of the base cube.
      pos.set(0, this.baseSize / 2 + height / 2, 0);
    }
    // Add a small random offset on x and z.
    pos.x += THREE.MathUtils.randFloat(-10, 10);
    pos.z += THREE.MathUtils.randFloat(-10, 10);
    mesh.position.copy(pos);

    const descriptor = {
      type: "block",
      dimensions: { width, height, depth },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('blockPile', mesh, descriptor);
  }

  // 2. Add tetrahedrons (TetrahedronGeometry) that expand outward.
  addTetrahedrons() {
    const radius = THREE.MathUtils.randFloat(20, 40);
    const detail = 0;
    const geometry = new THREE.TetrahedronGeometry(radius, detail);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    let pos = new THREE.Vector3();
    const historyArr = this.history.tetrahedrons;
    if (historyArr.length > 0) {
      const last = historyArr[historyArr.length - 1];
      pos.set(last.position.x, last.position.y, last.position.z);
      // Keep x and y random, but ensure z is pushed further out (positive direction).
      pos.x += THREE.MathUtils.randFloat(-radius, radius);
      pos.y += THREE.MathUtils.randFloat(-radius, radius);
      pos.z += THREE.MathUtils.randFloat(0, radius);
    } else {
      // Begin at the front face of the cube.
      pos.set(0, 0, this.baseSize / 2 + radius);
    }
    mesh.position.copy(pos);

    const descriptor = {
      type: "tetrahedron",
      parameters: { radius, detail },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('tetrahedrons', mesh, descriptor);
  }

  // 3. Add sticks (long rectangular blocks) to create branching structures.
  addSticks() {
    const width = THREE.MathUtils.randFloat(10, 20);
    const height = THREE.MathUtils.randFloat(40, 100);
    const depth = THREE.MathUtils.randFloat(10, 20);
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    // Determine the attachment point for the new stick.
    let attachPoint;
    const branchChance = 1 / 25;
    const endChance = 1 / 25;
    if (this.history.sticks.length > 0) {
      if (Math.random() < branchChance) {
        // Return to a random previous stick.
        const idx = Math.floor(Math.random() * this.history.sticks.length);
        attachPoint = this.history.sticks[idx];
      } else if (this.stickEnds.length > 0 && Math.random() < endChance) {
        // Return to a random end shape.
        const idx = Math.floor(Math.random() * this.stickEnds.length);
        attachPoint = this.stickEnds[idx];
        // Remove it from the end list as it now branches.
        this.stickEnds.splice(idx, 1);
      } else {
        // Default: attach to the last stick.
        attachPoint = this.history.sticks[this.history.sticks.length - 1];
      }
    } else {
      // If no sticks yet, begin at the right face of the cube.
      attachPoint = { position: { x: this.baseSize / 2 + width / 2, y: 0, z: 0 } };
    }

    // Compute the direction from the cube's center (0,0,0) to the attachment point.
    let attachPos = new THREE.Vector3(
      attachPoint.position.x, 
      attachPoint.position.y, 
      attachPoint.position.z
    );
    let dir = attachPos.clone().normalize();
    // Fallback in the unlikely event the vector is zero.
    if (dir.lengthSq() === 0) {
      dir.set(1, 0, 0);
    }
    // Calculate an offset that pushes the new stick outward.
    let offsetDist = height * 0.5 + THREE.MathUtils.randFloat(0, 10);
    let offset = dir.clone().multiplyScalar(offsetDist);
    let pos = attachPos.clone().add(offset);

    // Add a small random jitter.
    pos.x += THREE.MathUtils.randFloat(-5, 5);
    pos.y += THREE.MathUtils.randFloat(-5, 5);
    pos.z += THREE.MathUtils.randFloat(-5, 5);
    mesh.position.copy(pos);

    // Rotate the stick so that its default "up" direction (0,1,0) aligns with our computed direction.
    let defaultDir = new THREE.Vector3(0, 1, 0);
    let quat = new THREE.Quaternion();
    quat.setFromUnitVectors(defaultDir, dir);
    mesh.quaternion.copy(quat);

    const descriptor = {
      type: "stick",
      dimensions: { width, height, depth },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('sticks', mesh, descriptor);
    // Add the new stick as a new end.
    this.stickEnds.push(descriptor);
  }

  // 4. Add cylinders with 6 sides (hexagonal appearance).
  addHexCylinders() {
    const radiusTop = THREE.MathUtils.randFloat(15, 30);
    const radiusBottom = radiusTop;
    const height = THREE.MathUtils.randFloat(40, 80);
    const radialSegments = 6;
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    let pos = new THREE.Vector3();
    const historyArr = this.history.hexCylinders;
    if (historyArr.length > 0) {
      const last = historyArr[historyArr.length - 1];
      pos.set(last.position.x, last.position.y, last.position.z);
      // Ensure x is further left (more negative) while y and z vary.
      pos.x += -Math.abs(THREE.MathUtils.randFloat(0, radiusTop));
      pos.y += THREE.MathUtils.randFloat(-height / 4, height / 4);
      pos.z += THREE.MathUtils.randFloat(-radiusTop, radiusTop);
    } else {
      // Begin at the left side of the cube.
      pos.set(-this.baseSize / 2 - radiusTop, 0, 0);
    }
    mesh.position.copy(pos);

    const descriptor = {
      type: "hexCylinder",
      parameters: { radiusTop, radiusBottom, height, radialSegments },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('hexCylinders', mesh, descriptor);
  }

  // 5. Add low-poly spheres (using low segment counts).
  addLowPolySpheres() {
    const radius = THREE.MathUtils.randFloat(15, 30);
    const widthSegments = THREE.MathUtils.randInt(4, 6);
    const heightSegments = THREE.MathUtils.randInt(3, 5);
    const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    let pos = new THREE.Vector3();
    const historyArr = this.history.lowPolySpheres;
    if (historyArr.length > 0) {
      const last = historyArr[historyArr.length - 1];
      pos.set(last.position.x, last.position.y, last.position.z);
      pos.x += THREE.MathUtils.randFloat(-radius, radius);
      pos.y += THREE.MathUtils.randFloat(-radius, radius);
      // Ensure z offset pushes it further out (more negative).
      pos.z += THREE.MathUtils.randFloat(-radius, 0);
    } else {
      // Begin at the back face of the cube.
      pos.set(0, 0, -this.baseSize / 2 - radius);
    }
    mesh.position.copy(pos);

    const descriptor = {
      type: "lowPolySphere",
      parameters: { radius, widthSegments, heightSegments },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('lowPolySpheres', mesh, descriptor);
  }

  // 6. Add flat panels (2D rectangles with various 3D angles).
  addFlatPanels() {
    const width = THREE.MathUtils.randFloat(40, 80);
    const height = THREE.MathUtils.randFloat(30, 60);
    const depth = 2; // Very thin panel.
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const color = this.getRandomColor();
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    let pos = new THREE.Vector3();
    const historyArr = this.history.flatPanels;
    if (historyArr.length > 0) {
      const last = historyArr[historyArr.length - 1];
      pos.set(last.position.x, last.position.y, last.position.z);
      pos.x += THREE.MathUtils.randFloat(-width / 2, width / 2);
      // Ensure y offset only moves downward.
      pos.y += THREE.MathUtils.randFloat(-height, 0);
    } else {
      // Begin at the bottom face of the cube.
      pos.set(0, -this.baseSize / 2 - height / 2, 0);
    }
    mesh.position.copy(pos);

    // Apply a random rotation.
    mesh.rotation.set(
      THREE.MathUtils.degToRad(THREE.MathUtils.randInt(0, 360)),
      THREE.MathUtils.degToRad(THREE.MathUtils.randInt(0, 360)),
      THREE.MathUtils.degToRad(THREE.MathUtils.randInt(0, 360))
    );

    const descriptor = {
      type: "flatPanel",
      dimensions: { width, height, depth },
      position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      color
    };

    this.addMesh('flatPanels', mesh, descriptor);
  }

  // Save the station state to localStorage.
  saveState() {
    const data = {
      history: this.history
    };
    localStorage.setItem("stationData", JSON.stringify(data));
  }

  // Load the station state from localStorage and rebuild the station.
  loadState() {
    const savedData = localStorage.getItem("stationData");
    if (savedData) {
      try {
        const data = JSON.parse(savedData);
        if (data.history) {
          // Clear current quadrant groups.
          for (const key in this.quadrants) {
            while (this.quadrants[key].children.length > 0) {
              this.quadrants[key].remove(this.quadrants[key].children[0]);
            }
            this.history[key] = [];
          }
          // Rebuild pieces from the saved history.
          for (const key in data.history) {
            data.history[key].forEach(desc => {
              let mesh;
              switch (desc.type) {
                case "block":
                  mesh = this.createBox(desc.dimensions.width, desc.dimensions.height, desc.dimensions.depth, desc.color);
                  break;
                case "tetrahedron":
                  mesh = this.createTetrahedron(desc.parameters.radius, desc.parameters.detail, desc.color);
                  break;
                case "stick":
                  mesh = this.createBox(desc.dimensions.width, desc.dimensions.height, desc.dimensions.depth, desc.color);
                  break;
                case "hexCylinder":
                  mesh = this.createCylinder(desc.parameters.radiusTop, desc.parameters.radiusBottom, desc.parameters.height, desc.parameters.radialSegments, desc.color);
                  break;
                case "lowPolySphere":
                  mesh = this.createSphere(desc.parameters.radius, desc.parameters.widthSegments, desc.parameters.heightSegments, desc.color);
                  break;
                case "flatPanel":
                  mesh = this.createBox(desc.dimensions.width, desc.dimensions.height, desc.dimensions.depth, desc.color);
                  break;
                default:
                  console.warn("Unknown type:", desc.type);
              }
              if (mesh) {
                mesh.position.set(desc.position.x, desc.position.y, desc.position.z);
                mesh.rotation.set(desc.rotation.x, desc.rotation.y, desc.rotation.z);
                this.quadrants[key].add(mesh);
                this.history[key].push(desc);
              }
            });
          }
        }
      } catch (e) {
        console.error("Error loading station data:", e);
      }
    }
  }

  // Helper methods for re-creating meshes when loading state.
  createBox(width, height, depth, color) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshLambertMaterial({ color });
    return new THREE.Mesh(geometry, material);
  }
  createTetrahedron(radius, detail, color) {
    const geometry = new THREE.TetrahedronGeometry(radius, detail);
    const material = new THREE.MeshLambertMaterial({ color });
    return new THREE.Mesh(geometry, material);
  }
  createCylinder(radiusTop, radiusBottom, height, radialSegments, color) {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    const material = new THREE.MeshLambertMaterial({ color });
    return new THREE.Mesh(geometry, material);
  }
  createSphere(radius, widthSegments, heightSegments, color) {
    const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    const material = new THREE.MeshLambertMaterial({ color });
    return new THREE.Mesh(geometry, material);
  }

  update(deltaTime) {
    // Full rotation in 4 seconds = 2π radians / 4s = π/2 rad/s
    const rotationSpeed = Math.PI / 6; // radians per second
    this.group.rotation.y += rotationSpeed * deltaTime;
    this.group.rotation.x += Math.PI / 18 * deltaTime;
  }
}
