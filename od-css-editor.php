<?php
/**
 * Plugin Name: OD CSS Editor
 * Plugin URI: https://github.com/Olein-jp/od-css-editor
 * Description: A CodeMirror editor for site-wide Additional CSS in WordPress block editors.
 * Version: 0.2.1
 * Requires at least: 7.1.5
 * Requires PHP: 8.2
 * Author: Koji Kuno
 * Author URI: https://olein-design.com
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: od-css-editor
 * Domain Path: /languages
 * Update URI: https://github.com/Olein-jp/od-css-editor
 *
 * @package ODCssEditor
 */

namespace OleinDesign\ODCSSEditor;

defined( 'ABSPATH' ) || exit;

add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_editor_assets' );

/**
 * 対象のエディターで追加 CSS の編集権限を持つ利用者へアセットを読み込む。
 *
 * @return void
 */
function enqueue_editor_assets() {
	$screen = get_current_screen();
	if ( ! $screen || ! wp_is_block_theme() ||
		! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'edit_css' ) ) {
		return;
	}

	$is_site_editor = 'site-editor' === $screen->id;
	$is_post_editor = 'post' === $screen->base && $screen->is_block_editor() &&
		in_array( $screen->post_type, array( 'post', 'page' ), true );
	if ( ! $is_site_editor && ! $is_post_editor ) {
		return;
	}

	$asset_file = __DIR__ . '/build/index.asset.php';
	if ( ! is_readable( $asset_file ) ) {
		return;
	}

	$asset = require $asset_file;
	wp_enqueue_script(
		'od-css-editor',
		plugins_url( 'build/index.js', __FILE__ ),
		$asset['dependencies'],
		$asset['version'],
		true
	);
	wp_add_inline_script(
		'od-css-editor',
		'window.odCSSEditorSettings = ' . wp_json_encode( array( 'isSiteEditor' => $is_site_editor ) ) . ';',
		'before'
	);
	wp_set_script_translations( 'od-css-editor', 'od-css-editor', __DIR__ . '/languages' );
	wp_enqueue_style(
		'od-css-editor',
		plugins_url( 'build/style-index.css', __FILE__ ),
		array( 'wp-components' ),
		$asset['version']
	);
}
