// One submission contract for the home estimate and the coaster promotion.
// Only non-identifying service and town slugs arrive through links. Drafts stay in this tab.
(() => {
  'use strict';
  const form = document.querySelector('form[data-endpoint]');
  if (!form) return;

  const coaster = form.id === 'coasterForm';
  const submit = form.querySelector('button[type="submit"]');
  const status = document.getElementById('formStatus');
  const field = name => form.elements.namedItem(name);
  const choices = Array.from(form.querySelectorAll('[data-wash]'));
  const visit = document.getElementById('visit');
  const scope = document.getElementById('scopeNote');
  const photoInput = document.getElementById('contact-photos');
  const photoNote = document.getElementById('photoNote');
  const photoList = document.getElementById('photoList');
  const photos = [];
  const MAX_PHOTOS = 5;
  const special = new Set(['solar', 'commercial', 'car']);
  let sending = false;
  let processing = false;

  const areas = new Map([
    ['abacoa', 'Jupiter'], ['admirals-cove', 'Jupiter'], ['jupiter', 'Jupiter'],
    ['jupiter-inlet-colony', 'Jupiter Inlet Colony'], ['jupiter-island', 'Jupiter Island'],
    ['juno-beach', 'Juno Beach'], ['palm-beach-gardens', 'Palm Beach Gardens'], ['tequesta', 'Tequesta'],
  ]);
  const selected = () => choices.filter(box => box.checked);

  function updateScope() {
    if (!visit) return;
    const items = selected();
    const hasSpecial = items.some(box => special.has(box.value));
    const onlySpecial = hasSpecial && !visit.value && items.every(box => special.has(box.value));
    document.getElementById('visitGroup').hidden = onlySpecial;
    visit.disabled = onlySpecial;
    scope.textContent = hasSpecial
      ? 'Solar, commercial and car cleaning are priced separately from residential visits.'
      : items.some(box => ['house', 'windows'].includes(box.value))
        ? 'House exteriors and windows are available for single-story homes.'
        : 'Select one or more areas or describe the job below.';
  }
  function choose(service, plan) {
    const box = choices.find(item => item.value === service);
    if (box) box.checked = true;
    if (plan && ['half','full','year'].includes(plan)) visit.value = plan;
    updateScope();
  }
  if (visit) {
    const params = new URLSearchParams(location.search);
    const town = areas.get(params.get('area'));
    if (town && !field('town').value) field('town').value = town;
    choose(params.get('service'));
    visit.addEventListener('change', updateScope);
    choices.forEach(box => box.addEventListener('change', updateScope));
    document.querySelectorAll('a[data-service], a[data-plan]').forEach(link => {
      link.addEventListener('click', event => {
        if (sending || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        choose(link.dataset.service, link.dataset.plan);
      });
    });
  }

  function feedback(kind, text, focus = true) {
    status.className = 'form-status ' + kind;
    status.textContent = text;
    if (kind === 'err') {
      const call = document.createElement('a');
      call.href = 'tel:+15615327120';
      call.textContent = 'Call 561.532.7120';
      const sms = document.createElement('a');
      sms.href = 'sms:+15615327120';
      sms.textContent = 'text us';
      status.append(' ', call, ' or ', sms, '.');
    }
    if (focus) status.focus();
  }

  async function preparePhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const value = canvas.toDataURL('image/jpeg', 0.8);
      const content = value.split(',')[1];
      if (!value.startsWith('data:image/jpeg;') || !content || content.length > 6 * 1024 * 1024) {
        throw new Error('Unreadable photo');
      }
      return {name:file.name, content};
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function showPhotos(note = '') {
    photoList.replaceChildren();
    photos.forEach(({name, content}, index) => {
      const row = document.createElement('div');
      const image = document.createElement('img');
      image.src = 'data:image/jpeg;base64,' + content;
      image.alt = 'Preview ' + (index + 1);
      const label = document.createElement('span');
      label.textContent = name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove ' + name);
      remove.addEventListener('click', () => {
        photos.splice(index, 1);
        showPhotos();
        photoInput.focus();
      });
      row.append(image, label, remove);
      photoList.append(row);
    });
    photoNote.textContent = note || (photos.length
      ? photos.length + ' of 5 photos ready. Only the previews below will be sent.'
      : 'One wide view and a close-up of any stains are helpful.');
    photoInput.disabled = photos.length === MAX_PHOTOS;
  }

  if (photoInput) photoInput.addEventListener('change', async () => {
    const files = Array.from(photoInput.files);
    photoInput.value = '';
    if (!files.length) return;
    const space = MAX_PHOTOS - photos.length;
    if (files.length > space) {
      photoNote.textContent = 'No new photos added. Choose up to ' + space + ' more or remove a preview.';
      return;
    }
    processing = true;
    photoInput.disabled = submit.disabled = true;
    photoList.inert = true;
    let skipped = 0;
    try {
      for (const [i,file] of files.entries()) {
        photoNote.textContent = 'Preparing photo ' + (i + 1) + ' of ' + files.length + '…';
        try {
          const next = await preparePhoto(file);
          const size = photos.reduce((n, p) => n + p.content.length, next.content.length);
          if (size <= 20 * 1024 * 1024) photos.push(next);
          else skipped++;
        } catch { skipped++; }
      }
    } finally {
      processing = submit.disabled = false;
      photoList.inert = false;
      showPhotos(skipped ? skipped + ' not added. Try a smaller JPEG or PNG. Only the previews below will be sent.' : '');
    }
  });

  function invalid(input, message) {
    input.setCustomValidity(message);
    input.reportValidity();
    input.setCustomValidity('');
  }

  function payload() {
    const data = Object.fromEntries(new FormData(form));
    for (const name of ['name', 'phone', 'email', 'street', 'message']) data[name] = data[name].trim();
    if (!data.name) return invalid(field('name'), 'Please add your name.');
    if (!data.street) return invalid(field('street'), 'Please enter the street address of the job.');
    if (!data.town) return invalid(field('town'), 'Please choose the town for this job.');
    if (!data.email && !data.phone) return invalid(field('phone'), 'Add either a phone number or an email address.');
    if (data.phone && !/^\+?[\d().\s-]+$/.test(data.phone)) return invalid(field('phone'), 'Check the phone number or leave it blank and use email.');
    if (data.phone && !/^\d{10,15}$/.test(data.phone.replace(/\D/g, ''))) return invalid(field('phone'), 'Include the area code and full number.');
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return invalid(field('email'), 'Please check the email address.');
    if (data.sms_consent && !data.phone) return invalid(field('phone'), 'Add a phone number for texts or uncheck the optional text consent.');
    const lines = [];
    const services = selected().map(item => item.nextElementSibling.textContent);
    if (services.length) lines.push('Requested: ' + services.join(', '));
    if (visit && !visit.disabled && visit.value) lines.push('Residential preference: ' + visit.selectedOptions[0].textContent);
    if (data.message) lines.push(data.message);
    if (!lines.length) return invalid(field('message'), coaster ? 'What should we wash?' : 'Choose an area above or describe what needs cleaning.');
    data.message = lines.join('\n');
    if (data.message.length > 4000) return invalid(field('message'), 'Please shorten the job details.');
    if (photos.length) data.photos = photos.map(({content},i) => ({filename:'wash-' + (i+1) + '.jpg', content}));
    return data;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || processing) return;
    const data = payload();
    if (!data) return;
    const widget = coaster ? window.coasterTurnstileId : window.contactTurnstileId;
    let token;
    try {
      if (widget != null && window.turnstile) token = window.turnstile.getResponse(widget);
    } catch { /* The widget may still be loading. */ }
    if (!token) {
      feedback('err', 'The security check isn’t ready. Give it a moment and try again. Your details are still here.');
      return;
    }
    data['cf-turnstile-response'] = token;
    const original = submit.innerHTML;
    sending = submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    const inputs = Array.from(form.querySelectorAll('input:enabled, textarea:enabled, select:enabled, button:enabled'));
    inputs.forEach(el => { el.disabled = true; });
    submit.textContent = 'Sending your request…';
    status.className = 'form-status';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let accepted = false;
    try {
      const response = await fetch(form.dataset.endpoint, {
        method:'POST', headers:{'Content-Type':'application/json'},
        signal:controller.signal, body:JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.success === true) {
        accepted = true;
        form.reset();
        if (coaster) field('code').value = data.code || '';
        photos.length = 0;
        const reference = /^[A-Z0-9]{5,20}$/.test(result.messageId || '') ? ' Reference ' + result.messageId + '.' : '';
        const code = coaster && data.code ? ' Coaster code ' + data.code + ' included.' : '';
        feedback('ok', 'Quote request received.' + reference + code + ' We’ll confirm the scope and price with you. Your visit hasn’t been scheduled yet.');
      } else if (response.status === 429) {
        feedback('err', 'Too many requests. Please wait a few minutes before trying again.');
      } else if (response.status === 403) {
        feedback('err', 'The security check expired. Please complete the new check and try again.');
      } else {
        feedback('err', response.status === 400 && result.error ? String(result.error) : 'We couldn’t confirm delivery. Your details are still here.');
      }
    } catch {
      feedback('err', 'We couldn’t confirm delivery over this connection. Your details are still here.');
    } finally {
      clearTimeout(timeout);
      inputs.forEach(el => { el.disabled = false; });
      sending = submit.disabled = false;
      submit.innerHTML = original;
      form.removeAttribute('aria-busy');
      if (accepted) {
        updateScope();
        if (photoInput) showPhotos();
      }
      try { window.turnstile.reset(widget); } catch { /* Preserve the delivery result. */ }
    }
    if (accepted) form.dispatchEvent(new Event('quote:accepted'));
  });
  submit.disabled = false;
})();
