<?php
/**
 * Plugin Name: OD CSS Editor
 * Plugin URI: https://github.com/Olein-jp/od-css-editor
 * Description: Development scaffold for OD CSS Editor.
 * Version: 0.0.0
 * Requires at least: 6.7
 * Requires PHP: 8.2
 * Author: Koji Kuno
 * Author URI: https://olein-design.com
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/old-licenses/gpl-2.0.html
 * Text Domain: od-css-editor
 * Domain Path: /languages
 * Update URI: https://github.com/Olein-jp/od-css-editor
 *
 * @package ODCssEditor
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	static function () {
		$plugin = plugin_basename( __FILE__ );

		load_plugin_textdomain( 'od-css-editor', false, dirname( $plugin ) . '/languages' );

		$autoload = __DIR__ . '/vendor/autoload.php';
		if ( is_readable( $autoload ) ) {
			require_once $autoload;

			new Inc2734\WP_GitHub_Plugin_Updater\Bootstrap( $plugin, 'Olein-jp', 'od-css-editor' );
		}
	},
	0
);
