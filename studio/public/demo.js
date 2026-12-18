(() => {
  // Both forms share the same protected sender and retry behavior.
  function connectForm(form, {prefix, details, subject, onSuccess}) {
    const status = document.getElementById(prefix + '-status');
    const draft = document.getElementById(prefix + '-email-draft');
    const recovery = document.getElementById(prefix + '-recovery');
    const copyStatus = document.getElementById(prefix + '-copy-status');
    const button = form.querySelector('[type="submit"]');
    const label = button.textContent;
    const {email, phone, website} = form.elements;
    let lastRequest;

    function requestText() {
      return subject + '\n\nEmail: ' + email.value.trim() + '\nPhone: ' + phone.value.trim() + '\n\n' + details();
    }
    function updateDraft() {
      draft.href = 'mailto:joe@spotlightsociety.org?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(requestText());
    }
    draft.addEventListener('click', updateDraft);
    document.getElementById(prefix + '-copy-request').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('Send to: joe@spotlightsociety.org\n\n' + requestText());
        copyStatus.textContent = 'Request copied. Paste it into your email app and send it to joe@spotlightsociety.org.';
      } catch {
        copyStatus.textContent = 'Select and copy your request details, then email joe@spotlightsociety.org.';
      }
    });
    function fieldError(field, message = '') {
      field.setCustomValidity(message);
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
      const error = document.getElementById(prefix + '-' + field.name + '-error');
      if (error) error.textContent = message;
    }
    form.addEventListener('input', event => {
      fieldError(event.target);
      copyStatus.textContent = '';
      if (!status.dataset.error) status.textContent = '';
      updateDraft();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      const digits = phone.value.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15 || !/^[+()\d .-]+$/.test(phone.value.trim())) {
        fieldError(phone, 'Enter a phone number with 7–15 digits.');
      }
      if (!form.reportValidity()) return;
      const fields = {email: email.value.trim(), phone: phone.value.trim(), details: details(), website: website.value};
      const key = JSON.stringify(fields);
      if (lastRequest?.key !== key) lastRequest = {key, id: crypto.randomUUID()};
      button.disabled = true;
      button.textContent = 'Sending…';
      status.textContent = copyStatus.textContent = '';
      status.removeAttribute('data-error');
      for (const field of form.elements) if ('readOnly' in field) field.readOnly = true;
      try {
        const response = await fetch('/api/demo', {
          method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json'},
          body:JSON.stringify({...fields, requestId:lastRequest.id}), signal:AbortSignal.timeout(35_000)
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || result?.ok !== true) {
          for (const name of ['email','phone','details']) {
            if (result?.errors?.[name]) fieldError(form.elements[name], result.errors[name]);
          }
          throw new Error(result?.message || 'Delivery could not be confirmed.');
        }
        status.textContent = onSuccess(result);
        form.reset();
        lastRequest = null;
        updateDraft();
      } catch (error) {
        status.setAttribute('data-error','true');
        status.textContent = (error.name === 'TimeoutError' ? 'Sending timed out.' : error.message) +
          ' Your request is still here. Use the email or copy option below.';
        recovery.hidden = false;
        updateDraft();
      } finally {
        for (const field of form.elements) if ('readOnly' in field) field.readOnly = false;
        button.disabled = false;
        button.textContent = label;
        if (status.getClientRects().length) status.focus();
      }
    });
  }

  const demo = document.querySelector('#demo-form');
  if (demo) connectForm(demo, {
    prefix:'demo', subject:'Project request — Spotlight Society',
    details:() => demo.elements.details.value.trim(), onSuccess:result => result.message
  });

  const dialog = document.querySelector('#call-dialog');
  if (!dialog?.showModal) return;
  const trigger = document.querySelector('#book-call');
  const form = document.querySelector('#call-form');
  const {date, time} = form.elements;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const displayTime = new Intl.DateTimeFormat('en-US', {
    weekday:'long', month:'long', day:'numeric', year:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
  document.querySelector('#call-zone').textContent = 'Your time zone · ' + zone.replaceAll('_', ' ');
  function preferredTime() {
    return new Date(date.value + 'T' + time.value);
  }
  function validateTime() {
    time.setCustomValidity('');
    if (!date.value || !time.value) return;
    const when = preferredTime();
    if (when <= new Date()) time.setCustomValidity('Choose a time in the future.');
    else if (when.getHours() !== Number(time.value.slice(0,2))) {
      time.setCustomValidity('That time falls during a clock change. Please choose another time.');
    }
  }
  form.addEventListener('submit', validateTime);
  connectForm(form, {
    prefix:'call', subject:'Call request — Spotlight Society',
    details:() => {
      const when = preferredTime();
      const preferred = Number.isNaN(when.getTime()) ? '' : displayTime.format(when) + ' (' + zone + ')';
      return ('Call request\nPreferred time: ' + preferred + '\n\n' + form.elements.details.value.trim()).trim();
    },
    onSuccess:() => {
      form.classList.add('sent');
      document.querySelector('#call-recovery').hidden = true;
      return 'Request sent for ' + displayTime.format(preferredTime()) + '. We’ll email you to confirm the time.';
    }
  });
  for (const input of [date, time]) input.addEventListener('input', validateTime);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls',dialog.id);
  trigger.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const now = new Date();
    date.min = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
    dialog.showModal();
  });
  document.querySelector('#call-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (form.classList.contains('sent')) {
      form.classList.remove('sent');
      document.querySelector('#call-status').textContent = '';
    }
  });
})();
