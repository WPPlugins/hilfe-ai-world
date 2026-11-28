(function (wp) {
    const h = wp.element.createElement;
    const { __ } = wp.i18n;
    wp.blocks.registerBlockType('hilfe-ai-world/game', {
        title: 'REVO CATCH MINI',
        icon: 'games',
        category: 'widgets',
        attributes: { mode: { type: 'string', enum: ['game', 'tv'], default: 'game' } },
        supports: { html: false },
        edit({ attributes, setAttributes }) {
            const props = wp.blockEditor.useBlockProps();
            return h('div', props, h(wp.components.Placeholder, {
                icon: 'games',
                label: 'REVO CATCH MINI',
                instructions: __('Open the page preview to play the game.', 'hilfe-ai-world')
            }, h(wp.components.SelectControl, {
                label: __('Display mode', 'hilfe-ai-world'),
                value: attributes.mode,
                options: [
                    { label: __('Game', 'hilfe-ai-world'), value: 'game' },
                    { label: __('TV display', 'hilfe-ai-world'), value: 'tv' }
                ],
                onChange: (mode) => setAttributes({ mode })
            })));
        },
        save() { return null; }
    });
})(window.wp);
