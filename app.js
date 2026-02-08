// EPSO Digital Skills App - Fully Functional
// All buttons guaranteed to work!

// Global State
let appState = {
    questions: [],
    currentSession: null,
    currentQuestionIndex: 0,
    answers: [],
    startTime: null,
    timer: null,
    dailyTimer: null,
    dailySeconds: 0,
    stats: {
        totalTime: 0,
        questionsDone: 0,
        sessions: [],
        dailyPractice: {},
        streak: 0,
        bestStreak: 0,
        errorQuestions: [],
        questionsSeen: [], // Track which questions have been seen
        lastQuestionIndex: 0 // For sequential distribution
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 App initializing...');
    loadQuestions();
    loadStats();
    
    // DEBUG: Show what's happening
    const today = getTodayKey();
    const lastDay = localStorage.getItem('lastActiveDay');
    const savedSeconds = appState.stats.dailyPractice[today] || 0;
    
    console.log('=== TIMER DEBUG ===');
    console.log('Today:', today);
    console.log('Last active day:', lastDay);
    console.log('Saved seconds for today:', savedSeconds);
    console.log('Is new day?', lastDay !== today);
    console.log('==================');
    
    checkAndResetDaily(); // Check FIRST before loading progress
    updateDailyProgress(); // Then load today's progress
    initializeEventListeners();
    updateCountdown();
    setInterval(updateCountdown, 60000); // Update every minute
    setInterval(checkAndResetDaily, 60000); // Check for new day every minute
});

// Load Questions
async function loadQuestions() {
    try {
        const response = await fetch('questions.json');
        const data = await response.json();
        appState.questions = data;
        console.log(`✅ Loaded ${data.length} questions`);
        document.getElementById('totalQuestions').textContent = data.length;
    } catch (error) {
        console.error('Error loading questions:', error);
        alert('Erreur: Impossible de charger les questions. Vérifiez que questions.json est présent.');
    }
}

// Initialize Event Listeners
function initializeEventListeners() {
    // Header buttons
    document.getElementById('statsBtn').addEventListener('click', showStats);
    document.getElementById('resetBtn').addEventListener('click', resetApp);
    
    // Timer controls
    document.getElementById('startTimerBtn').addEventListener('click', startDailyTimer);
    document.getElementById('pauseTimerBtn').addEventListener('click', pauseDailyTimer);
    document.getElementById('stopTimerBtn').addEventListener('click', stopDailyTimer);
    document.getElementById('resetDayBtn').addEventListener('click', resetTodayTimer);
    
    // Quick actions
    document.getElementById('practice20Btn').addEventListener('click', () => startQuickSession(20, 'practice'));
    document.getElementById('mockExamBtn').addEventListener('click', () => startQuickSession(40, 'exam', 30));
    document.getElementById('epsoOfficialBtn').addEventListener('click', startEPSOSession);
    document.getElementById('reviewErrorsBtn').addEventListener('click', reviewErrors);
    
    // Custom setup
    document.getElementById('startCustomBtn').addEventListener('click', startCustomSession);
    
    // Quiz controls
    document.getElementById('prevBtn').addEventListener('click', previousQuestion);
    document.getElementById('nextBtn').addEventListener('click', nextQuestion);
    document.getElementById('quitBtn').addEventListener('click', quitQuiz);
    document.getElementById('flagBtn').addEventListener('click', flagQuestion);
    
    // Results
    document.getElementById('newSessionBtn').addEventListener('click', newSession);
    document.getElementById('retryErrorsBtn').addEventListener('click', retryErrors);
    
    // Stats modal
    document.getElementById('closeStatsBtn').addEventListener('click', closeStats);
    
    console.log('✅ Event listeners initialized');
}

