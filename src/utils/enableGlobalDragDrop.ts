/**
 * Universal Drag & Drop File Upload Enabler
 * Automatically enables drag-and-drop on every <input type="file"> upload zone
 * across forms, photo/signature slots, PAN PDF, Gharkul, Shoksandesh, and Digital Tools.
 */

const matchesAccept = (file: File, acceptAttr: string): boolean => {
  const accept = (acceptAttr || '').trim().toLowerCase();
  if (!accept || accept === '*' || accept === '*/*') return true;

  const tokens = accept.split(',').map((t) => t.trim()).filter(Boolean);
  const fileType = (file.type || '').toLowerCase();
  const fileName = (file.name || '').toLowerCase();

  return tokens.some((tok) => {
    if (tok.startsWith('.')) {
      return fileName.endsWith(tok);
    }
    if (tok.endsWith('/*')) {
      const prefix = tok.slice(0, -1); // e.g. "image/"
      return fileType.startsWith(prefix);
    }
    return fileType === tok;
  });
};

const getDropLabel = (input: HTMLInputElement): string => {
  const accept = (input.accept || '').toLowerCase();
  const isMultiple = input.multiple;
  if (accept.includes('pdf') && accept.includes('image')) {
    return isMultiple ? 'येथे PDF / फोटो सोडा' : 'येथे PDF किंवा फोटो सोडा';
  }
  if (accept.includes('pdf')) return 'येथे PDF फाईल सोडा';
  if (accept.includes('image')) {
    return isMultiple ? 'येथे फोटो सोडा (Multiple)' : 'येथे फोटो / सही सोडा';
  }
  if (accept.includes('json')) return 'येथे JSON फाईल सोडा';
  if (accept.includes('zip')) return 'येथे ZIP फाईल सोडा';
  if (accept.includes('gif')) return 'येथे GIF फाईल सोडा';
  return isMultiple ? 'येथे फाईल्स सोडा' : 'येथे फाईल सोडा';
};

