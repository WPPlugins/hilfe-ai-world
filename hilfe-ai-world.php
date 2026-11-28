<?php
/**
 * Plugin Name: HILFE AI WORLD
 * Description: REVO CATCH MINI upper-body game, design editor, page placement and TV display.
 * Version: 0.1.5.2
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: HILFE AI
 * License: GPL-3.0-or-later
 * Text Domain: hilfe-ai-world
 */
if (!defined('ABSPATH')) exit;

function hilfaiwo_defaults() {
    return array('title'=>'REVO CATCH MINI','theme'=>'neon','color'=>'#8c55ff','target'=>'FRUITS','level'=>'normal','seconds'=>30,'background'=>0,'bgm'=>0,'effects'=>1);
}
function hilfaiwo_clean($input) {
    $input = is_array($input) ? $input : array();
    $defaults = hilfaiwo_defaults();
    $out = $defaults;
    foreach (array('theme'=>array('neon','aurora','sunset'),'target'=>array('FRUITS','SWEETS','BODY'),'level'=>array('easy','normal','hard')) as $key=>$choices) {
        if (in_array($input[$key] ?? null, $choices, true)) $out[$key] = $input[$key];
    }
    if (is_string($input['title'] ?? null)) $out['title'] = wp_html_excerpt(sanitize_text_field($input['title']), 70, '') ?: $defaults['title'];
    if (is_string($input['color'] ?? null)) $out['color'] = sanitize_hex_color($input['color']) ?: $defaults['color'];
    if (in_array($input['seconds'] ?? null, array('30','45','60',30,45,60), true)) $out['seconds'] = (int) $input['seconds'];
    $image = is_scalar($input['background'] ?? null) ? absint($input['background']) : 0;
    if ($image && wp_attachment_is_image($image)) $out['background'] = $image;
    foreach (array('bgm','effects') as $key) $out[$key] = in_array($input[$key] ?? 0,array(1,'1',true),true) ? 1 : 0;
    return $out;
}
function hilfaiwo_settings() { return hilfaiwo_clean(get_option('hilfaiwo_settings', hilfaiwo_defaults())); }
add_action('admin_init', function () {
    register_setting('hilfaiwo_editor','hilfaiwo_settings',array('type'=>'array','sanitize_callback'=>'hilfaiwo_clean','show_in_rest'=>false));
});
function hilfaiwo_asset($name) { return plugins_url('assets/'.$name,__FILE__); }
function hilfaiwo_game_assets() {
    wp_enqueue_style('hilfaiwo-game',hilfaiwo_asset('game.css'),array(),'0.1.5.2');
    wp_enqueue_script_module('hilfaiwo-game',hilfaiwo_asset('game.js'),array(),'0.1.5.2');
}
function hilfaiwo_has_game($content) {
    return has_block('hilfe-ai-world/game', $content) || has_shortcode($content, 'hilfe_ai_world');
}
add_action('init', function () {
    register_block_type(__DIR__ . '/blocks/game', array('render_callback' => 'hilfaiwo_shortcode'));
});
add_action('wp_enqueue_scripts', function () {
    $post = get_queried_object();
    if ($post instanceof WP_Post && hilfaiwo_has_game($post->post_content)) hilfaiwo_game_assets();
});
function hilfaiwo_game_messages() {
    return array(
        'Game ended.' => __('Game ended.', 'hilfe-ai-world'),
        'Practice result' => __('Practice result', 'hilfe-ai-world'),
        'Game result' => __('Game result', 'hilfe-ai-world'),
        ' points · Catches ' => __(' points · Catches ', 'hilfe-ai-world'),
        ' · Best combo ' => __(' · Best combo ', 'hilfe-ai-world'),
        ' · Not detected ' => __(' · Not detected ', 'hilfe-ai-world'),
        'Upper body detected. Get ready.' => __('Upper body detected. Get ready.', 'hilfe-ai-world'),
        'Pose detection is too slow on this device. Try a browser with WebGL or use practice mode.' => __('Pose detection is too slow on this device. Try a browser with WebGL or use practice mode.', 'hilfe-ai-world'),
        'Pose detection stopped. Reconnect the camera or try practice mode.' => __('Pose detection stopped. Reconnect the camera or try practice mode.', 'hilfe-ai-world'),
        'Step back until your shoulders, elbows, and wrists are visible, then try again.' => __('Step back until your shoulders, elbows, and wrists are visible, then try again.', 'hilfe-ai-world'),
        'Catch when the target lights up.' => __('Catch when the target lights up.', 'hilfe-ai-world'),
        'Move your hands to the targets.' => __('Move your hands to the targets.', 'hilfe-ai-world'),
        'Camera play requires HTTPS and a compatible browser. You can still practice.' => __('Camera play requires HTTPS and a compatible browser. You can still practice.', 'hilfe-ai-world'),
        'Preparing the camera. Allow access when your browser asks.' => __('Preparing the camera. Allow access when your browser asks.', 'hilfe-ai-world'),
        'The camera disconnected.' => __('The camera disconnected.', 'hilfe-ai-world'),
        'Loading pose detection on this device.' => __('Loading pose detection on this device.', 'hilfe-ai-world'),
        'Move so your shoulders, elbows, and wrists fit on screen.' => __('Move so your shoulders, elbows, and wrists fit on screen.', 'hilfe-ai-world'),
        'Could not start the camera. Check permission and connection, or try practice mode.' => __('Could not start the camera. Check permission and connection, or try practice mode.', 'hilfe-ai-world'),
        'This page blocks camera access. Open the game page directly or contact the site administrator.' => __('This page blocks camera access. Open the game page directly or contact the site administrator.', 'hilfe-ai-world'),
        'Camera access was denied. Check camera permission for this site and in your device settings.' => __('Camera access was denied. Check camera permission for this site and in your device settings.', 'hilfe-ai-world'),
        'No usable camera was found. Connect a camera or use practice mode.' => __('No usable camera was found. Connect a camera or use practice mode.', 'hilfe-ai-world'),
        'The camera could not be read. Close other apps using it, then try again.' => __('The camera could not be read. Close other apps using it, then try again.', 'hilfe-ai-world'),
        'Get ready to practice.' => __('Get ready to practice.', 'hilfe-ai-world'),
        'Use your browser fullscreen or device mirroring on this device.' => __('Use your browser fullscreen or device mirroring on this device.', 'hilfe-ai-world'),
        'Exit fullscreen' => __('Exit fullscreen', 'hilfe-ai-world'),
        'Fullscreen' => __('Fullscreen', 'hilfe-ai-world'),
        'Game ended when you left the page.' => __('Game ended when you left the page.', 'hilfe-ai-world'),
    );
}
function hilfaiwo_stage($s, $tv = false, $preview = false) {
    $image = $s['background'] ? wp_get_attachment_image_url($s['background'],'large') : '';
    ob_start(); ?>
    <section class="haw-game" data-haw-game data-messages="<?php echo esc_attr(wp_json_encode(hilfaiwo_game_messages())); ?>" lang="<?php echo esc_attr(str_replace('_', '-', determine_locale())); ?>" data-config="<?php echo esc_attr(wp_json_encode($s)); ?>" data-theme="<?php echo esc_attr($s['theme']); ?>" data-tv="<?php echo $tv ? '1' : '0'; ?>" data-preview="<?php echo $preview ? '1' : '0'; ?>" style="--haw-accent:<?php echo esc_attr($s['color']); ?>">
        <header class="haw-game-head"><div><span>HILFE AI WORLD · <?php echo $tv ? 'TV MODE' : 'MINI'; ?></span><h2 data-haw-title><?php echo esc_html($s['title']); ?></h2></div><button type="button" data-haw-full><?php esc_html_e('Fullscreen', 'hilfe-ai-world'); ?></button></header>
        <div class="haw-arena">
            <img data-haw-bg alt="" <?php if ($image) echo 'src="' . esc_url($image) . '"'; else echo 'hidden'; ?>>
            <video data-haw-video playsinline muted hidden aria-hidden="true"></video>
            <canvas data-haw-canvas aria-hidden="true"></canvas>
            <div class="haw-hud"><span>SCORE <b data-haw-score>0</b></span><span>TIME <b data-haw-time><?php echo esc_html($s['seconds']); ?></b></span><span>COMBO <b data-haw-combo>0</b></span></div>
            <div class="haw-game-intro" data-haw-intro><div aria-hidden="true" class="haw-fruits"></div><strong><?php esc_html_e('Move your hands to catch!', 'hilfe-ai-world'); ?></strong><small><?php esc_html_e('An upper-body game using shoulders, elbows, and wrists', 'hilfe-ai-world'); ?></small></div>
        </div>
        <p data-haw-status role="status"><?php esc_html_e('Play with a camera or practice with touch and keyboard.', 'hilfe-ai-world'); ?></p>
        <div class="haw-game-actions">
            <button type="button" data-haw-camera><?php esc_html_e('Play with camera', 'hilfe-ai-world'); ?></button><button type="button" data-haw-practice><?php esc_html_e('Practice with touch or keyboard', 'hilfe-ai-world'); ?></button>
            <button type="button" data-haw-hit hidden><?php esc_html_e('Catch (Space)', 'hilfe-ai-world'); ?></button><button type="button" data-haw-stop hidden><?php esc_html_e('End game', 'hilfe-ai-world'); ?></button>
        </div>
        <p class="haw-privacy"><?php esc_html_e('Camera frames stay on this device. They are never recorded or uploaded.', 'hilfe-ai-world'); ?></p>
    </section>
    <?php return ob_get_clean();
}
function hilfaiwo_shortcode($atts = array()) {
    $atts = shortcode_atts(array('mode'=>'game'),$atts,'hilfe_ai_world');
    hilfaiwo_game_assets();
    return hilfaiwo_stage(hilfaiwo_settings(), $atts['mode'] === 'tv');
}
add_shortcode('hilfe_ai_world','hilfaiwo_shortcode');

