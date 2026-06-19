// car.js
// Handles car physics, inputs, AI navigation, drifting mechanics, and track collisions.

const CAR_TYPES = {
    fast: {
        name: "Fast Car",
        maxSpeed: 5.8,
        acceleration: 0.09,
        steerAngle: 0.020, // Slightly reduced from 0.024 to make steering smoother and less twitchy
        weight: 0.8,
        color: "#00f0ff"
    },
    heavy: {
        name: "Heavy Car",
        maxSpeed: 3.8,
        acceleration: 0.16,
        steerAngle: 0.042,
        weight: 1.6,
        color: "#ffcc00"
    },
    balanced: {
        name: "Balanced Car",
        maxSpeed: 4.2, // Slightly reduced from 4.6 for better control
        acceleration: 0.12,
        steerAngle: 0.032,
        weight: 1.0,
        color: "#00ff66"
    }
};

const DRIFT_CAR_TYPES = {
    beginner: {
        name: "Beginner Drift Car",
        maxSpeed: 4.2,
        acceleration: 0.13,
        steerAngle: 0.040,
        weight: 1.1,
        color: "#ffcc00",
        driftGrip: 0.80,
        driftAngle: 0.18, // increased from 0.08
        driftScoreMultiplier: 1.5, // increased from 1.0
        driftRecovery: 0.14 // lower recovery for longer slides
    },
    street: {
        name: "Street Drift Car",
        maxSpeed: 5.0,
        acceleration: 0.11,
        steerAngle: 0.038,
        weight: 1.0,
        color: "#00ff66",
        driftGrip: 0.60,
        driftAngle: 0.28, // increased from 0.16
        driftScoreMultiplier: 2.5, // increased from 1.8
        driftRecovery: 0.09 // lower recovery
    },
    pro: {
        name: "Pro Drift Car",
        maxSpeed: 5.6,
        acceleration: 0.10,
        steerAngle: 0.035,
        weight: 0.9,
        color: "#00f0ff",
        driftGrip: 0.40,
        driftAngle: 0.38, // increased from 0.26
        driftScoreMultiplier: 4.2, // increased from 2.8
        driftRecovery: 0.05 // low recovery (slides sideways the most)
    }
};

const AI_DIFFICULTIES = {
    easy: {
        maxSpeedMult: 0.8,
        accelMult: 0.7,
        steerPrecision: 0.08,
        mistakeChance: 0.02,
        rubberBandForce: 0.15
    },
    normal: {
        maxSpeedMult: 0.95,
        accelMult: 0.9,
        steerPrecision: 0.04,
        mistakeChance: 0.01,
        rubberBandForce: 0.1
    },
    hard: {
        maxSpeedMult: 1.1,
        accelMult: 1.1,
        steerPrecision: 0.01,
        mistakeChance: 0.002,
        rubberBandForce: 0.05
    }
};