// Countdown to exam
function updateCountdown() {
    const examDate = new Date('2026-08-01');
    const now = new Date();
    const diff = examDate - now;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    document.getElementById('daysLeft').textContent = days;
    document.getElementById('hoursAvailable').textContent = `${days}h`;
    
    // Update coverage
    const questionsSeen = (appState.stats.questionsSeen || []).length;
    const total = appState.questions.length;
    const coverage = total > 0 ? ((questionsSeen / total) * 100).toFixed(0) : 0;
    
    document.getElementById('questionsSeen').textContent = `${questionsSeen}`;
    document.getElementById('questionsSeen').parentElement.querySelector('.stat-label').textContent = 
        `vues (${coverage}%)`;
}

// Daily Timer Functions
function startDailyTimer() {
    if (appState.dailyTimer) return;
    
    const today = getTodayKey();
    const saved = appState.stats.dailyPractice[today] || 0;
    appState.dailySeconds = saved;
    
    appState.dailyTimer = setInterval(() => {
        appState.dailySeconds++;
        updateDailyDisplay();
        
        // Save every 30 seconds
        if (appState.dailySeconds % 30 === 0) {
            saveDailyTime();
        }
    }, 1000);
    
    document.getElementById('startTimerBtn').disabled = true;
    document.getElementById('pauseTimerBtn').disabled = false;
    document.getElementById('stopTimerBtn').disabled = false;
    
    console.log('▶️ Daily timer started');
}

function pauseDailyTimer() {
    if (appState.dailyTimer) {
        clearInterval(appState.dailyTimer);
        appState.dailyTimer = null;
        saveDailyTime();
        
        document.getElementById('startTimerBtn').disabled = false;
        document.getElementById('pauseTimerBtn').disabled = true;
        
        console.log('⏸️ Daily timer paused');
    }
}

function stopDailyTimer() {
    if (appState.dailyTimer) {
        clearInterval(appState.dailyTimer);
        appState.dailyTimer = null;
        saveDailyTime();
        
        document.getElementById('startTimerBtn').disabled = false;
        document.getElementById('pauseTimerBtn').disabled = true;
        document.getElementById('stopTimerBtn').disabled = true;
        
        console.log('⏹️ Daily timer stopped');
    }
}

function resetTodayTimer() {
    if (confirm('⚠️ Réinitialiser le timer d\'aujourd\'hui à 00:00?')) {
        // Stop timer if running
        if (appState.dailyTimer) {
            clearInterval(appState.dailyTimer);
            appState.dailyTimer = null;
        }
        
        // Reset today's data
        const today = getTodayKey();
        appState.stats.dailyPractice[today] = 0;
        appState.dailySeconds = 0;
        
        // Reset buttons
        document.getElementById('startTimerBtn').disabled = false;
        document.getElementById('pauseTimerBtn').disabled = true;
        document.getElementById('stopTimerBtn').disabled = true;
        
        // Update display
        updateDailyDisplay();
        saveStats();
        
        console.log('🔄 Timer d\'aujourd\'hui réinitialisé à 00:00');
    }
}

function updateDailyDisplay() {
    const minutes = Math.floor(appState.dailySeconds / 60);
    const seconds = appState.dailySeconds % 60;
    const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    document.getElementById('timerDisplay').textContent = timeStr;
    
    const goalMinutes = 60;
    const progress = Math.min((minutes / goalMinutes) * 100, 100);
    document.getElementById('progressFill').style.width = `${progress}%`;
}

function saveDailyTime() {
    const today = getTodayKey();
    const minutes = Math.floor(appState.dailySeconds / 60);
    appState.stats.dailyPractice[today] = appState.dailySeconds;
    appState.stats.totalTime += 1/60; // Add 1 minute
    
    updateStreak();
    saveStats();
    
    console.log(`💾 Saved ${minutes} minutes for ${today}`);
}

function updateDailyProgress() {
    const today = getTodayKey();
    const saved = appState.stats.dailyPractice[today] || 0;
    appState.dailySeconds = saved;
    updateDailyDisplay();
}

