const AudioController = {
    ctx: null,
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },
    playClick() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'square'; 
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.08);
        
        gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.08);
    },
    playSuccess() {
        this.init();
        const now = this.ctx.currentTime;
        // Ascending classic arcade power-up sound effect
        this.playTone('square', 300, now, 0.05, 0.08);
        this.playTone('square', 400, now + 0.05, 0.05, 0.08);
        this.playTone('square', 500, now + 0.10, 0.05, 0.08);
        this.playTone('square', 800, now + 0.15, 0.25, 0.08);
    },
    playError() {
        this.init();
        const now = this.ctx.currentTime;
        // Descending gritty arcade error buzz
        this.playTone('sawtooth', 180, now, 0.15, 0.15);
        this.playTone('sawtooth', 130, now + 0.12, 0.25, 0.15);
    },
    playTone(type, freq, start, duration, volume = 0.08) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        
        osc.start(start);
        osc.stop(start + duration);
    }
};

const Game = {
    canvas: document.getElementById('fractionCanvas'),
    ctx: null,
    
    levels: [
        { targetN: 2, targetD: 6 },
        { targetN: 3, targetD: 4 },
        { targetN: 5, targetD: 8 },
        { targetN: 1, targetD: 3 }
    ],
    currentLevelIndex: 0,
    targetNumerator: 2,
    targetDenominator: 6,
    currentShadedCount: 0,

    init() {
        this.ctx = this.canvas.getContext('2d');
        this.generateExtendedLevels(120); 
        this.loadLevel(0);
        this.setupEventListeners();
    },

    generateExtendedLevels(totalCount) {
        const validDenominators = [3, 4, 5, 6, 7, 8, 9, 10];
        
        while (this.levels.length < totalCount) {
            const d = validDenominators[Math.floor(Math.random() * validDenominators.length)];
            const n = Math.floor(Math.random() * (d - 1)) + 1;
            
            const lastLevel = this.levels[this.levels.length - 1];
            if (lastLevel.targetN === n && lastLevel.targetD === d) {
                continue; 
            }
            
            this.levels.push({ targetN: n, targetD: d });
        }
    },

    loadLevel(index) {
        this.currentLevelIndex = index;
        const level = this.levels[this.currentLevelIndex];
        this.targetNumerator = level.targetN;
        this.targetDenominator = level.targetD;
        this.currentShadedCount = 0; 

        document.getElementById('target-numerator').innerText = this.targetNumerator;
        document.getElementById('target-denominator').innerText = this.targetDenominator;
        document.getElementById('level-text').innerText = `Level ${this.currentLevelIndex + 1}`;
        
        const feedbackEl = document.getElementById('feedback-msg');
        feedbackEl.className = 'feedback';
        feedbackEl.innerText = '';

        this.render();
    },

    setupEventListeners() {
        document.getElementById('btn-add').addEventListener('click', () => this.addPiece());
        document.getElementById('btn-remove').addEventListener('click', () => this.removePiece());
    },

    addPiece() {
        if (this.currentShadedCount < this.targetDenominator) {
            this.currentShadedCount++;
            this.render();
            this.checkWinCondition(); 
        }
    },

    removePiece() {
        if (this.currentShadedCount > 0) {
            this.currentShadedCount--;
            this.render();
            this.checkWinCondition(); 
        }
    },

    // REWRITTEN MECHANISM: Evaluates state cleanly so audio tracks never play over one another
    checkWinCondition() {
        const feedbackEl = document.getElementById('feedback-msg');
        
        if (this.currentShadedCount === this.targetNumerator) {
            // Target perfectly met -> Success sound only
            feedbackEl.innerText = "Correct! Well Done!";
            feedbackEl.className = "feedback success";
            AudioController.playSuccess(); 
            
            setTimeout(() => {
                let nextIndex = (this.currentLevelIndex + 1) % this.levels.length;
                this.loadLevel(nextIndex);
            }, 2000);
            
        } else if (this.currentShadedCount === 0) {
            // Level just started or reset down to empty -> Basic move sound only
            feedbackEl.className = "feedback"; 
            feedbackEl.innerText = "";
            AudioController.playClick();
            
        } else {
            // Any other count that is NOT the correct answer -> Error sound only
            feedbackEl.innerText = this.currentShadedCount > this.targetNumerator 
                ? "Too many pieces shaded!" 
                : "Keep adding pieces!";
            feedbackEl.className = "feedback error";
            AudioController.playError(); 
        }
    },

    render() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const cx = width / 2;
        const cy = height / 2;
        const radius = Math.min(cx, cy) - 20;

        ctx.clearRect(0, 0, width, height);

        const totalPieces = this.targetDenominator;
        const anglePerPiece = (2 * Math.PI) / totalPieces;
        const startOffset = -Math.PI / 2; 
        const innerSpacing = 0.06;        

        for (let i = 0; i < totalPieces; i++) {
            const startAngle = startOffset + (i * anglePerPiece) + (innerSpacing / 2);
            const endAngle = startOffset + ((i + 1) * anglePerPiece) - (innerSpacing / 2);

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, radius, startAngle, endAngle);
            ctx.closePath();

            if (this.currentShadedCount === 0) {
                ctx.fillStyle = '#e6e6e6'; 
            } else {
                if (i < this.currentShadedCount) {
                    ctx.fillStyle = '#76e037'; 
                } else {
                    ctx.fillStyle = '#e2fcd2'; 
                }
            }
            ctx.fill();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 6;
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.12, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }
};

window.addEventListener('DOMContentLoaded', () => Game.init());