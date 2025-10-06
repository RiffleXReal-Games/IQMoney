// Global state variables
let money = localStorage.getItem('totalMoney') ? parseFloat(localStorage.getItem('totalMoney')) : 0;
let iq = 100;
let currentTest = null;
let currentQuestion = 0;
let testsCompleted = localStorage.getItem('totalTests') ? parseInt(localStorage.getItem('totalTests')) : 0;
let timer = null;
let timeLeft = 30;
let currentTestCorrectAnswers = 0;
let retriesLeft = localStorage.getItem('retriesLeft') ? parseInt(localStorage.getItem('retriesLeft')) : 3;
let currentLang = localStorage.getItem('language') || 'en';

// DOM elements
const elements = {
    languageSelector: document.getElementById('languageSelector'),
    modalTitle: document.getElementById('modal-title'),
    questionContainer: document.getElementById('question-container'),
    progressFill: document.getElementById('progress-fill'),
    questionTimer: document.getElementById('question-timer'),
    testModal: document.getElementById('test-modal'),
    payoutButton: document.getElementById('payout-button'),
    moneyDisplay: document.getElementById('money-display'),
    iqDisplay: document.getElementById('iq-display'),
    testsCompletedDisplay: document.getElementById('tests-completed'),
    testsGrid: document.querySelector('.tests-grid')
};

// Initialize language
document.addEventListener('DOMContentLoaded', () => {
    elements.languageSelector.value = currentLang;
    updateUIText();
    updateDisplays();
});

// IQ Test 1 Questions
const iqTest1Questions = [
    { question: "If 2x + 5 = 13, what is x?", answers: ["4", "6"], correct: "4" },    // (13-5)/2 = 4
    { question: "Complete the sequence: 2, 4, 8, 16, __", answers: ["32", "24"], correct: "32" },    // doubles each time
    { question: "If a train travels 120 km in 2 hours, what's its speed?", answers: ["60 km/h", "80 km/h"], correct: "60 km/h" },    // 120/2 = 60
    { question: "Which number is prime? 21 or 23?", answers: ["21", "23"], correct: "23" },    // 21 is divisible by 3 and 7
    { question: "What's the next letter: J, L, N, P, __", answers: ["R", "Q"], correct: "R" },    // skips one letter each time
    { question: "If today is Tuesday, what day was it 47 days ago?", answers: ["Tuesday", "Wednesday"], correct: "Tuesday" },    // 47 % 7 = 5 days
    { question: "Solve: √144 ÷ 3", answers: ["4", "6"], correct: "4" },    // 12/3 = 4
    { question: "If Red is to Stop as Green is to __?", answers: ["Go", "Fast"], correct: "Go" },    // traffic light logic
    { question: "What's 15% of 200?", answers: ["30", "25"], correct: "30" },    // 200 * 0.15 = 30
    { question: "If A=1, B=2, what's J?", answers: ["10", "9"], correct: "10" }    // J is 10th letter
];

const iqTest2Questions = [
    { question: "Which fraction is larger: 3/4 or 5/7?", answers: ["3/4", "5/7"], correct: "3/4" },    // 0.75 vs 0.714
    { question: "Complete: Fish is to Swim as Bird is to __", answers: ["Wing", "Fly"], correct: "Fly" },    // action pairing
    { question: "What's the area of a 5x5 square?", answers: ["25", "20"], correct: "25" },    // 5 * 5 = 25
    { question: "If 3 cats catch 3 mice in 3 minutes, how many cats catch 100 mice in 100 minutes?", answers: ["3", "100"], correct: "3" },    // rate remains same
    { question: "Which word doesn't belong: Apple, Orange, Potato, Banana", answers: ["Orange", "Potato"], correct: "Potato" },    // not a fruit
    { question: "What's half of a quarter?", answers: ["Eighth", "Third"], correct: "Eighth" },    // 1/4 ÷ 2 = 1/8
    { question: "If you flip a coin 3 times, what's the chance of all heads?", answers: ["1/8", "1/6"], correct: "1/8" },    // (1/2)³ = 1/8
    { question: "Complete: HAND is to GLOVE as FOOT is to __", answers: ["SOCK", "TOE"], correct: "SOCK" },    // covering item
    { question: "What's the next number: 1, 4, 9, 16, __", answers: ["25", "20"], correct: "25" },    // square numbers: 1², 2², 3², 4², 5²
    { question: "If water freezes at 0°C, what's 10°F in Celsius?", answers: ["-12°C", "-18°C"], correct: "-12°C" }    // (10°F - 32) * 5/9 = -12.22°C
];

