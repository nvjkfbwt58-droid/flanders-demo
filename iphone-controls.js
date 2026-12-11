export function installControls(game, world) {
  const pad = document.createElement('button');
  pad.type = 'button';
  pad.className = 'iphone-stick glass';
  pad.setAttribute('aria-label', 'Джойстик движения');
  pad.innerHTML = '<span></span>';
  const sprint = document.createElement('button');
  sprint.type = 'button';
  sprint.className = 'iphone-sprint glass';
  sprint.textContent = 'Бег';
  sprint.setAttribute('aria-label', 'Бежать, пока нажато');
  sprint.setAttribute('aria-pressed', 'false');
  game.append(pad, sprint);

  const jumpButton = game.querySelector('.mobile-jump');
  let stickPointer = null, sprintPointer = null;
  let jumpedFromSprint = false;
  let right = 0, forward = 0;
  const apply = () => world()?.setTouchMove(right, forward, sprintPointer !== null);
  const position = event => {
    const rect = pad.getBoundingClientRect();
    const radius = rect.width * .32;
    const x = (event.clientX - rect.left - rect.width / 2) / radius;
    const y = (event.clientY - rect.top - rect.height / 2) / radius;
    const limit = Math.max(1, Math.hypot(x, y));
    right = x / limit;
    forward = -y / limit;
    pad.style.setProperty('--stick-x', right * radius + 'px');
    pad.style.setProperty('--stick-y', -forward * radius + 'px');
    apply();
  };
  const resetStick = () => {
    stickPointer = null;
    right = forward = 0;
    pad.style.removeProperty('--stick-x');
    pad.style.removeProperty('--stick-y');
    apply();
  };
  const resetSprint = () => {
    sprintPointer = null;
    jumpedFromSprint = false;
    sprint.setAttribute('aria-pressed', 'false');
    apply();
  };

  pad.addEventListener('pointerdown', event => {
    if (stickPointer !== null) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    pad.setPointerCapture(stickPointer);
    position(event);
  });
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === stickPointer) position(event);
  });
  sprint.addEventListener('pointerdown', event => {
    if (sprintPointer !== null) return;
    event.preventDefault();
    sprintPointer = event.pointerId;
    sprint.setPointerCapture(sprintPointer);
    sprint.setAttribute('aria-pressed', 'true');
    apply();
  });
  // Secondary touches may never produce a click on iOS. Jump on contact
  // and leave both the movement and sprint pointers active.
  jumpButton.addEventListener('pointerdown', event => {
    if (event.button !== 0 || jumpButton.disabled) return;
    event.preventDefault();
    world()?.jump();
  });
  jumpButton.addEventListener('click', event => {
    if (event.detail !== 0) event.stopPropagation();
  });

  // Moving the sprint thumb onto jump also works without a third finger.
  sprint.addEventListener('pointermove', event => {
    if (event.pointerId !== sprintPointer || jumpedFromSprint || jumpButton.disabled) return;
    const jump = jumpButton.getBoundingClientRect();
    if (event.clientX < jump.left || event.clientX > jump.right ||
        event.clientY < jump.top || event.clientY > jump.bottom) return;
    jumpedFromSprint = true;
    world()?.jump();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(event, e => { if (e.pointerId === stickPointer) resetStick(); });
    sprint.addEventListener(event, e => { if (e.pointerId === sprintPointer) resetSprint(); });
  }
  const reset = () => { resetStick(); resetSprint(); };
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  const overlay = document.querySelector('#overlay');
  const observer = new MutationObserver(() => {
    if (document.body.classList.contains('in-dialogue') || !overlay.classList.contains('hidden') || game.classList.contains('rift-open')) reset();
  });
  observer.observe(document.body, {attributes: true, attributeFilter: ['class']});
  observer.observe(game, {attributes: true, attributeFilter: ['data-rift']});
  observer.observe(overlay, {attributes: true, attributeFilter: ['class']});
}