// Check and reset daily timer at midnight
function checkAndResetDaily() {
    const today = getTodayKey();
    const lastDay = localStorage.getItem('lastActiveDay');
    
    if (lastDay && lastDay !== today) {
        console.log(`📅 Nouveau jour détecté: ${lastDay} → ${today}`);
        
        // Stop timer if running
        if (appState.dailyTimer) {
            clearInterval(appState.dailyTimer);
            appState.dailyTimer = null;
        }
        
        // IMPORTANT: Don't load old data, start fresh
        const todaySaved = appState.stats.dailyPractice[today] || 0;
        appState.dailySeconds = todaySaved; // Should be 0 for new day
        
        // Reset button states
        document.getElementById('startTimerBtn').disabled = false;
        document.getElementById('pauseTimerBtn').disabled = true;
        document.getElementById('stopTimerBtn').disabled = true;
        
        // Update display to show 00:00
        updateDailyDisplay();
        
        // Update streak based on yesterday's data
        updateStreak();
        
        console.log(`✅ Timer reset pour ${today}: ${appState.dailySeconds} secondes`);
    }
    
    localStorage.setItem('lastActiveDay', today);
}

// Quick Session Functions
function startQuickSession(numQ, mode, timeLimit = 0) {
    console.log(`🚀 Starting ${mode} session with ${numQ} questions`);
    
    let questions = getSmartQuestionSelection(numQ, mode);
    
    startSession({
        questions,
        mode,
        timeLimit,
        domain: 'all'
    });
}

// Smart question selection to ensure all questions seen over 174 days
function getSmartQuestionSelection(numQ, mode) {
    const totalQuestions = appState.questions.length; // 532
    const questionsSeen = appState.stats.questionsSeen || [];
    const unseenQuestions = [];
    const seenQuestions = [];
    
    // Separate seen and unseen
    appState.questions.forEach((q, index) => {
        if (questionsSeen.includes(index)) {
            seenQuestions.push({...q, index});
        } else {
            unseenQuestions.push({...q, index});
        }
    });
    
    let selectedQuestions = [];
    
    if (mode === 'exam') {
        // EXAM MODE: Prioritize unseen questions
        console.log(`📊 Unseen: ${unseenQuestions.length}, Seen: ${seenQuestions.length}`);
        
        if (unseenQuestions.length >= numQ) {
            // Enough unseen questions - take sequentially for even distribution
            selectedQuestions = unseenQuestions.slice(0, numQ);
        } else {
            // Mix unseen + some seen (shuffled)
            selectedQuestions = [...unseenQuestions];
            const remaining = numQ - unseenQuestions.length;
            const shuffledSeen = shuffleArray(seenQuestions);
            selectedQuestions = [...selectedQuestions, ...shuffledSeen.slice(0, remaining)];
        }
        
        // Shuffle the final selection for exam
        selectedQuestions = shuffleArray(selectedQuestions);
    } else {
        // PRACTICE MODE: Completely random
        selectedQuestions = shuffleArray([...appState.questions.map((q, i) => ({...q, index: i}))]).slice(0, numQ);
    }
    
    // Mark as seen
    selectedQuestions.forEach(q => {
        if (!questionsSeen.includes(q.index)) {
            questionsSeen.push(q.index);
        }
    });
    
    appState.stats.questionsSeen = questionsSeen;
    saveStats();
    
    // Calculate coverage
    const coverage = ((questionsSeen.length / totalQuestions) * 100).toFixed(1);
    console.log(`✅ Questions vues: ${questionsSeen.length}/${totalQuestions} (${coverage}%)`);
    
    // Return questions without index property
    return selectedQuestions.map(q => {
        const {index, ...questionData} = q;
        return questionData;
    });
}

function startEPSOSession() {
    console.log('⭐ Starting EPSO official questions');
    const epsoQuestions = appState.questions.slice(0, 5); // First 5 are EPSO official
    
    startSession({
        questions: epsoQuestions,
        mode: 'practice',
        timeLimit: 0,
        domain: 'EPSO Official'
    });
}

function reviewErrors() {
    const errorIds = appState.stats.errorQuestions || [];
    if (errorIds.length === 0) {
        alert('Aucune erreur à réviser! Faites d\'abord quelques questions.');
        return;
    }
    
    const errorQuestions = appState.questions.filter((q, i) => errorIds.includes(i));
    console.log(`🎯 Reviewing ${errorQuestions.length} error questions`);
    
    startSession({
        questions: errorQuestions,
        mode: 'practice',
        timeLimit: 0,
        domain: 'Mes Erreurs'
    });
}

