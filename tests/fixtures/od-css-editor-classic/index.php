<?php
/**
 * 追加 CSS の公開先を確認するテスト用テーマ。
 */
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
	<?php wp_body_open(); ?>
	<?php while ( have_posts() ) : ?>
		<?php the_post(); ?>
		<article><?php the_content(); ?></article>
	<?php endwhile; ?>
	<?php wp_footer(); ?>
</body>
</html>
