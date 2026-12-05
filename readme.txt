=== OD CSS Editor ===
Contributors: olein
Tags: css, site editor, global styles
Requires at least: 7.1.5
Tested up to: 7.1.5
Requires PHP: 8.2
Stable tag: 0.6.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A CodeMirror editor for site-wide Additional CSS in WordPress block editors.

== Description ==

OD CSS Editor provides an editing workspace with center, fullscreen, half-screen, and corner layouts, plus CSS syntax highlighting, search and replace, diagnostics, and WordPress preset and CSS variable autocomplete.

Open the Site Editor in edit mode, select the OD CSS Editor toolbar icon, and choose Open CSS Editor. You can also search for OD CSS Editor in the Command Palette to open it directly. If you unpin the icon, use Options → Panels in the Site Editor. Choose a half-screen or corner layout to see your CSS changes live in the Site Editor canvas. Apply the draft and use the Site Editor's Save action to publish it.

In the post or page block editor, search for “OD CSS Editor — Site-wide Additional CSS” in the Command Palette. With a block theme, changes are listed under Global Styles in the WordPress save confirmation. With a classic theme, choose Publish CSS in the editor to update the active theme's Additional CSS, shared with the Customizer.

Use Insert snippet to add a media query or a saved snippet at the cursor. Choose Manage snippets to save reusable CSS for your account on the current site.

== Installation ==

Install the ZIP from GitHub Releases and activate the plugin. Use an account with permission to edit Additional CSS. Classic themes are supported in the post and page block editors.

== Changelog ==

= 0.6.0 =
* Open and publish site-wide Additional CSS from the Command Palette in the post and page block editors with a classic theme.

= 0.5.0 =
* Insert built-in media queries or personal CSS snippets at the cursor.
* Register, edit, and delete personal snippets for the current site.
* Suggest root class selectors for blocks rendered in the Site Editor canvas.

= 0.4.1 =
* Show where the editor will appear with an icon for each layout option.

= 0.4.0 =
* Choose and remember the editor layout, including half-screen and corner positions.
* Preview Additional CSS live in the Site Editor before applying or saving.

= 0.3.0 =
* Open the site-wide Additional CSS editor from the Command Palette while editing posts and pages.

= 0.2.1 =
* Support WordPress 7.1.5, including Command Palette launch and the native save flow.

= 0.2.0 =
* Open OD CSS Editor directly from the WordPress Command Palette.

= 0.1.0 =
* Initial release. Verified on WordPress 7.2 RC4 with PHP 8.2.
