// تفعيل القائمة المتحركة على الهواتف
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('.nav-menu');

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        menuToggle.querySelector('i').classList.toggle('fa-bars');
        menuToggle.querySelector('i').classList.toggle('fa-times');
    });

    // إغلاق القائمة عند النقر على رابط
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            menuToggle.querySelector('i').classList.add('fa-bars');
            menuToggle.querySelector('i').classList.remove('fa-times');
        });
    });
}

// تغيير النافبار عند التمرير وإظهار زر العودة للأعلى
const navbar = document.querySelector('.navbar');
const backToTop = document.querySelector('.back-to-top');
window.addEventListener('scroll', () => {
    if (navbar) {
        navbar.classList.toggle('scrolled', window.scrollY > 100);
    }

    if (backToTop) {
        backToTop.classList.toggle('visible', window.scrollY > 300);
    }
});

// تفعيل الروابط النشطة عند التمرير
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
    const scrollY = window.pageYOffset;

    sections.forEach(section => {
        const sectionHeight = section.offsetHeight;
        const sectionTop = section.offsetTop - 100;
        const sectionId = section.getAttribute('id');
        const navLink = document.querySelector(`.nav-link[href*="${sectionId}"]`);

        if (navLink) {
            if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                navLink.classList.add('active');
            } else {
                navLink.classList.remove('active');
            }
        }
    });
});

// إضافة السنة الحالية في الفوتر
const yearEl = document.getElementById('currentYear');
if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
}

// تحريك أشرطة المهارات عند الظهور
const skills = document.querySelectorAll('.skill-level');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const skillLevel = entry.target;
            const width = skillLevel.style.width;
            skillLevel.style.width = '0';
            setTimeout(() => {
                skillLevel.style.width = width;
            }, 300);
            observer.unobserve(skillLevel);
        }
    });
}, { threshold: 0.5 });

skills.forEach(skill => observer.observe(skill));

// تفاعل بطاقات الخدمات (الالتفاف والتكبير عند الضغط على الهاتف أو لوحة المفاتيح)
const serviceCards = document.querySelectorAll('.service-card');
serviceCards.forEach(card => {
    const toggleCard = () => {
        const isAlreadyFlipped = card.classList.contains('is-flipped');
        serviceCards.forEach(c => {
            c.classList.remove('is-flipped');
            c.setAttribute('aria-expanded', 'false');
        });
        if (!isAlreadyFlipped) {
            card.classList.add('is-flipped');
            card.setAttribute('aria-expanded', 'true');
        }
    };

    card.addEventListener('click', toggleCard);
    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCard();
        }
    });
});

// نموذج الاتصال: فتح تطبيق البريد برسالة منسقة
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('contactName').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const subject = document.getElementById('contactSubject').value.trim();
        const message = document.getElementById('contactMessage').value.trim();

        const mailBody = `الاسم: ${name}\nالبريد الإلكتروني: ${email}\n\n${message}`;
        const mailtoUrl = `mailto:rafikboularache1@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody)}`;

        window.location.href = mailtoUrl;

        if (formStatus) {
            formStatus.textContent = 'تم تجهيز الرسالة في تطبيق البريد الخاص بك لإرسالها إلى rafikboularache1@gmail.com.';
        }
        contactForm.reset();
    });
}