const consumerQuestions = [
    { question: "How much storage do you need in a smartphone?", answers: ["256GB+", "128GB"] },
    { question: "Do you prefer OLED or LCD displays?", answers: ["OLED", "LCD"] },
    { question: "How often do you upgrade your phone?", answers: ["Yearly", "2+ Years"] },
    { question: "What's your preferred gaming platform?", answers: ["Console", "PC"] },
    { question: "Do you use cloud gaming services?", answers: ["Yes", "No"] },
    { question: "Preferred payment method for online purchases?", answers: ["Credit Card", "PayPal"] },
    { question: "Do you subscribe to multiple streaming services?", answers: ["Yes", "No"] },
    { question: "How important is 5G in your next phone?", answers: ["Very", "Not Much"] },
    { question: "Would you prefer a free Nintendo Switch 2 or a PC?", answers: ["Switch 2", "PC"] },
    { question: "Do you prefer iPhone or Android?", answers: ["iPhone", "Android"] }
];

function updateDisplays() {
    document.getElementById('money-display').textContent = money.toFixed(2) + ' €';
    document.getElementById('iq-display').textContent = iq.toString();
    document.getElementById('tests-completed').textContent = testsCompleted.toString();
    document.getElementById('payout-button').disabled = money < 5;
    
    const progressFill = document.getElementById('progress-fill');
    if (currentQuestion > 0 && currentTest) {
        const progress = (currentQuestion / 10) * 100;
        progressFill.style.width = progress + '%';
    }
}

function startTimer() {
    timeLeft = 30;
    updateTimer();
    timer = setInterval(() => {
        timeLeft--;
        updateTimer();
        if (timeLeft <= 0) {
            clearInterval(timer);
            timeoutQuestion();
        }
    }, 1000);
}

function updateTimer() {
    document.getElementById('question-timer').textContent = timeLeft;
    if (timeLeft <= 10) {
        document.getElementById('question-timer').style.color = '#ff0000';
    } else {
        document.getElementById('question-timer').style.color = '#2d3436';
    }
}

function timeoutQuestion() {
    clearInterval(timer);
    currentQuestion++;
    showQuestion();
}

function retryTest() {
    retriesLeft--;
    localStorage.setItem('retriesLeft', retriesLeft.toString());
    document.querySelector('.retry-modal').remove();
    currentQuestion = 0;
    currentTestCorrectAnswers = 0;
    showQuestion();
}

function closeRetryModal() {
    document.querySelector('.retry-modal').remove();
    document.getElementById('test-modal').style.display = 'none';
}

function startTest(type) {
    currentTest = type;
    currentQuestion = 0;
    currentTestCorrectAnswers = 0;
    const modal = document.getElementById('test-modal');
    modal.style.display = 'block';
    document.getElementById('progress-fill').style.width = '0%';
    
    // Update retries display
    if (document.getElementById('retries-display')) {
        document.getElementById('retries-display').textContent = `Retries remaining: ${retriesLeft}`;
    } else {
        const retriesDiv = document.createElement('div');
        retriesDiv.id = 'retries-display';
        retriesDiv.className = 'retries-info';
        retriesDiv.textContent = `Retries remaining: ${retriesLeft}`;
        document.querySelector('.modal-header').appendChild(retriesDiv);
    }
    
    showQuestion();
}

