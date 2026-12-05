<?php
/**
 * Plugin Name: OD CSS Editor
 * Plugin URI: https://github.com/Olein-jp/od-css-editor
 * Description: A CodeMirror editor for site-wide Additional CSS in WordPress block editors.
 * Version: 0.6.0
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
add_action( 'rest_api_init', __NAMESPACE__ . '\\register_snippet_routes' );
add_action( 'rest_api_init', __NAMESPACE__ . '\\register_classic_css_route' );

/**
 * 現在のサイトで追加 CSS を編集できるか判定する。
 *
 * @return bool
 */
function can_edit_additional_css() {
	return current_user_can( 'edit_theme_options' ) && current_user_can( 'edit_css' );
}

/**
 * 対象のエディターで追加 CSS の編集権限を持つ利用者へアセットを読み込む。
 *
 * @return void
 */
function enqueue_editor_assets() {
	$screen = get_current_screen();
	if ( ! $screen || ! can_edit_additional_css() ) {
		return;
	}

	$is_classic     = ! wp_is_block_theme();
	$is_site_editor = ! $is_classic && 'site-editor' === $screen->id;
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
		'window.odCSSEditorSettings = ' . wp_json_encode(
			array(
				'isSiteEditor' => $is_site_editor,
				'isClassic'    => $is_classic,
			)
		) . ';',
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

/**
 * クラシックテーマの公開済み追加 CSS を読み書きするルートを登録する。
 *
 * @return void
 */
function register_classic_css_route() {
	$permission = __NAMESPACE__ . '\\can_edit_additional_css';
	register_rest_route(
		'od-css-editor/v1',
		'/classic-css',
		array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => __NAMESPACE__ . '\\read_classic_css',
				'permission_callback' => $permission,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => __NAMESPACE__ . '\\publish_classic_css',
				'permission_callback' => $permission,
				'args'                => array(
					'stylesheet' => array(
						'type'     => 'string',
						'required' => true,
					),
					'version'    => array(
						'type'     => 'string',
						'pattern'  => '^[a-f0-9]{64}$',
						'required' => true,
					),
					'css'        => array(
						'type'     => 'string',
						'required' => true,
					),
				),
			),
		)
	);
}

/**
 * 現在のクラシックテーマの保存値を、フロントエンド用のフィルターを通さず取得する。
 *
 * @return array|\WP_Error
 */
function read_classic_css() {
	if ( wp_is_block_theme() ) {
		return new \WP_Error( 'od_css_editor_theme_changed', __( 'The active theme changed. Reopen the editor after reloading the page.', 'od-css-editor' ), array( 'status' => 409 ) );
	}
	$stylesheet = get_stylesheet();
	$post       = wp_get_custom_css_post( $stylesheet );
	$css        = $post ? $post->post_content : '';
	return array(
		'stylesheet' => $stylesheet,
		'css'        => $css,
		'version'    => hash( 'sha256', $css ),
	);
}

/**
 * 開いた時点の対象と公開済み CSS を照合してから、コアの保存 API を呼ぶ。
 *
 * @param \WP_REST_Request $request REST リクエスト.
 * @return \WP_REST_Response|\WP_Error
 */
function publish_classic_css( $request ) {
	$current = read_classic_css();
	if ( is_wp_error( $current ) ) {
		return $current;
	}
	if ( $request['stylesheet'] !== $current['stylesheet'] ) {
		return new \WP_Error( 'od_css_editor_theme_changed', __( 'The active theme changed. Reopen the editor after reloading the page.', 'od-css-editor' ), array( 'status' => 409 ) );
	}
	$css = $request['css'];
	// 応答が届かなかった場合も、同じ CSS での再試行では保存済みの値を上書きしない.
	if ( $css === $current['css'] ) {
		return new \WP_REST_Response( null, 204 );
	}
	if ( $request['version'] !== $current['version'] ) {
		return new \WP_Error( 'od_css_editor_css_conflict', __( 'Additional CSS changed elsewhere. Copy your draft if needed, then reopen the editor to work from the current CSS.', 'od-css-editor' ), array( 'status' => 409 ) );
	}
	if ( str_contains( $css, "\0" ) || wp_check_invalid_utf8( $css ) !== $css ) {
		return new \WP_Error( 'od_css_editor_invalid_css', __( 'Enter valid CSS text before publishing.', 'od-css-editor' ), array( 'status' => 400 ) );
	}

	// CSS をそのまま保存しつつ、カスタマイザーと同じ公開前の CSS 検証を通す.
	require_once ABSPATH . WPINC . '/class-wp-customize-setting.php';
	require_once ABSPATH . WPINC . '/customize/class-wp-customize-custom-css-setting.php';
	$setting  = new \WP_Customize_Custom_CSS_Setting( null, "custom_css[{$current['stylesheet']}]" );
	$validity = $setting->validate( $css );
	if ( is_wp_error( $validity ) ) {
		return new \WP_Error( 'od_css_editor_invalid_css', $validity->get_error_message(), array( 'status' => 400 ) );
	}
	$result = wp_update_custom_css_post( $css, array( 'stylesheet' => $current['stylesheet'] ) );
	if ( is_wp_error( $result ) ) {
		return new \WP_Error( 'od_css_editor_publish_failed', __( 'Additional CSS could not be published. Try again.', 'od-css-editor' ), array( 'status' => 500 ) );
	}
	return new \WP_REST_Response( null, 204 );
}

