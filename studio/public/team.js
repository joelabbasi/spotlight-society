const modal = document.querySelector('dialog');
const stage = document.querySelector('#stage');
const message = modal.querySelector('p');
const swap = document.querySelector('#switch');
const people = [...document.querySelectorAll('[data-person]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current;
async function show(person) {
  current = person;
  const id = person.dataset.person;
  const name = person.querySelector('span').textContent;
  document.querySelector('#name').textContent = name;
  swap.textContent = id === 'joe' ? 'Meet Mina →' : 'Meet Joe →';
  message.textContent = 'Loading 3D character…';
  const model = document.createElement('model-viewer');
  stage.replaceChildren(model);
  function fallback() {
    if (!model.isConnected) return;
    stage.replaceChildren(person.querySelector('img').cloneNode());
    message.textContent = '3D unavailable on this device.';
  }
  model.addEventListener('error', fallback);
  model.addEventListener('load', () => {
    if (model.isConnected) message.textContent = 'Drag to rotate · Pinch to zoom';
  });
  model.setAttribute('alt',name + ' with camera equipment');
  model.setAttribute('camera-controls',''); model.setAttribute('camera-orbit','90deg 86deg 92%');
  model.setAttribute('interaction-prompt','none');
  model.setAttribute('poster',person.querySelector('img').src);
  if (!reduced.matches) model.setAttribute('auto-rotate','');
  model.setAttribute('rotation-per-second','12deg');
  model.setAttribute('src','/assets/' + id + '.glb');
  if (!modal.open) modal.showModal();
  try { await import('/team/viewer.js'); } catch { fallback(); }
}
for (const button of people) {
  button.onclick = () => show(button);
  button.onpointermove = e => {
    if (reduced.matches) return;
    const r = button.getBoundingClientRect();
    button.style.setProperty('--x', (e.clientX-r.left)/r.width*100+'%');
    button.style.setProperty('--y', (e.clientY-r.top)/r.height*100+'%');
  };
}
swap.onclick = () => show(people.find(p => p !== current));
document.querySelector('#close').onclick = () => modal.close();
modal.onclose = () => stage.replaceChildren();