class Car {
    constructor(x, y, angle, color, controls, isAI = false, type = 'balanced', difficulty = 'normal') {
        this.x = x;
        this.y = y;
        this.angle = angle; // in radians
        this.moveAngle = angle; // actual movement direction, used for drift/slip physics
        this.color = color;
        this.controls = controls; // e.g., { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }
        this.isAI = isAI;
        this.type = type;
        this.difficulty = difficulty;
        this.driftScore = 0; // Initialize drift score

        // Stats from car type
        const isDriftCar = (type === 'beginner' || type === 'street' || type === 'pro');
        const stats = isDriftCar ? DRIFT_CAR_TYPES[type] : CAR_TYPES[type];
        const aiStats = AI_DIFFICULTIES[difficulty];

        // Physics properties
        this.width = 18;
        this.height = 36;
        this.speed = 0;
        
        const baseMaxSpeed = isAI ? 4.0 : stats.maxSpeed;
        this.maxSpeed = isAI ? baseMaxSpeed * aiStats.maxSpeedMult : stats.maxSpeed;
        this.baseMaxSpeed = this.maxSpeed; // Store for rubber-banding

        this.acceleration = isAI ? stats.acceleration * aiStats.accelMult : stats.acceleration;
        this.deceleration = 0.08;
        this.friction = 0.04;
        this.steerAngle = stats.steerAngle;
        this.weight = stats.weight;
        
        // Drifting parameters (scaled differently by class to keep Heavy stable, Balanced easy, and Fast manageable)
        if (isDriftCar) {
            this.driftGrip = stats.driftGrip;
            this.driftAngle = stats.driftAngle;
            this.driftScoreMultiplier = stats.driftScoreMultiplier;
            this.driftRecovery = stats.driftRecovery;
            
            // Drift cars slip much easier
            this.driftThreshold = 2.5;
        } else {
            this.driftGrip = 1.0;
            this.driftAngle = 0.0;
            this.driftScoreMultiplier = 1.0;
            this.driftRecovery = 1.0;

            if (type === 'heavy') {
                this.driftThreshold = 3.5 * this.weight; // Remains 5.6 (never drifts under normal 3.8 speed)
            } else if (type === 'balanced') {
                this.driftThreshold = 4.0; // Higher threshold (slides less)
            } else {
                this.driftThreshold = 4.8; // High threshold (only slides at very high speeds)
            }
        }
        this.isDrifting = false;
        
        // For line intersection / collision (reduced from 15 for a tighter, more precise hitbox)
        this.radius = 10;

        // State & Progress
        this.currentCheckpoint = 0;
        this.lap = 1;
        this.finished = false;
        this.finishedTime = null;
        this.driftTrail = []; // keeps recent drift mark positions

        // AI properties
        this.targetNodeIndex = 0;
        this.aiStuckTime = 0;
        this.mistakeTimer = 0;
        this.mistakeOffset = 0;
        this.recoveringFromWall = 0;

        // Position safety history
        this.lastSafeX = x;
        this.lastSafeY = y;
        this.prevX = x;
        this.prevY = y;
        this.collisionCooldown = 0;
    }

    update(keys, track, playerCar = null, dt = 1.0) {
        if (this.collisionCooldown > 0) {
            this.collisionCooldown -= dt;
        }

        if (this.finished) {
            // Decelerate to stop if crossed the line
            this.speed -= this.friction * 2 * dt;
            if (this.speed < 0) this.speed = 0;
            this.move(dt);
            return;
        }

        // Store lastSafeX and lastSafeY before applying new movement, only if currently inside track
        const insideOuterBefore = this.isPointInPolygon(this.x, this.y, track.outerWall);
        const insideInnerBefore = this.isPointInPolygon(this.x, this.y, track.innerWall);
        const isCurrentlySafe = insideOuterBefore !== insideInnerBefore;

        if (isCurrentlySafe && !isNaN(this.x) && !isNaN(this.y) && isFinite(this.x) && isFinite(this.y)) {
            this.lastSafeX = this.x;
            this.lastSafeY = this.y;
        }

        if (this.isAI) {
            this.updateAI(track, playerCar, dt);
        } else {
            this.updatePlayer(keys, dt);
        }

        // Save prevX and prevY right before movement
        this.prevX = this.x;
        this.prevY = this.y;

        this.move(dt);
        this.handleDrifting();
        
        // Increment drift score when drifting
        if (this.isDrifting && !this.finished) {
            const multiplier = this.driftScoreMultiplier || 1.0;
            this.driftScore += Math.floor(Math.abs(this.speed) * multiplier);
        }
        
        this.checkCheckpoints(track);
        this.handleWallCollisions(track);
        this.handleObstacleCollisions(track);

        // Safety checks for NaN or Infinity
        if (isNaN(this.x) || isNaN(this.y) || !isFinite(this.x) || !isFinite(this.y)) {
            console.warn(`[Teleport Prevented] NaN/Infinity position detected (${this.x}, ${this.y}). Restoring to lastSafe (${this.lastSafeX}, ${this.lastSafeY})`);
            this.x = this.lastSafeX;
            this.y = this.lastSafeY;
            this.speed = 0;
        }

        // Jump protection: if the car moves more than 60 pixels in a single frame, restore lastSafe
        const totalCorrection = Math.hypot(this.x - this.lastSafeX, this.y - this.lastSafeY);
        if (totalCorrection > 60) {
            console.warn(`[Teleport Prevented] Jump of ${totalCorrection.toFixed(2)}px detected. Restoring to lastSafe (${this.lastSafeX}, ${this.lastSafeY})`);
            this.x = this.lastSafeX;
            this.y = this.lastSafeY;
            this.speed = 0;
        }

        // Map boundary clamp and track safety check
        const insideOuterAfter = this.isPointInPolygon(this.x, this.y, track.outerWall);
        const insideInnerAfter = this.isPointInPolygon(this.x, this.y, track.innerWall);
        const isInsideTrack = insideOuterAfter !== insideInnerAfter;

        if (!isInsideTrack) {
            this.x = this.lastSafeX;
            this.y = this.lastSafeY;
            this.speed = 0;
        }
    }

