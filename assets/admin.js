(() => {
  const form = document.querySelector('#haw-design-form'),
    game = document.querySelector('[data-haw-game]');
  if (!form || !game) return;
  const input = (key) =>
    form.querySelector('[name="hilfaiwo_settings[' + key + ']"]:not([type=hidden])');
  const update = () => {
    const settings = JSON.parse(game.dataset.config);
    for (const key of ['title', 'theme', 'color', 'target', 'level', 'seconds'])
      settings[key] = input(key).value;
    for (const key of ['bgm', 'effects'])
      settings[key] = Number(input(key).checked);
    game.dataset.config = JSON.stringify(settings);
    game.dataset.theme = settings.theme;
    game.style.setProperty('--haw-accent', settings.color);
    game.querySelector('[data-haw-title]').textContent =
      settings.title || 'REVO CATCH MINI';
    if (!game.classList.contains('is-playing'))
      game.querySelector('[data-haw-time]').textContent = settings.seconds;
  };
  form.addEventListener('input', update);
  const field = form.querySelector('[name="hilfaiwo_settings[background]"]'),
    img = game.querySelector('[data-haw-bg]');
  let picker;
  form.querySelector('[data-haw-select]').addEventListener('click', () => {
    if (!picker) {
      picker = wp.media({
        title: hilfaiwoAdmin.imageTitle,
        library: { type: 'image' },
        multiple: false
      });
      picker.on('select', () => {
        const image = picker.state().get('selection').first().toJSON();
        field.value = String(image.id);
        img.src = image.sizes?.large?.url || image.url;
        img.hidden = false;
      });
    }
    picker.open();
  });
  form.querySelector('[data-haw-clear]').addEventListener('click', () => {
    field.value = '0';
    img.removeAttribute('src');
    img.hidden = true;
  });
})();
