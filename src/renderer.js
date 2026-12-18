const input = document.getElementById('qr-input');
const generateBtn = document.getElementById('generate-btn');
const saveBtn = document.getElementById('save-btn');
const saveAsBtn = document.getElementById('save-as-btn');
const hubBtn = document.getElementById('hub-btn');
const qrImage = document.getElementById('qr-image');
const placeholder = document.getElementById('qr-placeholder');
const statusEl = document.getElementById('status');

let lastEncoded = '';

function setStatus(message, kind = '') {
  statusEl.textContent = message;
  if (kind) {
    statusEl.dataset.kind = kind;
  } else {
    delete statusEl.dataset.kind;
  }
}

async function generate() {
  const text = input.value.trim();

  if (!text) {
    setStatus('Paste a link first, then generate.', 'error');
    input.focus();
    return;
  }

  generateBtn.disabled = true;
  try {
    const dataUrl = await window.qrgen.generate(text);
    qrImage.src = dataUrl;
    qrImage.hidden = false;
    placeholder.hidden = true;
    saveBtn.disabled = false;
    saveAsBtn.disabled = false;
    lastEncoded = text;
    setStatus('QR code ready. Save it to your desktop if you like.', 'ok');
  } catch (error) {
    setStatus('Could not generate the QR code. Try a shorter link.', 'error');
  } finally {
    generateBtn.disabled = false;
  }
}

async function saveToDesktop() {
  if (!lastEncoded) {
    return;
  }

  saveBtn.disabled = true;
  try {
    const filePath = await window.qrgen.saveToDesktop(lastEncoded);
    setStatus(`Saved to ${filePath}`, 'ok');
  } catch (error) {
    setStatus('Could not save the file to your desktop.', 'error');
  } finally {
    saveBtn.disabled = false;
  }
}

async function saveAs() {
  if (!lastEncoded) {
    return;
  }

  saveAsBtn.disabled = true;
  try {
    const filePath = await window.qrgen.save(lastEncoded);
    if (filePath) {
      setStatus(`Saved to ${filePath}`, 'ok');
    } else {
      setStatus('Save canceled.');
    }
  } catch (error) {
    setStatus('Could not save the file.', 'error');
  } finally {
    saveAsBtn.disabled = false;
  }
}

generateBtn.addEventListener('click', generate);
saveBtn.addEventListener('click', saveToDesktop);
saveAsBtn.addEventListener('click', saveAs);
hubBtn.addEventListener('click', () => {
  window.qrgen.openHub();
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    generate();
  }
});

input.addEventListener('input', () => {
  if (lastEncoded && input.value.trim() !== lastEncoded) {
    setStatus('Link changed - generate again to update the QR code.');
  }
});