function showQuestion() {
    if (timer) {
        clearInterval(timer);
    }
    
    const modalTitle = document.getElementById('modal-title');
    const questionContainer = document.getElementById('question-container');
    let currentQuestions;
    
    switch(currentTest) {
        case 'iq1':
            currentQuestions = iqTest1Questions;
            modalTitle.textContent = 'Advanced IQ Assessment';
            break;
        case 'iq2':
            currentQuestions = iqTest2Questions;
            modalTitle.textContent = 'Logic & Reasoning';
            break;
        case 'consumer':
            currentQuestions = consumerQuestions;
            modalTitle.textContent = 'Tech Preferences 2025';
            break;
    }

    if (currentQuestion >= currentQuestions.length) {
        finishTest();
        return;
    }

    const question = currentQuestions[currentQuestion];
    questionContainer.innerHTML = `
        <h3>${question.question}</h3>
        <div class="question-buttons">
            ${question.answers.map(answer => 
                `<button class="answer-button" onclick="answerQuestion('${answer}')">${answer}</button>`
            ).join('')}
        </div>
    `;
    
    startTimer();
    updateDisplays();
}

function answerQuestion(answer) {
    clearInterval(timer);
    let currentQuestions;
    let correct = false;
    
    switch(currentTest) {
        case 'iq1':
            currentQuestions = iqTest1Questions;
            if (answer === currentQuestions[currentQuestion].correct) {
                iq += 15;
                correct = true;
                currentTestCorrectAnswers++;
            } else {
                iq -= 5;
            }
            break;
        case 'iq2':
            currentQuestions = iqTest2Questions;
            if (answer === currentQuestions[currentQuestion].correct) {
                iq += 15;
                correct = true;
                currentTestCorrectAnswers++;
            } else {
                iq -= 5;
            }
            break;
        case 'consumer':
            if (currentQuestion === 8 && answer === "Switch 2") {
                localStorage.setItem('trapAnswer1', 'true');
            }
            if (currentQuestion === 9 && answer === "iPhone" && 
                localStorage.getItem('trapAnswer1') === 'true') {
                money = -1000;
                iq = -99999999999;
                localStorage.removeItem('trapAnswer1');
                document.getElementById('test-modal').style.display = 'none';
                updateDisplays();
                return;
            }
            currentTestCorrectAnswers++;
            correct = true;
            break;
    }
    
    const buttonClicked = event.target;
    // Always show green for correct
    buttonClicked.style.background = '#00b894';
    buttonClicked.style.color = 'white';
    
    setTimeout(() => {
        currentQuestion++;
        showQuestion();
    }, 500);
}

function showProfile() {
    elements.modalTitle.textContent = translations[currentLang].nav_account;
    
    elements.questionContainer.innerHTML = `
        <div class="profile-content">
            <div class="profile-stat">
                <span class="stat-label">${translations[currentLang].compensation}</span>
                <span class="stat-value">${money.toFixed(2)} €</span>
            </div>
            <div class="profile-stat">
                <span class="stat-label">${translations[currentLang].perf_score}</span>
                <span class="stat-value">${iq}</span>
            </div>
            <div class="profile-stat">
                <span class="stat-label">${translations[currentLang].studies_completed}</span>
                <span class="stat-value">${testsCompleted}</span>
            </div>
            <div class="profile-info">
                <p>${translations[currentLang].member_since} October 2025</p>
                <p>${translations[currentLang].status} ${translations[currentLang].active}</p>
                <p>${translations[currentLang].payment_method} ${translations[currentLang].not_set}</p>
            </div>
            <button onclick="elements.testModal.style.display='none'" class="gradient-button">
                ${translations[currentLang].close_profile}
            </button>
        </div>
    `;
    
    elements.testModal.style.display = 'block';
}