add_action('admin_menu', function () {
    add_menu_page('HILFE AI WORLD','HILFE AI WORLD','manage_options','hilfe-ai-world','hilfaiwo_admin','dashicons-games',28);
});
register_activation_hook(__FILE__, function () {
    set_transient('hilfaiwo_setup_notice', 1, DAY_IN_SECONDS);
});
add_action('admin_notices', function () {
    if (!current_user_can('manage_options') || !get_transient('hilfaiwo_setup_notice')) return;
    delete_transient('hilfaiwo_setup_notice');
    $url = admin_url('admin.php?page=hilfe-ai-world#haw-place');
    printf('<div class="notice notice-success"><p>%s <a href="%s">%s</a></p></div>',
        esc_html__('REVO CATCH MINI is ready to set up.', 'hilfe-ai-world'),
        esc_url($url),
        esc_html__('Create a game page', 'hilfe-ai-world')
    );
});
add_action('admin_enqueue_scripts', function ($hook) {
    if ($hook !== 'toplevel_page_hilfe-ai-world') return;
    hilfaiwo_game_assets(); wp_enqueue_media();
    wp_enqueue_style('hilfaiwo-admin',hilfaiwo_asset('admin.css'),array('hilfaiwo-game'),'0.1.5.2');
    wp_enqueue_script('hilfaiwo-admin',hilfaiwo_asset('admin.js'),array(),'0.1.5.2',true);
    wp_localize_script('hilfaiwo-admin', 'hilfaiwoAdmin', array('imageTitle' => __('Game background image', 'hilfe-ai-world')));
});
add_action('admin_post_hilfaiwo_create_page', function () {
    if (!current_user_can('manage_options') || !current_user_can('edit_pages')) wp_die(esc_html__('You do not have permission to do this.', 'hilfe-ai-world'),'',array('response'=>403));
    check_admin_referer('hilfaiwo_create_page');
    $mode = isset($_POST['mode']) && $_POST['mode'] === 'tv' ? 'tv' : 'game';
    $key = 'hilfaiwo_draft_'.$mode;
    $existing = get_post((int) get_option($key,0));
    if ($existing && $existing->post_type === 'page' && $existing->post_status !== 'trash' && current_user_can('edit_post',$existing->ID) && hilfaiwo_has_game($existing->post_content)) {
        wp_safe_redirect(get_edit_post_link($existing->ID,'raw')); exit;
    }
    $block = '<!-- wp:hilfe-ai-world/game {"mode":"' . $mode . '"} /-->';
    $id = wp_insert_post(array('post_type'=>'page','post_status'=>'draft','post_title'=>$mode === 'tv' ? 'REVO CATCH MINI — TV' : 'REVO CATCH MINI','post_content'=>$block),true);
    if (is_wp_error($id) || !$id) wp_die(esc_html__('Could not create the draft.', 'hilfe-ai-world'));
    update_option($key,$id,false);
    wp_safe_redirect(get_edit_post_link($id,'raw')); exit;
});
function hilfaiwo_admin() {
    if (!current_user_can('manage_options')) return;
    $hilfaiwo_settings = hilfaiwo_settings();
    require __DIR__.'/admin-view.php';
}
