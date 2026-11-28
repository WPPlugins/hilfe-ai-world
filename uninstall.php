<?php
if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

// These are per-site options. WordPress pages and media belong to the site.
delete_option('hilfaiwo_settings');
delete_option('hilfaiwo_draft_game');
delete_option('hilfaiwo_draft_tv');
delete_transient('hilfaiwo_setup_notice');