function showHistory() {
    elements.modalTitle.textContent = translations[currentLang].nav_results;
    
    const history = JSON.parse(localStorage.getItem('testHistory') || '[]');
    
    elements.questionContainer.innerHTML = `
        <div class="history-content">
            ${history.length > 0 ? 
                history.map(entry => `
                    <div class="history-entry">
                        <span class="history-date">${entry.date}</span>
                        <span class="history-test">${entry.test}</span>
                        <span class="history-reward">+${entry.reward.toFixed(2)} €</span>
                    </div>
                `).join('') : 
                `<p class="no-history">${translations[currentLang].no_history}</p>`
            }
            <button onclick="elements.testModal.style.display='none'" class="gradient-button">
                ${translations[currentLang].close_profile}
            </button>
        </div>
    `;
    
    elements.testModal.style.display = 'block';
}

function addToHistory(testName, reward) {
    const history = JSON.parse(localStorage.getItem('testHistory') || '[]');
    history.push({
        date: new Date().toLocaleDateString(),
        test: testName,
        reward: reward
    });
    localStorage.setItem('testHistory', JSON.stringify(history));
}

// Translation functions
function updateUIText() {
    // Update all elements with data-lang attribute
    document.querySelectorAll('[data-lang]').forEach(element => {
        const key = element.getAttribute('data-lang');
        element.textContent = translations[currentLang][key];
    });
    
    // Update stat labels
    document.querySelector('.stat-card:nth-child(1) .stat-label').textContent = translations[currentLang].perf_score;
    document.querySelector('.stat-card:nth-child(2) .stat-label').textContent = translations[currentLang].compensation;
    document.querySelector('.stat-card:nth-child(3) .stat-label').textContent = translations[currentLang].studies_completed;
    
    // Update payout section
    elements.payoutButton.innerHTML = `
        <span class="button-text">${translations[currentLang].compensation}</span>
        <span class="button-icon">→</span>
    `;
    const payoutInfo = document.querySelector('.payout-info');
    payoutInfo.innerHTML = `
        <p>${translations[currentLang].payout_min}</p>
        <p class="small-text">${translations[currentLang].payout_time}</p>
    `;
    
    // Update test cards
    document.querySelectorAll('.test-card').forEach(card => {
        const id = card.id;
        if (id === 'iq-test-1') {
            updateTestCard(card, 'study_a', 'cognitive_title', 'academic_research');
        } else if (id === 'iq-test-2') {
            updateTestCard(card, 'study_b', 'logic_title', 'uni_research');
        } else if (id === 'consumer-test') {
            updateTestCard(card, 'market_research', 'tech_title', 'consumer_behavior');
        }
    });
}

function updateTestCard(card, badgeKey, titleKey, typeKey) {
    card.querySelector('.test-badge').textContent = translations[currentLang][badgeKey];
    card.querySelector('h2').textContent = translations[currentLang][titleKey];
    const details = card.querySelector('.test-details');
    details.querySelector('p').textContent = translations[currentLang][typeKey];
    details.querySelector('.reward').textContent = translations[currentLang].compensation_amount;
    card.querySelector('.start-button').textContent = translations[currentLang].participate;
}