    handleObstacleCollisions(track) {
        if (!track.obstacles) return;

        track.obstacles.forEach(obs => {
            const dist = Math.hypot(this.x - obs.x, this.y - obs.y);
            const minDist = this.radius + obs.radius;

            if (dist < minDist) {
                // Prevent division by zero
                if (dist < 0.01) return;

                const nx = (this.x - obs.x) / dist;
                const ny = (this.y - obs.y) / dist;

                const targetX = obs.x + nx * minDist;
                const targetY = obs.y + ny * minDist;

                const corrX = targetX - this.x;
                const corrY = targetY - this.y;
                const corrDist = Math.hypot(corrX, corrY);

                // Revert to lastSafe position if obstacle correction is too large
                if (corrDist > this.radius * 2.0) {
                    console.warn(`[Teleport Prevented] Obstacle collision correction too large: ${corrDist.toFixed(2)}px. Reverting to lastSafe.`);
                    this.x = this.lastSafeX;
                    this.y = this.lastSafeY;
                    this.speed = 0;
                    return;
                }

                // Limit push-back distance per frame to prevent jumping
                const maxPush = 8;
                if (corrDist > maxPush) {
                    this.x += (corrX / corrDist) * maxPush;
                    this.y += (corrY / corrDist) * maxPush;
                } else {
                    this.x = targetX;
                    this.y = targetY;
                }

                // Penalize speed only if moving forward (reduced penalty/stronger resistance for heavier cars)
                if (this.speed > 0) {
                    this.speed = -this.speed * (0.4 - this.weight * 0.1);
                }
                this.spawnSparks = true;
            }
        });
    }

    updatePlayer(keys, dt = 1.0) {
        // Accelerate
        if (keys[this.controls.up]) {
            this.speed += this.acceleration * dt;
            if (this.speed > this.maxSpeed) this.speed = this.maxSpeed;
        }
        // Brake / Reverse
        else if (keys[this.controls.down]) {
            this.speed -= this.acceleration * dt;
            if (this.speed < -this.maxSpeed / 2) this.speed = -this.maxSpeed / 2;
        }
        // Friction / Natural deceleration
        else {
            if (this.speed > 0) this.speed -= this.friction * dt;
            else if (this.speed < 0) this.speed += this.friction * dt;
            if (Math.abs(this.speed) < this.friction * dt) this.speed = 0;
        }

        // Steer (only if moving)
        if (this.speed !== 0) {
            const currentSteer = this.steerAngle * (this.speed > 0 ? 1 : -1) * dt;
            if (keys[this.controls.left]) {
                this.angle -= currentSteer;
            }
            if (keys[this.controls.right]) {
                this.angle += currentSteer;
            }
        }
    }

