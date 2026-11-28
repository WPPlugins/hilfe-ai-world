<?php if (!defined('ABSPATH')) exit; ?>
<div class="wrap haw-admin">
    <header class="haw-brand"><span class="haw-mark dashicons dashicons-games" aria-hidden="true"></span><div><h1>HILFE AI WORLD <small>for WordPress</small></h1><p><?php esc_html_e('Add a game to your site.', 'hilfe-ai-world'); ?></p></div><span class="haw-pill"><?php esc_html_e('REVO CATCH MINI · Free edition', 'hilfe-ai-world'); ?></span></header>
    <nav class="haw-nav" aria-label="HILFE AI WORLD"><a href="#haw-play"><span class="dashicons dashicons-games"></span><?php esc_html_e('Play now', 'hilfe-ai-world'); ?></a><a href="#haw-design"><span class="dashicons dashicons-art"></span><?php esc_html_e('Design editor', 'hilfe-ai-world'); ?></a><a href="#haw-place"><span class="dashicons dashicons-admin-page"></span><?php esc_html_e('Game setup', 'hilfe-ai-world'); ?></a><a href="#haw-tv"><span class="dashicons dashicons-desktop"></span><?php esc_html_e('Play on TV', 'hilfe-ai-world'); ?></a></nav>
    <?php settings_errors(); ?>
    <main class="haw-grid">
        <section class="haw-card haw-feature" id="haw-play"><p class="haw-kicker">01 · PLAY</p><h2>REVO CATCH MINI</h2><p><?php esc_html_e('An upper-body catch game', 'hilfe-ai-world'); ?></p>
            <?php
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- hilfaiwo_stage() escapes each dynamic value.
            echo hilfaiwo_stage($hilfaiwo_settings, false, true);
            ?>
        </section>
        <section class="haw-card" id="haw-design"><p class="haw-kicker">02 · DESIGN</p><h2><?php esc_html_e('Design editor', 'hilfe-ai-world'); ?></h2><p><?php esc_html_e('Preview your changes, then save to update published pages.', 'hilfe-ai-world'); ?></p>
            <form action="options.php" method="post" id="haw-design-form">
                <?php settings_fields('hilfaiwo_editor'); ?>
                <label><?php esc_html_e('Game title', 'hilfe-ai-world'); ?><input type="text" maxlength="70" name="hilfaiwo_settings[title]" value="<?php echo esc_attr($hilfaiwo_settings['title']); ?>"></label>
                <?php foreach (array('theme'=>array(__('Theme', 'hilfe-ai-world'),array('neon'=>__('Neon', 'hilfe-ai-world'),'aurora'=>__('Aurora', 'hilfe-ai-world'),'sunset'=>__('Sunset', 'hilfe-ai-world'))),'target'=>array(__('Targets', 'hilfe-ai-world'),array('FRUITS'=>__('Fruit', 'hilfe-ai-world'),'SWEETS'=>__('Sweets', 'hilfe-ai-world'),'BODY'=>__('Hands', 'hilfe-ai-world'))),'level'=>array(__('Difficulty', 'hilfe-ai-world'),array('easy'=>__('Easy', 'hilfe-ai-world'),'normal'=>__('Normal', 'hilfe-ai-world'),'hard'=>__('Hard', 'hilfe-ai-world'))),'seconds'=>array(__('Time limit', 'hilfe-ai-world'),array(30=>__('30 seconds', 'hilfe-ai-world'),45=>__('45 seconds', 'hilfe-ai-world'),60=>__('60 seconds', 'hilfe-ai-world')))) as $hilfaiwo_key=>$hilfaiwo_row) : ?>
                <label><?php echo esc_html($hilfaiwo_row[0]); ?><select name="hilfaiwo_settings[<?php echo esc_attr($hilfaiwo_key); ?>]"><?php foreach ($hilfaiwo_row[1] as $hilfaiwo_value=>$hilfaiwo_label) : ?><option value="<?php echo esc_attr($hilfaiwo_value); ?>" <?php selected($hilfaiwo_settings[$hilfaiwo_key],$hilfaiwo_value); ?>><?php echo esc_html($hilfaiwo_label); ?></option><?php endforeach; ?></select></label>
                <?php endforeach; ?>
                <label><?php esc_html_e('Accent color', 'hilfe-ai-world'); ?><input type="color" name="hilfaiwo_settings[color]" value="<?php echo esc_attr($hilfaiwo_settings['color']); ?>"></label>
                <div class="haw-media"><input type="hidden" name="hilfaiwo_settings[background]" value="<?php echo esc_attr($hilfaiwo_settings['background']); ?>"><button type="button" class="button" data-haw-select><?php esc_html_e('Choose background image', 'hilfe-ai-world'); ?></button> <button type="button" class="button" data-haw-clear><?php esc_html_e('Remove image', 'hilfe-ai-world'); ?></button></div>
                <div class="haw-toggles"><?php foreach (array('bgm'=>'BGM','effects'=>__('Sound effects', 'hilfe-ai-world')) as $hilfaiwo_key=>$hilfaiwo_label) : ?><label><input type="hidden" name="hilfaiwo_settings[<?php echo esc_attr($hilfaiwo_key); ?>]" value="0"><input type="checkbox" name="hilfaiwo_settings[<?php echo esc_attr($hilfaiwo_key); ?>]" value="1" <?php checked($hilfaiwo_settings[$hilfaiwo_key],1); ?>><?php echo esc_html($hilfaiwo_label); ?></label><?php endforeach; ?></div>
                <?php submit_button(__('Save design and game settings', 'hilfe-ai-world')); ?>
            </form>
        </section>
        <section class="haw-card" id="haw-place"><h2><?php esc_html_e('Game setup', 'hilfe-ai-world'); ?></h2><p><?php esc_html_e('Create a game page and publish it in the editor. To use an existing page, insert the REVO CATCH MINI block or shortcode.', 'hilfe-ai-world'); ?></p><code>[hilfe_ai_world]</code>
            <form action="<?php echo esc_url(admin_url('admin-post.php')); ?>" method="post"><?php wp_nonce_field('hilfaiwo_create_page'); ?><input type="hidden" name="action" value="hilfaiwo_create_page"><input type="hidden" name="mode" value="game"><?php submit_button(__('Create a game page', 'hilfe-ai-world'),'primary'); ?></form>
        </section>
        <section class="haw-card" id="haw-tv"><p class="haw-kicker">04 · TV</p><h2><?php esc_html_e('TV display', 'hilfe-ai-world'); ?></h2><p><?php esc_html_e('Show score, time, and combo in large type. Connect the playing device to the TV and choose Fullscreen. Use the camera on the playing device.', 'hilfe-ai-world'); ?></p><code>[hilfe_ai_world mode="tv"]</code>
            <form action="<?php echo esc_url(admin_url('admin-post.php')); ?>" method="post"><?php wp_nonce_field('hilfaiwo_create_page'); ?><input type="hidden" name="action" value="hilfaiwo_create_page"><input type="hidden" name="mode" value="tv"><?php submit_button(__('Create a TV page', 'hilfe-ai-world'),'secondary'); ?></form>
        </section>
        <aside class="haw-card haw-boundary"><p class="haw-kicker">FREE EDITION</p><h2><?php esc_html_e('Free edition', 'hilfe-ai-world'); ?></h2><p><?php esc_html_e('Play, customize, publish, and use TV display on this WordPress site without a cloud subscription.', 'hilfe-ai-world'); ?></p></aside>
    </main>
</div>
