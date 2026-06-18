// renderer3d.js
// Handles 3D projection, camera tracking, split-screen viewports,
// and pseudo-3D rendering of the track, cars, and particles.

class Renderer3D {
    constructor() {
        this.fov = 240;
        this.camHeight = 75; // Higher camera for top-down angled view
        this.camDistance = 90; // Frame more of the track and surroundings
        this.roadsideObjects = [];
        this.denseSegments = [];
        this.currentTrackType = null;

        // Lazy Three.js initialization parameters
        this.threeInitialized = false;
        this.lfaCanvas = document.createElement('canvas');
        this.lfaCanvas.width = 512;
        this.lfaCanvas.height = 512;
        this.lfaLoaded = false;
        this.lfaModel = null;
        this.proceduralCar = null;
    }

    createProceduralCar(colorHex) {
        const carGroup = new THREE.Group();

        // Sleek body paint material
        const bodyMat = new THREE.MeshStandardMaterial({
            color: colorHex,
            roughness: 0.2,
            metalness: 0.8
        });

        // Lower body base
        const lowerBodyGeom = new THREE.BoxGeometry(1.6, 0.4, 4.0);
        const lowerBody = new THREE.Mesh(lowerBodyGeom, bodyMat);
        lowerBody.name = "carBody";
        lowerBody.position.y = 0.3;
        carGroup.add(lowerBody);

        // Slanted hood
        const hoodGeom = new THREE.BoxGeometry(1.5, 0.25, 1.4);
        const hood = new THREE.Mesh(hoodGeom, bodyMat);
        hood.name = "carBody";
        hood.position.set(0, 0.35, 1.3);
        hood.rotation.x = -0.08;
        carGroup.add(hood);

        // Glass cabin
        const cabinGeom = new THREE.BoxGeometry(1.2, 0.5, 1.8);
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x111122,
            roughness: 0.1,
            metalness: 0.9,
            transparent: true,
            opacity: 0.8
        });
        const cabin = new THREE.Mesh(cabinGeom, glassMat);
        cabin.position.set(0, 0.7, -0.2);
        carGroup.add(cabin);

        // Spoiler Wing
        const spoilerWingGeom = new THREE.BoxGeometry(1.7, 0.08, 0.4);
        const wingMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
        const wing = new THREE.Mesh(spoilerWingGeom, wingMat);
        wing.position.set(0, 0.75, -1.8);
        carGroup.add(wing);

        // Spoiler Supports
        const spoilerSupportGeom = new THREE.BoxGeometry(0.1, 0.3, 0.1);
        const supportL = new THREE.Mesh(spoilerSupportGeom, wingMat);
        supportL.position.set(-0.6, 0.55, -1.8);
        const supportR = supportL.clone();
        supportR.position.x = 0.6;
        carGroup.add(supportL);
        carGroup.add(supportR);

        // Cylindrical Wheels with Rims
        const wheelGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.35, 16);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.9, roughness: 0.1 });
        
        const wheelLGeom = new THREE.Group();
        const tireL = new THREE.Mesh(wheelGeom, wheelMat);
        tireL.rotation.z = Math.PI / 2;
        const rimL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 8), rimMat);
        rimL.rotation.z = Math.PI / 2;
        wheelLGeom.add(tireL);
        wheelLGeom.add(rimL);

        const frontLeft = wheelLGeom.clone();
        frontLeft.position.set(-0.85, 0.38, 1.1);
        const frontRight = wheelLGeom.clone();
        frontRight.position.set(0.85, 0.38, 1.1);
        const rearLeft = wheelLGeom.clone();
        rearLeft.position.set(-0.85, 0.38, -1.1);
        const rearRight = wheelLGeom.clone();
        rearRight.position.set(0.85, 0.38, -1.1);

        carGroup.add(frontLeft);
        carGroup.add(frontRight);
        carGroup.add(rearLeft);
        carGroup.add(rearRight);

        // Headlights
        const headlightGeom = new THREE.BoxGeometry(0.2, 0.1, 0.1);
        const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
        const headlightL = new THREE.Mesh(headlightGeom, headlightMat);
        headlightL.position.set(-0.6, 0.38, 2.0);
        const headlightR = headlightL.clone();
        headlightR.position.x = 0.6;
        carGroup.add(headlightL);
        carGroup.add(headlightR);

        // Taillights
        const taillightGeom = new THREE.BoxGeometry(0.3, 0.08, 0.1);
        const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const taillightL = new THREE.Mesh(taillightGeom, taillightMat);
        taillightL.position.set(-0.5, 0.38, -2.0);
        const taillightR = taillightL.clone();
        taillightR.position.x = 0.5;
        carGroup.add(taillightL);
        carGroup.add(taillightR);

        return carGroup;
    }

    initThree() {
        if (this.threeInitialized) return;
        if (typeof THREE === 'undefined') return;

        this.lfaScene = new THREE.Scene();
        this.lfaCamera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
        this.lfaCamera.position.set(0, 4.0, -4.0); // Angled down towards the car
        this.lfaCamera.lookAt(0, 0.4, 0.6);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.lfaScene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, -5);
        this.lfaScene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0x00f0ff, 0.5);
        fillLight.position.set(-5, 2, 5);
        this.lfaScene.add(fillLight);

        const backlight = new THREE.DirectionalLight(0xff007f, 0.8);
        backlight.position.set(0, 2, 8);
        this.lfaScene.add(backlight);

        this.lfaRenderer = new THREE.WebGLRenderer({
            canvas: this.lfaCanvas,
            alpha: true,
            antialias: true
        });
        this.lfaRenderer.setSize(512, 512);

        // Create procedural car immediately (instantly available, zero-CORS)
        this.proceduralCar = this.createProceduralCar(0x00f0ff);
        this.lfaScene.add(this.proceduralCar);
        this.lfaLoaded = true;

        const loader = new THREE.GLTFLoader();
        loader.load('assets/models/2012_lexus_lfa_nurburgring_package.glb', (gltf) => {
            this.lfaModel = gltf.scene;
            this.lfaScene.add(this.lfaModel);

            const box = new THREE.Box3().setFromObject(this.lfaModel);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            // Center geometry at origin
            this.lfaModel.position.x = -center.x;
            this.lfaModel.position.y = -box.min.y; // bottom at y=0
            this.lfaModel.position.z = -center.z;

            // Auto-scale to length of 4 units
            const maxDim = Math.max(size.x, size.y, size.z);
            const scaleFactor = 4.0 / maxDim;
            this.lfaModel.scale.set(scaleFactor, scaleFactor, scaleFactor);

            // The car should face forward (along +Z) when camera looks from behind
            this.lfaModel.rotation.y = Math.PI;

            // Swap out procedural car
            if (this.proceduralCar.parent) {
                this.lfaScene.remove(this.proceduralCar);
            }
        }, undefined, (err) => {
            console.error('Error loading Lexus LFA model (falling back to procedural car):', err);
        });

        this.threeInitialized = true;
    }

    renderLFA(steerAngle, colorHex) {
        // Swap model or fallback
        const activeCar = this.lfaModel || this.proceduralCar;
        if (!activeCar) return;

        if (this.lfaModel) {
            if (this.proceduralCar.parent) this.lfaScene.remove(this.proceduralCar);
            if (!this.lfaModel.parent) this.lfaScene.add(this.lfaModel);
        } else {
            if (!this.proceduralCar.parent) this.lfaScene.add(this.proceduralCar);
            
            // Dynamic color update for procedural model
            if (colorHex) {
                this.proceduralCar.traverse(child => {
                    if (child.isMesh && child.material && child.name === "carBody") {
                        child.material.color.set(colorHex);
                    }
                });
            }
        }

        // Apply rotation and body roll based on steerAngle
        activeCar.rotation.y = Math.PI + steerAngle;
        activeCar.rotation.z = -steerAngle * 0.2; // slight body roll

        this.lfaRenderer.render(this.lfaScene, this.lfaCamera);
    }

    // Subdivides the track walls into dense segments for rendering
    buildDenseSegments(track) {
        if (this.currentTrackType === track.constructor.name && this.denseSegments.length > 0) {
            return;
        }
        this.denseSegments = [];
        this.roadsideObjects = [];

        const outerWall = track.outerWall;
        const innerWall = track.innerWall;
        const len = outerWall.length;

        // Walk through each wall segment and subdivide
        for (let i = 0; i < len; i++) {
            const o1 = outerWall[i];
            const o2 = outerWall[(i + 1) % len];
            const i1 = innerWall[i];
            const i2 = innerWall[(i + 1) % len];

            const segmentLength = Math.hypot(o2.x - o1.x, o2.y - o1.y);
            const steps = Math.max(2, Math.floor(segmentLength / 12));

            for (let s = 0; s < steps; s++) {
                const t = s / steps;
                const oPt = {
                    x: o1.x + (o2.x - o1.x) * t,
                    y: o1.y + (o2.y - o1.y) * t
                };
                const iPt = {
                    x: i1.x + (i2.x - i1.x) * t,
                    y: i1.y + (i2.y - i1.y) * t
                };
                 const cPt = {
                    x: (oPt.x + iPt.x) / 2,
                    y: (oPt.y + iPt.y) / 2
                };

                // Widen the road in 3D visualization for better visibility (1.35x width)
                const roadWidenFactor = 1.35;
                const oPtWide = {
                    x: cPt.x + (oPt.x - cPt.x) * roadWidenFactor,
                    y: cPt.y + (oPt.y - cPt.y) * roadWidenFactor
                };
                const iPtWide = {
                    x: cPt.x + (iPt.x - cPt.x) * roadWidenFactor,
                    y: cPt.y + (iPt.y - cPt.y) * roadWidenFactor
                };

                this.denseSegments.push({
                    outer: oPtWide,
                    inner: iPtWide,
                    center: cPt
                });
            }
        }

        // Place roadside objects at regular intervals
        for (let j = 0; j < this.denseSegments.length; j++) {
            if (j % 6 === 0) {
                const seg = this.denseSegments[j];
                // Vector pointing outward from center to outer wall
                const dx = seg.outer.x - seg.center.x;
                const dy = seg.outer.y - seg.center.y;
                const lenVec = Math.hypot(dx, dy);
                const nx = dx / lenVec;
                const ny = dy / lenVec;

                // Place a light pole slightly outside the outer wall
                this.roadsideObjects.push({
                    x: seg.outer.x + nx * 25,
                    y: seg.outer.y + ny * 25,
                    type: (j % 12 === 0) ? 'pole' : 'pyramid',
                    color: (j % 12 === 0) ? '#00f0ff' : '#ff007f'
                });
            }
        }

        this.currentTrackType = track.constructor.name;
    }

    // Project 2D world coordinates to 3D screen space relative to a camera
    project(worldX, worldY, worldZ, camX, camY, camAngle, width, height, yOffset) {
        // Translate relative to camera
        const dx = worldX - camX;
        const dy = worldY - camY;

        // Rotate to face camera direction (camAngle points along Z axis)
        const transX = dx * (-Math.sin(camAngle)) + dy * Math.cos(camAngle);
        const transZ = dx * Math.cos(camAngle) + dy * Math.sin(camAngle);

        if (transZ <= 2) {
            return null; // Behind camera
        }

        const scale = this.fov / transZ;
        const projX = width / 2 + transX * scale;
        const projY = height / 2 + (this.camHeight - worldZ) * scale;

        return {
            x: projX,
            y: yOffset + projY,
            scale: scale,
            depth: transZ
        };
    }

    // Renders the pseudo-3D scene
    render(ctx, canvas, track, cars, particles, gameMode) {
        if (typeof THREE !== 'undefined' && !this.threeInitialized) {
            this.initThree();
        }
        this.buildDenseSegments(track);

        const width = canvas.width;
        const height = canvas.height;

        if (gameMode === '1v1' && cars.length >= 2) {
            // Split screen: Player 1 on top, Player 2 on bottom
            const halfHeight = height / 2;

            // Player 1 Viewport
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, width, halfHeight);
            ctx.clip();
            this.renderViewport(ctx, cars[0], 0, halfHeight, width, halfHeight, track, cars, particles);
            ctx.restore();

            // Divider line
            ctx.strokeStyle = "#ff007f";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, halfHeight);
            ctx.lineTo(width, halfHeight);
            ctx.stroke();

            // Player 2 Viewport
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, halfHeight, width, halfHeight);
            ctx.clip();
            this.renderViewport(ctx, cars[1], halfHeight, halfHeight, width, halfHeight, track, cars, particles);
            ctx.restore();
        } else {
            // Full screen (Single Player)
            this.renderViewport(ctx, cars[0], 0, height, width, height, track, cars, particles);
        }
    }

    renderViewport(ctx, focusCar, yOffset, vpHeight, width, height, track, cars, particles) {
        // Camera setup
        const camAngle = focusCar.angle;
        // Position camera behind focus car
        const camX = focusCar.x - Math.cos(camAngle) * this.camDistance;
        const camY = focusCar.y - Math.sin(camAngle) * this.camDistance;

        // Draw Sky Background (Clean dark racing sky)
        ctx.fillStyle = "#080610";
        ctx.fillRect(0, yOffset, width, height);

        // Draw ground grid plane (3D horizon line is at yOffset + height / 2)
        ctx.fillStyle = "#04160d";
        ctx.fillRect(0, yOffset + height / 2, width, height / 2);

        // Draw distant horizon line grid for movement feel
        ctx.strokeStyle = "rgba(0, 240, 255, 0.08)";
        ctx.lineWidth = 1;
        const horizonY = yOffset + height / 2;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.stroke();

        // Build list of draw tasks (painter's algorithm)
        const drawTasks = [];

        // 1. Add road segments to draw tasks
        const segCount = this.denseSegments.length;
        for (let j = 0; j < segCount; j++) {
            const s1 = this.denseSegments[j];
            const s2 = this.denseSegments[(j + 1) % segCount];

            const p1 = this.project(s1.outer.x, s1.outer.y, 0, camX, camY, camAngle, width, height, yOffset);
            const p2 = this.project(s1.inner.x, s1.inner.y, 0, camX, camY, camAngle, width, height, yOffset);
            const p3 = this.project(s2.inner.x, s2.inner.y, 0, camX, camY, camAngle, width, height, yOffset);
            const p4 = this.project(s2.outer.x, s2.outer.y, 0, camX, camY, camAngle, width, height, yOffset);

            if (p1 && p2 && p3 && p4) {
                const depth = (p1.depth + p2.depth + p3.depth + p4.depth) / 4;
                drawTasks.push({
                    depth: depth,
                    type: 'road',
                    points: [p1, p2, p3, p4],
                    index: j
                });
            }
        }

        // 2. Add roadside objects to draw tasks
        this.roadsideObjects.forEach(obj => {
            const p = this.project(obj.x, obj.y, 0, camX, camY, camAngle, width, height, yOffset);
            if (p) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'object',
                    proj: p,
                    obj: obj
                });
            }
        });

        // 3. Add other cars to draw tasks
        cars.forEach(car => {
            // Project car's position
            const p = this.project(car.x, car.y, 0, camX, camY, camAngle, width, height, yOffset);
            if (p) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'car',
                    proj: p,
                    car: car
                });
            }
        });

        // 4. Add particles to draw tasks
        particles.forEach(part => {
            const p = this.project(part.x, part.y, 0, camX, camY, camAngle, width, height, yOffset);
            if (p) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'particle',
                    proj: p,
                    particle: part
                });
            }
        });

        // Sort tasks by depth descending (furthest first)
        drawTasks.sort((a, b) => b.depth - a.depth);

        // Execute draw tasks
        drawTasks.forEach(task => {
            if (task.depth > 1600) return; // Farther cutoff to keep road visible

            if (task.type === 'road') {
                const pts = task.points;
                const dark = (task.index % 2 === 0);

                // Draw Asphalt Road
                ctx.fillStyle = dark ? "#1b1822" : "#221e2b";
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                ctx.lineTo(pts[1].x, pts[1].y);
                ctx.lineTo(pts[2].x, pts[2].y);
                ctx.lineTo(pts[3].x, pts[3].y);
                ctx.closePath();
                ctx.fill();

                // Draw Outer Kerb (Neon Cyan or Dark)
                ctx.strokeStyle = dark ? "#00f0ff" : "#0d5573";
                ctx.lineWidth = Math.max(1, 15 / task.depth);
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                ctx.lineTo(pts[3].x, pts[3].y);
                ctx.stroke();

                // Draw Inner Kerb (Neon Pink or Dark)
                ctx.strokeStyle = dark ? "#ff007f" : "#800040";
                ctx.lineWidth = Math.max(1, 15 / task.depth);
                ctx.beginPath();
                ctx.moveTo(pts[1].x, pts[1].y);
                ctx.lineTo(pts[2].x, pts[2].y);
                ctx.stroke();

                // Draw Center Line Dash
                if (task.index % 4 === 0) {
                    const c1x = (pts[0].x + pts[1].x) / 2;
                    const c1y = (pts[0].y + pts[1].y) / 2;
                    const c2x = (pts[2].x + pts[3].x) / 2;
                    const c2y = (pts[2].y + pts[3].y) / 2;
                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = Math.max(1, 4 / task.depth);
                    ctx.beginPath();
                    ctx.moveTo(c1x, c1y);
                    ctx.lineTo(c2x, c2y);
                    ctx.stroke();
                }
            } else if (task.type === 'object') {
                const p = task.proj;
                const obj = task.obj;
                const size = 300 / p.depth; // Scale size with depth

                ctx.save();
                if (obj.type === 'pole') {
                    // Draw neon light pole
                    ctx.shadowColor = obj.color;
                    ctx.shadowBlur = 10;
                    ctx.strokeStyle = obj.color;
                    ctx.lineWidth = Math.max(1, 5 / p.depth);

                    // Pole base
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x, p.y - size * 1.5);
                    ctx.stroke();

                    // T-bar top
                    ctx.beginPath();
                    ctx.moveTo(p.x - size * 0.4, p.y - size * 1.5);
                    ctx.lineTo(p.x + size * 0.4, p.y - size * 1.5);
                    ctx.stroke();
                } else {
                    // Draw neon pyramid obstacle/prop
                    ctx.shadowColor = obj.color;
                    ctx.shadowBlur = 10;
                    ctx.fillStyle = "rgba(255, 0, 127, 0.2)";
                    ctx.strokeStyle = obj.color;
                    ctx.lineWidth = Math.max(1, 3 / p.depth);

                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y - size);
                    ctx.lineTo(p.x - size * 0.6, p.y);
                    ctx.lineTo(p.x + size * 0.6, p.y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
                ctx.restore();
            } else if (task.type === 'car') {
                const p = task.proj;
                const car = task.car;

                // Render car billboard sprite (from behind)
                const w = (car.width * 2.5) * p.scale;
                const h = (car.height * 1.5) * p.scale;

                if (this.lfaLoaded) {
                    // Render the 3D Lexus LFA model from offscreen renderer
                    let steerAngle = 0;
                    if (car.speed !== 0) {
                        if (!car.isAI) {
                            if (keys[car.controls.left]) steerAngle = -0.18;
                            if (keys[car.controls.right]) steerAngle = 0.18;
                        } else {
                            steerAngle = Math.sin(Date.now() / 400) * 0.08; // dynamic AI steer sway
                        }
                    }
                    this.renderLFA(steerAngle, car.color);

                    ctx.save();
                    // Center and scale image to be proportional to the track width
                    const carScale = 0.85;
                    ctx.drawImage(this.lfaCanvas, p.x - (w * carScale) / 2, p.y - h * carScale, w * carScale, h * carScale);
                    ctx.restore();
                } else {
                    // Draw a clean shadow for the car if model is not loaded yet
                    ctx.save();
                    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
                    ctx.beginPath();
                    ctx.ellipse(p.x, p.y, w * 0.4, h * 0.25, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            } else if (task.type === 'particle') {
                const p = task.proj;
                const part = task.particle;
                const size = part.size * p.scale * 0.5;

                ctx.save();
                const alpha = part.life / part.maxLife;

                if (part.type === 'smoke') {
                    ctx.fillStyle = `rgba(120, 120, 120, ${alpha * 0.4})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
                    ctx.fill();
                } else if (part.type === 'spark') {
                    ctx.shadowColor = part.color;
                    ctx.shadowBlur = 8;
                    ctx.fillStyle = part.color;
                    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
                }
                ctx.restore();
            }
        });
    }
}

// Global instance to expose the 3D renderer
const renderer3D = new Renderer3D();
