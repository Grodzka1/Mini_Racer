// track.js
// Handles track geometry, checkpoints, start line, and AI pathfinding nodes.

const TRACK_CONFIGS = {
    oval: {
        name: "Simple Oval",
        description: "Easy beginner track with wide corners and a smooth layout.",
        aiNodes: [
            { x: 150, y: 350 }, { x: 150, y: 180 }, { x: 300, y: 100 }, { x: 600, y: 100 },
            { x: 900, y: 100 }, { x: 1050, y: 180 }, { x: 1050, y: 400 }, { x: 1050, y: 620 },
            { x: 900, y: 700 }, { x: 600, y: 700 }, { x: 300, y: 700 }, { x: 150, y: 620 }
        ],
        outerWall: [
            { x: 50, y: 600 }, { x: 50, y: 200 }, { x: 200, y: 50 }, { x: 600, y: 50 },
            { x: 1000, y: 50 }, { x: 1150, y: 200 }, { x: 1150, y: 600 }, { x: 1000, y: 750 },
            { x: 600, y: 750 }, { x: 200, y: 750 }
        ],
        innerWall: [
            { x: 250, y: 550 }, { x: 250, y: 250 }, { x: 350, y: 180 }, { x: 600, y: 180 },
            { x: 850, y: 180 }, { x: 950, y: 250 }, { x: 950, y: 550 }, { x: 850, y: 620 },
            { x: 600, y: 620 }, { x: 350, y: 620 }
        ],
        startLine: { p1: { x: 50, y: 400 }, p2: { x: 250, y: 400 } },
        checkpoints: [
            { p1: { x: 50, y: 400 }, p2: { x: 250, y: 400 } },
            { p1: { x: 200, y: 50 }, p2: { x: 350, y: 180 } },
            { p1: { x: 600, y: 50 }, p2: { x: 600, y: 180 } },
            { p1: { x: 1000, y: 50 }, p2: { x: 850, y: 180 } },
            { p1: { x: 1150, y: 400 }, p2: { x: 950, y: 400 } },
            { p1: { x: 1000, y: 750 }, p2: { x: 850, y: 620 } },
            { p1: { x: 600, y: 750 }, p2: { x: 600, y: 620 } },
            { p1: { x: 200, y: 750 }, p2: { x: 350, y: 620 } }
        ],
        obstacles: []
    },
    sharp: {
        name: "Sharp Turns",
        description: "Technical grid circuit with sharp 90-degree turns and long straights.",
        aiNodes: [
            { x: 150, y: 400 }, { x: 150, y: 200 }, { x: 150, y: 100 }, { x: 300, y: 100 },
            { x: 500, y: 100 }, { x: 500, y: 300 }, { x: 650, y: 300 }, { x: 850, y: 300 },
            { x: 850, y: 100 }, { x: 950, y: 100 }, { x: 1050, y: 100 }, { x: 1050, y: 400 },
            { x: 1050, y: 700 }, { x: 900, y: 700 }, { x: 750, y: 700 }, { x: 750, y: 500 },
            { x: 600, y: 500 }, { x: 450, y: 500 }, { x: 450, y: 700 }, { x: 300, y: 700 },
            { x: 150, y: 700 }
        ],
        outerWall: [
            { x: 90, y: 760 }, { x: 90, y: 40 }, { x: 560, y: 40 }, { x: 560, y: 240 },
            { x: 790, y: 240 }, { x: 790, y: 40 }, { x: 1110, y: 40 }, { x: 1110, y: 760 },
            { x: 690, y: 760 }, { x: 690, y: 560 }, { x: 510, y: 560 }, { x: 510, y: 760 }
        ],
        innerWall: [
            { x: 210, y: 640 }, { x: 210, y: 160 }, { x: 440, y: 160 }, { x: 440, y: 360 },
            { x: 910, y: 360 }, { x: 910, y: 160 }, { x: 990, y: 160 }, { x: 990, y: 640 },
            { x: 810, y: 640 }, { x: 810, y: 440 }, { x: 390, y: 440 }, { x: 390, y: 640 }
        ],
        startLine: { p1: { x: 90, y: 400 }, p2: { x: 210, y: 400 } },
        checkpoints: [
            { p1: { x: 90, y: 400 }, p2: { x: 210, y: 400 } },
            { p1: { x: 90, y: 200 }, p2: { x: 210, y: 200 } },
            { p1: { x: 350, y: 40 }, p2: { x: 350, y: 160 } },
            { p1: { x: 560, y: 200 }, p2: { x: 440, y: 200 } },
            { p1: { x: 650, y: 240 }, p2: { x: 650, y: 360 } },
            { p1: { x: 790, y: 200 }, p2: { x: 910, y: 200 } },
            { p1: { x: 950, y: 40 }, p2: { x: 950, y: 160 } },
            { p1: { x: 1110, y: 400 }, p2: { x: 990, y: 400 } },
            { p1: { x: 900, y: 760 }, p2: { x: 900, y: 640 } },
            { p1: { x: 690, y: 600 }, p2: { x: 810, y: 600 } },
            { p1: { x: 600, y: 560 }, p2: { x: 600, y: 440 } },
            { p1: { x: 510, y: 600 }, p2: { x: 390, y: 600 } },
            { p1: { x: 300, y: 760 }, p2: { x: 300, y: 640 } }
        ],
        obstacles: []
    },
    grand: {
        name: "Grand Circuit",
        description: "Professional F1-style circuit with smooth complexes and high-speed flow.",
        aiNodes: [
            { x: 150, y: 400 }, { x: 150, y: 200 }, { x: 300, y: 100 }, { x: 600, y: 250 },
            { x: 900, y: 100 }, { x: 1100, y: 200 }, { x: 1100, y: 600 }, { x: 900, y: 700 },
            { x: 600, y: 500 }, { x: 300, y: 700 }, { x: 150, y: 600 }
        ],
        outerWall: [
            { x: 50, y: 500 }, { x: 50, y: 100 }, { x: 300, y: 20 }, { x: 600, y: 150 },
            { x: 900, y: 20 }, { x: 1180, y: 150 }, { x: 1180, y: 650 }, { x: 900, y: 780 },
            { x: 600, y: 600 }, { x: 300, y: 780 }, { x: 50, y: 700 }
        ],
        innerWall: [
            { x: 250, y: 450 }, { x: 250, y: 220 }, { x: 350, y: 180 }, { x: 600, y: 350 },
            { x: 850, y: 180 }, { x: 1000, y: 250 }, { x: 1000, y: 550 }, { x: 850, y: 620 },
            { x: 600, y: 400 }, { x: 350, y: 620 }, { x: 250, y: 550 }
        ],
        startLine: { p1: { x: 50, y: 400 }, p2: { x: 250, y: 400 } },
        checkpoints: [
            { p1: { x: 50, y: 400 }, p2: { x: 250, y: 400 } },
            { p1: { x: 50, y: 200 }, p2: { x: 250, y: 250 } },
            { p1: { x: 300, y: 20 }, p2: { x: 350, y: 180 } },
            { p1: { x: 600, y: 150 }, p2: { x: 600, y: 350 } },
            { p1: { x: 900, y: 20 }, p2: { x: 850, y: 180 } },
            { p1: { x: 1180, y: 200 }, p2: { x: 1000, y: 250 } },
            { p1: { x: 1180, y: 400 }, p2: { x: 1000, y: 400 } },
            { p1: { x: 1180, y: 600 }, p2: { x: 1000, y: 550 } },
            { p1: { x: 900, y: 780 }, p2: { x: 850, y: 620 } },
            { p1: { x: 600, y: 600 }, p2: { x: 600, y: 400 } },
            { p1: { x: 300, y: 780 }, p2: { x: 350, y: 620 } },
            { p1: { x: 50, y: 600 }, p2: { x: 250, y: 550 } }
        ],
        obstacles: []
    }
};

class Track {
    constructor(type = 'oval') {
        const config = TRACK_CONFIGS[type] || TRACK_CONFIGS.oval;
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
