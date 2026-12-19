// The Sound button on the demo pages. A demo preference only: dropping a control into another site writes no storage.
{
  const button = document.querySelector('[data-sound]');
  const key = 'relickit-ui.sound';
  const F = (window.RelicKit ??= window.Fellowship ??= {});
  function setSound(on) {
    F.muted = !on;
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Sound on' : 'Sound off';
  }
  let on = true;
  try { on = (localStorage.getItem(key) ?? localStorage.getItem('fellowship.sound')) !== 'off'; } catch {}
  setSound(on);
  button.onclick = () => {
    setSound(F.muted);
    try { localStorage.setItem(key, F.muted ? 'off' : 'on'); } catch {}
  };
}