const getSafeZoneInput = (target: EventTarget | null): { zone: HTMLElement; input: HTMLInputElement } | null => {
  if (!(target instanceof Element)) return null;

  // 1. Explicit data-dropzone attribute
  const explicitZone = target.closest<HTMLElement>('[data-dropzone="true"]');
  if (explicitZone) {
    const inp = explicitZone.querySelector<HTMLInputElement>('input[type="file"]:not(:disabled)');
    if (inp) return { zone: explicitZone, input: inp };
  }

  // 2. Direct <label> wrapping or linked to a file input
  const label = target.closest('label');
  if (label) {
    let inp: HTMLInputElement | null = label.querySelector('input[type="file"]:not(:disabled)');
    if (!inp && label.htmlFor) {
      const linked = document.getElementById(label.htmlFor);
      if (linked instanceof HTMLInputElement && linked.type === 'file' && !linked.disabled) {
        inp = linked;
      }
    }
    if (inp) {
      // If label itself is already a spacious drop area, highlight label directly
      const rect = label.getBoundingClientRect();
      if (label.classList.contains('border-dashed') || rect.height >= 72) {
        return { zone: label, input: inp };
      }
      // Otherwise expand drop hit-area to its enclosing single-input card (if compact)
      let curr: HTMLElement | null = label.parentElement;
      for (let i = 0; i < 3 && curr; i++) {
        const tag = curr.tagName;
        if (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN' || curr.id === 'root') break;
        const inputs = curr.querySelectorAll('input[type="file"]');
        if (inputs.length !== 1) break;
        const r = curr.getBoundingClientRect();
        if (r.height > 440 || r.width > 920) break;
        const cls = curr.className || '';
        if (
          typeof cls === 'string' &&
          (cls.includes('border') || cls.includes('rounded-xl') || cls.includes('rounded-lg'))
        ) {
          return { zone: curr, input: inp };
        }
        curr = curr.parentElement;
      }
      return { zone: label, input: inp };
    }
  }

  // 3. Walk up from target to find a compact card containing exactly ONE file input
  let curr: Element | null = target;
  for (let i = 0; i < 5 && curr instanceof HTMLElement; i++) {
    const tag = curr.tagName;
    if (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN' || curr.id === 'root') break;
    const inputs = curr.querySelectorAll<HTMLInputElement>('input[type="file"]:not(:disabled)');
    if (inputs.length > 1) return null; // ambiguous multi-input container
    if (inputs.length === 1) {
      const r = curr.getBoundingClientRect();
      if (r.height <= 460 && r.width <= 960) {
        return { zone: curr, input: inputs[0] };
      }
      return null;
    }
    curr = curr.parentElement;
  }

  return null;
};

let initialized = false;

export const enableGlobalDragDrop = (): (() => void) => {
  if (typeof window === 'undefined' || initialized) return () => {};
  initialized = true;

  let activeZone: HTMLElement | null = null;
  let badgeEl: HTMLDivElement | null = null;
  let toastEl: HTMLDivElement | null = null;
  let toastTimer: number | null = null;

  const ensureBadge = (): HTMLDivElement => {
    if (!badgeEl) {
      badgeEl = document.createElement('div');
      badgeEl.className = 'mauli-drop-badge';
      document.body.appendChild(badgeEl);
    }
    return badgeEl;
  };

  const showToast = (msg: string, isError = false) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'mauli-drop-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.dataset.kind = isError ? 'error' : 'ok';
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translate(-50%, 0)';
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      if (toastEl) {
        toastEl.style.opacity = '0';
        toastEl.style.transform = 'translate(-50%, 8px)';
      }
    }, 2400);
  };

  const clearActive = () => {
    if (activeZone) {
      activeZone.classList.remove('mauli-drag-over');
      activeZone = null;
    }
    if (badgeEl) {
      badgeEl.style.display = 'none';
    }
  };

  const hasFiles = (e: DragEvent): boolean => {
    if (!e.dataTransfer) return false;
    return Array.from(e.dataTransfer.types || []).includes('Files');
  };

  const onDragOver = (e: DragEvent) => {
    if (!hasFiles(e)) return;
    // Always prevent browser from opening dragged file in tab
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }

    const hit = getSafeZoneInput(e.target);
    if (!hit) {
      clearActive();
      return;
    }

    if (activeZone !== hit.zone) {
      if (activeZone) activeZone.classList.remove('mauli-drag-over');
      activeZone = hit.zone;
      activeZone.classList.add('mauli-drag-over');
    }

    const badge = ensureBadge();
    const rect = activeZone.getBoundingClientRect();
    badge.textContent = `📥 ${getDropLabel(hit.input)}`;
    badge.style.display = 'flex';
    const top = Math.max(8, Math.min(window.innerHeight - 36, rect.top + rect.height / 2 - 14));
    const left = Math.max(96, Math.min(window.innerWidth - 96, rect.left + rect.width / 2));
    badge.style.top = `${top}px`;
    badge.style.left = `${left}px`;
  };

  const onDragLeave = (e: DragEvent) => {
    // Clear when pointer leaves window
    if (
      e.clientX <= 0 ||
      e.clientY <= 0 ||
      e.clientX >= window.innerWidth ||
      e.clientY >= window.innerHeight
    ) {
      clearActive();
    }
  };

  const onDrop = (e: DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();

    const hit = getSafeZoneInput(e.target);
    clearActive();

    if (!hit) return;
    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    if (droppedFiles.length === 0) return;

    const { input } = hit;
    const accepted = droppedFiles.filter((f) => matchesAccept(f, input.accept));

    if (accepted.length === 0) {
      showToast(
        `चुकीची फाईल! कृपया ${input.accept.includes('pdf') ? 'PDF' : input.accept.includes('image') ? 'फोटो (JPG/PNG)' : 'योग्य'} फाईल सोडा.`,
        true
      );
      return;
    }

    const finalFiles = input.multiple ? accepted : [accepted[0]];
    try {
      const dt = new DataTransfer();
      finalFiles.forEach((f) => dt.items.add(f));
      const filesSetter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'files'
      )?.set;
      if (filesSetter) {
        filesSetter.call(input, dt.files);
      } else {
        input.files = dt.files;
      }

      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));

      showToast(
        finalFiles.length === 1
          ? `✓ "${finalFiles[0].name}" जोडली गेली!`
          : `✓ ${finalFiles.length} फाईल्स जोडल्या गेल्या!`
      );
    } catch {
      showToast('फाईल जोडताना अडचण आली. कृपया क्लिक करून निवडा.', true);
    }
  };

  const onDragEnd = () => clearActive();

  window.addEventListener('dragover', onDragOver, true);
  window.addEventListener('dragleave', onDragLeave, true);
  window.addEventListener('drop', onDrop, true);
  window.addEventListener('dragend', onDragEnd, true);

  return () => {
    window.removeEventListener('dragover', onDragOver, true);
    window.removeEventListener('dragleave', onDragLeave, true);
    window.removeEventListener('drop', onDrop, true);
    window.removeEventListener('dragend', onDragEnd, true);
    clearActive();
    initialized = false;
  };
};
