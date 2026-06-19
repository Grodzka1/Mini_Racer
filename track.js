// track.js
// Handles track geometry, checkpoints, start line, and AI pathfinding nodes.

function generateSplineTrack(controlPoints, width = 120, numPoints = 120) {
    const aiNodes = [];
    const outerWall = [];
    const innerWall = [];
    const checkpoints = [];

    // Catmull-Rom interpolation helper
    function getSplinePoint(p0, p1, p2, p3, t) {
        const t2 = t * t;
        const t3 = t2 * t;
        
        const x = 0.5 * ((2 * p1.x) +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
            
        const y = 0.5 * ((2 * p1.y) +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
            
        const z = 0.5 * ((2 * (p1.z || 0)) +
            (-(p0.z || 0) + (p2.z || 0)) * t +
            (2 * (p0.z || 0) - 5 * (p1.z || 0) + 4 * (p2.z || 0) - (p3.z || 0)) * t2 +
            (-(p0.z || 0) + 3 * (p1.z || 0) - 3 * (p2.z || 0) + (p3.z || 0)) * t3);

        return { x, y, z };
    }

    const n = controlPoints.length;
    // Generate center line (aiNodes) and compute z
    for (let i = 0; i < n; i++) {
        const p0 = controlPoints[(i - 1 + n) % n];
        const p1 = controlPoints[i];
        const p2 = controlPoints[(i + 1) % n];
        const p3 = controlPoints[(i + 2) % n];

        const steps = Math.floor(numPoints / n);
        for (let s = 0; s < steps; s++) {
            const t = s / steps;
            const pt = getSplinePoint(p0, p1, p2, p3, t);
            aiNodes.push(pt);
        }
    }

    // Now calculate normals for outer/inner walls
    const m = aiNodes.length;
    for (let i = 0; i < m; i++) {
        const curr = aiNodes[i];
        const next = aiNodes[(i + 1) % m];

        // Tangent vector
        const dx = next.x - curr.x;
        const dy = next.y - curr.y;
        const dist = Math.hypot(dx, dy);

        // Normal vector (pointing outwards relative to clockwise loop)
        const nx = -dy / dist;
        const ny = dx / dist;

        // Outer wall point (x, y, z)
        outerWall.push({
            x: curr.x + nx * (width / 2),
            y: curr.y + ny * (width / 2),
            z: curr.z
        });

        // Inner wall point (x, y, z)
        innerWall.push({
            x: curr.x - nx * (width / 2),
            y: curr.y - ny * (width / 2),
            z: curr.z
        });
    }

    function smoothPolygon(poly, iterations = 3) {
        let current = [...poly];
        const n = poly.length;
        for (let iter = 0; iter < iterations; iter++) {
            const next = [];
            for (let i = 0; i < n; i++) {
                const prevPt = current[(i - 1 + n) % n];
                const currPt = current[i];
                const nextPt = current[(i + 1) % n];
                
                next.push({
                    x: (prevPt.x + currPt.x * 2 + nextPt.x) / 4,
                    y: (prevPt.y + currPt.y * 2 + nextPt.y) / 4,
                    z: currPt.z !== undefined ? (prevPt.z + currPt.z * 2 + nextPt.z) / 4 : undefined
                });
            }
            current = next;
        }
        return current;
    }

    const smoothedOuter = smoothPolygon(outerWall, 3);
    const smoothedInner = smoothPolygon(innerWall, 3);

    for (let i = 0; i < m; i++) {
        outerWall[i].x = smoothedOuter[i].x;
        outerWall[i].y = smoothedOuter[i].y;
        outerWall[i].z = smoothedOuter[i].z;

        innerWall[i].x = smoothedInner[i].x;
        innerWall[i].y = smoothedInner[i].y;
        innerWall[i].z = smoothedInner[i].z;
    }

    // Generate checkpoints at regular intervals
    for (let i = 0; i < m; i++) {
        if (i % Math.floor(m / 12) === 0 || i === 0) {
            checkpoints.push({
                p1: { x: outerWall[i].x, y: outerWall[i].y },
                p2: { x: innerWall[i].x, y: innerWall[i].y }
            });
        }
    }

    // Explicitly set the startLine as the very first checkpoint
    const startLine = checkpoints[0];

    return {
        aiNodes,
        outerWall,
        innerWall,
        startLine,
        checkpoints,
        obstacles: []
    };
}



const nurburgringControlPoints = [
    { x: 220, y: 420, z: 0 },    // Start/Finish line (checkpoint 0)
    { x: 220, y: 260, z: 2 },    // Mid straightaway
    { x: 220, y: 220, z: 3 },    // Straight extended
    { x: 220, y: 180, z: 4 },    // Straight extended
    { x: 235, y: 140, z: 6 },    // Smooth T1 start
    { x: 270, y: 110, z: 10 },   // Smooth T1 apex
    { x: 330, y: 100, z: 15 },   // Hatzenbach start
    { x: 400, y: 100, z: 15 },   
    { x: 500, y: 115, z: 12 },   
    { x: 620, y: 90, z: 20 },    
    { x: 760, y: 90, z: 25 },    // Flugplatz
    { x: 900, y: 90, z: 15 },    // Schwedenkreuz
    { x: 1000, y: 110, z: 8 },   // Aremberg entry
    { x: 1060, y: 140, z: 0 },   // Aremberg intermediate
    { x: 1090, y: 200, z: -8 },  // Aremberg apex
    { x: 1085, y: 260, z: -10 }, // Aremberg exit curve
    { x: 1040, y: 310, z: -11 }, // Fuchsröhre entry
    { x: 980, y: 330, z: -12 },  // Fuchsröhre
    { x: 820, y: 330, z: -5 },   // Adenauer Forst
    { x: 660, y: 340, z: -15 },  // Kallenhard
    { x: 530, y: 370, z: -20 },  // Wehrseifen entry
    { x: 450, y: 410, z: -18 },  // Wehrseifen hairpin entry (shifted right)
    { x: 400, y: 470, z: -14 },  // Wehrseifen hairpin apex 1 (shifted right)
    { x: 390, y: 530, z: -10 },  // Wehrseifen hairpin apex 2 (shifted right)
    { x: 430, y: 580, z: 0 },    // Wehrseifen exit curve (shifted right)
    { x: 490, y: 590, z: 10 },   // Wehrseifen exit (shifted right)
    { x: 580, y: 550, z: 15 },   // Breidscheid
    { x: 740, y: 520, z: 25 },   // Bergwerk
    { x: 880, y: 510, z: 35 },   // Kesselchen
    { x: 980, y: 510, z: 30 },   // Mutkurve
    { x: 1050, y: 540, z: 38 },  // Karussell entry
    { x: 1080, y: 600, z: 34 },  // Karussell apex 1
    { x: 1060, y: 660, z: 26 },  // Karussell apex 2
    { x: 990, y: 700, z: 18 },   
    { x: 880, y: 720, z: 12 },   // Hohe Acht entry
    { x: 810, y: 720, z: 8 },    // Hohe Acht
    { x: 660, y: 710, z: 2 },    // Brünnchen
    { x: 520, y: 700, z: 0 },    // Pflanzgarten
    { x: 380, y: 710, z: 0 },    // Schwalbenschwanz
    { x: 280, y: 700, z: 0 },    // Galgenkopf start
    { x: 235, y: 650, z: 0 },    // Galgenkopf apex
    { x: 220, y: 580, z: 0 },    // Döttinger Höhe entry
    { x: 220, y: 520, z: 0 }     // Döttinger Höhe
];

const sharpControlPoints = [
    { x: 220, y: 420, z: 0 },    // Start/Finish line
    { x: 220, y: 280, z: 1 },    // North straight
    { x: 250, y: 150, z: 4 },    // Turn 1 (Sharp Right)
    { x: 320, y: 120, z: 6 },
    { x: 420, y: 150, z: 8 },    // Chicane entry
    { x: 480, y: 260, z: 2 },    // Chicane apex 1 (Left)
    { x: 580, y: 260, z: -2 },   // Chicane apex 2 (Right)
    { x: 700, y: 140, z: 5 },    // Loop entry
    { x: 820, y: 120, z: 8 },
    { x: 920, y: 150, z: 10 },   // Loop apex
    { x: 960, y: 250, z: 5 },
    { x: 920, y: 350, z: 0 },    // Loop exit
    { x: 800, y: 380, z: -5 },   // Technical section
    { x: 680, y: 450, z: -8 },
    { x: 740, y: 550, z: -4 },
    { x: 860, y: 580, z: 0 },    // Hairpin entry
    { x: 950, y: 640, z: 4 },    // Hairpin apex 1
    { x: 970, y: 700, z: 6 },    // Hairpin apex 2
    { x: 910, y: 750, z: 4 },    // Hairpin exit curve
    { x: 740, y: 730, z: 0 },    // Exit hairpin
    { x: 580, y: 640, z: -2 },   // Slalom 1
    { x: 440, y: 720, z: -5 },   // Slalom 2
    { x: 320, y: 660, z: -2 },   // Slalom 3
    { x: 240, y: 580, z: 0 },    // Final turn entry
    { x: 220, y: 520, z: 0 }     // Final turn exit
];

const TRACK_CONFIGS = {
    oval: {
        name: "Simple Oval",
        description: "Easy beginner track with wide corners and a smooth layout.",
        aiNodes: [
            { x: 200, y: 400 }, { x: 253, y: 287 }, { x: 400, y: 205 }, { x: 600, y: 175 },
            { x: 800, y: 205 }, { x: 946, y: 287 }, { x: 1000, y: 400 }, { x: 946, y: 512 },
            { x: 800, y: 595 }, { x: 600, y: 625 }, { x: 400, y: 595 }, { x: 253, y: 512 }
        ],
        outerWall: [
            { x: 100, y: 400 }, { x: 167, y: 250 }, { x: 350, y: 140 }, { x: 600, y: 100 },
            { x: 850, y: 140 }, { x: 1033, y: 250 }, { x: 1100, y: 400 }, { x: 1033, y: 550 },
            { x: 850, y: 660 }, { x: 600, y: 700 }, { x: 350, y: 660 }, { x: 167, y: 550 }
        ],
        innerWall: [
            { x: 300, y: 400 }, { x: 340, y: 325 }, { x: 450, y: 270 }, { x: 600, y: 250 },
            { x: 750, y: 270 }, { x: 860, y: 325 }, { x: 900, y: 400 }, { x: 860, y: 475 },
            { x: 750, y: 530 }, { x: 600, y: 550 }, { x: 450, y: 530 }, { x: 340, y: 475 }
        ],
        startLine: { p1: { x: 100, y: 400 }, p2: { x: 300, y: 400 } },
        checkpoints: [
            { p1: { x: 100, y: 400 }, p2: { x: 300, y: 400 } },
            { p1: { x: 167, y: 250 }, p2: { x: 340, y: 325 } },
            { p1: { x: 350, y: 140 }, p2: { x: 450, y: 270 } },
            { p1: { x: 600, y: 100 }, p2: { x: 600, y: 250 } },
            { p1: { x: 850, y: 140 }, p2: { x: 750, y: 270 } },
            { p1: { x: 1033, y: 250 }, p2: { x: 860, y: 325 } },
            { p1: { x: 1100, y: 400 }, p2: { x: 900, y: 400 } },
            { p1: { x: 1033, y: 550 }, p2: { x: 860, y: 475 } },
            { p1: { x: 850, y: 660 }, p2: { x: 750, y: 530 } },
            { p1: { x: 600, y: 700 }, p2: { x: 600, y: 550 } },
            { p1: { x: 350, y: 660 }, p2: { x: 450, y: 530 } },
            { p1: { x: 167, y: 550 }, p2: { x: 340, y: 475 } }
        ],
        obstacles: []
    },
    sharp: Object.assign({
        name: "Sharp Turns",
        description: "A highly technical circuit featuring sharp turns, quick chicanes, and direction changes."
    }, generateSplineTrack(sharpControlPoints, 105, 150)),
    grand: Object.assign({
        name: "Nürburgring Inspired Circuit",
        description: "A legendary, long flowing circuit with challenging elevations, fast sweepers, and technical corners."
    }, generateSplineTrack(nurburgringControlPoints, 105, 258)),
    drift_arena: Object.assign(generateSplineTrack([
        { x: 180, y: 460, z: 0 },    // Start/Finish line (left straight)
        { x: 180, y: 340, z: 0 },    // Left straight going up
        { x: 300, y: 180, z: 0 },    // Top-left outer curve
        { x: 600, y: 320, z: 0 },    // Center neck top (slight pinch)
        { x: 900, y: 180, z: 0 },    // Top-right outer curve
        { x: 1020, y: 400, z: 0 },   // Right hairpin apex (circular)
        { x: 900, y: 620, z: 0 },    // Bottom-right outer curve
        { x: 600, y: 480, z: 0 },    // Center neck bottom (slight pinch)
        { x: 300, y: 620, z: 0 },    // Bottom-left outer curve
        { x: 180, y: 560, z: 0 }     // Rejoins left straight
    ], 160, 120), {
        name: "Drift Arena",
        description: "A professional drift park featuring a smooth peanut-loop layout, two large drift bowls, and transitions.",
        obstacles: []
    })
};

class Track {
    constructor(type = 'oval') {
        const config = TRACK_CONFIGS[type] || TRACK_CONFIGS.oval;
        this.type = type;
        this.name = config.name;
        this.width = 1200;
        this.height = 800;

        this.aiNodes = config.aiNodes;
        this.outerWall = config.outerWall;
        this.innerWall = config.innerWall;
        this.startLine = config.startLine;
        this.checkpoints = config.checkpoints;
        this.obstacles = config.obstacles || [];
    }

    draw(ctx) {
        // Draw Grass (base color for entire track canvas)
        ctx.fillStyle = "#051d11";
        ctx.fillRect(0, 0, this.width, this.height);

        // Draw Road (outer track wall filled with dark asphalt color)
        ctx.fillStyle = "#1b1822";
        ctx.beginPath();
        ctx.moveTo(this.outerWall[0].x, this.outerWall[0].y);
        for (let i = 1; i < this.outerWall.length; i++) {
            ctx.lineTo(this.outerWall[i].x, this.outerWall[i].y);
        }
        ctx.closePath();
        ctx.fill();

        // Draw Grass Island (inner wall filled back with grass color)
        ctx.fillStyle = "#051d11";
        ctx.beginPath();
        ctx.moveTo(this.innerWall[0].x, this.innerWall[0].y);
        for (let i = 1; i < this.innerWall.length; i++) {
            ctx.lineTo(this.innerWall[i].x, this.innerWall[i].y);
        }
        ctx.closePath();
        ctx.fill();

        // Draw grid lines for a retro arcade feel
        ctx.strokeStyle = "rgba(0, 240, 255, 0.04)";
        ctx.lineWidth = 1;
        const gridGap = 40;
        for (let x = 0; x < this.width; x += gridGap) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }
        for (let y = 0; y < this.height; y += gridGap) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }

        // Draw outer track wall (neon blue glowing)
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 15;
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(this.outerWall[0].x, this.outerWall[0].y);
        for (let i = 1; i < this.outerWall.length; i++) {
            ctx.lineTo(this.outerWall[i].x, this.outerWall[i].y);
        }
        ctx.closePath();
        ctx.stroke();

        // Draw inner track wall (neon magenta glowing)
        ctx.shadowColor = "#ff007f";
        ctx.shadowBlur = 15;
        ctx.strokeStyle = "#ff007f";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(this.innerWall[0].x, this.innerWall[0].y);
        for (let i = 1; i < this.innerWall.length; i++) {
            ctx.lineTo(this.innerWall[i].x, this.innerWall[i].y);
        }
        ctx.closePath();
        ctx.stroke();

        // Draw Obstacles
        this.obstacles.forEach(obs => {
            ctx.shadowColor = "#ffaa00";
            ctx.shadowBlur = 15;
            ctx.fillStyle = "#ffaa00";
            ctx.beginPath();
            ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Inner detail for obstacle
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "#000";
            ctx.lineWidth = 3;
            ctx.stroke();
        });

        // Reset shadow for performance on other elements
        ctx.shadowBlur = 0;

        // Draw Start/Finish Line (checkered neon pattern)
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(this.startLine.p1.x, this.startLine.p1.y);
        ctx.lineTo(this.startLine.p2.x, this.startLine.p2.y);
        ctx.stroke();

        // Add checkered markings along the start line
        const steps = 10;
        const dx = (this.startLine.p2.x - this.startLine.p1.x) / steps;
        const dy = (this.startLine.p2.y - this.startLine.p1.y) / steps;
        for (let i = 0; i < steps; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "transparent";
            if (i % 2 === 0) {
                ctx.fillRect(
                    this.startLine.p1.x + dx * i - 5,
                    this.startLine.p1.y + dy * i - 5,
                    10,
                    10
                );
            }
        }
    }
}
