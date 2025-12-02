let currentQuiz = null;
let currentQuestionIndex = 0;
let userAnswers = [];
let questionCount = 0;
let savedQuizCode = '';

// Generate random quiz code
function generateQuizCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'QUIZ';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Show section
async function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    if (sectionId === 'quizzes') {
        await displayQuizzes();
    } else if (sectionId === 'create') {
        resetCreateForm();
    }
}

// Check URL for quiz code
async function checkUrlForQuiz() {
    const urlParams = new URLSearchParams(window.location.search);
    const quizCode = urlParams.get('quiz');
    if (quizCode) {
        document.getElementById('quizCodeInput').value = quizCode;
        await joinByCode();
    }
}

// Join by code
async function joinByCode() {
    const code = document.getElementById('quizCodeInput').value.trim().toUpperCase();
    if (!code) {
        alert('Please enter a quiz code');
        return;
    }

    showSection('loading');
    try {
        const result = await window.storage.get(code, true);
        if (result && result.value) {
            currentQuiz = JSON.parse(result.value);
            currentQuestionIndex = 0;
            userAnswers = [];
            showSection('takeQuiz');
            displayQuestion();
        } else {
            alert('Quiz not found! Please check the code and try again.');
            showSection('joinQuiz');
        }
    } catch (error) {
        alert('Quiz not found! Please check the code and try again.');
        showSection('joinQuiz');
    }
}

// Add question
function addQuestion() {
    questionCount++;
    const container = document.getElementById('questionsContainer');
    const questionCard = document.createElement('div');
    questionCard.className = 'question-card';
    questionCard.id = `question-${questionCount}`;
    questionCard.innerHTML = `
        <h4>Question ${questionCount}</h4>
        <div class="form-group">
            <label>Question Text</label>
            <input type="text" class="question-text" placeholder="Enter your question...">
        </div>
        <div class="options-container">
            <label>Options</label>
            <div class="option-input">
                <input type="text" class="option-text" placeholder="Option 1">
            </div>
            <div class="option-input">
                <input type="text" class="option-text" placeholder="Option 2">
            </div>
        </div>
        <button class="add-option-btn" onclick="addOption(${questionCount})">+ Add Option</button>
        <div class="correct-answer">
            <label>Correct Answer</label>
            <select class="correct-select">
                <option value="0">Option 1</option>
                <option value="1">Option 2</option>
            </select>
        </div>
    `;
    container.appendChild(questionCard);
}

// Add option to question
function addOption(questionId) {
    const card = document.getElementById(`question-${questionId}`);
    const container = card.querySelector('.options-container');
    const optionCount = container.querySelectorAll('.option-input').length;
    
    const optionDiv = document.createElement('div');
    optionDiv.className = 'option-input';
    optionDiv.innerHTML = `
        <input type="text" class="option-text" placeholder="Option ${optionCount + 1}">
        <button onclick="this.parentElement.remove(); updateCorrectAnswers(${questionId})">Remove</button>
    `;
    container.appendChild(optionDiv);
    updateCorrectAnswers(questionId);
}

// Update correct answer dropdown
function updateCorrectAnswers(questionId) {
    const card = document.getElementById(`question-${questionId}`);
    const options = card.querySelectorAll('.option-text');
    const select = card.querySelector('.correct-select');
    const currentValue = select.value;
    
    select.innerHTML = '';
    options.forEach((opt, i) => {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = `Option ${i + 1}`;
        select.appendChild(option);
    });
    
    if (currentValue < options.length) {
        select.value = currentValue;
    }
}

// Save quiz
async function saveQuiz() {
    const title = document.getElementById('quizTitle').value.trim();
    const desc = document.getElementById('quizDesc').value.trim();
    
    if (!title) {
        alert('Please enter a quiz title');
        return;
    }

    const questions = [];
    const questionCards = document.querySelectorAll('.question-card');
    
    questionCards.forEach(card => {
        const questionText = card.querySelector('.question-text').value.trim();
        const optionInputs = card.querySelectorAll('.option-text');
        const correctIndex = parseInt(card.querySelector('.correct-select').value);
        
        const options = [];
        optionInputs.forEach(input => {
            if (input.value.trim()) {
                options.push(input.value.trim());
            }
        });
        
        if (questionText && options.length >= 2) {
            questions.push({
                question: questionText,
                options: options,
                correctAnswer: correctIndex
            });
        }
    });

    if (questions.length === 0) {
        alert('Please add at least one complete question');
        return;
    }

    showSection('loading');

    const quizCode = generateQuizCode();
    const quizData = {
        id: Date.now(),
        code: quizCode,
        title: title,
        description: desc,
        questions: questions,
        createdAt: new Date().toLocaleDateString()
    };

    try {
        await window.storage.set(quizCode, JSON.stringify(quizData), true);
        
        savedQuizCode = quizCode;
        const shareUrl = `${window.location.origin}${window.location.pathname}?quiz=${quizCode}`;
        
        document.getElementById('savedQuizCode').textContent = quizCode;
        document.getElementById('savedQuizLink').textContent = shareUrl;
        
        showSection('quizSaved');
    } catch (error) {
        alert('Error saving quiz. Please try again.');
        showSection('create');
    }
}

