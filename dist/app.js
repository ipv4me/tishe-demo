(() => {
  'use strict';

  const init = () => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const header = $('.site-header');
    const menuToggle = $('#menu-toggle');
    const mobileMenu = $('#mobile-menu');

    const setMenu = (open) => {
      if (!menuToggle || !mobileMenu) return;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      mobileMenu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
    };
    menuToggle?.addEventListener('click', () => {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileMenu?.addEventListener('click', (event) => {
      if (event.target.closest('a, [data-book]')) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 901) setMenu(false);
    }, { passive: true });
    const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 20);
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();

    const reveals = $$('[data-reveal]');
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      reveals.forEach((element) => element.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
      reveals.forEach((element) => observer.observe(element));
      reducedMotion.addEventListener('change', (event) => {
        if (!event.matches) return;
        reveals.forEach((element) => element.classList.add('is-visible'));
        observer.disconnect();
      });
    }

    const tabs = $$('[data-service]');
    const panels = $$('[data-service-panel]');
    const activateTab = (tab, focus = false) => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        item.classList.toggle('is-active', selected);
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.servicePanel !== tab.dataset.service;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        let next;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        activateTab(tabs[next], true);
      });
    });
    if (tabs.length) activateTab(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);

    const openers = new WeakMap();
    const syncModalState = () => document.body.classList.toggle('modal-open', Boolean($('dialog[open]')));
    const openDialog = (dialog, opener) => {
      if (!dialog || dialog.open) return;
      openers.set(dialog, opener || document.activeElement);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      syncModalState();
    };
    const closeDialog = (dialog) => {
      if (!dialog) return;
      if (typeof dialog.close === 'function') dialog.close();
      else {
        dialog.removeAttribute('open');
        syncModalState();
        openers.get(dialog)?.focus();
      }
    };
    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('close', () => {
        syncModalState();
        const opener = openers.get(dialog);
        if (opener?.isConnected) opener.focus();
      });
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (outside) closeDialog(dialog);
      });
    });
    $$('[data-open-info]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        openDialog($(`#${button.dataset.openInfo}-dialog`), button);
      });
    });
    $$('[data-close-dialog]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        closeDialog(button.closest('dialog'));
      });
    });

    const bookingDialog = $('#booking-dialog');
    const bookingForm = $('#booking-form');
    const service = $('#appointment-service');
    const status = $('#booking-status');
    const consent = $('#appointment-consent');
    const contactMessages = {
      'appointment-name': 'Введите тестовое имя.',
      'appointment-phone': 'Введите тестовый телефон.'
    };
    Object.keys(contactMessages).forEach((id) => {
      const field = $(`#${id}`);
      field?.addEventListener('input', () => field.setCustomValidity(''));
    });
    if (consent) consent.required = true;
    let bookingStep = 1;
    const setStep = (step, focus = false) => {
      bookingStep = step;
      $$('[data-booking-step]').forEach((panel) => { panel.hidden = Number(panel.dataset.bookingStep) !== step; });
      $$('[data-step-indicator]').forEach((indicator) => {
        const current = Number(indicator.dataset.stepIndicator);
        indicator.classList.toggle('is-active', current === step);
        indicator.classList.toggle('active', current === step);
        indicator.classList.toggle('is-complete', current < step);
        if (current === step) indicator.setAttribute('aria-current', 'step');
        else indicator.removeAttribute('aria-current');
      });
      const visibleButtons = { 'booking-next': step === 1, 'booking-back': step === 2, 'booking-submit': step === 2, 'booking-restart': step === 3 };
      Object.entries(visibleButtons).forEach(([id, visible]) => { const button = $(`#${id}`); if (button) button.hidden = !visible; });
      const success = $('#booking-success');
      if (success) success.hidden = step !== 3;
      if (status) status.textContent = '';
      if (focus) {
        const panel = $(`[data-booking-step="${step}"]`);
        const target = $('h2, h3, [data-step-title]', panel || document) || panel;
        if (target) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
      }
    };
    const validateStep = () => {
      const panel = $(`[data-booking-step="${bookingStep}"]`);
      if (bookingStep === 2) Object.entries(contactMessages).forEach(([id, message]) => {
        const field = $(`#${id}`);
        if (field) field.setCustomValidity(field.value.trim() ? '' : message);
      });
      const invalid = panel && $$('input, select, textarea', panel).find((field) => !field.disabled && !field.checkValidity());
      if (!invalid) return true;
      if (status) status.textContent = bookingStep === 2
        ? contactMessages[invalid.id] || 'Подтвердите, что понимаете демонстрационный характер записи.'
        : 'Пожалуйста, выберите удобные параметры визита.';
      invalid.reportValidity();
      return false;
    };
    const resetBooking = (selectedService = 'consultation') => {
      bookingForm?.reset();
      Object.keys(contactMessages).forEach((id) => {
        const field = $(`#${id}`);
        if (field) { field.value = ''; field.setCustomValidity(''); }
      });
      if (service) service.value = [...service.options].some((option) => option.value === selectedService) ? selectedService : 'consultation';
      const days = $$('input[name="appointment-day"]');
      if (days.length && !days.some((day) => day.checked)) (days.find((day) => day.value === 'any') || days[0]).checked = true;
      const summary = $('#booking-summary');
      if (summary) summary.textContent = '';
      setStep(1);
    };
    $$('[data-book]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const returnFocus = mobileMenu?.contains(button) ? menuToggle : button;
        setMenu(false);
        resetBooking(button.dataset.book || 'consultation');
        openDialog(bookingDialog, returnFocus);
      });
    });
    $('#booking-close')?.addEventListener('click', (event) => { event.preventDefault(); closeDialog(bookingDialog); });
    $('#booking-next')?.addEventListener('click', (event) => { event.preventDefault(); if (validateStep()) setStep(2, true); });
    $('#booking-back')?.addEventListener('click', (event) => { event.preventDefault(); setStep(1, true); });
    $('#booking-restart')?.addEventListener('click', (event) => { event.preventDefault(); resetBooking(); service?.focus(); });
    if (bookingForm) {
      bookingForm.removeAttribute('action');
      bookingForm.noValidate = true;
      const advanceBooking = (event) => {
        event.preventDefault();
        if (bookingStep === 3 || !validateStep()) return;
        if (bookingStep === 1) { setStep(2, true); return; }
        const dayLabels = { weekday: 'в будний день', weekend: 'в выходной', any: 'в любой день' };
        const chosenDay = $('input[name="appointment-day"]:checked')?.value || 'any';
        const time = $('#appointment-time');
        const summary = $('#booking-summary');
        if (summary) summary.textContent = `${service?.selectedOptions[0]?.textContent || 'Первый визит'} · ${dayLabels[chosenDay] || 'в любой день'} · ${time?.selectedOptions[0]?.textContent || 'в удобное время'}.`;
        setStep(3, true);
        if (status) status.textContent = ''; // The success panel already presents and focuses the result.
      };
      bookingForm.addEventListener('submit', advanceBooking);
      $('#booking-submit')?.addEventListener('click', advanceBooking);
      resetBooking();
    }

    const faqItems = $$('details[data-faq], [data-faq] > details');
    faqItems.forEach((item) => item.addEventListener('toggle', () => {
      if (item.open) faqItems.forEach((other) => { if (other !== item) other.open = false; });
    }));
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
