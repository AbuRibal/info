const loginCard = document.getElementById('loginCard');
const messagesSection = document.getElementById('messagesSection');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');
const refreshBtn = document.getElementById('refreshBtn');
const messagesList = document.getElementById('messagesList');
const messagesCount = document.getElementById('messagesCount');

async function loadMessages() {
    const res = await fetch('/api/admin/messages', { credentials: 'same-origin' });
    if (res.status === 401) {
        loginCard.classList.remove('hidden');
        messagesSection.classList.add('hidden');
        logoutBtn.classList.add('hidden');
        return;
    }

    loginCard.classList.add('hidden');
    messagesSection.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
        messagesCount.textContent = '0 رسالة';
        messagesList.textContent = '';
        const errCard = document.createElement('div');
        errCard.className = 'card error-text';
        errCard.textContent = data.error || 'تعذر تحميل الرسائل.';
        messagesList.appendChild(errCard);
        return;
    }

    renderMessages(data.messages || []);
}

function renderMessages(messages) {
    messagesList.textContent = '';
    messagesCount.textContent = `${messages.length} رسالة`;

    if (messages.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'card';
        empty.textContent = 'لا توجد رسائل بعد.';
        messagesList.appendChild(empty);
        return;
    }

    for (const msg of messages) {
        const card = document.createElement('article');
        card.className = `message-card${msg.is_read ? '' : ' unread'}`;

        const top = document.createElement('div');
        top.className = 'message-top';

        const sender = document.createElement('strong');
        sender.textContent = `${msg.name} (${msg.email})`;

        const date = document.createElement('span');
        date.className = 'message-meta';
        date.textContent = new Date(msg.created_at).toLocaleString('ar-DZ');

        top.appendChild(sender);
        top.appendChild(date);

        const subject = document.createElement('div');
        subject.className = 'message-subject';
        subject.textContent = msg.subject;

        const body = document.createElement('p');
        body.className = 'message-body';
        body.textContent = msg.message;

        const actions = document.createElement('div');
        actions.className = 'message-actions';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'btn btn-secondary btn-sm';
        toggleBtn.textContent = msg.is_read ? 'تعيين كغير مقروءة' : 'تعيين كمقروءة';
        toggleBtn.addEventListener('click', async () => {
            await fetch('/api/admin/messages', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ id: msg.id, isRead: !msg.is_read })
            });
            loadMessages();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn btn-danger btn-sm';
        deleteBtn.textContent = 'حذف';
        deleteBtn.addEventListener('click', async () => {
            await fetch('/api/admin/messages', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ id: msg.id })
            });
            loadMessages();
        });

        actions.appendChild(toggleBtn);
        actions.appendChild(deleteBtn);

        card.appendChild(top);
        card.appendChild(subject);
        card.appendChild(body);
        card.appendChild(actions);

        messagesList.appendChild(card);
    }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const submitBtn = document.getElementById('loginSubmitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري الدخول...';
    }

    try {
        const password = document.getElementById('adminPassword').value;
        const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ password })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
            loginError.textContent = data.error || 'فشل تسجيل الدخول.';
            return;
        }

        loginForm.reset();
        await loadMessages();
    } catch {
        loginError.textContent = 'حدث خطأ في الاتصال بالخادم.';
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'دخول';
        }
    }
});

logoutBtn.addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    loadMessages();
});

refreshBtn.addEventListener('click', loadMessages);

loadMessages();