function startCustomSession() {
    const mode = document.getElementById('modeSelect').value;
    const numQ = parseInt(document.getElementById('numQuestions').value);
    const domain = document.getElementById('domainSelect').value;
    const timeLimit = parseInt(document.getElementById('timeLimit').value);
    const shuffle = document.getElementById('shuffleCheck').checked;
    const errorsOnly = document.getElementById('errorsOnlyCheck').checked;
    
    let questions = [];
    
    if (errorsOnly) {
        const errorIds = appState.stats.errorQuestions || [];
        questions = appState.questions.filter((q, i) => errorIds.includes(i));
        if (shuffle) questions = shuffleArray(questions);
        questions = questions.slice(0, numQ);
    } else if (domain !== 'all') {
        // Domain specific
        let domainQuestions = appState.questions.map((q, i) => ({...q, index: i}))
            .filter(q => q.theme === domain);
        
        if (mode === 'exam') {
            // Smart selection for domain
            const questionsSeen = appState.stats.questionsSeen || [];
            const unseenInDomain = domainQuestions.filter(q => !questionsSeen.includes(q.index));
            const seenInDomain = domainQuestions.filter(q => questionsSeen.includes(q.index));
            
            if (unseenInDomain.length >= numQ) {
                questions = unseenInDomain.slice(0, numQ);
            } else {
                questions = [...unseenInDomain, ...shuffleArray(seenInDomain).slice(0, numQ - unseenInDomain.length)];
            }
            
            // Mark as seen
            questions.forEach(q => {
                if (!questionsSeen.includes(q.index)) {
                    questionsSeen.push(q.index);
                }
            });
            appState.stats.questionsSeen = questionsSeen;
            
            questions = shuffleArray(questions);
        } else {
            questions = shuffleArray(domainQuestions).slice(0, numQ);
        }
        
        // Remove index property
        questions = questions.map(q => {
            const {index, ...questionData} = q;
            return questionData;
        });
    } else {
        // All domains - use smart selection
        questions = getSmartQuestionSelection(numQ, mode);
    }
    
    saveStats();
    
    console.log(`⚙️ Starting custom session: ${questions.length}Q, mode=${mode}, domain=${domain}`);
    
    startSession({
        questions,
        mode,
        timeLimit,
        domain
    });
}

// Session Management
function startSession(config) {
    if (config.questions.length === 0) {
        alert('Aucune question disponible pour cette sélection!');
        return;
    }
    
    appState.currentSession = {
        ...config,
        startTime: Date.now(),
        answers: new Array(config.questions.length).fill(null),
        flags: new Array(config.questions.length).fill(false)
    };
    
    appState.currentQuestionIndex = 0;
    
    // Show quiz section
    document.getElementById('countdownSection').style.display = 'none';
    document.getElementById('dailySection').style.display = 'none';
    document.getElementById('quickStartSection').style.display = 'none';
    document.getElementById('setupSection').style.display = 'none';
    document.getElementById('quizSection').style.display = 'block';
    
    // Start quiz timer if needed
    if (config.timeLimit > 0) {
        startQuizTimer(config.timeLimit);
    }
    
    // Auto-start daily timer
    if (!appState.dailyTimer) {
        startDailyTimer();
    }
    
    displayQuestion();
    
    console.log('✅ Session started');
}

