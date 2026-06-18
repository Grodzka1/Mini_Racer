// track.js
// Handles track geometry, checkpoints, start line, and AI pathfinding nodes.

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
    sharp: {
        name: "Simple Oval (Alt)",
        description: "A wide and stable alternative layout for beginner racers.",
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
    grand: {
        name: "Simple Oval (Grand)",
        description: "A wide, fast, and smooth oval track for high speed flow.",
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