/**
 * 個人スニペットの REST ルートを登録する。
 *
 * @return void
 */
function register_snippet_routes() {
	$permission = __NAMESPACE__ . '\\can_edit_additional_css';
	$fields     = array(
		'name' => array(
			'type'     => 'string',
			'required' => true,
		),
		'css'  => array(
			'type'     => 'string',
			'required' => true,
		),
	);
	register_rest_route(
		'od-css-editor/v1',
		'/snippets',
		array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => __NAMESPACE__ . '\\get_snippets',
				'permission_callback' => $permission,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => __NAMESPACE__ . '\\write_snippet',
				'permission_callback' => $permission,
				'args'                => $fields,
			),
		)
	);
	register_rest_route(
		'od-css-editor/v1',
		'/snippets/(?P<id>[1-9][0-9]*)',
		array(
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => __NAMESPACE__ . '\\write_snippet',
				'permission_callback' => $permission,
				'args'                => $fields,
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => __NAMESPACE__ . '\\write_snippet',
				'permission_callback' => $permission,
			),
		)
	);
}

/**
 * 現在のサイトのスニペット用メタキーを返す。
 *
 * @return string
 */
function snippet_meta_key() {
	global $wpdb;
	return $wpdb->get_blog_prefix() . 'od_css_editor_snippet';
}

/**
 * ログイン利用者のスニペットを登録順に返す。
 *
 * @return \WP_REST_Response
 */
function get_snippets() {
	global $wpdb;
	// get_user_meta() では行 ID を取得できないため、本人・現在のサイトの行だけを取得する.
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT umeta_id, meta_value FROM $wpdb->usermeta WHERE user_id = %d AND meta_key = %s ORDER BY umeta_id", get_current_user_id(), snippet_meta_key() ) );
	$list = array();
	foreach ( $rows as $row ) {
		$list[] = array( 'id' => (string) $row->umeta_id ) + maybe_unserialize( $row->meta_value );
	}
	return rest_ensure_response( $list );
}

/**
 * スニペットを登録・更新・削除する。
 *
 * @param \WP_REST_Request $request REST リクエスト.
 * @return \WP_REST_Response|\WP_Error
 */
function write_snippet( $request ) {
	$user_id = get_current_user_id();
	$key     = snippet_meta_key();
	$id      = $request->get_url_params()['id'] ?? null;
	if ( null !== $id ) {
		$meta = get_metadata_by_mid( 'user', $id );
		if ( ! $meta || (int) $meta->user_id !== $user_id || $meta->meta_key !== $key ) {
			return new \WP_Error( 'od_css_editor_snippet_missing', __( 'Snippet not found.', 'od-css-editor' ), array( 'status' => 404 ) );
		}
	}

	if ( 'DELETE' === $request->get_method() ) {
		if ( delete_metadata_by_mid( 'user', $id ) ) {
			return new \WP_REST_Response( null, 204 );
		}
	} else {
		$entry = array(
			'name' => sanitize_text_field( $request['name'] ),
			'css'  => $request['css'],
		);
		if ( '' === $entry['name'] || '' === trim( $entry['css'] ) || str_contains( $entry['css'], "\0" ) || wp_check_invalid_utf8( $entry['css'] ) !== $entry['css'] ) {
			return new \WP_Error( 'od_css_editor_snippet_invalid', __( 'Enter a name and valid CSS text for the snippet.', 'od-css-editor' ), array( 'status' => 400 ) );
		}
		if ( null === $id ) {
			$id = add_user_meta( $user_id, $key, wp_slash( $entry ) );
			if ( $id ) {
				return new \WP_REST_Response( array( 'id' => (string) $id ) + $entry, 201 );
			}
		} elseif ( $entry === $meta->meta_value || update_metadata_by_mid( 'user', $id, $entry ) ) {
			return rest_ensure_response( array( 'id' => $id ) + $entry );
		}
	}

	return new \WP_Error( 'od_css_editor_snippet_write_failed', __( 'The snippet could not be saved or deleted.', 'od-css-editor' ), array( 'status' => 500 ) );
}