function displayQuestion() {
    const session = appState.currentSession;
    const idx = appState.currentQuestionIndex;
    const question = session.questions[idx];
    
    // Update progress
    document.getElementById('questionNumber').textContent = 
        `Question ${idx + 1}/${session.questions.length}`;
    
    const progress = ((idx + 1) / session.questions.length) * 100;
    document.getElementById('quizProgress').style.width = `${progress}%`;
    
    // Display question
    document.getElementById('domainTag').textContent = question.theme || 'Question';
    document.getElementById('questionText').textContent = question.q;
    
    // Display choices
    const container = document.getElementById('choicesContainer');
    container.innerHTML = '';
    
    question.opts.forEach((opt, i) => {
        const div = document.createElement('div');
        div.className = 'choice';
        div.textContent = opt;
        div.dataset.index = i;
        
        // Check if already answered
        if (session.answers[idx] !== null) {
            if (session.mode === 'practice') {
                // Show feedback
                if (i === question.a) {
                    div.classList.add('correct');
                } else if (i === session.answers[idx]) {
                    div.classList.add('wrong');
                }
                div.classList.add('disabled');
            } else {
                // Just show selection
                if (i === session.answers[idx]) {
                    div.classList.add('selected');
                }
            }
        } else {
            // Allow selection
            div.addEventListener('click', () => selectAnswer(i));
        }
        
        container.appendChild(div);
    });
    
    // Show feedback if practice mode and answered
    const feedbackBox = document.getElementById('feedbackBox');
    if (session.mode === 'practice' && session.answers[idx] !== null) {
        const correct = session.answers[idx] === question.a;
        feedbackBox.className = `feedback ${correct ? 'correct' : 'incorrect'}`;
        feedbackBox.innerHTML = `
            <div class="feedback-title">${correct ? '✅ Correct!' : '❌ Incorrect'}</div>
            <div class="feedback-text">${question.exp || 'Pas d\'explication disponible.'}</div>
        `;
        feedbackBox.style.display = 'block';
    } else {
        feedbackBox.style.display = 'none';
    }
    
    // Update flag button
    const flagBtn = document.getElementById('flagBtn');
    flagBtn.textContent = session.flags[idx] ? '🚩' : '⚐';
    
    // Update navigation buttons
    document.getElementById('prevBtn').disabled = (idx === 0);
    document.getElementById('nextBtn').textContent = 
        (idx === session.questions.length - 1) ? 'Terminer ✓' : 'Suivant ➡️';
}

function selectAnswer(answerIndex) {
    const session = appState.currentSession;
    const idx = appState.currentQuestionIndex;
    
    if (session.answers[idx] !== null) return; // Already answered
    
    session.answers[idx] = answerIndex;
    
    // Update display
    displayQuestion();
    
    // Auto-advance in practice mode
    if (session.mode === 'practice') {
        setTimeout(() => {
            if (idx < session.questions.length - 1) {
                nextQuestion();
            }
        }, 2000);
    }
}

function previousQuestion() {
    if (appState.currentQuestionIndex > 0) {
        appState.currentQuestionIndex--;
        displayQuestion();
    }
}

function nextQuestion() {
    const session = appState.currentSession;
    
    if (appState.currentQuestionIndex < session.questions.length - 1) {
        appState.currentQuestionIndex++;
        displayQuestion();
    } else {
        // End session
        endSession();
    }
}

function flagQuestion() {
    const session = appState.currentSession;
    const idx = appState.currentQuestionIndex;
    session.flags[idx] = !session.flags[idx];
    displayQuestion();
}

function quitQuiz() {
    if (confirm('Êtes-vous sûr de vouloir quitter? Votre progression sera perdue.')) {
        if (appState.timer) {
            clearInterval(appState.timer);
            appState.timer = null;
        }
        newSession();
    }
}

// Quiz Timer
function startQuizTimer(minutes) {
    let seconds = minutes * 60;
    const timerEl = document.getElementById('quizTimer');
    timerEl.style.display = 'block';
    
    appState.timer = setInterval(() => {
        seconds--;
        
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        
        if (seconds <= 300) { // 5 minutes warning
            timerEl.classList.add('warning');
        }
        
        if (seconds <= 0) {
            clearInterval(appState.timer);
            alert('⏰ Temps écoulé!');
            endSession();
        }
    }, 1000);
}