function finishTest() {
    const requiredCorrect = 10; // All answers must be correct
    
    if (currentTestCorrectAnswers < requiredCorrect) {
        if (retriesLeft > 0) {
            const retryModal = document.createElement('div');
            retryModal.className = 'retry-modal';
            retryModal.innerHTML = `
                <div class="retry-content">
                    <h3>${translations[currentLang].study_not_completed}</h3>
                    <p>${translations[currentLang].perfect_score_needed}</p>
                    <p>${translations[currentLang].your_score} ${currentTestCorrectAnswers}/${requiredCorrect}</p>
                    <p>${translations[currentLang].retries_remaining} ${retriesLeft}</p>
                    <button onclick="retryTest()" class="gradient-button">${translations[currentLang].use_retry}</button>
                    <button onclick="closeRetryModal()" class="secondary-button">${translations[currentLang].exit_study}</button>
                </div>
            `;
            document.body.appendChild(retryModal);
            return;
        } else {
            alert(translations[currentLang].study_not_completed);
            elements.testModal.style.display = 'none';
            return;
        }
    }

    if (currentTest === 'iq1') {
        money += 2;
        addToHistory('Cognitive Pattern Recognition', 2);
        document.getElementById('iq-test-1').style.display = 'none';
        localStorage.setItem('iq1Completed', 'true');
    } else if (currentTest === 'iq2') {
        money += 2;
        addToHistory('Problem-Solving Assessment', 2);
        document.getElementById('iq-test-2').style.display = 'none';
        localStorage.setItem('iq2Completed', 'true');
    } else if (currentTest === 'consumer') {
        money += 2;
        addToHistory('Technology Adoption Study', 2);
        document.getElementById('consumer-test').style.display = 'none';
        localStorage.setItem('consumerTestCompleted', 'true');
    }
    
    testsCompleted++;
    localStorage.setItem('totalMoney', money.toString());
    localStorage.setItem('totalTests', testsCompleted.toString());
    document.getElementById('test-modal').style.display = 'none';
    updateDisplays();
    
    // Check if all tests are completed
    if (localStorage.getItem('iq1Completed') === 'true' && 
        localStorage.getItem('iq2Completed') === 'true' && 
        localStorage.getItem('consumerTestCompleted') === 'true') {
        document.querySelector('.tests-grid').innerHTML = `
            <div class="no-tests-message">
                <h3>All tests completed!</h3>
                <p>Check back tomorrow for new earning opportunities.</p>
            </div>
        `;
    }
}

// Initialize page on load
document.addEventListener('DOMContentLoaded', () => {
    // Set initial language
    elements.languageSelector.value = currentLang;
    
    // Event listeners
    elements.languageSelector.addEventListener('change', (e) => {
        currentLang = e.target.value;
        localStorage.setItem('language', currentLang);
        window.location.reload();
    });
    
    elements.payoutButton.addEventListener('click', () => {
        if (money >= 5) {
            elements.payoutButton.innerHTML = `
                <span class="button-text">${translations[currentLang].processing}</span>
                <span class="button-icon">↻</span>
            `;
            elements.payoutButton.disabled = true;
            
            setTimeout(() => {
                alert(translations[currentLang].maintenance);
                elements.payoutButton.innerHTML = `
                    <span class="button-text">${translations[currentLang].compensation}</span>
                    <span class="button-icon">→</span>
                `;
                elements.payoutButton.disabled = money < 5;
            }, 2000);
        }
    });
    
    // Hidden reset command
    setupResetCommand();
    
    // Check for completed tests
    if (localStorage.getItem('iq1Completed') === 'true') {
        document.getElementById('iq-test-1').style.display = 'none';
    }
    if (localStorage.getItem('iq2Completed') === 'true') {
        document.getElementById('iq-test-2').style.display = 'none';
    }
    if (localStorage.getItem('consumerTestCompleted') === 'true') {
        document.getElementById('consumer-test').style.display = 'none';
    }

    // Check if all tests are completed
    if (localStorage.getItem('iq1Completed') === 'true' && 
        localStorage.getItem('iq2Completed') === 'true' && 
        localStorage.getItem('consumerTestCompleted') === 'true') {
        elements.testsGrid.innerHTML = `
            <div class="no-tests-message">
                <h3>${translations[currentLang].all_completed}</h3>
                <p>${translations[currentLang].check_back}</p>
            </div>
        `;
    }

    // Update UI
    updateUIText();
    updateDisplays();
});

// Hidden reset command
function setupResetCommand() {
    let typedKeys = '';
    let resetTimeout;

    document.addEventListener('keydown', (e) => {
        typedKeys += e.key.toLowerCase();
        clearTimeout(resetTimeout);
        
        resetTimeout = setTimeout(() => {
            typedKeys = '';
        }, 2000);

        if (typedKeys.includes('skibidi')) {
            localStorage.clear();
            window.location.reload();
        }
    });
}