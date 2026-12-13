/* ============================================
   NAVIGATION SCROLL
   ============================================ */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

/* ============================================
   ACTIVE NAV LINK
   ============================================ */
(function () {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav__link').forEach(link => {
    if (link.getAttribute('href') === page) link.classList.add('active');
  });
})();

/* ============================================
   MOBILE MENU
   ============================================ */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

/* ============================================
   SCROLL REVEAL
   ============================================ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ============================================
   SKILL BARS
   ============================================ */
const skillObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.skill-bar__fill').forEach(bar => {
        bar.classList.add('animated');
      });
      skillObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.25 });

document.querySelectorAll('.skills-grid').forEach(el => skillObserver.observe(el));

/* ============================================
   WORKS FILTER
   ============================================ */
const filterBtns = document.querySelectorAll('.filter-btn');
const workItems = document.querySelectorAll('.work-item');

// Show all on init (always, so cards are visible on mobile even if filter buttons are absent)
workItems.forEach(item => item.classList.add('visible'));

if (filterBtns.length) {
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const cat = btn.dataset.filter;
      workItems.forEach(item => {
        const show = cat === 'all' || (item.dataset.cat || '').split(' ').includes(cat);
        item.classList.toggle('visible', show);
      });
    });
  });
}

/* ============================================
   CONTACT FORM
   ============================================ */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const formContent = document.getElementById('formContent');
  const formSuccess = document.getElementById('formSuccess');
  const formError = document.getElementById('formError');
  const submitBtn = document.getElementById('formSubmit');
  const messageInput = document.getElementById('message');
  const messageCount = document.getElementById('messageCount');
  const contactEmail = 'arkly.onoff@gmail.com';
  const messageMaxLength = 500;

  const fields = [
    { input: document.getElementById('name'), error: document.getElementById('nameError'), message: '이름을 입력해 주세요.' },
    { input: document.getElementById('email'), error: document.getElementById('emailError'), message: '이메일을 입력해 주세요.' },
    { input: document.getElementById('subject'), error: document.getElementById('subjectError'), message: '프로젝트 종류를 입력해 주세요.' },
    { input: document.getElementById('budget'), error: document.getElementById('budgetError'), message: '예산 범위를 입력해 주세요.' },
    { input: messageInput, error: document.getElementById('messageError'), message: '프로젝트 내용을 입력해 주세요.' },
  ];

  const clearFieldError = (field) => {
    if (field.error) field.error.hidden = true;
    if (field.input) {
      field.input.classList.remove('is-invalid');
      field.input.removeAttribute('aria-invalid');
    }
  };

  const showFieldError = (field, message) => {
    if (field.error) {
      field.error.textContent = message;
      field.error.hidden = false;
    }
    if (field.input) {
      field.input.classList.add('is-invalid');
      field.input.setAttribute('aria-invalid', 'true');
    }
  };

  const clearAllFieldErrors = () => {
    fields.forEach(clearFieldError);
  };

  const updateMessageCount = () => {
    if (!messageInput || !messageCount) return;
    messageCount.textContent = String(messageInput.value.length);
  };

  fields.forEach((field) => {
    field.input?.addEventListener('input', () => clearFieldError(field));
  });

  messageInput?.addEventListener('input', updateMessageCount);
  updateMessageCount();

  const validateContactForm = () => {
    clearAllFieldErrors();

    let firstInvalid = null;
    let isValid = true;

    for (const field of fields) {
      const value = field.input?.value.trim() || '';

      if (!value) {
        showFieldError(field, field.message);
        firstInvalid = firstInvalid || field.input;
        isValid = false;
      } else if (field.input?.id === 'email' && !field.input.checkValidity()) {
        showFieldError(field, '올바른 이메일 주소를 입력해 주세요.');
        firstInvalid = firstInvalid || field.input;
        isValid = false;
      } else if (field.input?.id === 'message' && value.length > messageMaxLength) {
        showFieldError(field, '프로젝트 내용은 500자 이내로 작성해 주세요.');
        firstInvalid = firstInvalid || field.input;
        isValid = false;
      }
    }

    if (!isValid && firstInvalid) firstInvalid.focus();
    return isValid;
  };

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validateContactForm()) return;

    if (formError) formError.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '전송 중...';
    }

    const formData = new FormData(contactForm);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || 'Submit failed');
      }

      contactForm.reset();
      updateMessageCount();
      if (formContent && formSuccess) {
        formContent.style.display = 'none';
        formSuccess.classList.add('show');
      }
    } catch {
      if (formError) formError.hidden = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '메시지 보내기 →';
      }
    }
  });
}

/* ============================================
   DWH DUMMY DASHBOARD
   ============================================ */
const dwhDashboard = document.getElementById('dwhDashboard');
if (dwhDashboard) {
  const filters = dwhDashboard.querySelectorAll('.dwh-filter');
  const rows = dwhDashboard.querySelectorAll('.dwh-table tbody tr');
  const kpiValues = {
    all: { pipelines: '128', quality: '98.4%', sla: '99.1%', incidents: '3' },
    sales: { pipelines: '42', quality: '97.8%', sla: '98.6%', incidents: '1' },
    finance: { pipelines: '36', quality: '99.1%', sla: '99.4%', incidents: '1' },
    ops: { pipelines: '50', quality: '98.2%', sla: '99.0%', incidents: '1' },
  };

  const updateDashboard = (domain) => {
    const metrics = kpiValues[domain] || kpiValues.all;

    Object.entries(metrics).forEach(([key, value]) => {
      const target = dwhDashboard.querySelector(`[data-kpi="${key}"]`);
      if (target) target.textContent = value;
    });

    rows.forEach((row) => {
      const rowDomain = row.dataset.domain;
      row.classList.toggle('is-hidden', domain !== 'all' && rowDomain !== domain);
    });
  };

  filters.forEach((filter) => {
    filter.addEventListener('click', () => {
      const domain = filter.dataset.domain || 'all';

      filters.forEach((btn) => {
        const isActive = btn === filter;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });

      updateDashboard(domain);
    });
  });
}
