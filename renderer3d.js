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
        this.currentTrackOuterWall = null;

        // Lazy Three.js initialization parameters
        this.threeInitialized = false;
        this.lfaCanvas = document.createElement('canvas');
        this.lfaCanvas.width = 512;
        this.lfaCanvas.height = 512;
        this.lfaLoaded = false;
        this.proceduralCar = null;

        // Customizable finish line gantry text
        this.gantryText = "START / FINISH";
    }

    createProceduralCar(colorHex) {
        const carGroup = new THREE.Group();

        // Sleek body paint material
        const bodyMat = new THREE.MeshStandardMaterial({
            color: colorHex,
            roughness: 0.2,
            metalness: 0.8
        });

        // Glass material for windows
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x111122,
            roughness: 0.1,
            metalness: 0.9,
            transparent: true,
            opacity: 0.85
        });

        const blackTrimMat = new THREE.MeshStandardMaterial({
            color: 0x111111,
            roughness: 0.5
        });

        // 1. Lower Body (Chassis base)
        const lowerBodyGeom = new THREE.BoxGeometry(1.6, 0.35, 4.0);
        const lowerBody = new THREE.Mesh(lowerBodyGeom, bodyMat);
        lowerBody.name = "carBody";
        lowerBody.position.y = 0.35;
        carGroup.add(lowerBody);

        // 2. Slanted Hood
        const hoodGeom = new THREE.BoxGeometry(1.5, 0.2, 1.4);
        const hood = new THREE.Mesh(hoodGeom, bodyMat);
        hood.name = "carBody";
        hood.position.set(0, 0.45, 1.3);
        hood.rotation.x = -0.08;
        carGroup.add(hood);

        // 3. Cabin Roof
        const roofGeom = new THREE.BoxGeometry(1.1, 0.05, 1.4);
        const roof = new THREE.Mesh(roofGeom, bodyMat);
        roof.name = "carBody";
        roof.position.set(0, 0.95, -0.2);
        carGroup.add(roof);

        // 4. Windshield (front window)
        const windshieldGeom = new THREE.BoxGeometry(1.1, 0.45, 0.05);
        const windshield = new THREE.Mesh(windshieldGeom, glassMat);
        windshield.position.set(0, 0.75, 0.6);
        windshield.rotation.x = -0.6; // Slanted back
        carGroup.add(windshield);

        // 5. Rear Window
        const rearWindowGeom = new THREE.BoxGeometry(1.1, 0.45, 0.05);
        const rearWindow = new THREE.Mesh(rearWindowGeom, glassMat);
        rearWindow.position.set(0, 0.75, -1.0);
        rearWindow.rotation.x = 0.6; // Slanted forward
        carGroup.add(rearWindow);

        // 6. Side Windows (Left & Right)
        const sideWindowGeom = new THREE.BoxGeometry(0.05, 0.4, 1.4);
        const sideWindowL = new THREE.Mesh(sideWindowGeom, glassMat);
        sideWindowL.position.set(-0.55, 0.72, -0.2);
        const sideWindowR = sideWindowL.clone();
        sideWindowR.position.x = 0.55;
        carGroup.add(sideWindowL);
        carGroup.add(sideWindowR);

        // 7. Front Bumper
        const frontBumperGeom = new THREE.BoxGeometry(1.62, 0.25, 0.25);
        const frontBumper = new THREE.Mesh(frontBumperGeom, blackTrimMat);
        frontBumper.position.set(0, 0.25, 2.05);
        carGroup.add(frontBumper);

        // 8. Rear Bumper
        const rearBumperGeom = new THREE.BoxGeometry(1.62, 0.25, 0.25);
        const rearBumper = new THREE.Mesh(rearBumperGeom, blackTrimMat);
        rearBumper.position.set(0, 0.25, -2.05);
        carGroup.add(rearBumper);

        // 9. Small Spoiler
        const spoilerWingGeom = new THREE.BoxGeometry(1.7, 0.05, 0.35);
        const wing = new THREE.Mesh(spoilerWingGeom, blackTrimMat);
        wing.position.set(0, 0.68, -1.9);
        carGroup.add(wing);

        const spoilerSupportGeom = new THREE.BoxGeometry(0.1, 0.18, 0.15);
        const supportL = new THREE.Mesh(spoilerSupportGeom, blackTrimMat);
        supportL.position.set(-0.6, 0.56, -1.9);
        const supportR = supportL.clone();
        supportR.position.x = 0.6;
        carGroup.add(supportL);
        carGroup.add(supportR);

        // 10. Wheels & Rims
        const wheelGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.35, 16);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, metalness: 0.9, roughness: 0.15 });
        
        const wheelLGeom = new THREE.Group();
        const tireL = new THREE.Mesh(wheelGeom, wheelMat);
        tireL.rotation.z = Math.PI / 2;
        const rimL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8), rimMat);
        rimL.rotation.z = Math.PI / 2;
        wheelLGeom.add(tireL);
        wheelLGeom.add(rimL);

        const frontLeft = wheelLGeom.clone();
        frontLeft.position.set(-0.85, 0.38, 1.1);
        frontLeft.rotation.order = 'YXZ';
        const frontRight = wheelLGeom.clone();
        frontRight.position.set(0.85, 0.38, 1.1);
        frontRight.rotation.order = 'YXZ';
        const rearLeft = wheelLGeom.clone();
        rearLeft.position.set(-0.85, 0.38, -1.1);
        rearLeft.rotation.order = 'YXZ';
        const rearRight = wheelLGeom.clone();
        rearRight.position.set(0.85, 0.38, -1.1);
        rearRight.rotation.order = 'YXZ';

        carGroup.add(frontLeft);
        carGroup.add(frontRight);
        carGroup.add(rearLeft);
        carGroup.add(rearRight);

        carGroup.wheels = {
            FL: frontLeft,
            FR: frontRight,
            RL: rearLeft,
            RR: rearRight
        };

        // 11. Headlights
        const headlightGeom = new THREE.BoxGeometry(0.25, 0.1, 0.1);
        const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffee });
        const headlightL = new THREE.Mesh(headlightGeom, headlightMat);
        headlightL.position.set(-0.6, 0.38, 2.15);
        const headlightR = headlightL.clone();
        headlightR.position.x = 0.6;
        carGroup.add(headlightL);
        carGroup.add(headlightR);

        // 12. Taillights
        const taillightGeom = new THREE.BoxGeometry(0.35, 0.08, 0.1);
        const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
        const taillightL = new THREE.Mesh(taillightGeom, taillightMat);
        taillightL.position.set(-0.5, 0.38, -2.15);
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
        this.lfaCamera.position.set(0, 5.5, -7.0); // Angled down towards the car
        this.lfaCamera.lookAt(0, 0.5, 0.5);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
        this.lfaScene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, -5);
        this.lfaScene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0x00f0ff, 0.6);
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
        this.lfaLoaded = true; // Set to true permanently since we only use procedural now

        this.threeInitialized = true;
    }

    renderLFA(steerAngle, colorHex, yawAngle = 0, wheelRotation = 0, frontSteerAngle = 0) {
        if (!this.proceduralCar) return;

        // Dynamic color update for procedural model
        if (colorHex) {
            this.proceduralCar.traverse(child => {
                if (child.isMesh && child.material && child.name === "carBody") {
                    child.material.color.set(colorHex);
                }
            });
        }

        // Apply rotation, relative heading (yawAngle), and body roll based on steerAngle
        this.proceduralCar.rotation.y = -steerAngle - yawAngle;
        this.proceduralCar.rotation.z = steerAngle * 0.2; // slight body roll

        // Update wheels rotation & steer
        if (this.proceduralCar.wheels) {
            const wheels = this.proceduralCar.wheels;
            
            // Spin all wheels around local X axle
            wheels.FL.rotation.x = wheelRotation;
            wheels.FR.rotation.x = wheelRotation;
            wheels.RL.rotation.x = wheelRotation;
            wheels.RR.rotation.x = wheelRotation;
            
            // Steer front wheels around Y axis
            wheels.FL.rotation.y = -frontSteerAngle;
            wheels.FR.rotation.y = -frontSteerAngle;
        }

        this.lfaRenderer.render(this.lfaScene, this.lfaCamera);
    }

    // Subdivides the track walls into dense segments for rendering
    buildDenseSegments(track) {
        if (this.currentTrackOuterWall === track.outerWall && this.denseSegments.length > 0) {
            return;
        }
        this.currentTrackOuterWall = track.outerWall;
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
                    y: o1.y + (o2.y - o1.y) * t,
                    z: (o1.z !== undefined && o2.z !== undefined) ? o1.z + (o2.z - o1.z) * t : 0
                };
                const iPt = {
                    x: i1.x + (i2.x - i1.x) * t,
                    y: i1.y + (i2.y - i1.y) * t,
                    z: (i1.z !== undefined && i2.z !== undefined) ? i1.z + (i2.z - i1.z) * t : 0
                };
                const cPt = {
                    x: (oPt.x + iPt.x) / 2,
                    y: (oPt.y + iPt.y) / 2,
                    z: (oPt.z + iPt.z) / 2
                };

                // Widen the road in 3D visualization for better visibility (1.35x width)
                const roadWidenFactor = 1.35;
                const oPtWide = {
                    x: cPt.x + (oPt.x - cPt.x) * roadWidenFactor,
                    y: cPt.y + (oPt.y - cPt.y) * roadWidenFactor,
                    z: oPt.z
                };
                const iPtWide = {
                    x: cPt.x + (iPt.x - cPt.x) * roadWidenFactor,
                    y: cPt.y + (iPt.y - cPt.y) * roadWidenFactor,
                    z: iPt.z
                };

                this.denseSegments.push({
                    outer: oPtWide,
                    inner: iPtWide,
                    center: cPt,
                    z: cPt.z
                });
            }
        }

        // Place roadside objects at regular intervals
        const isGrand = track.type === 'grand';
        for (let j = 0; j < this.denseSegments.length; j++) {
            if (j % (isGrand ? 2 : 6) === 0) {
                const seg = this.denseSegments[j];
                // Vector pointing outward from center to outer wall
                const dx = seg.outer.x - seg.center.x;
                const dy = seg.outer.y - seg.center.y;
                const lenVec = Math.hypot(dx, dy);
                const nx = dx / lenVec;
                const ny = dy / lenVec;

                if (isGrand) {
                    // Place forest trees at different distances to make it feel dense and natural
                    const leftDist = 30 + (j % 3) * 15;
                    const rightDist = 30 + ((j + 1) % 3) * 15;
                    
                    // Left tree (outside outer wall)
                    this.roadsideObjects.push({
                        x: seg.outer.x + nx * leftDist,
                        y: seg.outer.y + ny * leftDist,
                        type: 'tree',
                        color: '#1a5c2e', // Forest green
                        variation: j % 3
                    });

                    // Right tree (inside inner wall)
                    this.roadsideObjects.push({
                        x: seg.inner.x - nx * rightDist,
                        y: seg.inner.y - ny * rightDist,
                        type: 'tree',
                        color: '#124422', // Slightly darker forest green
                        variation: (j + 1) % 3
                    });
                } else {
                    // Place a light pole slightly outside the outer wall
                    this.roadsideObjects.push({
                        x: seg.outer.x + nx * 25,
                        y: seg.outer.y + ny * 25,
                        type: (j % 12 === 0) ? 'pole' : 'pyramid',
                        color: (j % 12 === 0) ? '#00f0ff' : '#ff007f'
                    });
                }
            }
        }

        this.currentTrackType = track.constructor.name;
        
        // Build spatial lookup grid for fast elevation checks
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        this.denseSegments.forEach(seg => {
            if (seg.center.x < minX) minX = seg.center.x;
            if (seg.center.x > maxX) maxX = seg.center.x;
            if (seg.center.y < minY) minY = seg.center.y;
            if (seg.center.y > maxY) maxY = seg.center.y;
        });
        
        this.minX = minX - 100; // extra padding
        this.minY = minY - 100;
        this.maxX = maxX + 100;
        this.maxY = maxY + 100;
        this.gridRows = 40;
        this.gridCols = 40;
        this.cellWidth = (this.maxX - this.minX) / this.gridCols;
        this.cellHeight = (this.maxY - this.minY) / this.gridRows;
        
        this.grid = Array.from({ length: this.gridRows }, () => 
            Array.from({ length: this.gridCols }, () => [])
        );
        
        this.denseSegments.forEach(seg => {
            const col = Math.floor((seg.center.x - this.minX) / this.cellWidth);
            const row = Math.floor((seg.center.y - this.minY) / this.cellHeight);
            
            // Add to 5x5 cells around to guarantee coverage for nearby points off the track centerline
            for (let r = Math.max(0, row - 2); r <= Math.min(this.gridRows - 1, row + 2); r++) {
                for (let c = Math.max(0, col - 2); c <= Math.min(this.gridCols - 1, col + 2); c++) {
                    this.grid[r][c].push(seg);
                }
            }
        });
    }

    getElevationAt(x, y) {
        if (!this.denseSegments || this.denseSegments.length === 0) return 0;
        if (!this.grid) return this.denseSegments[0].z || 0;
        
        const col = Math.floor((x - this.minX) / this.cellWidth);
        const row = Math.floor((y - this.minY) / this.cellHeight);
        
        const c = Math.max(0, Math.min(this.gridCols - 1, col));
        const r = Math.max(0, Math.min(this.gridRows - 1, row));
        
        const candidates = this.grid[r][c];
        if (!candidates || candidates.length === 0) {
            // Fallback to linear search if cell is empty (uses fast squared distance)
            let closestSeg = this.denseSegments[0];
            let minDist = Infinity;
            for (let i = 0; i < this.denseSegments.length; i++) {
                const seg = this.denseSegments[i];
                const dx = seg.center.x - x;
                const dy = seg.center.y - y;
                const distSq = dx * dx + dy * dy;
                if (distSq < minDist) {
                    minDist = distSq;
                    closestSeg = seg;
                }
            }
            return closestSeg.z || 0;
        }
        
        let closestSeg = candidates[0];
        let minDist = Infinity;
        for (let i = 0; i < candidates.length; i++) {
            const seg = candidates[i];
            const dx = seg.center.x - x;
            const dy = seg.center.y - y;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist) {
                minDist = distSq;
                closestSeg = seg;
            }
        }
        return closestSeg.z || 0;
    }

    // Project 2D world coordinates to 3D screen space relative to a camera
    project(worldX, worldY, worldZ, camX, camY, camAngle, width, height, yOffset, camZ = 0) {
        // Translate relative to camera
        const dx = worldX - camX;
        const dy = worldY - camY;

        // Rotate to face camera direction (camAngle points along Z axis)
        const transX = dx * (-Math.sin(camAngle)) + dy * Math.cos(camAngle);
        const transZ = dx * Math.cos(camAngle) + dy * Math.sin(camAngle);

        // Clamp transZ to a minimum of 2 to keep the road mesh continuous.
        // This prevents nearby segments from returning null and disappearing around/below the player.
        const clampedZ = Math.max(2, transZ);
        const scale = this.fov / clampedZ;
        const projX = width / 2 + transX * scale;
        // Shift horizon Y up to 25% of viewport height
        const horizonY = height * 0.25;
        const projY = horizonY + (this.camHeight + camZ - worldZ) * scale;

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
        const isDriftMode = (typeof twoDMode !== 'undefined' && twoDMode === 'drift');
        // In Drift Mode, the camera tracks the movement direction to keep the camera stable while the car slides sideways
        const camAngle = isDriftMode ? focusCar.moveAngle : focusCar.angle;
        // Position camera behind focus car
        const camX = focusCar.x - Math.cos(camAngle) * this.camDistance;
        const camY = focusCar.y - Math.sin(camAngle) * this.camDistance;
        const camZ = this.getElevationAt(focusCar.x, focusCar.y);

        // Draw Sky Background (Clean dark racing sky)
        ctx.fillStyle = "#080610";
        ctx.fillRect(0, yOffset, width, height);

        // Draw ground grid plane (3D horizon line is at yOffset + height * 0.25)
        ctx.fillStyle = "#04160d";
        ctx.fillRect(0, yOffset + height * 0.25, width, height * 0.75);

        // Draw distant horizon line grid for movement feel
        ctx.strokeStyle = "rgba(0, 240, 255, 0.08)";
        ctx.lineWidth = 1;
        const horizonY = yOffset + height * 0.25;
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

            const p1 = this.project(s1.outer.x, s1.outer.y, s1.outer.z || 0, camX, camY, camAngle, width, height, yOffset, camZ);
            const p2 = this.project(s1.inner.x, s1.inner.y, s1.inner.z || 0, camX, camY, camAngle, width, height, yOffset, camZ);
            const p3 = this.project(s2.inner.x, s2.inner.y, s2.inner.z || 0, camX, camY, camAngle, width, height, yOffset, camZ);
            const p4 = this.project(s2.outer.x, s2.outer.y, s2.outer.z || 0, camX, camY, camAngle, width, height, yOffset, camZ);

            // Skip the road segment only if all 4 vertices are completely behind the camera.
            // This prevents road disappearing or popping out under/around the car.
            if (p1.depth < -150 && p2.depth < -150 && p3.depth < -150 && p4.depth < -150) {
                continue;
            }

            const depth = (p1.depth + p2.depth + p3.depth + p4.depth) / 4;
            drawTasks.push({
                depth: depth,
                type: 'road',
                points: [p1, p2, p3, p4],
                index: j
            });
        }

        // 2. Add roadside objects to draw tasks (only if in front of camera)
        this.roadsideObjects.forEach(obj => {
            const objZ = this.getElevationAt(obj.x, obj.y);
            const p = this.project(obj.x, obj.y, objZ, camX, camY, camAngle, width, height, yOffset, camZ);
            if (p && p.depth >= 0) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'object',
                    proj: p,
                    obj: obj
                });
            }
        });

        // 2.5. Add skid marks (drift trails) to draw tasks
        cars.forEach(car => {
            for (let i = 0; i < car.driftTrail.length; i++) {
                const trail = car.driftTrail[i];
                const z1 = this.getElevationAt(trail.x1, trail.y1);
                const z2 = this.getElevationAt(trail.x2, trail.y2);
                
                const p1 = this.project(trail.x1, trail.y1, z1, camX, camY, camAngle, width, height, yOffset, camZ);
                const p2 = this.project(trail.x2, trail.y2, z2, camX, camY, camAngle, width, height, yOffset, camZ);
                
                if (p1.depth >= 2 && p2.depth >= 2) {
                    const depth = (p1.depth + p2.depth) / 2;
                    drawTasks.push({
                        depth: depth,
                        type: 'skid',
                        p1,
                        p2,
                        alpha: 0.45 * (i / car.driftTrail.length)
                    });
                }
            }
        });

        // 3. Add other cars to draw tasks (only if in front of or slightly behind camera)
        cars.forEach(car => {
            // Project car's position
            const carZ = this.getElevationAt(car.x, car.y);
            const p = this.project(car.x, car.y, carZ, camX, camY, camAngle, width, height, yOffset, camZ);
            if (p && p.depth >= -50) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'car',
                    proj: p,
                    car: car
                });
            }
        });

        // 4. Add particles to draw tasks (only if in front of camera)
        particles.forEach(part => {
            const partZ = this.getElevationAt(part.x, part.y);
            const p = this.project(part.x, part.y, partZ, camX, camY, camAngle, width, height, yOffset, camZ);
            if (p && p.depth >= 0) {
                drawTasks.push({
                    depth: p.depth,
                    type: 'particle',
                    proj: p,
                    particle: part
                });
            }
        });

        // 5. Add Start/Finish line gantry structure (exactly at dense segment index 0)
        const sStart = this.denseSegments[0];
        if (sStart) {
            const X1 = sStart.outer.x;
            const Y1 = sStart.outer.y;
            const Z1 = sStart.outer.z || 0;

            const X2 = sStart.inner.x;
            const Y2 = sStart.inner.y;
            const Z2 = sStart.inner.z || 0;

            // Calculate directional normal vector to place pillars outside the track
            const dx = X1 - sStart.center.x;
            const dy = Y1 - sStart.center.y;
            const lenVec = Math.hypot(dx, dy);
            const nx = dx / lenVec;
            const ny = dy / lenVec;

            // Offset the pillars outward from the road edges to make the gantry wider
            const pillarOffset = 22;
            const X1_pillar = X1 + nx * pillarOffset;
            const Y1_pillar = Y1 + ny * pillarOffset;
            const X2_pillar = X2 - nx * pillarOffset;
            const Y2_pillar = Y2 - ny * pillarOffset;

            // Make the gantry much taller (was 35/27, now 58/50)
            const gantryHeight = 58;
            const trussHeight = 50;

            const p1Base = this.project(X1_pillar, Y1_pillar, Z1, camX, camY, camAngle, width, height, yOffset, camZ);
            const p1Top = this.project(X1_pillar, Y1_pillar, Z1 + gantryHeight, camX, camY, camAngle, width, height, yOffset, camZ);
            const p1TrussBot = this.project(X1_pillar, Y1_pillar, Z1 + trussHeight, camX, camY, camAngle, width, height, yOffset, camZ);

            const p2Base = this.project(X2_pillar, Y2_pillar, Z2, camX, camY, camAngle, width, height, yOffset, camZ);
            const p2Top = this.project(X2_pillar, Y2_pillar, Z2 + gantryHeight, camX, camY, camAngle, width, height, yOffset, camZ);
            const p2TrussBot = this.project(X2_pillar, Y2_pillar, Z2 + trussHeight, camX, camY, camAngle, width, height, yOffset, camZ);

            const depth = (p1Base.depth + p2Base.depth) / 2;

            if (depth >= 2) {
                drawTasks.push({
                    depth: depth,
                    type: 'gantry',
                    p1Base,
                    p1Top,
                    p1TrussBot,
                    p2Base,
                    p2Top,
                    p2TrussBot
                });
            }
        }

        // Separate tasks by type and sort each category by depth descending (furthest first)
        const roadTasks = drawTasks.filter(t => t.type === 'road').sort((a, b) => b.depth - a.depth);
        // All non-road tasks (objects, cars, particles, gantry) are sorted together by depth to preserve occlusion
        const nonRoadTasks = drawTasks.filter(t => t.type !== 'road').sort((a, b) => b.depth - a.depth);

        // Render according to strict requirements:
        // 1. Draw road first.
        // 2. Draw all non-road elements sorted in correct depth order.
        const orderedTasks = [...roadTasks, ...nonRoadTasks];

        // Execute draw tasks
        orderedTasks.forEach(task => {
            // Far cutoff: practically infinite (100,000) for road segments, original (1600) for other tasks
            if (task.type === 'road') {
                if (task.depth > 100000) return;
            } else {
                if (task.depth > 1600) return;
            }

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
                } else if (obj.type === 'tree') {
                    // Draw a beautiful pine/fir tree with a trunk and layered canopy
                    const trunkW = size * 0.15;
                    const trunkH = size * 0.4;
                    
                    // Trunk
                    ctx.fillStyle = "#4a2f13"; // Wood brown
                    ctx.fillRect(p.x - trunkW / 2, p.y - trunkH, trunkW, trunkH);
                    
                    // Canopy layers
                    ctx.fillStyle = obj.color;
                    ctx.beginPath();
                    
                    const layers = 3;
                    const treeHeight = size * 1.4;
                    const baseWidth = size * 0.85;
                    
                    for (let l = 0; l < layers; l++) {
                        const layerBottom = p.y - trunkH - (l * size * 0.3);
                        const layerTop = layerBottom - size * 0.5;
                        const layerWidth = baseWidth * (1 - l * 0.28);
                        
                        ctx.moveTo(p.x, layerTop);
                        ctx.lineTo(p.x - layerWidth / 2, layerBottom);
                        ctx.lineTo(p.x + layerWidth / 2, layerBottom);
                    }
                    ctx.closePath();
                    ctx.fill();
                    
                    // Highlights on tree
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
                    ctx.lineWidth = Math.max(0.5, 1.2 / p.depth);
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

                // Calculate steer angle
                let steerAngle = 0;
                if (car.speed !== 0) {
                    if (!car.isAI) {
                        if (keys[car.controls.left]) steerAngle = -0.18;
                        if (keys[car.controls.right]) steerAngle = 0.18;
                    } else {
                        steerAngle = Math.sin(Date.now() / 400) * 0.08; // dynamic AI steer sway
                    }
                }

                // Calculate relative yaw angle for 3D orientation rendering
                let visualAngle = car.angle;
                if (car.isAI) {
                    const dx = car.x - car.prevX;
                    const dy = car.y - car.prevY;
                    const distMoved = Math.hypot(dx, dy);
                    
                    if (distMoved > 0.05) {
                        const moveDirAngle = Math.atan2(dy, dx);
                        if (car.visualAngle === undefined) {
                            car.visualAngle = moveDirAngle;
                        } else {
                            // Smooth visual rotation changes to prevent instant snapping/jitter
                            let angleDiff = moveDirAngle - car.visualAngle;
                            angleDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff));
                            car.visualAngle += angleDiff * 0.15;
                        }
                    }
                    if (car.visualAngle !== undefined) {
                        visualAngle = car.visualAngle;
                    }
                }

                // Compute relative heading to camera
                let yawAngle = visualAngle - camAngle;
                
                // Exaggerate visual yaw in Drift Mode to make sliding sideways extremely visible in 3D
                if (isDriftMode && !car.isAI) {
                    const slip = car.angle - car.moveAngle;
                    yawAngle += slip * 1.5;
                }
                
                yawAngle = Math.atan2(Math.sin(yawAngle), Math.cos(yawAngle));

                if (this.lfaLoaded) {
                    if (car.wheelRotation === undefined) {
                        car.wheelRotation = 0;
                    }
                    // Spin wheels proportional to car speed
                    car.wheelRotation += car.speed * 0.15;

                    // Render the procedural sports car model to lfaCanvas with relative yaw, wheel rotation, and front steer rotation
                    this.renderLFA(steerAngle, car.color, yawAngle, car.wheelRotation, steerAngle * 1.8);

                    ctx.save();
                    const carScale = 0.7; // Smaller scale so it fits the track perfectly
                    const drawW = w * carScale;
                    const drawH = h * carScale;
                    // Correct the vertical offset so that the wheels touch the road (based on new camera angle)
                    const yOffsetCorrection = drawH * 0.195;
                    ctx.drawImage(this.lfaCanvas, p.x - drawW / 2, p.y - drawH + yOffsetCorrection, drawW, drawH);
                    ctx.restore();
                } else {
                    // Draw a clean shadow for the car if absolutely nothing is loaded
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
            } else if (task.type === 'skid') {
                ctx.save();
                ctx.strokeStyle = `rgba(0, 0, 0, ${task.alpha})`;
                ctx.lineWidth = Math.max(1, 10 / task.depth);
                ctx.beginPath();
                ctx.moveTo(task.p1.x, task.p1.y);
                ctx.lineTo(task.p2.x, task.p2.y);
                ctx.stroke();
                ctx.restore();
            } else if (task.type === 'gantry') {
                const { p1Base, p1Top, p1TrussBot, p2Base, p2Top, p2TrussBot } = task;
                const scale1 = p1Base.scale;
                const scale2 = p2Base.scale;

                // Support pillar width scales with perspective depth
                const w1 = Math.max(2, 4.5 * scale1);
                const w2 = Math.max(2, 4.5 * scale2);

                ctx.save();

                // 1. Draw Outer Pillar (Left Side relative to clockwise flow) - Clean metallic steel gray
                ctx.fillStyle = "#2c2c2e";
                ctx.strokeStyle = "#8e8e93";
                ctx.lineWidth = Math.max(1.5, 3 / p1Base.depth);
                ctx.beginPath();
                ctx.moveTo(p1Base.x - w1 / 2, p1Base.y);
                ctx.lineTo(p1Top.x - w1 / 2, p1Top.y);
                ctx.lineTo(p1Top.x + w1 / 2, p1Top.y);
                ctx.lineTo(p1Base.x + w1 / 2, p1Base.y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Realistic truss style cross-bracing details on Pillar 1
                ctx.strokeStyle = "#8e8e93";
                ctx.lineWidth = Math.max(1, 1.5 / p1Base.depth);
                ctx.beginPath();
                const steps = 4;
                for (let s = 0; s < steps; s++) {
                    const t1 = s / steps;
                    const t2 = (s + 1) / steps;
                    const y1 = p1Base.y + (p1Top.y - p1Base.y) * t1;
                    const y2 = p1Base.y + (p1Top.y - p1Base.y) * t2;
                    const x1_l = p1Base.x + (p1Top.x - p1Base.x) * t1 - w1 / 2;
                    const x1_r = p1Base.x + (p1Top.x - p1Base.x) * t1 + w1 / 2;
                    const x2_l = p1Base.x + (p1Top.x - p1Base.x) * t2 - w1 / 2;
                    const x2_r = p1Base.x + (p1Top.x - p1Base.x) * t2 + w1 / 2;

                    ctx.moveTo(x1_l, y1);
                    ctx.lineTo(x2_r, y2);
                    ctx.moveTo(x1_r, y1);
                    ctx.lineTo(x2_l, y2);
                    ctx.moveTo(x1_l, y1);
                    ctx.lineTo(x1_r, y1);
                }
                ctx.stroke();

                // 2. Draw Inner Pillar (Right Side relative to clockwise flow) - Clean metallic steel gray
                ctx.fillStyle = "#2c2c2e";
                ctx.strokeStyle = "#8e8e93";
                ctx.lineWidth = Math.max(1.5, 3 / p2Base.depth);
                ctx.beginPath();
                ctx.moveTo(p2Base.x - w2 / 2, p2Base.y);
                ctx.lineTo(p2Top.x - w2 / 2, p2Top.y);
                ctx.lineTo(p2Top.x + w2 / 2, p2Top.y);
                ctx.lineTo(p2Base.x + w2 / 2, p2Base.y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Realistic truss style cross-bracing details on Pillar 2
                ctx.beginPath();
                for (let s = 0; s < steps; s++) {
                    const t1 = s / steps;
                    const t2 = (s + 1) / steps;
                    const y1 = p2Base.y + (p2Top.y - p2Base.y) * t1;
                    const y2 = p2Base.y + (p2Top.y - p2Base.y) * t2;
                    const x1_l = p2Base.x + (p2Top.x - p2Base.x) * t1 - w2 / 2;
                    const x1_r = p2Base.x + (p2Top.x - p2Base.x) * t1 + w2 / 2;
                    const x2_l = p2Base.x + (p2Top.x - p2Base.x) * t2 - w2 / 2;
                    const x2_r = p2Base.x + (p2Top.x - p2Base.x) * t2 + w2 / 2;

                    ctx.moveTo(x1_l, y1);
                    ctx.lineTo(x2_r, y2);
                    ctx.moveTo(x1_r, y1);
                    ctx.lineTo(x2_l, y2);
                    ctx.moveTo(x1_l, y1);
                    ctx.lineTo(x1_r, y1);
                }
                ctx.stroke();

                // 3. Draw Gantry Crossbar Signboard (Sleek professional carbon/black finish)
                ctx.fillStyle = "#1e1e24";
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = Math.max(1.5, 3 / task.depth);

                ctx.beginPath();
                ctx.moveTo(p1Top.x, p1Top.y);
                ctx.lineTo(p2Top.x, p2Top.y);
                ctx.lineTo(p2TrussBot.x, p2TrussBot.y);
                ctx.lineTo(p1TrussBot.x, p1TrussBot.y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Professional red racing accent stripe at the bottom edge of the banner
                ctx.strokeStyle = "#e00000";
                ctx.lineWidth = Math.max(1, 2 / task.depth);
                ctx.beginPath();
                ctx.moveTo(p1TrussBot.x, p1TrussBot.y);
                ctx.lineTo(p2TrussBot.x, p2TrussBot.y);
                ctx.stroke();

                // Reset shadow blur before writing text (No ugly neon glow)
                ctx.shadowBlur = 0;
                ctx.shadowColor = "transparent";

                // 4. Draw readable text at the center of the gantry signboard
                const cx = (p1Top.x + p2Top.x + p2TrussBot.x + p1TrussBot.x) / 4;
                const cy = (p1Top.y + p2Top.y + p2TrussBot.y + p1TrussBot.y) / 4;
                const bh = Math.hypot(p1Top.x - p1TrussBot.x, p1Top.y - p1TrussBot.y);
                let angle = Math.atan2(p2Top.y - p1Top.y, p2Top.x - p1Top.x);
                // For spline-generated tracks (sharp and grand), the outer/inner walls are opposite
                // compared to the manual oval track, causing the text to draw upside down. Rotate by 180 deg to fix.
                if (track.type === 'sharp' || track.type === 'grand' || track.type === 'drift_arena') {
                    angle += Math.PI;
                }

                ctx.translate(cx, cy);
                ctx.rotate(angle);

                const fontSize = Math.max(4, bh * 0.55);
                ctx.font = `bold ${fontSize}px "Orbitron", sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";

                // Crisp readable white text
                ctx.fillStyle = "#ffffff";
                ctx.fillText(this.gantryText || "START / FINISH", 0, 0);

                ctx.restore();
            }
        });

        // 6. Draw Minimap (Top Right of current viewport)
        const mapW = 140;
        const mapH = 140;
        const mapX = width - mapW - 20;
        const mapY = yOffset + 20;

        // Calculate bounding box of the track
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        track.outerWall.forEach(pt => {
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y < minY) minY = pt.y;
            if (pt.y > maxY) maxY = pt.y;
        });

        const padding = 10;
        const innerW = mapW - padding * 2;
        const innerH = mapH - padding * 2;
        const trackW = maxX - minX;
        const trackH = maxY - minY;

        // Aspect ratio scaling
        const mapScale = Math.min(innerW / trackW, innerH / trackH);

        // Centering offsets
        const offsetX = mapX + padding + (innerW - trackW * mapScale) / 2;
        const offsetY = mapY + padding + (innerH - trackH * mapScale) / 2;

        ctx.save();
        
        // Draw minimap container (semi-transparent dark background, thin cyan/blue border)
        ctx.fillStyle = "rgba(10, 5, 25, 0.75)";
        ctx.strokeStyle = "#3498db";
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.fill();
        ctx.stroke();

        // Draw track outline (road center line representation)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i < track.outerWall.length; i++) {
            const o = track.outerWall[i];
            const inPt = track.innerWall[i];
            const cx = (o.x + inPt.x) / 2;
            const cy = (o.y + inPt.y) / 2;
            const tx = offsetX + (cx - minX) * mapScale;
            const ty = offsetY + (cy - minY) * mapScale;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.closePath();
        ctx.stroke();

        // Draw player and opponent/AI cars as color-coded dots
        cars.forEach(car => {
            const tx = offsetX + (car.x - minX) * mapScale;
            const ty = offsetY + (car.y - minY) * mapScale;

            ctx.save();
            ctx.fillStyle = car.color || "#ffffff";
            ctx.shadowColor = car.color || "#ffffff";
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        ctx.restore();
    }
}

// Global instance to expose the 3D renderer
const renderer3D = new Renderer3D();
