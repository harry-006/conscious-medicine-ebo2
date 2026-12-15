(() => {
  'use strict';

  /**
   * Optional webhook endpoint (e.g., GoHighLevel / Zapier / API route)
   * Leave empty to handle submissions locally in preview mode.
   */
  const WEBHOOK_URL = '';

  /* ------------------------------------------------------------------------
     Meta Pixel & GTM DataLayer Helper
     ------------------------------------------------------------------------ */
  function trackEvent(eventName, params = {}) {
    if (typeof window.fbq === 'function') {
      window.fbq('track', eventName, params);
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: `cmed_${eventName.toLowerCase()}`,
      ...params,
    });
  }

  /* ------------------------------------------------------------------------
     UTM & Meta Attribution Capture (persists across session)
     ------------------------------------------------------------------------ */
  const ATTRIBUTION_KEYS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'fbclid',
  ];

  function readStoredAttribution() {
    try {
      return JSON.parse(sessionStorage.getItem('cmed_attribution') || '{}');
    } catch {
      return {};
    }
  }

  function writeStoredAttribution(data) {
    try {
      sessionStorage.setItem('cmed_attribution', JSON.stringify(data));
    } catch {
      // Ignore storage errors in restricted contexts (e.g., private file:// views)
    }
  }

  function captureAttribution() {
    const params = new URLSearchParams(window.location.search);
    const stored = readStoredAttribution();

    ATTRIBUTION_KEYS.forEach((key) => {
      const value = params.get(key);
      if (value) {
        stored[key] = value;
      }
    });

    writeStoredAttribution(stored);

    ATTRIBUTION_KEYS.forEach((key) => {
      const input = document.getElementById(key);
      if (input && stored[key]) {
        input.value = stored[key];
      }
    });

    return stored;
  }

  const attribution = captureAttribution();

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNavDrawer = document.getElementById('mobile-nav-drawer');

  function setMobileMenuOpen(isOpen) {
    if (!mobileMenuToggle || !mobileNavDrawer) return;
    mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileMenuToggle.classList.toggle('is-open', isOpen);
    mobileNavDrawer.hidden = !isOpen;
  }

  if (mobileMenuToggle && mobileNavDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      const expanded = mobileMenuToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenuOpen(!expanded);
    });

    document.querySelectorAll('[data-close-mobile-nav]').forEach((el) => {
      el.addEventListener('click', () => setMobileMenuOpen(false));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) {
        setMobileMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Modal Management (Booking)
     ------------------------------------------------------------------------ */
  const bookingModal = document.getElementById('booking-modal');
  const formView = document.getElementById('booking-form-view');
  const successView = document.getElementById('booking-success-view');
  const form = document.getElementById('discovery-form');
  const ctaLocationInput = document.getElementById('cta_location');

  let lastFocusedElement = null;

  function openModal(modal, focusSelector) {
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const target = focusSelector ? modal.querySelector(focusSelector) : modal.querySelector('.modal-close');
    if (target) {
      requestAnimationFrame(() => target.focus());
    }
  }

  function closeAllModals() {
    if (bookingModal && !bookingModal.hidden) {
      bookingModal.hidden = true;
    }
    document.body.style.overflow = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  // Open booking modal buttons
  document.querySelectorAll('[data-open-booking]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const location = btn.getAttribute('data-cta-location') || 'page';
      if (ctaLocationInput) {
        ctaLocationInput.value = location;
      }

      // Reset to form view if previously submitted
      if (formView && successView) {
        formView.hidden = false;
        successView.hidden = true;
      }

      trackEvent('InitiateCheckout', {
        content_name: '15-minute complimentary discovery call',
        cta_location: location,
      });

      openModal(bookingModal, '#first-name');
    });
  });

  // Track phone clicks
  document.querySelectorAll('[data-track="phone-click"]').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('Contact', {
        contact_method: 'phone',
        phone_number: '(678) 261-7879',
      });
    });
  });

  // Close modal buttons & backdrop click
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  if (bookingModal) {
    bookingModal.addEventListener('click', (event) => {
      if (event.target === bookingModal) {
        closeAllModals();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setMobileMenuOpen(false);
      closeAllModals();
    }
  });

  /* ------------------------------------------------------------------------
     Booking Form Validation, Formatting & Submission
     ------------------------------------------------------------------------ */
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const digits = phoneInput.value.replace(/\D/g, '').slice(0, 10);
      if (digits.length >= 7) {
        phoneInput.value = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
      } else if (digits.length >= 4) {
        phoneInput.value = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
      } else {
        phoneInput.value = digits;
      }
    });
  }

  function setFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorEl = document.querySelector(`[data-error-for="${fieldId}"]`);
    if (field) {
      field.classList.toggle('is-invalid', Boolean(message));
    }
    if (errorEl) {
      errorEl.textContent = message || '';
    }
  }

  function validateForm() {
    let valid = true;

    const firstName = document.getElementById('first-name').value.trim();
    const lastName = document.getElementById('last-name').value.trim();
    const phoneDigits = document.getElementById('phone').value.replace(/\D/g, '');
    const email = document.getElementById('email').value.trim();
    const consent = document.getElementById('consent').checked;

    if (!firstName) {
      setFieldError('first-name', 'Please enter your first name.');
      valid = false;
    } else {
      setFieldError('first-name', '');
    }

    if (!lastName) {
      setFieldError('last-name', 'Please enter your last name.');
      valid = false;
    } else {
      setFieldError('last-name', '');
    }

    if (phoneDigits.length < 10) {
      setFieldError('phone', 'Please enter a valid 10-digit phone number.');
      valid = false;
    } else {
      setFieldError('phone', '');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setFieldError('email', 'Please enter a valid email address.');
      valid = false;
    } else {
      setFieldError('email', '');
    }

    if (!consent) {
      setFieldError('consent', 'Please acknowledge that this call is informational.');
      valid = false;
    } else {
      setFieldError('consent', '');
    }

    return valid;
  }

  if (form) {
    // Clear individual field errors as user types/changes
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.addEventListener('input', () => setFieldError(el.id, ''));
      el.addEventListener('change', () => setFieldError(el.id, ''));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!validateForm()) return;

      const submitBtn = document.getElementById('submit-booking-btn');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      const formData = new FormData(form);
      const payload = {
        ...Object.fromEntries(formData.entries()),
        attribution,
        submittedAt: new Date().toISOString(),
        pageUrl: window.location.href,
      };

      try {
        if (WEBHOOK_URL) {
          const response = await fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
          }
        } else {
          // Local/demo delay for crisp UX feedback
          await new Promise((resolve) => setTimeout(resolve, 350));
        }

        trackEvent('Lead', {
          content_name: 'EBO2 15-minute discovery call',
          cta_location: payload.cta_location || 'page',
        });

        const summaryEl = document.getElementById('success-summary');
        if (summaryEl) {
          const firstName = payload.firstName ? `, ${payload.firstName}` : '';
          summaryEl.textContent = `Thank you${firstName}. A Conscious Medicine coordinator will reach out during your preferred window (${payload.callWindow}) to confirm your 15-minute discovery call.`;
        }

        form.reset();
        captureAttribution();
        formView.hidden = true;
        successView.hidden = false;
      } catch (err) {
        console.error('Discovery call submission error:', err);
        setFieldError(
          'consent',
          'We could not submit right now. Please call us directly at (678) 261-7879.'
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Subtle Scroll Reveal Animations
     ------------------------------------------------------------------------ */
  const revealTargets = document.querySelectorAll(
    '.session-step, .protocol-diagram-card, .team-mini-card, .eligibility-card, .next-step-card, .faq-item'
  );

  if (
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    revealTargets.forEach((el) => el.classList.add('reveal'));

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );

    revealTargets.forEach((el) => observer.observe(el));
  }
})();