// Copy link
function copyLink() {
    const link = document.getElementById('savedQuizLink').textContent;
    navigator.clipboard.writeText(link).then(() => {
        alert('Link copied to clipboard!');
    });
}

// Reset create form
function resetCreateForm() {
    document.getElementById('quizTitle').value = '';
    document.getElementById('quizDesc').value = '';
    document.getElementById('questionsContainer').innerHTML = '';
    questionCount = 0;
    addQuestion();
}

// Display quizzes
async function displayQuizzes() {
    const container = document.getElementById('quizList');
    container.innerHTML = '<div class="loading">Loading quizzes...</div>';

    try {
        const result = await window.storage.list('QUIZ', true);
        
        if (!result || !result.keys || result.keys.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No quizzes yet!</h3><p>Create your first quiz to get started.</p></div>';
            return;
        }

        container.innerHTML = '';
        
        for (const key of result.keys) {
            try {
                const quizResult = await window.storage.get(key, true);
                if (quizResult && quizResult.value) {
                    const quiz = JSON.parse(quizResult.value);
                    const item = document.createElement('div');
                    item.className = 'quiz-item';
                    item.onclick = () => startQuiz(quiz.code);
                    item.innerHTML = `
                        <h3>${quiz.title}</h3>
                        <p>${quiz.description}</p>
                        <p><small>${quiz.questions.length} questions • Code: ${quiz.code} • Created: ${quiz.createdAt}</small></p>
                    `;
                    container.appendChild(item);
                }
            } catch (e) {
                console.error('Error loading quiz:', e);
            }
        }

        if (container.children.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No quizzes available</h3><p>Be the first to create one!</p></div>';
        }
    } catch (error) {
        container.innerHTML = '<div class="empty-state"><h3>Error loading quizzes</h3><p>Please try again later.</p></div>';
    }
}

// Start quiz
async function startQuiz(quizCode) {
    showSection('loading');
    try {
        const result = await window.storage.get(quizCode, true);
        if (result && result.value) {
            currentQuiz = JSON.parse(result.value);
            currentQuestionIndex = 0;
            userAnswers = [];
            showSection('takeQuiz');
            displayQuestion();
        } else {
            alert('Quiz not found!');
            showSection('quizzes');
        }
    } catch (error) {
        alert('Error loading quiz!');
        showSection('quizzes');
    }
}

// Display question
function displayQuestion() {
    if (currentQuestionIndex >= currentQuiz.questions.length) {
        showResults();
        return;
    }

    const question = currentQuiz.questions[currentQuestionIndex];
    const progress = document.getElementById('progress');
    const display = document.getElementById('questionDisplay');

    progress.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuiz.questions.length}`;
    
    display.innerHTML = `
        <h3>${question.question}</h3>
        <div class="options">
            ${question.options.map((opt, i) => `
                <div class="option" onclick="selectOption(${i})" data-option="${i}">
                    ${opt}
                </div>
            `).join('')}
        </div>
    `;
}

// Select option
function selectOption(index) {
    document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
    document.querySelector(`[data-option="${index}"]`).classList.add('selected');
    userAnswers[currentQuestionIndex] = index;
}

// Next question
function nextQuestion() {
    if (userAnswers[currentQuestionIndex] === undefined) {
        alert('Please select an answer');
        return;
    }
    currentQuestionIndex++;
    displayQuestion();
}

// Show results
function showResults() {
    let score = 0;
    currentQuiz.questions.forEach((q, i) => {
        if (userAnswers[i] === q.correctAnswer) {
            score++;
        }
    });

    const percentage = Math.round((score / currentQuiz.questions.length) * 100);
    document.getElementById('scoreText').textContent = `${score} / ${currentQuiz.questions.length}`;
    
    let message = '';
    if (percentage >= 80) {
        message = '🎉 Excellent! You aced it!';
    } else if (percentage >= 60) {
        message = '👍 Good job! Keep it up!';
    } else if (percentage >= 40) {
        message = '👌 Not bad! Practice more!';
    } else {
        message = '💪 Keep trying! You\'ll do better!';
    }
    
    document.getElementById('scoreMessage').textContent = message;
    showSection('results');
}

// Initialize
checkUrlForQuiz();