// End Session
function endSession() {
    const session = appState.currentSession;
    
    if (appState.timer) {
        clearInterval(appState.timer);
        appState.timer = null;
    }
    
    // Calculate results
    let correct = 0;
    const results = [];
    
    session.questions.forEach((q, i) => {
        const isCorrect = session.answers[i] === q.a;
        if (isCorrect) correct++;
        
        results.push({
            question: q.q,
            userAnswer: q.opts[session.answers[i]] || 'Pas de réponse',
            correctAnswer: q.opts[q.a],
            isCorrect,
            explanation: q.exp
        });
        
        // Track errors
        if (!isCorrect && session.answers[i] !== null) {
            const qIndex = appState.questions.indexOf(q);
            if (!appState.stats.errorQuestions.includes(qIndex)) {
                appState.stats.errorQuestions.push(qIndex);
            }
        }
    });
    
    const score = correct;
    const total = session.questions.length;
    const percentage = (score / total * 100).toFixed(1);
    const duration = Math.floor((Date.now() - session.startTime) / 1000);
    
    // Save session
    appState.stats.sessions.push({
        date: new Date().toISOString(),
        score,
        total,
        duration,
        domain: session.domain
    });
    
    appState.stats.questionsDone += total;
    saveStats();
    
    // Show results
    showResults(score, total, percentage, duration, results);
    
    console.log(`✅ Session ended: ${score}/${total} (${percentage}%)`);
}

function showResults(score, total, percentage, duration, results) {
    // Hide quiz
    document.getElementById('quizSection').style.display = 'none';
    
    // Show results
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.style.display = 'block';
    
    // Score
    const passed = score >= total / 2;
    document.getElementById('resultsScore').innerHTML = `
        <div class="score-value">${score}/${total}</div>
        <div class="score-label">${percentage}% ${passed ? '✅ Réussi' : '❌ Échoué'}</div>
    `;
    
    // Time
    const mins = Math.floor(duration / 60);
    const secs = duration % 60;
    document.getElementById('resultsTime').textContent = 
        `⏱️ Temps: ${mins}min ${secs}s`;
    
    // Breakdown
    document.getElementById('resultsBreakdown').innerHTML = `
        <div class="stat-box">
            <div class="stat-value" style="color: var(--success)">${results.filter(r => r.isCorrect).length}</div>
            <div class="stat-label">Correctes</div>
        </div>
        <div class="stat-box">
            <div class="stat-value" style="color: var(--danger)">${results.filter(r => !r.isCorrect).length}</div>
            <div class="stat-label">Incorrectes</div>
        </div>
    `;
    
    // Review
    const reviewHTML = results.map((r, i) => `
        <div class="review-item ${r.isCorrect ? 'correct' : 'incorrect'}">
            <div class="review-question">${i+1}. ${r.question}</div>
            <div class="review-answer">
                <strong>Votre réponse:</strong> ${r.userAnswer}<br>
                <strong>Bonne réponse:</strong> ${r.correctAnswer}
                ${r.explanation ? `<br><strong>Explication:</strong> ${r.explanation}` : ''}
            </div>
        </div>
    `).join('');
    
    document.getElementById('resultsReview').innerHTML = reviewHTML;
}

