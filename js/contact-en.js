// Le formulaire reste utilisable sans JavaScript grâce à son action HTML.
(() => {
  'use strict';

  const form = document.getElementById('callback-form');
  if (!form) return;

  // Endpoint public fourni par le propriétaire du formulaire. Aucune clé secrète côté client.
  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mzegzwye';
  form.action = FORMSPREE_ENDPOINT;
  const pageUrl = () => window.location.origin + window.location.pathname;
  const recipient = 'philippeszelag@gmail.com';
  const subject = 'Contact request from philippeszelag.fr';
  const sourceInput = form.elements.namedItem('page') || form.elements.namedItem('_url');
  if (sourceInput) {
    sourceInput.name = 'page';
    sourceInput.value = pageUrl();
  }
  // Assure également la compatibilité avec une ancienne page HTML mise en cache.
  const honey = form.querySelector('#callback-honey');
  if (honey) honey.name = '_gotcha';
  const subjectField = form.elements.namedItem('subject') || form.elements.namedItem('_subject');
  if (subjectField) subjectField.name = 'subject';

  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById('callback-status');
  const verificationButton = document.getElementById('callback-verification');
  if (!button || !status) return;

  const idleLabel = button.textContent;
  let pending = false;

  // Le secours ouvre un brouillon local : le visiteur doit l'envoyer lui-même.
  // Aucune donnée saisie n'est transmise à GA4 ni enregistrée sur le site.
  const draftText = () => {
    const value = (name) => (form.elements.namedItem(name)?.value || '').trim();
    return [
      'Hello Philippe,',
      '',
      value('message') || 'I would like to get in touch.',
      '',
      ...(value('name') ? ['Name: ' + value('name')] : []),
      ...(value('email') ? ['Email address: ' + value('email')] : []),
      '',
      'Request from: ' + pageUrl()
    ].join('\n');
  };

  const setStatus = (message, state = 'success') => {
    status.textContent = message;
    status.dataset.state = state;
    status.setAttribute('role', state === 'error' ? 'alert' : 'status');
    if (state === 'error') status.focus();
  };

  const errorMessages = {
    activation: 'The contact service is not activated yet. Your details remain in the form; you can prepare an email instead.',
    captcha: 'The service requires additional verification. You can prepare an email or try again later.',
    rate_limit: 'The contact service is receiving too many requests. You can prepare an email or try again later.',
    unavailable: 'The contact service is temporarily unavailable. You can prepare an email using your existing details.',
    validation: 'The form was not accepted. Check your details or prepare an email.',
    rejected: 'Your request was not accepted. You can prepare an email or try again.',
    invalid_response: 'Submission could not be confirmed. Your details remain in the form. You can prepare an email; avoid repeated submissions if the first request may have succeeded.',
    network: 'Submission could not be confirmed: the contact service may be unavailable. Your details remain in the form. You can prepare an email.',
    timeout: 'The contact service is not responding. Submission could not be confirmed. Prepare an email without re-entering your details.'
  };

  const submissionError = (code) => {
    const error = new Error('Contact request not confirmed');
    error.code = code;
    return error;
  };

  const classifyResponse = (response, result) => {
    if (response.status === 429) return 'rate_limit';
    if (response.status >= 500) return 'unavailable';
    if (response.status === 400 || response.status === 422) return 'validation';
    if (!response.ok) return 'rejected';
    if (!result || typeof result !== 'object' || Array.isArray(result)) return 'invalid_response';
    // Un accusé explicite de Formspree est nécessaire pour compter un lead.
    if (result.errors?.length || result.error) return 'rejected';
    return result.ok === true ? null : 'invalid_response';
  };

  // Un secours indépendant de Formspree reste accessible.
  // Un bouton explicite reste disponible même avant le premier essai.
  let copyButton = null;
  if (verificationButton) {
    verificationButton.type = 'button';
    verificationButton.textContent = 'Prepare an email';
    verificationButton.dataset.trackContact = 'email';
    verificationButton.hidden = false;
    verificationButton.addEventListener('click', () => {
      if (pending) return;
      const link = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(draftText());
      setStatus('An email draft has been handed to your mail app. Send it from there; no submission has been confirmed on this site.', 'pending');
      window.location.href = link;
    });
    if (typeof navigator.clipboard?.writeText === 'function') {
      copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'callback-submit callback-verification';
      copyButton.textContent = 'Copy my message';
      copyButton.hidden = true;
      verificationButton.insertAdjacentElement('afterend', copyButton);
      copyButton.addEventListener('click', async () => {
        if (pending) return;
        try {
          await navigator.clipboard.writeText(draftText());
          setStatus('Message copied. Paste it into your email app; nothing has been sent.', 'pending');
        } catch (_) {
          setStatus('Automatic copying is unavailable. Select your message or prepare an email.', 'error');
        }
      });
    }
  }

  if (typeof window.fetch !== 'function' || typeof window.AbortController !== 'function') return;

  const restoreButtons = () => {
    pending = false;
    button.disabled = false;
    button.textContent = idleLabel;
    if (verificationButton) verificationButton.disabled = false;
    if (copyButton) copyButton.disabled = false;
    form.removeAttribute('aria-busy');
  };

  const submissionId = () => {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'callback-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  };

  form.addEventListener('submit', async (event) => {
    if (pending) {
      event.preventDefault();
      return;
    }

    ['email', 'name', 'message'].forEach((field) => {
      const input = form.elements.namedItem(field);
      if (input) input.value = input.value.trim();
    });
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }

    const honeypot = form.querySelector('#callback-honey');
    if (honeypot && honeypot.value.trim()) {
      event.preventDefault();
      setStatus('Your request could not be sent. Please try again or email me directly.', 'error');
      return;
    }

    if (sourceInput) sourceInput.value = pageUrl();
    pending = true;
    button.disabled = true;
    if (verificationButton) verificationButton.disabled = true;
    if (copyButton) copyButton.disabled = true;
    form.setAttribute('aria-busy', 'true');

    event.preventDefault();
    button.textContent = 'Sending…';
    if (copyButton) copyButton.hidden = true;
    setStatus('Your request is being submitted.', 'pending');

    let timeout;

    try {
      const controller = new window.AbortController();
      timeout = window.setTimeout(() => controller.abort(), 10000);
      const data = new FormData(form);
      data.set('subject', subject);
      data.set('page', pageUrl());
      data.set('_gotcha', '');
      // Ne pas fixer Content-Type : le navigateur génère la frontière multipart.
      const response = await window.fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'strict-origin',
        signal: controller.signal,
        body: data
      });
      const body = await response.text();
      let result = null;
      try { result = JSON.parse(body); } catch (_) { /* Réponse non JSON. */ }
      const errorCode = classifyResponse(response, result);
      if (errorCode) throw submissionError(errorCode);

      form.reset();
      if (sourceInput) sourceInput.value = pageUrl();
      setStatus('Your request has been recorded by the contact service. Thank you!');

      // L’événement ne contient jamais les coordonnées ou le message du visiteur.
      try {
        window.PSTracking?.generateLead?.('callback_form', submissionId());
      } catch (_) {
        // Une indisponibilité du suivi ne change pas le résultat de l’envoi.
      }
    } catch (error) {
      const errorCode = error && error.name === 'AbortError'
        ? 'timeout'
        : error && error.code && errorMessages[error.code] ? error.code : 'network';
      setStatus(errorMessages[errorCode], 'error');
      if (verificationButton) verificationButton.hidden = false;
      if (copyButton) copyButton.hidden = false;
    } finally {
      if (timeout !== undefined) window.clearTimeout(timeout);
      restoreButtons();
    }
  });

  // Les boutons redeviennent utilisables si le visiteur revient du fournisseur.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restoreButtons();
      if (status.dataset.state === 'pending') status.textContent = '';
    }
  });
})();
