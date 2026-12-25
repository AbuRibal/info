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

// شريط المشاريع الأفقي مع نقاط التنقل
const projectsCarousel = document.getElementById('projectsCarousel');
const projectsDotsContainer = document.getElementById('projectsDots');

if (projectsCarousel && projectsDotsContainer) {
    const projectCards = Array.from(projectsCarousel.querySelectorAll('.project-card'));
    const dots = [];

    const setActiveDot = (activeIndex) => {
        dots.forEach((dot, idx) => {
            const isActive = idx === activeIndex;
            dot.classList.toggle('active', isActive);
            dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
    };

    const scrollToCard = (card) => {
        const containerRect = projectsCarousel.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const containerCenter = containerRect.left + containerRect.width / 2;
        const cardCenter = cardRect.left + cardRect.width / 2;
        const delta = cardCenter - containerCenter;
        projectsCarousel.scrollBy({ left: delta, behavior: 'smooth' });
    };

    projectCards.forEach((card, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'project-dot' + (index === 0 ? ' active' : '');
        dot.setAttribute('aria-label', `عرض المشروع ${index + 1}`);
        dot.setAttribute('aria-current', index === 0 ? 'true' : 'false');
        dot.addEventListener('click', () => {
            setActiveDot(index);
            scrollToCard(card);
        });
        projectsDotsContainer.appendChild(dot);
        dots.push(dot);
    });

    const updateActiveDotOnScroll = () => {
        const containerRect = projectsCarousel.getBoundingClientRect();
        const containerCenter = containerRect.left + containerRect.width / 2;
        let closestIndex = 0;
        let minDistance = Infinity;

        projectCards.forEach((card, index) => {
            const cardRect = card.getBoundingClientRect();
            const cardCenter = cardRect.left + cardRect.width / 2;
            const distance = Math.abs(cardCenter - containerCenter);
            if (distance < minDistance) {
                minDistance = distance;
                closestIndex = index;
            }
        });

        setActiveDot(closestIndex);
    };

    let scrollRafId = null;
    projectsCarousel.addEventListener('scroll', () => {
        if (scrollRafId !== null) return;
        scrollRafId = requestAnimationFrame(() => {
            updateActiveDotOnScroll();
            scrollRafId = null;
        });
    }, { passive: true });

    window.addEventListener('resize', updateActiveDotOnScroll);
}

// نموذج الاتصال: إرسال آمن إلى الخادم (Vercel API + Neon Postgres)
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
const contactSubmitBtn = document.getElementById('contactSubmitBtn');

if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('contactName').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const subject = document.getElementById('contactSubject').value.trim();
        const message = document.getElementById('contactMessage').value.trim();
        const website = document.getElementById('contactWebsite')?.value || '';

        if (contactSubmitBtn) {
            contactSubmitBtn.disabled = true;
            contactSubmitBtn.textContent = 'جاري الإرسال...';
        }
        if (formStatus) {
            formStatus.textContent = '';
            formStatus.style.color = '';
        }

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, subject, message, website })
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.ok) {
                if (formStatus) {
                    formStatus.textContent = data.error || 'تعذر إرسال الرسالة. يرجى المحاولة لاحقاً.';
                    formStatus.style.color = '#dc2626';
                }
                return;
            }

            if (formStatus) {
                formStatus.textContent = data.message || 'تم إرسال رسالتك بنجاح.';
                formStatus.style.color = '#16a34a';
            }
            contactForm.reset();
        } catch {
            if (formStatus) {
                formStatus.textContent = 'حدث خطأ في الاتصال بالخادم. يرجى المحاولة لاحقاً.';
                formStatus.style.color = '#dc2626';
            }
        } finally {
            if (contactSubmitBtn) {
                contactSubmitBtn.disabled = false;
                contactSubmitBtn.textContent = 'إرسال الرسالة';
            }
        }
    });
}