// Stats Functions
function showStats() {
    document.getElementById('statsModal').style.display = 'flex';
    
    const hours = Math.floor(appState.stats.totalTime);
    document.getElementById('totalPracticeTime').textContent = `${hours}h`;
    document.getElementById('totalQuestionsDone').textContent = appState.stats.questionsDone;
    
    const avgScore = appState.stats.sessions.length > 0
        ? (appState.stats.sessions.reduce((sum, s) => sum + (s.score / s.total), 0) / appState.stats.sessions.length * 100).toFixed(1)
        : 0;
    document.getElementById('avgScore').textContent = `${avgScore}%`;
    
    const daysActive = Object.keys(appState.stats.dailyPractice).length;
    document.getElementById('daysActive').textContent = daysActive;
    
    // Domain stats
    const domains = ['Information & data literacy', 'Communication & collaboration', 
                    'Digital content creation', 'Safety', 'Problem solving'];
    
    const domainHTML = domains.map(d => {
        const domainSessions = appState.stats.sessions.filter(s => s.domain === d);
        const avg = domainSessions.length > 0
            ? (domainSessions.reduce((sum, s) => sum + (s.score / s.total), 0) / domainSessions.length * 100).toFixed(1)
            : 0;
        
        return `
            <div class="stat-box">
                <div class="stat-label">${d}</div>
                <div class="stat-value">${avg}%</div>
            </div>
        `;
    }).join('');
    
    document.getElementById('domainStats').innerHTML = domainHTML;
    
    // Add coverage info before calendar
    const questionsSeen = (appState.stats.questionsSeen || []).length;
    const totalQ = appState.questions.length;
    const coverage = ((questionsSeen / totalQ) * 100).toFixed(1);
    const remaining = totalQ - questionsSeen;
    
    // Calculate estimated days to see all
    const avgQPerDay = appState.stats.sessions.length > 0 && daysActive > 0
        ? (appState.stats.questionsDone / daysActive).toFixed(0)
        : 20;
    const daysNeeded = remaining > 0 ? Math.ceil(remaining / avgQPerDay) : 0;
    
    const coverageHTML = `
        <div style="background: var(--bg); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
            <h4 style="margin: 0 0 0.5rem 0;">📊 Couverture des Questions</h4>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; text-align: center;">
                <div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: var(--success);">${questionsSeen}</div>
                    <div style="font-size: 0.75rem; color: var(--text-light);">vues</div>
                </div>
                <div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: var(--warning);">${remaining}</div>
                    <div style="font-size: 0.75rem; color: var(--text-light);">restantes</div>
                </div>
                <div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: var(--primary);">${coverage}%</div>
                    <div style="font-size: 0.75rem; color: var(--text-light);">complété</div>
                </div>
            </div>
            <div style="margin-top: 0.75rem;">
                <div style="background: #e5e7eb; height: 8px; border-radius: 999px; overflow: hidden;">
                    <div style="background: linear-gradient(90deg, var(--success), var(--primary)); height: 100%; width: ${coverage}%; transition: width 0.3s;"></div>
                </div>
                <div style="font-size: 0.75rem; color: var(--text-light); margin-top: 0.5rem; text-align: center;">
                    ${daysNeeded > 0 ? `~${daysNeeded} jours pour tout voir (à ${avgQPerDay}Q/jour)` : '✅ Toutes les questions vues!'}
                </div>
            </div>
        </div>
    `;
    
    // Insert before calendar
    const calendarView = document.getElementById('calendarView');
    calendarView.insertAdjacentHTML('beforebegin', coverageHTML);
    
    // Calendar
    renderCalendar();
}

function closeStats() {
    document.getElementById('statsModal').style.display = 'none';
    // Clean up coverage HTML that was inserted
    const calendarView = document.getElementById('calendarView');
    const prevSibling = calendarView.previousElementSibling;
    if (prevSibling && prevSibling.innerHTML.includes('Couverture des Questions')) {
        prevSibling.remove();
    }
}

