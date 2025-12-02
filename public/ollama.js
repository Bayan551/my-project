document.addEventListener('DOMContentLoaded', () => {
    const sendBtn = document.getElementById('send-btn');
    const questionInput = document.getElementById('question-input');
    const chatHistory = document.getElementById('chat-history');
    const skillTitle = document.getElementById('skill-title');

    sendBtn.addEventListener('click', async () => {
        const question = questionInput.value;
        if (!question) return;

        appendMessage('user', question);
        questionInput.value = '';

        try {
            const response = await fetch('/api/ollama/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    question: `As an expert in ${skillTitle.textContent}, ${question}`,
                 }),
            });

            const data = await response.json();
            appendMessage('ai', data.response);
        } catch (error) {
            console.error('Error fetching AI response:', error);
            appendMessage('ai', 'Sorry, I am unable to answer at this time.');
        }
    });

    function appendMessage(sender, message) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('chat-message', `${sender}-message`);
        messageElement.textContent = message;
        chatHistory.appendChild(messageElement);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }
});