    updateAI(track, playerCar = null, dt = 1.0) {
        const aiStats = AI_DIFFICULTIES[this.difficulty];

        // Path following: Find vector to target node
        const target = track.aiNodes[this.targetNodeIndex];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const distToTarget = Math.hypot(dx, dy);

        // Advance to next node if close enough
        if (distToTarget < 60) {
            this.targetNodeIndex = (this.targetNodeIndex + 1) % track.aiNodes.length;
        }

        // 1. Rubber-banding system
        if (playerCar) {
            const distToPlayer = Math.hypot(this.x - playerCar.x, this.y - playerCar.y);
            // If AI is far ahead, slow down. If far behind, speed up.
            const distanceFactor = (distToPlayer - 300) / 1000; // Positive if AI ahead, negative if behind
            const rubberBandEffect = Math.max(-0.2, Math.min(0.2, distanceFactor * aiStats.rubberBandForce));
            this.maxSpeed = this.baseMaxSpeed * (1 - rubberBandEffect);
        }

        // 2. Mistake System
        if (this.mistakeTimer > 0) {
            this.mistakeTimer -= dt;
        } else if (Math.random() < aiStats.mistakeChance) {
            this.mistakeTimer = 60 + Math.random() * 60; // Mistake lasts 1-2 seconds
            this.mistakeOffset = (Math.random() - 0.5) * 0.5; // Random steering offset
        }

        // 3. Wall Recovery Logic
        let targetAngle = Math.atan2(dy, dx);
        if (this.recoveringFromWall > 0) {
            this.recoveringFromWall -= dt;
            // Blend target angle with normal pointing away from wall
            const normalAngle = Math.atan2(this.recoveryNormalY, this.recoveryNormalX);
            targetAngle = targetAngle * 0.7 + normalAngle * 0.3;
        }

        // Apply mistake offset
        if (this.mistakeTimer > 0) {
            targetAngle += this.mistakeOffset;
        }

        let angleDiff = targetAngle - this.angle;
        angleDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff));

        // AI Steering - Smooth proportional steering to eliminate twitching and ensure smooth line tracking
        if (Math.abs(angleDiff) > aiStats.steerPrecision) {
            const steerStrength = Math.min(1.0, Math.abs(angleDiff) / 0.25);
            this.angle += Math.sign(angleDiff) * this.steerAngle * steerStrength * dt;
        }

        // AI Acceleration / Braking
        const turnIntensity = Math.abs(angleDiff);
        let targetSpeed = turnIntensity > 0.4 ? this.maxSpeed * 0.5 : this.maxSpeed;
        
        // Mistake: unnecessarily reduce speed
        if (this.mistakeTimer > 0 && Math.random() < 0.1) {
            targetSpeed *= 0.7;
        }

        if (this.speed < targetSpeed) {
            this.speed += this.acceleration * 0.8 * dt;
        } else {
            this.speed -= this.deceleration * dt;
        }

        // Stuck recovery
        if (Math.abs(this.speed) < 0.2) {
            this.aiStuckTime += dt;
            if (this.aiStuckTime > 120) {
                this.speed = -1.5;
                this.angle += 0.3 * dt;
                if (this.aiStuckTime > 180) {
                    this.aiStuckTime = 0;
                }
            }
        } else {
            this.aiStuckTime = 0;
        }
    }

    move(dt = 1.0) {
        // If drifting/sliding, the actual direction of motion lags/slides behind the car's heading (understeer/oversteer)
        if (this.isDrifting && !this.isAI) { // Only human players experience drift slip; AI moves exactly where it points
            let driftResponse = 0.05 * this.weight; // Heavy Car defaults to 0.08
            if (this.type === 'balanced') {
                driftResponse = 0.16; // Snaps back very quickly, almost zero slide
            } else if (this.type === 'fast') {
                driftResponse = 0.09; // Realignment is faster, sliding is controlled
            }
            // Drift cars specific physics
            if (this.type === 'beginner' || this.type === 'street' || this.type === 'pro') {
                driftResponse = this.driftRecovery;
            }
            let diff = this.angle - this.moveAngle;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            
            // Limit maximum slip angle to driftAngle for drift cars to prevent spin-outs and keep visual sliding
            if (this.type === 'beginner' || this.type === 'street' || this.type === 'pro') {
                const maxSlip = this.driftAngle;
                if (Math.abs(diff) > maxSlip) {
                    diff = Math.sign(diff) * maxSlip;
                    this.angle = this.moveAngle + diff; // clamp car visual heading within safe drift slip limit
                }
            }

            this.moveAngle += diff * driftResponse * dt;
        } else {
            this.moveAngle = this.angle;
        }

        this.x += Math.cos(this.moveAngle) * this.speed * dt;
        this.y += Math.sin(this.moveAngle) * this.speed * dt;
    }

    handleDrifting() {
        // Drifting triggers when speed is high and turning
        // For simplicity: if speed is high, and a turn is active, mark drift
        const speedRatio = Math.abs(this.speed) / this.maxSpeed;
        
        // We will activate drift marks and particles when speed is above threshold
        if (speedRatio > 0.45 && Math.abs(this.speed) > this.driftThreshold) {
            this.isDrifting = true;
            // Record tire track position
            const rearLeftX = this.x - Math.cos(this.angle) * (this.height / 2) + Math.sin(this.angle) * (this.width / 3);
            const rearLeftY = this.y - Math.sin(this.angle) * (this.height / 2) - Math.cos(this.angle) * (this.width / 3);
            const rearRightX = this.x - Math.cos(this.angle) * (this.height / 2) - Math.sin(this.angle) * (this.width / 3);
            const rearRightY = this.y - Math.sin(this.angle) * (this.height / 2) + Math.cos(this.angle) * (this.width / 3);
            
            this.driftTrail.push({ x1: rearLeftX, y1: rearLeftY, x2: rearRightX, y2: rearRightY, alpha: 1.0 });
            if (this.driftTrail.length > 150) {
                this.driftTrail.shift();
            }
        } else {
            this.isDrifting = false;
        }
    }

    checkCheckpoints(track) {
        // Determine line segment of checkpoint
        const nextCPIndex = (this.currentCheckpoint + 1) % track.checkpoints.length;
        const checkpoint = track.checkpoints[nextCPIndex];

        // Check intersection of car front-to-back line or simple proximity
        const p1 = checkpoint.p1;
        const p2 = checkpoint.p2;

        if (this.lineCircleIntersection(p1, p2, { x: this.x, y: this.y }, this.radius)) {
            this.currentCheckpoint = nextCPIndex;
            
            // If crossed start/finish checkpoint (index 0)
            if (this.currentCheckpoint === 0) {
                const isDrift = (typeof twoDMode !== 'undefined' && twoDMode === 'drift');
                if (isDrift) {
                    this.lap++;
                } else {
                    if (this.lap < 3) {
                        this.lap++;
                    } else {
                        this.finished = true;
                        this.finishedTime = Date.now();
                    }
                }
            }
        }
    }

    lineCircleIntersection(p1, p2, circle, r) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        const u = ((circle.x - p1.x) * dx + (circle.y - p1.y) * dy) / (len * len);
        
        // Clamp to segment length
        const clampedU = Math.max(0, Math.min(1, u));
        const closestX = p1.x + clampedU * dx;
        const closestY = p1.y + clampedU * dy;
        
        const dist = Math.hypot(circle.x - closestX, circle.y - closestY);
        return dist < r;
    }

    lineSegmentsIntersect(p1, p2, p3, p4) {
        const det = (p2.x - p1.x) * (p4.y - p3.y) - (p4.x - p3.x) * (p2.y - p1.y);
        if (det === 0) return false;
        
        const lambda = ((p4.y - p3.y) * (p4.x - p1.x) + (p3.x - p4.x) * (p4.y - p1.y)) / det;
        const gamma = ((p1.y - p2.y) * (p4.x - p1.x) + (p2.x - p1.x) * (p4.y - p1.y)) / det;
        
        return (0 <= lambda && lambda <= 1) && (0 <= gamma && gamma <= 1);
    }

    isPointInPolygon(x, y, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;
            
            const intersect = ((yi > y) !== (yj > y))
                && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    handleWallCollisions(track) {
        // Check collision against inner and outer walls
        this.checkWall(track.outerWall, true);
        this.checkWall(track.innerWall, false);
    }

    checkWall(wall, isOuter) {
        if (this.collisionCooldown > 0) return;

        // 1. Continuous Collision Detection (CCD)
        const carPathStart = { x: this.prevX, y: this.prevY };
        const carPathEnd = { x: this.x, y: this.y };

        for (let i = 0; i < wall.length; i++) {
            const p1 = wall[i];
            const p2 = wall[(i + 1) % wall.length];

            if (this.lineSegmentsIntersect(carPathStart, carPathEnd, p1, p2)) {
                this.x = this.prevX;
                this.y = this.prevY;
                this.speed *= 0.75;
                this.collisionCooldown = 5;
                this.spawnSparks = true;
                return;
            }
        }

        // 2. Regular proximity collision check against segments
        for (let i = 0; i < wall.length; i++) {
            const p1 = wall[i];
            const p2 = wall[(i + 1) % wall.length];
            
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const lenSq = dx * dx + dy * dy;
            if (lenSq === 0) continue;

            const u = ((this.x - p1.x) * dx + (this.y - p1.y) * dy) / lenSq;
            const clampedU = Math.max(0, Math.min(1, u));
            const closestX = p1.x + clampedU * dx;
            const closestY = p1.y + clampedU * dy;
            
            const dist = Math.hypot(this.x - closestX, this.y - closestY);
            
            if (dist < this.radius) {
                this.x = this.prevX;
                this.y = this.prevY;
                this.speed *= 0.75;
                this.collisionCooldown = 5;
                this.spawnSparks = true;

                // AI Wall Recovery trigger
                if (this.isAI) {
                    this.recoveringFromWall = 25;
                    const len = Math.sqrt(lenSq);
                    const nix = len >= 0.01 ? -dy / len : 0;
                    const niy = len >= 0.01 ? dx / len : 0;
                    this.recoveryNormalX = isOuter ? nix : -nix;
                    this.recoveryNormalY = isOuter ? niy : -niy;
                }
                return;
            }
        }

        // 3. Extra corner checks against vertices
        for (let i = 0; i < wall.length; i++) {
            const pt = wall[i];
            const dist = Math.hypot(this.x - pt.x, this.y - pt.y);
            if (dist < this.radius) {
                this.x = this.prevX;
                this.y = this.prevY;
                this.speed *= 0.75;
                this.collisionCooldown = 5;
                this.spawnSparks = true;
                return;
            }
        }
    }

    draw(ctx) {
        // Draw drift trails
        ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
        ctx.lineWidth = 2.5;
        for (let i = 0; i < this.driftTrail.length; i++) {
            const trail = this.driftTrail[i];
            ctx.beginPath();
            ctx.moveTo(trail.x1, trail.y1);
            ctx.lineTo(trail.x2, trail.y2);
            ctx.stroke();
        }

        // Draw car body with rotation
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2);

        // Neon shadow styling for the car
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 12;

        // Draw car chassis
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

        // Draw wheels
        ctx.fillStyle = "#111111";
        ctx.shadowBlur = 0; // Disable shadow for wheels
        ctx.fillRect(-this.width / 2 - 2, -this.height / 3, 2, 8); // Front Left
        ctx.fillRect(this.width / 2, -this.height / 3, 2, 8);  // Front Right
        ctx.fillRect(-this.width / 2 - 2, this.height / 4, 2, 8);  // Rear Left
        ctx.fillRect(this.width / 2, this.height / 4, 2, 8);   // Rear Right

        // Draw front windshield (glow effect)
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.fillRect(-this.width / 3, -this.height / 6, (this.width * 2) / 3, this.height / 6);

        ctx.restore();
    }
}