function renderCalendar() {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
                        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    
    let calHTML = `<h4 style="text-align: center; margin-bottom: 1rem;">${monthNames[month]} ${year}</h4>`;
    calHTML += '<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.5rem;">';
    
    // Day headers
    ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].forEach(d => {
        calHTML += `<div style="text-align: center; font-weight: bold; padding: 0.5rem; color: var(--text-light);">${d}</div>`;
    });
    
    // Get first day of month (0 = Sunday, 1 = Monday, etc.)
    let firstDayOfWeek = firstDay.getDay();
    // Convert Sunday (0) to 7 for our Monday-first week
    if (firstDayOfWeek === 0) firstDayOfWeek = 7;
    
    // Empty cells for first week (Monday = 1, so we need firstDayOfWeek - 1 empty cells)
    for (let i = 1; i < firstDayOfWeek; i++) {
        calHTML += '<div></div>';
    }
    
    // Days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const minutes = Math.floor((appState.stats.dailyPractice[dateKey] || 0) / 60);
        const isToday = (day === today.getDate() && month === today.getMonth() && year === today.getFullYear());
        
        let bgColor = '#f3f4f6'; // Default gray
        let textColor = '#6b7280';
        let emoji = '';
        
        if (minutes >= 60) {
            bgColor = '#10b981'; // Green
            textColor = 'white';
            emoji = '✅';
        } else if (minutes > 0) {
            bgColor = '#f59e0b'; // Orange
            textColor = 'white';
            emoji = '◐';
        }
        
        const borderStyle = isToday ? 'border: 3px solid var(--primary);' : '';
        
        calHTML += `
            <div style="
                background: ${bgColor}; 
                color: ${textColor};
                text-align: center; 
                padding: 0.75rem 0.5rem; 
                border-radius: 8px;
                ${borderStyle}
                min-height: 50px;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                font-weight: ${isToday ? 'bold' : 'normal'};
            " title="${minutes} minutes pratiquées">
                <div style="font-size: 0.875rem;">${day}</div>
                ${emoji ? `<div style="font-size: 1rem; margin-top: 2px;">${emoji}</div>` : ''}
                ${minutes > 0 ? `<div style="font-size: 0.7rem; margin-top: 2px;">${minutes}min</div>` : ''}
            </div>
        `;
    }
    
    calHTML += '</div>';
    
    // Legend
    calHTML += `
        <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1rem; font-size: 0.875rem; color: var(--text-light);">
            <span>✅ ≥60min</span>
            <span>◐ <60min</span>
            <span style="color: var(--primary); font-weight: bold;">⬛ Aujourd'hui</span>
        </div>
    `;
    
    document.getElementById('calendarView').innerHTML = calHTML;
    
    console.log('📅 Calendrier rendu avec succès');
}

// New Session / Retry
function newSession() {
    // Show setup
    document.getElementById('quizSection').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'none';
    document.getElementById('countdownSection').style.display = 'block';
    document.getElementById('dailySection').style.display = 'block';
    document.getElementById('quickStartSection').style.display = 'block';
    document.getElementById('setupSection').style.display = 'block';
    
    appState.currentSession = null;
}

function retryErrors() {
    const errorIds = appState.stats.errorQuestions || [];
    if (errorIds.length === 0) {
        alert('Aucune erreur à réviser!');
        return;
    }
    
    const errorQuestions = appState.questions.filter((q, i) => errorIds.includes(i));
    
    startSession({
        questions: errorQuestions,
        mode: 'practice',
        timeLimit: 0,
        domain: 'Révision Erreurs'
    });
}

// Streak Calculation
function updateStreak() {
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    
    const todayMins = Math.floor((appState.stats.dailyPractice[today] || 0) / 60);
    const yesterdayMins = Math.floor((appState.stats.dailyPractice[yesterday] || 0) / 60);
    
    if (todayMins >= 60) {
        if (yesterdayMins >= 60) {
            appState.stats.streak++;
        } else {
            appState.stats.streak = 1;
        }
    }
    
    if (appState.stats.streak > appState.stats.bestStreak) {
        appState.stats.bestStreak = appState.stats.streak;
    }
    
    document.getElementById('streakDays').textContent = appState.stats.streak;
    document.getElementById('bestStreak').textContent = appState.stats.bestStreak;
}

// Utility Functions
function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Save/Load Stats
function saveStats() {
    localStorage.setItem('epsoStats', JSON.stringify(appState.stats));
    console.log('💾 Stats saved');
}

function loadStats() {
    const saved = localStorage.getItem('epsoStats');
    if (saved) {
        appState.stats = JSON.parse(saved);
        console.log('📂 Stats loaded');
    }
    
    updateStreak();
}

function resetApp() {
    if (confirm('⚠️ Voulez-vous vraiment réinitialiser toutes vos données? Cette action est irréversible!')) {
        localStorage.clear();
        location.reload();
    }
}

// Before unload - save daily time
window.addEventListener('beforeunload', () => {
    if (appState.dailyTimer) {
        saveDailyTime();
    }
});

console.log('✅ App ready!');
