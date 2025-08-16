class FitnessPinballMachine {
    constructor() {
        this.score = 0;
        this.streak = 0;
        this.weeklyWorkouts = 0;
        this.consistency = 0;
        this.workoutHistory = [];
        this.isMultiballActive = false;
        this.isConsistencyBonusActive = false;
        this.flippersEnabled = false;
        this.tiltWarningActive = false;
        
        this.initializeElements();
        this.loadGameData();
        this.setupEventListeners();
        this.startGameLoop();
    }
    
    initializeElements() {
        this.scoreElement = document.getElementById('score');
        this.streakElement = document.getElementById('streak');
        this.consistencyElement = document.getElementById('consistency');
        this.ballElement = document.getElementById('ball');
        this.leftFlipper = document.getElementById('left-flipper');
        this.rightFlipper = document.getElementById('right-flipper');
        this.tiltWarning = document.getElementById('tilt-warning');
        this.logWorkoutBtn = document.getElementById('log-workout');
        this.exerciseIntensity = document.getElementById('exercise-intensity');
        this.weeklyWorkoutsElement = document.getElementById('weekly-workouts');
        this.currentStreakElement = document.getElementById('current-streak');
        this.multiballMode = document.getElementById('multiball-mode');
        this.consistencyBonus = document.getElementById('consistency-bonus');
        this.bumpers = document.querySelectorAll('.bumper');
    }
    
    loadGameData() {
        const savedData = localStorage.getItem('fitnessPinballData');
        if (savedData) {
            const data = JSON.parse(savedData);
            this.score = data.score || 0;
            this.streak = data.streak || 0;
            this.weeklyWorkouts = data.weeklyWorkouts || 0;
            this.workoutHistory = data.workoutHistory || [];
            this.calculateConsistency();
        }
        this.updateDisplay();
    }
    
    saveGameData() {
        const data = {
            score: this.score,
            streak: this.streak,
            weeklyWorkouts: this.weeklyWorkouts,
            workoutHistory: this.workoutHistory
        };
        localStorage.setItem('fitnessPinballData', JSON.stringify(data));
    }
    
    setupEventListeners() {
        this.logWorkoutBtn.addEventListener('click', () => this.logWorkout());
        
        document.addEventListener('keydown', (e) => {
            if (this.flippersEnabled) {
                if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                    this.activateFlipper('left');
                }
                if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                    this.activateFlipper('right');
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                this.deactivateFlipper('left');
            }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                this.deactivateFlipper('right');
            }
        });
        
        this.bumpers.forEach(bumper => {
            bumper.addEventListener('click', () => {
                if (this.flippersEnabled) {
                    this.hitBumper(bumper);
                }
            });
        });
    }
    
    logWorkout() {
        const intensity = this.exerciseIntensity.value;
        const today = new Date().toDateString();
        
        const todayWorkout = this.workoutHistory.find(w => w.date === today);
        if (todayWorkout) {
            this.showTiltWarning("Already logged workout today!");
            return;
        }
        
        this.workoutHistory.push({
            date: today,
            intensity: intensity,
            timestamp: Date.now()
        });
        
        this.weeklyWorkouts++;
        this.updateStreak();
        this.calculateConsistency();
        this.enableFlippers();
        this.checkSpecialModes();
        this.saveGameData();
        this.updateDisplay();
        
        this.addScore(this.getIntensityPoints(intensity));
    }
    
    updateStreak() {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        const todayWorkout = this.workoutHistory.find(w => 
            w.date === today.toDateString()
        );
        
        const yesterdayWorkout = this.workoutHistory.find(w => 
            w.date === yesterday.toDateString()
        );
        
        if (todayWorkout) {
            if (yesterdayWorkout || this.streak === 0) {
                this.streak++;
            } else {
                this.streak = 1;
            }
        }
    }
    
    calculateConsistency() {
        const last7Days = [];
        const today = new Date();
        
        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            last7Days.push(date.toDateString());
        }
        
        const workoutDays = last7Days.filter(date => 
            this.workoutHistory.some(w => w.date === date)
        );
        
        this.consistency = Math.round((workoutDays.length / 7) * 100);
    }
    
    enableFlippers() {
        this.flippersEnabled = true;
        this.leftFlipper.classList.remove('disabled');
        this.rightFlipper.classList.remove('disabled');
        
        setTimeout(() => {
            this.flippersEnabled = false;
            this.leftFlipper.classList.add('disabled');
            this.rightFlipper.classList.add('disabled');
        }, 60000);
    }
    
    activateFlipper(side) {
        if (!this.flippersEnabled) return;
        
        const flipper = side === 'left' ? this.leftFlipper : this.rightFlipper;
        flipper.classList.add('active');
        
        this.moveBall();
    }
    
    deactivateFlipper(side) {
        const flipper = side === 'left' ? this.leftFlipper : this.rightFlipper;
        flipper.classList.remove('active');
    }
    
    hitBumper(bumper) {
        const intensity = bumper.dataset.intensity;
        const points = this.getIntensityPoints(intensity);
        
        bumper.classList.add('active');
        setTimeout(() => bumper.classList.remove('active'), 300);
        
        this.addScore(points * (this.isMultiballActive ? 2 : 1));
        this.moveBall();
        
        if (Math.random() < 0.1) {
            this.checkOverexertion();
        }
    }
    
    getIntensityPoints(intensity) {
        switch (intensity) {
            case 'light': return 100;
            case 'moderate': return 250;
            case 'intense': return 500;
            default: return 100;
        }
    }
    
    addScore(points) {
        this.score += points;
        this.updateDisplay();
    }
    
    checkSpecialModes() {
        if (this.streak >= 3 && !this.isMultiballActive) {
            this.activateMultiball();
        }
        
        if (this.consistency >= 80 && !this.isConsistencyBonusActive) {
            this.activateConsistencyBonus();
        }
    }
    
    activateMultiball() {
        this.isMultiballActive = true;
        this.multiballMode.classList.add('active');
        
        setTimeout(() => {
            this.isMultiballActive = false;
            this.multiballMode.classList.remove('active');
        }, 30000);
    }
    
    activateConsistencyBonus() {
        this.isConsistencyBonusActive = true;
        this.consistencyBonus.classList.add('active');
        this.addScore(1000);
        
        setTimeout(() => {
            this.isConsistencyBonusActive = false;
            this.consistencyBonus.classList.remove('active');
        }, 20000);
    }
    
    checkOverexertion() {
        const recentWorkouts = this.workoutHistory.filter(w => {
            const workoutDate = new Date(w.timestamp);
            const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);
            return workoutDate.getTime() > threeDaysAgo;
        });
        
        const intenseWorkouts = recentWorkouts.filter(w => w.intensity === 'intense');
        
        if (intenseWorkouts.length >= 3) {
            this.showTiltWarning("Overexertion detected!");
        }
    }
    
    showTiltWarning(message = "TILT WARNING!") {
        if (this.tiltWarningActive) return;
        
        this.tiltWarningActive = true;
        this.tiltWarning.textContent = message;
        this.tiltWarning.classList.add('show');
        this.flippersEnabled = false;
        
        setTimeout(() => {
            this.tiltWarning.classList.remove('show');
            this.tiltWarningActive = false;
            if (this.streak > 0) this.flippersEnabled = true;
        }, 3000);
    }
    
    moveBall() {
        const table = document.querySelector('.pinball-table');
        const tableRect = table.getBoundingClientRect();
        
        const randomX = Math.random() * (tableRect.width - 40) + 20;
        const randomY = Math.random() * (tableRect.height - 40) + 20;
        
        this.ballElement.style.left = randomX + 'px';
        this.ballElement.style.top = randomY + 'px';
    }
    
    updateDisplay() {
        this.scoreElement.textContent = this.score.toLocaleString();
        this.streakElement.textContent = this.streak;
        this.consistencyElement.textContent = this.consistency + '%';
        this.weeklyWorkoutsElement.textContent = this.weeklyWorkouts;
        this.currentStreakElement.textContent = this.streak;
    }
    
    startGameLoop() {
        setInterval(() => {
            if (this.flippersEnabled && Math.random() < 0.3) {
                this.moveBall();
            }
        }, 2000);
        
        setInterval(() => {
            this.calculateConsistency();
            this.updateDisplay();
        }, 60000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FitnessPinballMachine();
});